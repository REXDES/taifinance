// Autenticação Necta Multi-Pay com escopo de seller (marketplace).
//
// Contrato oficial (POST /api-tokens): "operações de escrita da API exigem um
// token vinculado a um estabelecimento; um token sem vínculo autentica e lê,
// mas recebe 403/400 nessas operações".
// Como o TAI Finance opera como marketplace (chave Integration-TAI), a emissão
// de cobrança precisa autenticar com um par clientSecret/secretKey do SELLER.
// Esse par é criado uma única vez por estabelecimento via POST /api-tokens
// { sellerId } usando a credencial do marketplace, e guardado em
// public.necta_seller_credentials (apenas service_role lê).

export interface NectaCreds { clientSecret: string; secretKey: string }

export const nectaBaseUrl = () =>
  (Deno.env.get('NECTA_API_BASE_URL') ?? 'https://api-gateway.nectaco.com.br').replace(/\/$/, '');

export const marketplaceCreds = (): NectaCreds => ({
  clientSecret: Deno.env.get('NECTA_CLIENT_SECRET') ?? '',
  secretKey: Deno.env.get('NECTA_SECRET_KEY') ?? '',
});

const tokens = new Map<string, { token: string; expiresAt: number }>();

export async function nectaToken(creds?: NectaCreds | null, force = false): Promise<string> {
  const c = creds?.clientSecret && creds?.secretKey ? creds : marketplaceCreds();
  const key = c.clientSecret;
  const cached = tokens.get(key);
  if (!force && cached && cached.expiresAt > Date.now()) return cached.token;
  const r = await fetch(`${nectaBaseUrl()}/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ clientSecret: c.clientSecret, secretKey: c.secretKey }),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`Necta auth [${r.status}]: ${text}`);
  const j = JSON.parse(text);
  const token = j.token ?? j.accessToken ?? j.access_token;
  if (!token) throw new Error('Necta auth: token ausente na resposta');
  tokens.set(key, { token, expiresAt: Date.now() + 50 * 60 * 1000 });
  return token;
}

/** Extrai o marketplaceId do JWT da Necta (claim do próprio token). */
export function marketplaceIdFromToken(token: string): string | null {
  try {
    const part = token.split('.')[1];
    const json = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    const id = json.marketplaceId ?? json.marketplace_id ?? json.marketplace?.id;
    return id ? String(id) : null;
  } catch { return null; }
}

export async function nectaRequest(
  path: string,
  method = 'GET',
  payload?: unknown,
  query?: Record<string, unknown>,
  creds?: NectaCreds | null,
  retryWithoutQuery = true,
  retryWithMarketplace = true,
): Promise<any> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') qs.append(k, String(v));
  }
  const url = `${nectaBaseUrl()}${path}${qs.toString() ? `?${qs}` : ''}`;
  const run = async (token: string) => fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: payload !== undefined && method !== 'GET' ? JSON.stringify(payload) : undefined,
  });
  let token = await nectaToken(creds);
  let r = await run(token);
  if (r.status === 401) { token = await nectaToken(creds, true); r = await run(token); }
  const text = await r.text();
  let parsed: any = text;
  try { parsed = text ? JSON.parse(text) : null; } catch { /* texto puro */ }
  if (!r.ok) {
    const msg = typeof parsed === 'string' ? parsed : JSON.stringify(parsed);
    // Algumas rotas (ex.: /pos/models) exigem marketplaceId explícito —
    // reenvia com o id do próprio token / do segredo do projeto.
    if (r.status === 400 && retryWithMarketplace && /marketplaceid is required/i.test(msg) && !qs.get('marketplaceId')) {
      const mkt = Deno.env.get('NECTA_MARKETPLACE_ID') || marketplaceIdFromToken(token);
      if (mkt) {
        return await nectaRequest(
          path, method, payload, { ...(query ?? {}), marketplaceId: mkt }, creds, retryWithoutQuery, false,
        );
      }
    }
    // A Necta devolve 500 ("column \"nan\" does not exist") quando a rota espera
    // paginação numérica e nada é enviado (ela converte undefined -> NaN).
    if (r.status >= 500 && retryWithoutQuery && /\bnan\b/i.test(msg) && !qs.get('limit')) {
      const mkt = Deno.env.get('NECTA_MARKETPLACE_ID') || marketplaceIdFromToken(token);
      return await nectaRequest(
        path, method, payload,
        { ...(query ?? {}), page: 1, limit: 100, ...(mkt && !qs.get('marketplaceId') ? { marketplaceId: mkt } : {}) },
        creds, false, retryWithMarketplace,
      );
    }
    // Outros 500 podem vir de parâmetros que ela não reconhece — refaz sem query.
    if (r.status >= 500 && retryWithoutQuery && qs.toString()) {
      return await nectaRequest(path, method, payload, undefined, creds, false, retryWithMarketplace);
    }
    throw new Error(`Necta ${method} ${path} [${r.status}]: ${msg}`);

  }
  return parsed;
}



/** Cria (via credencial do marketplace) e persiste o token de API do seller. */
export async function provisionSellerCredentials(
  admin: any,
  establishment: { id: string; company_id?: string | null; necta_establishment_id?: string | null; legal_name?: string | null; trade_name?: string | null },
): Promise<NectaCreds> {
  const sellerId = establishment.necta_establishment_id;
  if (!sellerId) {
    throw new Error('Estabelecimento sem vínculo na Necta — informe/importe o ID do estabelecimento antes de gerar a credencial de cobrança.');
  }
  const name = `TAI Finance — ${(establishment.trade_name || establishment.legal_name || 'Estabelecimento').slice(0, 60)}`;
  let created: any;
  try {
    created = await nectaRequest('/api-tokens', 'POST', { name, sellerId }, undefined, marketplaceCreds());
  } catch (e) {
    const msg = (e as Error).message || '';
    if (msg.includes('[403]') || /role not found|forbidden/i.test(msg)) {
      throw new Error(
        'A chave do marketplace na Pagando.net não tem permissão para gerar tokens automáticos (403 — Role not found). Solicite à Pagando.net a liberação dessa permissão ou cadastre a credencial da empresa em Pagamentos → Cadastro → Credenciais de cobrança.',
      );
    }
    throw e;
  }
  const clientSecret = created?.clientSecret;
  const secretKey = created?.secretKey;
  if (!clientSecret || !secretKey) throw new Error('A Necta não devolveu o par clientSecret/secretKey do token do seller.');

  await admin.from('necta_seller_credentials').upsert({
    company_id: establishment.company_id ?? null,
    establishment_id: establishment.id,
    necta_seller_id: sellerId,
    token_id: created?.id ? String(created.id) : null,
    token_name: created?.name ?? name,
    client_secret: clientSecret,
    secret_key: secretKey,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'establishment_id' });

  await admin.from('necta_establishments')
    .update({ has_charge_credentials: true, charge_credentials_at: new Date().toISOString() })
    .eq('id', establishment.id);
  if (establishment.company_id) {
    await admin.from('companies')
      .update({ necta_credentials_at: new Date().toISOString() })
      .eq('id', establishment.company_id);
  }

  return { clientSecret, secretKey };
}

/**
 * Credenciais para operar EM NOME do estabelecimento; provisiona na primeira vez.
 * Retorna null quando o estabelecimento não tem seller vinculado na Necta
 * (nesse caso o chamador cai na credencial do marketplace).
 */
export async function sellerCredentials(
  admin: any,
  establishmentId?: string | null,
): Promise<NectaCreds | null> {
  if (!establishmentId) return null;
  const { data: existing } = await admin.from('necta_seller_credentials')
    .select('client_secret, secret_key').eq('establishment_id', establishmentId).maybeSingle();
  if (existing?.client_secret && existing?.secret_key) {
    return { clientSecret: existing.client_secret, secretKey: existing.secret_key };
  }
  const { data: est } = await admin.from('necta_establishments')
    .select('id, company_id, necta_establishment_id, legal_name, trade_name')
    .eq('id', establishmentId).maybeSingle();
  if (!est?.necta_establishment_id) return null;
  return await provisionSellerCredentials(admin, est);
}

/**
 * Credencial de cobrança da EMPRESA do TAI Finance (usuário de API do Portal
 * Necta). É a empresa que é homologada como seller — não cada estabelecimento.
 * Ordem de resolução:
 * 1) necta_company_credentials (cadastro manual)
 * 2) necta_seller_credentials por necta_seller_id resolvido via resolveCompanySellerId
 * 3) provisionamento automático via POST /api-tokens (cria perfil próprio mínimo se necessário)
 */
export async function companyCredentials(
  admin: any,
  companyId?: string | null,
): Promise<NectaCreds | null> {
  if (!companyId) return null;
  const { data } = await admin.from('necta_company_credentials')
    .select('client_secret, secret_key').eq('company_id', companyId).maybeSingle();
  if (data?.client_secret && data?.secret_key) {
    return { clientSecret: data.client_secret, secretKey: data.secret_key };
  }

  const sellerId = await resolveCompanySellerId(admin, companyId);
  if (!sellerId) return null;

  const { data: existingSellerCreds } = await admin.from('necta_seller_credentials')
    .select('client_secret, secret_key')
    .eq('necta_seller_id', sellerId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existingSellerCreds?.client_secret && existingSellerCreds?.secret_key) {
    return { clientSecret: existingSellerCreds.client_secret, secretKey: existingSellerCreds.secret_key };
  }

  // Localiza estabelecimento próprio ou com o mesmo sellerId; cria mínimo se não existir.
  let { data: ownEst } = await admin.from('necta_establishments')
    .select('id, company_id, necta_establishment_id, legal_name, trade_name')
    .eq('company_id', companyId)
    .eq('is_own_profile', true)
    .maybeSingle();

  if (!ownEst) {
    const { data: bySeller } = await admin.from('necta_establishments')
      .select('id, company_id, necta_establishment_id, legal_name, trade_name')
      .eq('company_id', companyId)
      .eq('necta_establishment_id', sellerId)
      .limit(1)
      .maybeSingle();
    ownEst = bySeller;
  }

  if (!ownEst) {
    const { data: comp } = await admin.from('companies')
      .select('name, cnpj')
      .eq('id', companyId)
      .maybeSingle();
    const doc = String(comp?.cnpj ?? '').replace(/\D/g, '') || '00000000000000';
    const { data: createdEst, error: estErr } = await admin.from('necta_establishments')
      .insert({
        company_id: companyId,
        is_own_profile: true,
        necta_establishment_id: sellerId,
        legal_name: comp?.name || 'Estabelecimento',
        trade_name: comp?.name || 'Estabelecimento',
        document: doc,
        status: 'approved',
      })
      .select('id, company_id, necta_establishment_id, legal_name, trade_name')
      .single();
    if (estErr) throw new Error(`Falha ao preparar perfil próprio para credencial: ${estErr.message}`);
    ownEst = createdEst;
  } else if (!ownEst.necta_establishment_id) {
    await admin.from('necta_establishments')
      .update({ necta_establishment_id: sellerId })
      .eq('id', ownEst.id);
    ownEst = { ...ownEst, necta_establishment_id: sellerId };
  }

  return await provisionSellerCredentials(admin, ownEst);
}

/**
 * Salva a credencial da empresa obtida no Portal Necta (aba "Tokens de API").
 * Valida em POST /auth antes de gravar — assim nunca guardamos um par inválido.
 */
export async function saveCompanyCredentials(
  admin: any,
  companyId: string,
  creds: NectaCreds,
  opts: { tokenName?: string | null; createdBy?: string | null } = {},
): Promise<void> {
  if (!creds.clientSecret || !creds.secretKey) throw new Error('Informe clientSecret e secretKey.');
  await nectaToken(creds, true); // lança se a Necta recusar o par
  const now = new Date().toISOString();

  const { error } = await admin.from('necta_company_credentials').upsert({
    company_id: companyId,
    token_name: opts.tokenName ?? 'Portal Necta — Tokens de API',
    client_secret: creds.clientSecret,
    secret_key: creds.secretKey,
    validated_at: now,
    created_by: opts.createdBy ?? null,
    updated_at: now,
  }, { onConflict: 'company_id' });
  if (error) throw new Error(error.message);

  await admin.from('companies').update({ necta_credentials_at: now }).eq('id', companyId);
}

/**
 * UUID do seller Pagando.net da PRÓPRIA empresa.
 * 1) companies.necta_seller_id; 2) estabelecimento da empresa com o mesmo
 * CNPJ (é o seller dela, não um cliente) — e grava no cadastro para as próximas vezes.
 */
export async function resolveCompanySellerId(admin: any, companyId?: string | null): Promise<string | null> {
  if (!companyId) return null;
  const { data: c } = await admin.from('companies').select('necta_seller_id, cnpj').eq('id', companyId).maybeSingle();
  if (c?.necta_seller_id) return c.necta_seller_id;
  const { data: own } = await admin.from('necta_establishments')
    .select('necta_establishment_id')
    .eq('company_id', companyId)
    .eq('is_own_profile', true)
    .not('necta_establishment_id', 'is', null)
    .maybeSingle();
  if (own?.necta_establishment_id) {
    await admin.from('companies').update({ necta_seller_id: own.necta_establishment_id }).eq('id', companyId);
    return own.necta_establishment_id;
  }
  const doc = String(c?.cnpj ?? '').replace(/\D/g, '');
  if (!doc) return null;
  const { data: ests } = await admin.from('necta_establishments')
    .select('necta_establishment_id, document').eq('company_id', companyId).not('necta_establishment_id', 'is', null);
  const match = (ests ?? []).find((e: any) => String(e.document ?? '').replace(/\D/g, '') === doc);
  if (!match?.necta_establishment_id) return null;
  await admin.from('companies').update({ necta_seller_id: match.necta_establishment_id }).eq('id', companyId);
  return match.necta_establishment_id;
}
