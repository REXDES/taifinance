import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { receivablesAgenda, settlementComposition } from './finance.ts';
import {
  type NectaCreds, companyCredentials, marketplaceCreds, nectaBaseUrl, nectaRequest, nectaToken, provisionSellerCredentials,
  resolveCompanySellerId, saveCompanyCredentials, sellerCredentials,
} from '../_shared/nectaSeller.ts';
import { syncCompanyLedger } from '../_shared/nectaLedger.ts';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, 'Data inválida');
const financeReadSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('receivables_agenda'), company_id: z.string().uuid(), start_date: isoDate, end_date: isoDate, force_refresh: z.boolean().optional() }),
  z.object({ action: z.literal('banking_settlement_composition'), company_id: z.string().uuid(), date: isoDate, ref_id: z.string().min(1).max(500), force_refresh: z.boolean().optional() }),
]);

const hashPublicToken = async (token: string) => {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes)).map((value) => value.toString(16).padStart(2, '0')).join('');
};

// Cache curto em memória (60s) para leituras ao vivo da Necta, sem persistir cópia em banco.
const liveCache = new Map<string, { expiresAt: number; payload: unknown }>();
const LIVE_CACHE_TTL_MS = 60_000;

const centsToBrl = (v: unknown): number => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n) / 100;
};

const extractList = (res: any): { items: any[]; total: number | null } => {
  if (Array.isArray(res)) return { items: res, total: res.length };
  const items = res?.data ?? res?.items ?? res?.sales ?? res?.settlements ?? [];
  const list = Array.isArray(items) ? items : [];
  const total = Number(res?.total ?? res?.meta?.total ?? res?.pagination?.total ?? NaN);
  return { items: list, total: Number.isFinite(total) ? total : null };
};

const extractStatus = (raw: any, fallback = 'unknown'): string => {
  if (!raw) return fallback;
  if (typeof raw === 'string') return raw.toLowerCase();
  if (typeof raw === 'object') {
    const val = raw.name ?? raw.code ?? raw.status ?? raw.label ?? raw.value;
    if (typeof val === 'string' && val.trim()) return val.toLowerCase();
  }
  return fallback;
};

const normalizeSale = (s: any) => {
  const gross = centsToBrl(s?.totalAmount ?? s?.amount ?? s?.grossAmount ?? 0);
  const netRaw = s?.liquidAmount ?? s?.netAmount;
  const net = netRaw !== undefined && netRaw !== null ? centsToBrl(netRaw) : gross;
  const fee = s?.feeAmount !== undefined && s?.feeAmount !== null
    ? centsToBrl(s.feeAmount)
    : Math.max(0, Math.round((gross - net) * 100) / 100);
  const payerName = s?.customer?.name ?? s?.payer?.name ?? s?.buyerName ?? null;
  const payerDoc = s?.customer?.document ?? s?.payer?.document ?? null;
  const method = String(s?.paymentMethod ?? s?.method ?? s?.type ?? '').toUpperCase();
  const rawStatus = extractStatus(s?.status, 'unknown');
  const date = String(s?.paidAt ?? s?.saleDate ?? s?.createdAt ?? '').slice(0, 10);
  return {
    ref_type: 'sale' as const,
    ref_id: String(s?.id ?? s?.uuid ?? ''),
    date,
    description: String(s?.description ?? (payerName ? `Venda ${method || 'Necta'} — ${payerName}` : `Venda ${method || 'Necta'}`)),
    payer_name: payerName ? String(payerName) : null,
    payer_document: payerDoc ? String(payerDoc) : null,
    payment_method: method || null,
    status: rawStatus || 'unknown',
    gross_amount: gross,
    fee_amount: fee,
    net_amount: net,
    direction: 'in' as const,
  };
};

const normalizeSettlement = (st: any) => {
  const gross = centsToBrl(st?.grossAmount ?? st?.totalAmount ?? st?.amount ?? 0);
  const netRaw = st?.netAmount ?? st?.liquidAmount ?? st?.amount;
  const net = netRaw !== undefined && netRaw !== null ? centsToBrl(netRaw) : gross;
  const fee = Math.max(0, Math.round((gross - net) * 100) / 100);
  const date = String(st?.settlementDate ?? st?.paidAt ?? st?.expectedDate ?? st?.createdAt ?? '').slice(0, 10);
  return {
    ref_type: 'settlement' as const,
    ref_id: String(st?.id ?? st?.uuid ?? ''),
    date,
    description: String(st?.description ?? 'Liquidação Pagando.net'),
    payer_name: st?.establishmentName ? String(st.establishmentName) : null,
    payer_document: null,
    payment_method: 'SETTLEMENT',
    status: extractStatus(st?.status, 'settled'),
    gross_amount: gross,
    fee_amount: fee,
    net_amount: net,
    direction: 'in' as const,
  };
};

// Proxy autenticado da API Necta Multi-Pay.
// body genérico: { path: '/sales', method?: 'GET', query?, body?, establishment_id? }
//   `establishment_id` autentica em nome daquele seller (necessário para escrita
//   quando a credencial do projeto é de marketplace).
// ações: { action: 'provision_seller_token', establishment_id }
//        { action: 'import_sellers', company_id }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const json = (b: unknown, status = 200) =>
    new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claims, error: cErr } = await supabase.auth.getClaims(authHeader.replace('Bearer ', ''));
    if (cErr || !claims?.claims) return json({ error: 'Unauthorized' }, 401);
    const userId = (claims.claims as any)?.sub as string | undefined;

    const hasCompanyAccess = async (companyId: string): Promise<boolean> => {
      const { data } = await supabase.rpc('has_company_access', { _user_id: userId, _company_id: companyId });
      return !!data;
    };
    // Ações que operam no nível do marketplace (listam/atribuem sellers entre
    // empresas, não ficam restritas a uma empresa que o chamador já acesse) só
    // podem ser feitas por supervisor — mesma regra já usada na policy de
    // escrita de necta_establishments.
    const isSupervisor = async (): Promise<boolean> => {
      const { data } = await supabase.rpc('is_supervisor', { _user_id: userId });
      return !!data;
    };

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const input = await req.json();

    if (input?.action === 'receivables_agenda' || input?.action === 'banking_settlement_composition') {
      const parsed = financeReadSchema.safeParse(input);
      if (!parsed.success) return json({ error: 'Empresa, período ou movimentação inválidos.' }, 400);
      const value = parsed.data;
      if (!(await hasCompanyAccess(value.company_id))) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      if (value.action === 'receivables_agenda') {
        const span = new Date(`${value.end_date}T00:00:00Z`).getTime() - new Date(`${value.start_date}T00:00:00Z`).getTime();
        if (span < 0 || span > 2 * 366 * 86400000) return json({ error: 'Selecione um período de até dois anos.' }, 400);
        const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
        if (value.start_date <= today) return json({ error: 'A agenda antecipável deve iniciar a partir de amanhã.' }, 400);
      }
      const { data: establishment, error: establishmentError } = await admin.from('necta_establishments')
        .select('necta_establishment_id').eq('company_id', value.company_id)
        .not('necta_establishment_id', 'is', null).order('is_own_profile', { ascending: false })
        .order('updated_at', { ascending: false }).limit(1).maybeSingle();
      if (establishmentError) throw establishmentError;
      if (!establishment?.necta_establishment_id) return json({ error: 'Esta empresa não possui estabelecimento Pagando.net vinculado.' }, 400);
      const key = JSON.stringify(value);
      const hit = liveCache.get(key);
      if (!value.force_refresh && hit && hit.expiresAt > Date.now()) return json({ ok: true, ...(hit.payload as object) });
      const payload = value.action === 'receivables_agenda'
        ? await receivablesAgenda(establishment.necta_establishment_id, value.start_date, value.end_date)
        : await settlementComposition(establishment.necta_establishment_id, value.date, value.ref_id);
      liveCache.set(key, { expiresAt: Date.now() + LIVE_CACHE_TTL_MS, payload });
      return json({ ok: true, ...payload });
    }

    if (input?.action === 'create_homologation_link') {
      const establishmentId = String(input?.establishment_id ?? '');
      const { data: establishment } = await admin.from('necta_establishments')
        .select('id, company_id').eq('id', establishmentId).maybeSingle();
      if (!establishment?.company_id) return json({ error: 'Estabelecimento não encontrado.' }, 404);
      const { data: hasAccess } = await supabase.rpc('has_company_access', {
        _user_id: userId,
        _company_id: establishment.company_id,
      });
      if (!hasAccess) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      const token = `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll('-', '');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data: request, error } = await admin.from('necta_homologation_requests').insert({
        company_id: establishment.company_id,
        establishment_id: establishment.id,
        public_token_hash: await hashPublicToken(token),
        expires_at: expiresAt,
        status: 'waiting_client',
        created_by: userId ?? null,
      }).select('id').single();
      if (error) throw error;
      return json({ ok: true, request_id: request.id, token, expires_at: expiresAt });
    }

    if (input?.action === 'submit_homologation') {
      const requestId = String(input?.request_id ?? '');
      const { data: request } = await admin.from('necta_homologation_requests')
        .select('*, necta_establishments(*)').eq('id', requestId).maybeSingle();
      if (!request?.company_id || !request?.necta_establishments) return json({ error: 'Solicitação não encontrada.' }, 404);
      const { data: hasAccess } = await supabase.rpc('has_company_access', { _user_id: userId, _company_id: request.company_id });
      if (!hasAccess) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      if (request.status !== 'ready') return json({ error: 'O cliente ainda não concluiu o cadastro.' }, 400);

      const row = request.necta_establishments as any;
      const legalPerson = row.person_type === 'PF' ? 'PHYSICAL' : 'JURIDICAL';
      const establishmentPayload: Record<string, unknown> = {
        name: String(row.legal_name ?? '').trim(), document: String(row.document ?? '').replace(/\D/g, ''),
        email: String(row.email ?? '').trim().toLowerCase(), phone: String(row.phone ?? '').replace(/\D/g, ''),
        legalPerson, birthDate: legalPerson === 'PHYSICAL' ? row.birth_date : row.opening_date,
        mccId: row.mcc_id,
        address: {
          street: row.address_street, number: row.address_number || 'S/N', neighborhood: row.address_district,
          city: row.address_city, state: String(row.address_state ?? '').toUpperCase(), country: 'BR',
          postalCode: String(row.address_zip ?? '').replace(/\D/g, ''), complement: row.address_complement || undefined,
        },
        bankAccount: {
          document: String(row.bank_account_document || row.document || '').replace(/\D/g, ''),
          corporateName: row.bank_account_holder || row.legal_name, legalPerson,
          bankCode: row.bank_code, compeCode: row.bank_code, bankName: row.bank_name || undefined,
          agencyNumber: String(row.bank_agency ?? '').replace(/\D/g, ''),
          accountNumber: String(row.bank_account ?? '').replace(/\s/g, ''),
          accountType: row.bank_account_type || 'CHECKING', type: row.bank_account_type || 'CHECKING', active: true,
        },
      };
      if (row.legal_nature) establishmentPayload.legalNature = String(row.legal_nature).replace(/\D/g, '');
      if (row.opening_date) establishmentPayload.openingDate = row.opening_date;
      if (row.revenue !== null) establishmentPayload.revenue = String(row.revenue);

      let nectaId = row.necta_establishment_id;
      if (!nectaId) {
        const created = await nectaRequest('/establishments', 'POST', establishmentPayload, undefined, marketplaceCreds());
        nectaId = created?.id;
        if (!nectaId) return json({ error: 'A Necta não devolveu o identificador do estabelecimento.' }, 502);
        await admin.from('necta_establishments').update({
          necta_establishment_id: String(nectaId), homologation_status: 'pending', necta_status: created?.status?.name ?? null,
          homologation_sent_at: new Date().toISOString(), raw: created,
        }).eq('id', row.id);
      }

      const { data: documents } = await admin.from('necta_homologation_documents').select('*').eq('request_id', request.id);
      if (!documents?.length) return json({ error: 'Nenhum documento foi anexado.' }, 400);
      const uploadFiles: Array<{ blob: Blob; name: string }> = [];
      for (let index = 0; index < documents.length; index++) {
        const document = documents[index];
        const { data: blob, error: downloadError } = await admin.storage.from('necta-homologation-documents').download(document.storage_path);
        if (downloadError || !blob) throw downloadError ?? new Error('Arquivo não encontrado.');
        uploadFiles.push({ blob, name: document.file_name });
      }
      const createMultipart = () => {
        const multipart = new FormData();
        uploadFiles.forEach((file, index) => multipart.append(`merchantDocumentList[${index}]`, file.blob, file.name));
        return multipart;
      };
      let token = await nectaToken(marketplaceCreds());
      let uploadResponse = await fetch(`${nectaBaseUrl()}/establishments/${encodeURIComponent(String(nectaId))}/documents`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, body: createMultipart(),
      });
      if (uploadResponse.status === 401) {
        token = await nectaToken(marketplaceCreds(), true);
        uploadResponse = await fetch(`${nectaBaseUrl()}/establishments/${encodeURIComponent(String(nectaId))}/documents`, {
          method: 'POST', headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, body: createMultipart(),
        });
      }
      const uploadText = await uploadResponse.text();
      if (!uploadResponse.ok) return json({ error: `Necta documentos [${uploadResponse.status}]: ${uploadText}` }, 400);
      const now = new Date().toISOString();
      await admin.from('necta_homologation_documents').update({ status: 'sent', sent_at: now }).eq('request_id', request.id);
      await admin.from('necta_homologation_requests').update({ status: 'submitted', submitted_at: now }).eq('id', request.id);
      return json({ ok: true, establishment_id: nectaId });
    }

    // ------------------------------------------- credencial de cobrança do seller
    if (input?.action === 'provision_seller_token') {
      const { data: est } = await admin.from('necta_establishments')
        .select('id, company_id, necta_establishment_id, legal_name, trade_name')
        .eq('id', input?.establishment_id).maybeSingle();
      if (!est) return json({ error: 'Estabelecimento não encontrado' }, 404);
      if (!(await hasCompanyAccess(est.company_id))) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      const creds = await provisionSellerCredentials(admin, est as any);
      return json({ ok: true, client_secret_preview: `${creds.clientSecret.slice(0, 12)}…` });
    }

    // Credencial do usuário de API do Portal Necta (aba "Tokens de API") da
    // EMPRESA — é o que a Necta exige para emitir (POST /sales).
    if (input?.action === 'set_company_credentials') {
      const companyId = String(input?.company_id ?? '');
      const { data: company } = await admin.from('companies').select('id').eq('id', companyId).maybeSingle();
      if (!company) return json({ error: 'Empresa não encontrada' }, 404);
      if (!(await hasCompanyAccess(companyId))) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      const clientSecret = String(input?.client_secret ?? '').trim();
      const secretKey = String(input?.secret_key ?? '').trim();
      if (!clientSecret || !secretKey) return json({ error: 'Informe clientSecret e secretKey.' }, 400);
      try {
        await saveCompanyCredentials(admin, companyId, { clientSecret, secretKey }, {
          tokenName: input?.token_name ?? null, createdBy: userId ?? null,
        });
      } catch (e) {
        return json({ error: `Credencial recusada pela Necta: ${(e as Error).message}` }, 400);
      }
      return json({ ok: true });
    }

    if (input?.action === 'clear_company_credentials') {
      const companyId = String(input?.company_id ?? '');
      const { data: company } = await admin.from('companies').select('id').eq('id', companyId).maybeSingle();
      if (!company) return json({ error: 'Empresa não encontrada' }, 404);
      if (!(await hasCompanyAccess(companyId))) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      const { error: delErr } = await admin.from('necta_company_credentials').delete().eq('company_id', companyId);
      if (delErr) return json({ error: delErr.message }, 400);
      await admin.from('companies').update({ necta_credentials_at: null }).eq('id', companyId);
      return json({ ok: true });
    }

    // ------------------- lista os sellers da Necta (tolerante à falha da rota)
    const listSellers = async (): Promise<any[]> => {
      try {
        const list = await nectaRequest(
          '/establishments', 'GET', undefined, { page: 1, limit: 200 }, marketplaceCreds(), false,
        );
        return Array.isArray(list) ? list : (list?.items ?? list?.data ?? []);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!/column[^\n]*nan[^\n]*does not exist/i.test(message)) throw error;

        // A versão atual da Necta tem um defeito interno em GET /establishments:
        // ela gera `LIMIT NaN` mesmo quando page/limit são inteiros válidos.
        // /users não sofre do problema e contém os IDs dos sellers acessíveis;
        // detalhamos cada ID pela rota estável GET /establishments/{id}.
        const usersResponse = await nectaRequest(
          '/users', 'GET', undefined, { page: 1, limit: 200 }, marketplaceCreds(), false,
        );
        const users = Array.isArray(usersResponse)
          ? usersResponse
          : (usersResponse?.items ?? usersResponse?.data ?? []);
        const ids = [...new Set(
          users.map((user: any) => user?.establishment?.id).filter((id: unknown) => typeof id === 'string' && id),
        )] as string[];
        const sellers: any[] = [];
        for (let index = 0; index < ids.length; index += 10) {
          const batch = await Promise.all(ids.slice(index, index + 10).map(async (id) => {
            try {
              return await nectaRequest(`/establishments/${encodeURIComponent(id)}`, 'GET', undefined, undefined, marketplaceCreds(), false);
            } catch {
              return null;
            }
          }));
          sellers.push(...batch.filter(Boolean));
        }
        return sellers;
      }
    };

    const extractBankAccount = (it: any) => {
      const list = Array.isArray(it?.bankAccounts) ? it.bankAccounts : (it?.bankAccount ? [it.bankAccount] : []);
      const b = list.find((x: any) => x && (x.isDefault || x.active !== false)) ?? list[0] ?? null;
      if (!b) return null;
      const bankObj = typeof b.bank === 'object' && b.bank ? b.bank : null;
      const code = String(b.bankCode ?? b.bank_code ?? bankObj?.code ?? bankObj?.ispb ?? '').trim() || null;
      const name = String(b.bankName ?? b.bank_name ?? bankObj?.name ?? (typeof b.bank === 'string' ? b.bank : '')).trim() || null;
      const agency = String(b.agency ?? b.agencyNumber ?? b.branch ?? '').trim() || null;
      const accNum = String(b.account ?? b.accountNumber ?? '').trim();
      const accDigit = String(b.accountDigit ?? b.digit ?? b.accountCheckDigit ?? '').trim();
      const account = accNum ? (accDigit && !accNum.includes('-') ? `${accNum}-${accDigit}` : accNum) : null;
      const accountType = String(b.accountType ?? b.type ?? 'CHECKING').toUpperCase();
      const holderName = String(b.holderName ?? b.holder ?? b.ownerName ?? it?.name ?? '').trim() || null;
      const holderDocument = String(b.holderDocument ?? b.document ?? b.ownerDocument ?? it?.document ?? '').replace(/\D/g, '') || null;
      return { code, name, agency, account, accountType, holderName, holderDocument };
    };

    const mapSeller = (it: any, companyId: string, own = false) => {
      const bank = extractBankAccount(it);
      return {
        company_id: companyId,
        necta_establishment_id: String(it?.id),
        legal_name: it?.name ?? null,
        trade_name: it?.tradeName ?? it?.name ?? null,
        document: String(it?.document ?? '').replace(/\D/g, '') || null,
        email: it?.email ?? null,
        phone: it?.phone ?? null,
        person_type: it?.legalPerson === 'PHYSICAL' ? 'PF' : 'PJ',
        necta_status: (typeof it?.status === 'string' ? it.status : it?.status?.name) ?? null,
        address_street: it?.address?.street ?? null,
        address_number: it?.address?.number ?? null,
        address_district: it?.address?.neighborhood ?? null,
        address_city: it?.address?.city ?? null,
        address_state: it?.address?.state ?? null,
        address_zip: it?.address?.postalCode ?? null,
        ...(bank ? {
          bank_code: bank.code,
          bank_name: bank.name,
          bank_agency: bank.agency,
          bank_account: bank.account,
          bank_account_type: bank.accountType,
          bank_account_holder: bank.holderName,
          bank_account_document: bank.holderDocument,
        } : {}),
        imported_from_necta: true,
        // Sellers do marketplace ficam visíveis só no modo administrativo.
        // Vincular um seller a uma empresa define o perfil próprio dela (recebedor).
        is_own_profile: own,
        origin: own ? 'local' : 'marketplace',
        raw: it,
      };
    };

    const upsertSeller = async (it: any, companyId: string, own = false) => {
      const row = mapSeller(it, companyId, own);
      const { data: existing } = await admin.from('necta_establishments')
        .select('id').eq('necta_establishment_id', row.necta_establishment_id)
        .eq('company_id', companyId).maybeSingle();
      if (own) {
        // Um único perfil próprio por empresa.
        const clear = admin.from('necta_establishments')
          .update({ is_own_profile: false })
          .eq('company_id', companyId).eq('is_own_profile', true);
        await (existing?.id ? clear.neq('id', existing.id) : clear);
      }
      if (existing?.id) {
        await admin.from('necta_establishments').update(row).eq('id', existing.id);
        return 'updated' as const;
      }
      const { error } = await admin.from('necta_establishments').insert(row);
      if (error) throw new Error(error.message);
      return 'imported' as const;
    };

    // sellers da Necta + em quais empresas do TAI Finance já estão vinculados
    if (input?.action === 'list_sellers') {
      if (!(await isSupervisor())) return json({ error: 'Apenas supervisores podem listar sellers do marketplace.' }, 403);
      const items = await listSellers();
      const ids = items.map((i: any) => String(i?.id)).filter(Boolean);
      const { data: links } = await admin.from('necta_establishments')
        .select('id, company_id, necta_establishment_id, companies(name)')
        .in('necta_establishment_id', ids.length ? ids : ['-']);
      const linksOut = (links ?? []).map((l: any) => ({
        id: l.id, company_id: l.company_id, necta_establishment_id: l.necta_establishment_id,
        company_name: l.companies?.name ?? null,
      }));
      return json({ ok: true, sellers: items, links: linksOut });
    }

    // vincula sellers escolhidos às empresas escolhidas
    if (input?.action === 'link_sellers') {
      if (!(await isSupervisor())) return json({ error: 'Apenas supervisores podem vincular sellers a empresas.' }, 403);
      const selections: { necta_establishment_id: string; company_id: string; seller?: any }[] = input?.items ?? [];
      if (!selections.length) return json({ error: 'Nenhum seller selecionado' }, 400);
      // Usa o snapshot enviado pela tela; só consulta a Necta se faltar algum.
      const needsFetch = selections.some((s) => !s?.seller?.id);
      const byId = new Map<string, any>();
      if (needsFetch) {
        for (const i of await listSellers()) byId.set(String(i?.id), i);
      }
      let imported = 0, updated = 0;
      const errors: string[] = [];
      for (const sel of selections) {
        let seller = sel.seller?.id ? sel.seller : byId.get(String(sel.necta_establishment_id));
        if (!seller || !sel.company_id) continue;
        try {
          // Busca detalhes completos do estabelecimento (inclui domicílio bancário)
          try {
            const full = await nectaRequest(`/establishments/${encodeURIComponent(String(sel.necta_establishment_id))}`, 'GET', undefined, undefined, marketplaceCreds());
            if (full && typeof full === 'object') seller = { ...seller, ...(full.data ?? full) };
          } catch { /* mantém snapshot */ }
          const r = await upsertSeller(seller, sel.company_id, true);
          await admin.from('companies').update({ necta_seller_id: String(sel.necta_establishment_id) }).eq('id', sel.company_id);
          // Provisiona token de cobrança do seller automaticamente (best-effort)
          try {
            const { data: ownRow } = await admin.from('necta_establishments')
              .select('id').eq('company_id', sel.company_id).eq('necta_establishment_id', String(sel.necta_establishment_id)).maybeSingle();
            if (ownRow?.id) await sellerCredentials(admin, ownRow.id);
          } catch { /* será provisionado sob demanda na primeira cobrança */ }
          r === 'imported' ? imported++ : updated++;
        } catch (e) { errors.push((e as Error).message); }
      }
      return json({ ok: true, imported, updated, errors });
    }

    // ---------------------------------- importa TODOS os sellers para uma empresa
    if (input?.action === 'import_sellers') {
      if (!(await isSupervisor())) return json({ error: 'Apenas supervisores podem importar sellers.' }, 403);
      const companyId = input?.company_id;
      if (!companyId) return json({ error: 'company_id é obrigatório' }, 400);
      const items = await listSellers();
      let imported = 0, updated = 0;
      for (const it of items) {
        if (!it?.id) continue;
        try {
          const r = await upsertSeller(it, companyId);
          r === 'imported' ? imported++ : updated++;
        } catch { /* ignora item inválido */ }
      }
      return json({ ok: true, imported, updated, total: items.length });
    }

    // ------------------------------------------- conta gráfica (espelho) da Necta
    // Atualiza o espelho da Conta Necta a partir das cobranças liquidadas.
    if (input?.action === 'sync_ledger') {
      const companyId = String(input?.company_id ?? '');
      if (!companyId) return json({ error: 'company_id é obrigatório' }, 400);
      const { data: hasAccess } = await supabase.rpc('has_company_access', { _user_id: userId, _company_id: companyId });
      if (!hasAccess) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      const result = await syncCompanyLedger(admin, companyId, input?.use_ai !== false);
      return json({ ok: true, ...result });
    }

    // ------------------------------------------- Maquininhas (POS) ao vivo
    if (input?.action === 'list_pos') {
      const companyId = String(input?.company_id ?? '');
      if (!companyId) return json({ error: 'company_id é obrigatório' }, 400);
      const { data: hasAccess } = await supabase.rpc('has_company_access', { _user_id: userId, _company_id: companyId });
      if (!hasAccess) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      const sellerId = await resolveCompanySellerId(admin, companyId);
      if (!sellerId) return json({ ok: true, seller_id: null, items: [] });
      const [res, salesRes] = await Promise.all([
        nectaRequest('/pos', 'GET', undefined, { sellerId, page: 1, limit: 100 }, marketplaceCreds()),
        nectaRequest('/sales', 'GET', undefined, { sellerId, page: 1, limit: 100 }, marketplaceCreds()).catch(() => null),
      ]);
      const rawList: any[] = Array.isArray(res) ? res : (res?.data ?? res?.items ?? res?.pos ?? []);
      const items = rawList.map((p: any) => ({
        id: String(p?.id ?? p?.serialKey ?? p?.serialNumber ?? crypto.randomUUID()),
        necta_pos_id: p?.id ? String(p.id) : null,
        model: p?.modelName ?? p?.posModel?.name ?? p?.model?.name ?? (typeof p?.model === 'string' ? p.model : null) ?? p?.name ?? 'Terminal POS',
        serial_number: p?.serialKey ?? p?.serialNumber ?? p?.serial_number ?? p?.serial ?? null,
        status: (typeof p?.status === 'string' ? p.status : p?.status?.name) ?? 'active',
        bound_at: p?.boundAt ?? p?.createdAt ?? p?.created_at ?? null,
        establishment_id: sellerId,
        raw: p,
      }));
      const rawSales: any[] = Array.isArray(salesRes?.data?.data) ? salesRes.data.data : (Array.isArray(salesRes?.data) ? salesRes.data : []);
      const physicalPaid = rawSales.filter((s: any) => {
        const ch = String(s?.saleChannel ?? '').toLowerCase();
        const st = String(typeof s?.status === 'string' ? s.status : s?.status?.name ?? '').toLowerCase();
        return ch === 'physical' && /(paid|approved|settled|captured)/.test(st);
      });
      const physical_summary = {
        salesCount: physicalPaid.length,
        volume: physicalPaid.reduce((acc: number, s: any) => acc + (Number(s?.totalAmount ?? 0) / 100), 0),
        lastSale: physicalPaid[0]?.saleDate ?? null,
      };
      return json({ ok: true, seller_id: sellerId, items, physical_summary });
    }

    // ------------------------------------------- Planos de Taxas ao vivo
    if (input?.action === 'list_fee_plans') {
      const companyId = String(input?.company_id ?? '');
      if (!companyId) return json({ error: 'company_id é obrigatório' }, 400);
      const { data: hasAccess } = await supabase.rpc('has_company_access', { _user_id: userId, _company_id: companyId });
      if (!hasAccess) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      const sellerId = await resolveCompanySellerId(admin, companyId);
      if (!sellerId) return json({ ok: true, seller_id: null, plans: [] });
      const [estRes, plansRes] = await Promise.all([
        nectaRequest(`/establishments/${encodeURIComponent(sellerId)}`, 'GET', undefined, undefined, marketplaceCreds()).catch(() => null),
        nectaRequest('/fee-plans', 'GET', undefined, { page: 1, limit: 100 }, marketplaceCreds()).catch(() => null),
      ]);
      const est = estRes?.data ?? estRes ?? {};
      const rawPlans: any[] = Array.isArray(plansRes) ? plansRes : (plansRes?.data ?? plansRes?.items ?? plansRes?.feePlans ?? []);
      const sellerPlanId = est?.feePlanId ?? est?.feePlan?.id ?? est?.fee_plan_id ?? null;
      const matched = sellerPlanId
        ? rawPlans.filter((p: any) => String(p?.id) === String(sellerPlanId))
        : rawPlans;
      const chosen = (matched.length ? matched : rawPlans).slice(0, 6);
      // Busca detalhamento (/fee-plans/{id}) onde fica configJson com as taxas reais
      const detailed = await Promise.all(
        chosen.map(async (p: any) => {
          if (!p?.id) return p;
          const det = await nectaRequest(`/fee-plans/${encodeURIComponent(String(p.id))}`, 'GET', undefined, undefined, marketplaceCreds()).catch(() => null);
          return det?.data ? { ...p, ...det.data } : p;
        }),
      );
      const num = (v: any) => (v === null || v === undefined || v === '' ? null : Number(v));
      const BRAND_ORDER = ['VISA', 'MASTERCARD', 'ELO', 'AMEX', 'CABAL', 'HIPERCARD'];
      const plans = detailed.map((p: any) => {
        const cj = p?.configJson ?? {};
        const groups: any[] = Array.isArray(cj?.groups) ? cj.groups : [];
        const primaryGroup = groups.find((g: any) => Array.isArray(g?.brands) && g.brands.some((b: string) => /visa|master/i.test(b))) ?? groups[0];
        const modes: any[] = Array.isArray(primaryGroup?.modes) ? primaryGroup.modes : [];
        const debitMode = modes.find((m: any) => String(m?.productType ?? '').toUpperCase() === 'DEBIT');
        const credit1x = modes.find((m: any) => String(m?.productType ?? '').toUpperCase() === 'CREDIT' && Number(m?.installmentStart) === 1);
        const creditInst = modes.find((m: any) => String(m?.productType ?? '').toUpperCase() === 'CREDIT' && Number(m?.installmentStart) >= 2);

        // Monta grade completa por bandeira × parcela (Presencial e Não Presencial)
        const brandSet = new Set<string>();
        const debitByBrand: Record<string, { present: number | null; nonPresent: number | null }> = {};
        const presentMap = new Map<number, Record<string, number | null>>();
        const nonPresentMap = new Map<number, Record<string, number | null>>();

        for (const g of groups) {
          const gBrands: string[] = Array.isArray(g?.brands) ? g.brands.map((b: any) => String(b).toUpperCase()) : [];
          const gModes: any[] = Array.isArray(g?.modes) ? g.modes : [];
          for (const b of gBrands) brandSet.add(b);
          for (const m of gModes) {
            const pt = String(m?.productType ?? '').toUpperCase();
            const pRate = num(m?.present?.mdr);
            const npRate = num(m?.nonPresent?.mdr);
            if (pt === 'DEBIT') {
              for (const b of gBrands) debitByBrand[b] = { present: pRate, nonPresent: npRate };
            } else if (pt === 'CREDIT') {
              const start = Math.max(1, Number(m?.installmentStart ?? 1));
              const end = Math.min(24, Math.max(start, Number(m?.installmentEnd ?? start)));
              for (let inst = start; inst <= end; inst++) {
                if (!presentMap.has(inst)) presentMap.set(inst, {});
                if (!nonPresentMap.has(inst)) nonPresentMap.set(inst, {});
                const pRow = presentMap.get(inst)!;
                const npRow = nonPresentMap.get(inst)!;
                for (const b of gBrands) {
                  if (pRate !== null) pRow[b] = pRate;
                  if (npRate !== null) npRow[b] = npRate;
                }
              }
            }
          }
        }

        const brands = Array.from(brandSet).sort((a, b) => {
          const ia = BRAND_ORDER.indexOf(a);
          const ib = BRAND_ORDER.indexOf(b);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return a.localeCompare(b);
        });
        const toRows = (map: Map<number, Record<string, number | null>>) =>
          Array.from(map.entries())
            .sort((a, b) => a[0] - b[0])
            .filter(([, rates]) => Object.values(rates).some((v) => v !== null))
            .map(([installment, rates]) => ({ installment, rates }));

        const anticipationLabel = p?.anticipationCompulsory
          ? 'Compulsória'
          : p?.anticipationEventual
            ? 'Eventual'
            : 'Sem antecipação';

        const anyDebitRate = Object.values(debitByBrand).find((d) => d.present !== null || d.nonPresent !== null);
        return {
          id: String(p?.id ?? crypto.randomUUID()),
          name: p?.name ?? p?.title ?? 'Plano Pagando.net',
          table_code: p?.tableCode ?? null,
          external_id: p?.externalId ? String(p.externalId) : null,
          description: p?.description ?? null,
          gateway_name: p?.gateway?.name ?? null,
          marketplace_name: p?.marketplace?.name ?? null,
          settlement_days: num(p?.settlementDays),
          anticipation_label: anticipationLabel,
          is_live: true,
          pix_fee: num(cj?.pix?.cardPixMdr ?? cj?.pix?.nonCardPixMdr ?? cj?.pix?.rate ?? cj?.pix?.mdr ?? p?.pixFee ?? p?.pix_fee),
          bank_slip_fee: num(cj?.bankSlip?.rate ?? cj?.bankSlip?.mdr ?? p?.bankSlipFee ?? p?.bank_slip_fee),
          debit_fee: num(debitMode?.present?.mdr ?? debitMode?.nonPresent?.mdr ?? anyDebitRate?.present ?? anyDebitRate?.nonPresent ?? p?.debitFee ?? p?.debit_fee),
          credit_fee: num(credit1x?.present?.mdr ?? credit1x?.nonPresent?.mdr ?? p?.creditFee ?? p?.credit_fee),
          credit_installment_fee: num(creditInst?.present?.mdr ?? creditInst?.nonPresent?.mdr ?? p?.creditInstallmentFee ?? p?.credit_installment_fee),
          anticipation_fee: num(cj?.anticipation?.rate ?? cj?.anticipation?.mdr ?? p?.anticipationFee ?? p?.anticipation_fee),
          brands,
          debit_by_brand: debitByBrand,
          credit_present: toRows(presentMap),
          credit_non_present: toRows(nonPresentMap),
        };
      });
      return json({ ok: true, seller_id: sellerId, plans });
    }

    // ------------------------------------------- Perfil Bancário (Domicílio + Saldo ao vivo)
    if (input?.action === 'banking_profile') {
      const companyId = String(input?.company_id ?? '');
      if (!companyId) return json({ error: 'company_id é obrigatório' }, 400);
      const { data: hasAccess } = await supabase.rpc('has_company_access', { _user_id: userId, _company_id: companyId });
      if (!hasAccess) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      const sellerId = await resolveCompanySellerId(admin, companyId);
      if (!sellerId) return json({ ok: true, seller_id: null, balance: null, bank_account: null });
      const [estRes, balRes] = await Promise.all([
        nectaRequest(`/establishments/${encodeURIComponent(sellerId)}`, 'GET', undefined, undefined, marketplaceCreds()).catch(() => null),
        nectaRequest(`/banking/establishments/${encodeURIComponent(sellerId)}/balance`, 'GET', undefined, undefined, marketplaceCreds()).catch(() => null),
      ]);
      const est = estRes?.data ?? estRes ?? null;
      const bank = est ? extractBankAccount(est) : null;
      if (bank) {
        // Mantém necta_establishments sincronizado em segundo plano
        await admin.from('necta_establishments').update({
          bank_code: bank.code,
          bank_name: bank.name,
          bank_agency: bank.agency,
          bank_account: bank.account,
          bank_account_type: bank.accountType,
          bank_account_holder: bank.holderName,
          bank_account_document: bank.holderDocument,
        }).eq('company_id', companyId).eq('necta_establishment_id', sellerId);
      }
      const b = balRes?.data ?? balRes;
      let balance: { available: number; blocked: number } | null = null;
      if (b && typeof b === 'object') {
        const availRaw = b.available_balance ?? b.availableBalance ?? b.available ?? b.total_balance ?? b.balance;
        const blockedRaw = b.blocked_balance ?? b.blockedBalance ?? b.blocked ?? 0;
        if (Number.isFinite(Number(availRaw))) {
          balance = { available: Number(availRaw) / 100, blocked: (Number(blockedRaw) || 0) / 100 };
        }
      }
      return json({
        ok: true,
        seller_id: sellerId,
        balance,
        bank_account: bank ? {
          bank_code: bank.code,
          bank_name: bank.name,
          bank_agency: bank.agency,
          bank_account: bank.account,
          bank_account_type: bank.accountType,
          bank_account_holder: bank.holderName,
          bank_account_document: bank.holderDocument,
        } : null,
      });
    }

    // ------------------------------------------- Dashboard Híbrido (Pagando.net ao vivo + Tai Finance)
    if (input?.action === 'dashboard_summary') {
      const companyId = String(input?.company_id ?? '');
      if (!companyId) return json({ error: 'company_id é obrigatório' }, 400);
      const { data: hasAccess } = await supabase.rpc('has_company_access', { _user_id: userId, _company_id: companyId });
      if (!hasAccess) return json({ error: 'Sem acesso a esta empresa.' }, 403);

      const todayStr = new Date().toISOString().slice(0, 10);
      const startDate = String(input?.start_date ?? `${todayStr.slice(0, 7)}-01`).slice(0, 10);
      const endDate = String(input?.end_date ?? todayStr).slice(0, 10);

      const sellerId = await resolveCompanySellerId(admin, companyId);
      if (sellerId) {
        // Auto-provisiona credencial individual em segundo plano se ainda não existir
        companyCredentials(admin, companyId).catch(() => null);
      }

      const [liveSalesRaw, localSalesRes] = await Promise.all([
        sellerId
          ? nectaRequest('/sales', 'GET', undefined, { sellerId, page: 1, limit: 200 }, marketplaceCreds())
              .then((r: any) => (Array.isArray(r) ? r : (r?.data ?? r?.items ?? [])))
              .catch(() => [])
          : Promise.resolve([]),
        admin
          .from('necta_sales')
          .select('id, necta_sale_id, amount, status, payment_method, is_recurring, paid_at, created_at')
          .eq('company_id', companyId),
      ]);

      const normStatus = (raw: any): 'paid' | 'pending' | 'canceled' | 'reverted' => {
        const s = String(raw ?? '').toUpperCase();
        if (/PAID|APPROV|CONFIRM|SETTL|SUCCEED|CONCLU/.test(s)) return 'paid';
        if (/REVERT|REFUND|ESTORN|CHARGEBACK/.test(s)) return 'reverted';
        if (/CANCEL|EXPIR|FAIL|REFUS|DENI|NEGAD/.test(s)) return 'canceled';
        return 'pending';
      };
      const normMethod = (raw: any): { type: string; label: string } => {
        const m = String(raw ?? '').toUpperCase();
        if (m.includes('PIX')) return { type: 'PIX', label: 'PIX' };
        if (m.includes('SLIP') || m.includes('BOLETO')) return { type: 'BANK_SLIP', label: 'Boleto' };
        if (m.includes('DEBIT')) return { type: 'DEBIT', label: 'Débito' };
        if (m.includes('CREDIT') || m.includes('CARD')) return { type: 'CREDIT', label: 'Crédito' };
        return { type: 'OTHER', label: 'Outros' };
      };

      type UnifiedSale = {
        id: string;
        date: string;
        amountCents: number;
        status: 'paid' | 'pending' | 'canceled' | 'reverted';
        method: { type: string; label: string };
        isRecurring: boolean;
      };

      const seenNectaIds = new Set<string>();
      const unified: UnifiedSale[] = [];

      for (const s of (liveSalesRaw as any[])) {
        const sid = String(s?.id ?? '');
        if (sid) seenNectaIds.add(sid);
        const dateStr = String(s?.saleDate ?? s?.paidAt ?? s?.createdAt ?? '').slice(0, 10);
        if (!dateStr) continue;
        const stRaw = typeof s?.status === 'object' ? (s?.status?.name ?? s?.status?.code ?? s?.status?.status) : s?.status;
        unified.push({
          id: sid || crypto.randomUUID(),
          date: dateStr,
          amountCents: Math.round(Number(s?.totalAmount ?? s?.amount ?? 0)),
          status: normStatus(stRaw),
          method: normMethod(s?.paymentMethod ?? s?.paymentType ?? s?.type),
          isRecurring: Boolean(s?.isRecurring),
        });
      }

      const localRows: any[] = localSalesRes?.data ?? [];
      for (const r of localRows) {
        if (r?.necta_sale_id && seenNectaIds.has(String(r.necta_sale_id))) continue;
        const dateStr = String(r?.paid_at ?? r?.created_at ?? '').slice(0, 10);
        if (!dateStr) continue;
        unified.push({
          id: String(r.id),
          date: dateStr,
          amountCents: Math.round(Number(r?.amount ?? 0) * 100),
          status: normStatus(r?.status),
          method: normMethod(r?.payment_method),
          isRecurring: Boolean(r?.is_recurring),
        });
      }

      const msDay = 86400000;
      const startMs = new Date(`${startDate}T00:00:00Z`).getTime();
      const endMs = new Date(`${endDate}T00:00:00Z`).getTime();
      const spanDays = Math.max(1, Math.round((endMs - startMs) / msDay) + 1);
      const prevEndStr = new Date(startMs - msDay).toISOString().slice(0, 10);
      const prevStartStr = new Date(startMs - spanDays * msDay).toISOString().slice(0, 10);

      const summary = {
        totalSales: 0,
        totalAmount: 0,
        paid: { count: 0, amount: 0 },
        pending: { count: 0, amount: 0 },
        canceled: { count: 0, amount: 0 },
        reverted: { count: 0, amount: 0 },
      };
      let previousPaidTotal = 0;
      const methodMap = new Map<string, { type: string; label: string; total: number; count: number }>();

      const monthKeys: string[] = [];
      const endYear = Number(endDate.slice(0, 4));
      const endMonth = Number(endDate.slice(5, 7)) - 1;
      const PT_MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      const monthTotals = new Map<string, number>();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(Date.UTC(endYear, endMonth - i, 1));
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
        monthKeys.push(key);
        monthTotals.set(key, 0);
      }

      let openAmount = 0, openCount = 0, paidAmount = 0, paidCount = 0;
      const recurringCount = localRows.filter((r: any) => r.is_recurring).length;

      for (const s of unified) {
        if (s.status === 'pending') {
          openAmount += s.amountCents;
          openCount++;
        }
        if (s.date >= startDate && s.date <= endDate) {
          summary.totalSales++;
          summary.totalAmount += s.amountCents;
          summary[s.status].count++;
          summary[s.status].amount += s.amountCents;
          if (s.status === 'paid') {
            paidAmount += s.amountCents;
            paidCount++;
            const cur = methodMap.get(s.method.type) ?? { ...s.method, total: 0, count: 0 };
            cur.total += s.amountCents;
            cur.count++;
            methodMap.set(s.method.type, cur);
          }
        } else if (s.status === 'paid' && s.date >= prevStartStr && s.date <= prevEndStr) {
          previousPaidTotal += s.amountCents;
        }
        const ym = s.date.slice(0, 7);
        if (s.status === 'paid' && monthTotals.has(ym)) {
          monthTotals.set(ym, (monthTotals.get(ym) ?? 0) + s.amountCents);
        }
      }

      const months = monthKeys.map((k) => {
        const mIdx = Number(k.slice(5, 7)) - 1;
        return { month: k, label: `${PT_MONTHS[mIdx]}/${k.slice(2, 4)}`, total: monthTotals.get(k) ?? 0 };
      });

      return json({
        ok: true,
        linked: Boolean(sellerId),
        seller_id: sellerId,
        summary,
        compare: { total: summary.paid.amount, previousTotal: previousPaidTotal },
        methods: Array.from(methodMap.values()).sort((a, b) => b.total - a.total),
        months,
        local: {
          open: openAmount / 100,
          openCount,
          paid: paidAmount / 100,
          paidCount,
          recurring: recurringCount,
        },
      });
    }

    // ------------------------------------------- leitura ao vivo Pagando.net (sem gravar cópia)
    if (input?.action === 'list_movements') {
      const companyId = String(input?.company_id ?? '');
      if (!companyId) return json({ error: 'company_id é obrigatório' }, 400);
      if (!(await hasCompanyAccess(companyId))) return json({ error: 'Sem acesso a esta empresa.' }, 403);

      const kind = (['sales', 'settlements', 'all'].includes(input?.kind) ? input.kind : 'sales') as 'sales' | 'settlements' | 'all';
      const startDate = typeof input?.start_date === 'string' && input.start_date ? input.start_date.slice(0, 10) : undefined;
      const endDate = typeof input?.end_date === 'string' && input.end_date ? input.end_date.slice(0, 10) : undefined;
      const status = typeof input?.status === 'string' && input.status && input.status !== 'all' ? input.status : undefined;
      const page = Math.max(1, Number(input?.page ?? 1) || 1);
      const limit = Math.min(100, Math.max(10, Number(input?.limit ?? 50) || 50));
      const forceRefresh = Boolean(input?.force_refresh);

      const cacheKey = `${companyId}:${kind}:${startDate ?? ''}:${endDate ?? ''}:${status ?? ''}:${page}:${limit}`;
      if (!forceRefresh) {
        const hit = liveCache.get(cacheKey);
        if (hit && hit.expiresAt > Date.now()) {
          return json({ ok: true, cached: true, ...(hit.payload as Record<string, unknown>) });
        }
      }

      let creds: NectaCreds | null = null;
      try {
        creds = await companyCredentials(admin, companyId);
      } catch {
        creds = null;
      }
      let marketplaceSellerId: string | null = null;
      if (!creds) {
        const fallbackSellerId = await resolveCompanySellerId(admin, companyId);
        if (fallbackSellerId) {
          creds = marketplaceCreds();
          marketplaceSellerId = fallbackSellerId;
        }
      }
      if (!creds) {
        return json({
          ok: true,
          items: [],
          total: 0,
          balance: null,
          warning: 'Esta empresa ainda não tem estabelecimento ou credencial da Pagando.net vinculados.',
          code: 'missing_company_credentials',
        });
      }

      const query: Record<string, string | number> = { page, limit };
      if (startDate) query.startDate = startDate;
      if (endDate) query.endDate = endDate;
      if (status) query.status = status;
      if (marketplaceSellerId) query.sellerId = marketplaceSellerId;

      const warnings: string[] = [];
      const items: ReturnType<typeof normalizeSale | typeof normalizeSettlement>[] = [];
      let total: number | null = null;

      if (kind === 'sales' || kind === 'all') {
        try {
          const salesRes = await nectaRequest('/sales', 'GET', undefined, query, creds);
          const parsed = extractList(salesRes);
          items.push(...parsed.items.map(normalizeSale).filter((x) => x.ref_id));
          if (parsed.total !== null) total = (total ?? 0) + parsed.total;
        } catch (err) {
          warnings.push(`Vendas: ${(err as Error).message}`);
        }
      }

      if (kind === 'settlements' || kind === 'all') {
        try {
          const settQuery: Record<string, string | number> = { page, limit };
          if (startDate) settQuery.startDate = startDate;
          if (endDate) settQuery.endDate = endDate;
          if (marketplaceSellerId) settQuery.sellerId = marketplaceSellerId;
          const settRes = await nectaRequest('/settlements', 'GET', undefined, settQuery, creds);
          const parsed = extractList(settRes);
          items.push(...parsed.items.map(normalizeSettlement).filter((x) => x.ref_id));
          if (parsed.total !== null) total = (total ?? 0) + parsed.total;
        } catch (err) {
          warnings.push(`Liquidações: ${(err as Error).message}`);
        }
      }

      items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

      // Tenta saldo direto da API; se não existir rota, usa resumo de vendas pagas como referência.
      let balance: { available: number; pending: number; source: 'api' | 'summary' } | null = null;
      const balanceQuery = marketplaceSellerId ? { sellerId: marketplaceSellerId } : undefined;
      const directBalance = await nectaRequest('/balance', 'GET', undefined, balanceQuery, creds).catch(() => null);
      if (directBalance && typeof directBalance === 'object') {
        const avail = directBalance.available ?? directBalance.availableBalance ?? directBalance.balance;
        const pend = directBalance.pending ?? directBalance.pendingBalance ?? 0;
        if (Number.isFinite(Number(avail))) {
          balance = { available: centsToBrl(avail), pending: centsToBrl(pend), source: 'api' };
        }
      }
      if (!balance) {
        const summaryQuery: Record<string, string | number> = {};
        if (startDate && endDate) {
          summaryQuery.startDate = startDate;
          summaryQuery.endDate = endDate;
        }
        if (marketplaceSellerId) summaryQuery.sellerId = marketplaceSellerId;
        const summary = await nectaRequest(
          '/sales/summary',
          'GET',
          undefined,
          Object.keys(summaryQuery).length ? summaryQuery : undefined,
          creds,
        ).catch(() => null);
        if (summary && typeof summary === 'object') {
          const paidNet = summary.liquidAmount ?? summary.paidAmount ?? summary.totalLiquidAmount ?? summary.totalAmount;
          const pendingNet = summary.pendingAmount ?? summary.waitingAmount ?? 0;
          if (Number.isFinite(Number(paidNet))) {
            balance = { available: centsToBrl(paidNet), pending: centsToBrl(pendingNet), source: 'summary' };
          }
        }
      }

      const payload = {
        items,
        total: total ?? items.length,
        page,
        limit,
        balance,
        warning: warnings.length ? warnings.join(' · ') : null,
      };
      liveCache.set(cacheKey, { expiresAt: Date.now() + LIVE_CACHE_TTL_MS, payload });
      return json({ ok: true, cached: false, ...payload });
    }

    // ------------------------------------------- extrato bancário ao vivo Pagando.net
    if (input?.action === 'banking_statement') {
      const companyId = String(input?.company_id ?? '');
      if (!companyId) return json({ error: 'company_id é obrigatório' }, 400);
      if (!(await hasCompanyAccess(companyId))) return json({ error: 'Sem acesso a esta empresa.' }, 403);

      const startDate = typeof input?.start_date === 'string' && input.start_date ? input.start_date.slice(0, 10) : undefined;
      const endDate = typeof input?.end_date === 'string' && input.end_date ? input.end_date.slice(0, 10) : undefined;
      const forceRefresh = Boolean(input?.force_refresh);

      const cacheKey = `banking_statement:${companyId}:${startDate ?? ''}:${endDate ?? ''}`;
      if (!forceRefresh) {
        const hit = liveCache.get(cacheKey);
        if (hit && hit.expiresAt > Date.now()) {
          return json({ ok: true, cached: true, ...(hit.payload as Record<string, unknown>) });
        }
      }

      const { data: est } = await admin.from('necta_establishments')
        .select('necta_establishment_id')
        .eq('company_id', companyId)
        .not('necta_establishment_id', 'is', null)
        .order('is_own_profile', { ascending: false })
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const sellerId = est?.necta_establishment_id ?? null;
      if (!sellerId) {
        return json({
          ok: true,
          items: [],
          balance: null,
          warning: 'Esta empresa ainda não possui estabelecimento homologado vinculado à Pagando.net.',
        });
      }

      const creds = marketplaceCreds();
      const todayIso = new Date().toISOString().slice(0, 10);
      const defaultFromIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const localToday = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
      const fetchToIso = endDate && endDate > localToday ? endDate : (localToday > todayIso ? localToday : todayIso);
      const stmtQuery: Record<string, string | number> = {
        date_from: startDate || defaultFromIso,
        date_to: fetchToIso,
      };
      const agendaFromDate = new Date(`${localToday}T12:00:00Z`);
      agendaFromDate.setUTCDate(agendaFromDate.getUTCDate() + 1);
      const agendaToDate = new Date(agendaFromDate);
      agendaToDate.setUTCFullYear(agendaToDate.getUTCFullYear() + 1);
      const agendaFrom = agendaFromDate.toISOString().slice(0, 10);
      const agendaTo = agendaToDate.toISOString().slice(0, 10);

      const [stmtRes, balRes, simRes] = await Promise.all([
        nectaRequest(`/banking/establishments/${sellerId}/statement`, 'GET', undefined, stmtQuery, creds)
          .catch((e) => ({ _error: (e as Error).message })),
        nectaRequest(`/banking/establishments/${sellerId}/balance`, 'GET', undefined, undefined, creds)
          .catch(() => null),
        nectaRequest(`/sellers/${sellerId}/anticipations/simulate`, 'POST', { dateSince: agendaFrom, dateUntil: agendaTo }, undefined, creds, false)
          .catch(() => null),
      ]);

      const warnings: string[] = [];
      if (stmtRes && typeof stmtRes === 'object' && '_error' in stmtRes) {
        warnings.push(`Extrato: ${(stmtRes as { _error: string })._error}`);
      }

      const rawList: any[] = Array.isArray(stmtRes)
        ? stmtRes
        : Array.isArray(stmtRes?.data)
          ? stmtRes.data
          : Array.isArray(stmtRes?.items)
            ? stmtRes.items
            : Array.isArray(stmtRes?.statement)
              ? stmtRes.statement
              : Array.isArray(stmtRes?.transactions)
                ? stmtRes.transactions
                : [];

      let anticipationAvailable: number | null = null;
      if (simRes && typeof simRes === 'object' && Number.isFinite(Number((simRes as any).totalGrossAmountCents))) {
        anticipationAvailable = centsToBrl(Number((simRes as any).totalGrossAmountCents));
      }

      const items = rawList.flatMap((row: any, idx: number) => {
        const rawDate = String(row?.occurred_at ?? row?.date ?? row?.createdAt ?? row?.created_at ?? row?.transactionDate ?? row?.releaseDate ?? '');
        const date = rawDate ? rawDate.slice(0, 10) : new Date().toISOString().slice(0, 10);
        const timeMatch = rawDate.match(/T(\d{2}:\d{2})/);
        const time = timeMatch ? timeMatch[1] : null;
        const rawAmount = Number(row?.amount ?? row?.value ?? row?.netAmount ?? 0);
        const dir = String(row?.direction ?? row?.operation ?? row?.nature ?? '').toLowerCase();
        const amount = Math.abs(centsToBrl(rawAmount));
        const desc = String(row?.description ?? row?.title ?? row?.label ?? row?.typeDescription ?? row?.history ?? '').trim();
        const mtype = String(row?.movement_type ?? row?.type ?? '').trim();
        const combinedLower = `${mtype} ${desc}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        // Saneamento: "Saldo disponível para antecipação" é limite informativo de recebíveis futuros, não entrada de caixa.
        if (combinedLower.includes('antecipacao') && combinedLower.includes('saldo')) {
          if (anticipationAvailable === null) anticipationAvailable = amount;
          return [];
        }
        // Saneamento: "Saldo Acumulado no dia" (ou neutral de saldo) é apenas posição estática, não movimentação.
        if (combinedLower.includes('saldo acumulado') || (dir === 'neutral' && combinedLower.includes('saldo'))) {
          return [];
        }

        const isSalesInflow = combinedLower.includes('transacoes do dia') || combinedLower.includes('recebimentos') || combinedLower.includes('venda');
        const direction: 'in' | 'out' | 'neutral' =
          dir === 'neutral'
            ? (isSalesInflow ? 'in' : 'neutral')
            : (rawAmount < 0 || dir === 'debit' || dir === 'out' || dir === 'd')
              ? 'out'
              : 'in';

        const description = desc && mtype && desc.toLowerCase() !== mtype.toLowerCase()
          ? `${mtype} — ${desc}`
          : (desc || mtype || 'Movimentação Pagando.net');

        let eventKind: 'sales_batch' | 'bank_transfer' | 'fee' | 'other' = 'other';
        let eventLabel = 'Movimentação';
        let canExpandSales = false;
        if (
          direction === 'in' &&
          (combinedLower.includes('transacoes do dia') || combinedLower.includes('recebimentos') || combinedLower.includes('venda') || combinedLower.includes('credito'))
        ) {
          eventKind = 'sales_batch';
          eventLabel = 'Lote de Vendas';
          canExpandSales = true;
        } else if (
          combinedLower.includes('liquidacao conta') || combinedLower.includes('repasse') || combinedLower.includes('transferencia') || combinedLower.includes('saque') || combinedLower.includes('cashout') || direction === 'out'
        ) {
          eventKind = 'bank_transfer';
          eventLabel = 'Repasse Bancário';
        } else if (combinedLower.includes('tarifa') || combinedLower.includes('taxa') || combinedLower.includes('mdr')) {
          eventKind = 'fee';
          eventLabel = 'Tarifa';
        }

        const rawBal = row?.balance_after ?? row?.balance ?? row?.runningBalance ?? row?.accumulatedBalance ?? row?.after_balance;
        const balanceVal = rawBal !== undefined && rawBal !== null && Number.isFinite(Number(rawBal))
          ? centsToBrl(Number(rawBal))
          : null;
        const refId = String(
          row?.movement_id ?? row?.id ?? row?.transactionId ?? row?.statementId ?? `${date}:${direction}:${Math.round(amount * 100)}:${description.slice(0, 40)}:${idx}`
        );
        return [{
          ref_id: refId,
          date,
          time,
          description,
          movement_type: mtype || null,
          event_kind: eventKind,
          event_label: eventLabel,
          can_expand_sales: canExpandSales,
          direction,
          amount,
          balance: null,
        }];
      });

      const allItems = items;
      const periodItems = allItems.filter((it) => {
        if (startDate && it.date < startDate) return false;
        if (endDate && it.date > endDate) return false;
        return true;
      });

      // Ordena cronologicamente (mais antigo -> mais recente) para o extrato
      periodItems.sort((a, b) => a.date.localeCompare(b.date));

      let balance: { available: number; blocked: number; total: number; anticipation_available: number | null } | null = null;
      if (balRes && typeof balRes === 'object') {
        const availRaw = balRes.available_balance ?? balRes.availableBalance ?? balRes.available ?? balRes.total_balance ?? balRes.balance;
        const blockedRaw = balRes.blocked_balance ?? balRes.blockedBalance ?? balRes.blocked ?? 0;
        const totalRaw = balRes.total_balance ?? balRes.totalBalance ?? availRaw;
        if (Number.isFinite(Number(availRaw))) {
          balance = {
            available: centsToBrl(Number(availRaw)),
            blocked: centsToBrl(Number(blockedRaw) || 0),
            total: centsToBrl(Number(totalRaw) || Number(availRaw)),
            anticipation_available: anticipationAvailable,
          };
        }
      } else if (anticipationAvailable !== null) {
        balance = { available: 0, blocked: 0, total: 0, anticipation_available: anticipationAvailable };
      }

      const signedSum = (list: typeof allItems) =>
        list.reduce((sum, it) => sum + (it.direction === 'in' ? it.amount : it.direction === 'out' ? -it.amount : 0), 0);
      const periodNet = signedSum(periodItems);
      const afterPeriodNet = endDate ? signedSum(allItems.filter((it) => it.date > endDate)) : 0;
      const anchorBalance =
        balance?.anticipation_available !== null && balance?.anticipation_available !== undefined
          ? balance.anticipation_available
          : (balance?.available ?? 0);
      const closingBalance = Number((anchorBalance - afterPeriodNet).toFixed(2));
      const openingBalance = Number((closingBalance - periodNet).toFixed(2));

      const payload = {
        items: periodItems,
        balance,
        opening_balance: openingBalance,
        closing_balance: closingBalance,
        seller_id: sellerId,
        warning: warnings.length ? warnings.join(' · ') : null,
      };
      liveCache.set(cacheKey, { expiresAt: Date.now() + LIVE_CACHE_TTL_MS, payload });
      return json({ ok: true, cached: false, ...payload });
    }

    // ------------------------------------------- detalhamento de vendas de um lote do extrato
    if (input?.action === 'banking_statement_batch_sales') {
      const companyId = String(input?.company_id ?? '');
      const batchDate = String(input?.date ?? '').slice(0, 10);
      if (!companyId || !batchDate) return json({ error: 'company_id e date são obrigatórios' }, 400);
      if (!(await hasCompanyAccess(companyId))) return json({ error: 'Sem acesso a esta empresa.' }, 403);

      const { data: est } = await admin.from('necta_establishments')
        .select('necta_establishment_id')
        .eq('company_id', companyId)
        .not('necta_establishment_id', 'is', null)
        .order('is_own_profile', { ascending: false })
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const sellerId = est?.necta_establishment_id ?? null;
      if (!sellerId) return json({ ok: true, sales: [], total_gross: 0, total_fee: 0, total_net: 0 });

      const creds = marketplaceCreds();
      // "Transações do dia anterior" liquidadas em batchDate referem-se às vendas do dia anterior (batchDate - 1) até batchDate
      const baseMs = new Date(`${batchDate}T12:00:00Z`).getTime();
      const prevDate = new Date(baseMs - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

      const salesRes = await nectaRequest('/sales', 'GET', undefined, {
        sellerId,
        startDate: prevDate,
        endDate: batchDate,
        page: 1,
        limit: 100,
      }, creds).catch(() => null);

      const parsed = extractList(salesRes);
      const sales = parsed.items
        .map((s: any) => {
          const gross = centsToBrl(s?.totalAmount ?? s?.amount ?? s?.grossAmount ?? 0);
          const netRaw = s?.liquidAfterSplits ?? s?.liquidAmount ?? s?.netAmount;
          const net = netRaw !== undefined && netRaw !== null ? centsToBrl(netRaw) : gross;
          const fee = Math.max(0, Math.round((gross - net) * 100) / 100);
          const rawDate = String(s?.saleDate ?? s?.paidAt ?? s?.createdAt ?? '');
          const timeMatch = rawDate.match(/T(\d{2}:\d{2})/);
          const method = String(s?.paymentMethod ?? s?.method ?? s?.type ?? '').toUpperCase();
          const brand = s?.cardBrand ?? s?.brand ?? s?.card?.brand ?? null;
          const installments = Number(s?.installments ?? 1) || 1;
          const installmentNumber = s?.installmentNumber ? Number(s.installmentNumber) : null;
          const installmentLabel = method === 'PIX' || method === 'BOLETO' || installments <= 1
            ? 'À vista'
            : installmentNumber
              ? `${installmentNumber}/${installments}`
              : `${installments}x`;
          const status = extractStatus(s?.status, 'unknown');
          return {
            id: String(s?.id ?? s?.uuid ?? ''),
            date: rawDate.slice(0, 10),
            time: timeMatch ? timeMatch[1] : null,
            buyer_name: String(s?.buyer?.name ?? s?.customer?.name ?? s?.payer?.name ?? s?.buyerName ?? 'Cliente não identificado'),
            payment_method: method || 'OUTROS',
            card_brand: brand ? String(brand) : null,
            installments,
            installment_label: installmentLabel,
            gross_amount: gross,
            fee_amount: fee,
            net_amount: net,
            status,
          };
        })
        .filter((s) => s.id && !['canceled', 'cancelled', 'failed', 'refused'].includes(s.status.toLowerCase()));

      const total_gross = Math.round(sales.reduce((acc, s) => acc + s.gross_amount, 0) * 100) / 100;
      const total_fee = Math.round(sales.reduce((acc, s) => acc + s.fee_amount, 0) * 100) / 100;
      const total_net = Math.round(sales.reduce((acc, s) => acc + s.net_amount, 0) * 100) / 100;

      return json({
        ok: true,
        sales,
        total_gross,
        total_fee,
        total_net,
        date_window: { from: prevDate, to: batchDate },
      });
    }

    // ------------------------------------------------------------ proxy genérico
    const { path, method = 'GET', body, query, establishment_id, company_id } = input ?? {};
    if (typeof path !== 'string' || !path.startsWith('/')) return json({ error: 'path deve iniciar com /' }, 400);
    if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return json({ error: 'método inválido' }, 400);

    // Escopo por empresa: quando company_id vem na chamada, a consulta é feita
    // com a credencial de cobrança daquela empresa — nunca com a do marketplace,
    // para não expor a operação de outras empresas.
    let creds = establishment_id ? await sellerCredentials(admin, establishment_id) : null;
    if (!creds && company_id) {
      const { data: hasAccess } = await supabase.rpc('has_company_access', {
        _user_id: userId,
        _company_id: company_id,
      });
      if (!hasAccess) return json({ error: 'Sem acesso a esta empresa.' }, 403);
      let credError: string | null = null;
      try {
        creds = await companyCredentials(admin, company_id);
      } catch (e) {
        credError = (e as Error).message;
        creds = null;
      }
      if (!creds) {
        const message = credError || 'Esta empresa ainda não tem credencial de cobrança cadastrada.';
        // Em leitura, não é erro: devolvemos vazio para a tela seguir exibindo
        // os dados locais (sem estourar exceção no navegador).
        if (method === 'GET') {
          return json({ ok: true, data: null, warning: message, code: 'missing_company_credentials' });
        }
        return json({ error: message, code: 'missing_company_credentials' }, 400);
      }

    }
    const data = path === '/establishments' && method === 'GET'
      ? await listSellers()
      : await nectaRequest(path, method, body, query, creds);
    return json({ ok: true, data });
  } catch (e) {
    console.error('necta-api error:', e);
    return json({ error: (e as Error).message }, 502);
  }
});
