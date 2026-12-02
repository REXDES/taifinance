import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { brl } from '@/hooks/useNectaApi';
import { PaymentsListShell } from './PaymentsListShell';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Copy, FileText, RefreshCw, Receipt, Ban, Loader2, MessageCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { normalizeDate, sameDocument, todayISO, validatePayer } from '@/lib/nectaFormat';
import { parseLocalDate } from '@/lib/dateUtils';
import { logWhatsappAttempt } from '@/lib/whatsappLogClient';

interface Props { companyId: string; dialogOnly?: boolean; externalOpen?: boolean; onExternalOpenChange?: (o: boolean) => void; onCreated?: (sales: any[]) => void | Promise<void>; prefill?: Partial<typeof emptyForm> }

const METHOD_LABEL: Record<string, string> = {
  pix: 'PIX',
  bank_slip: 'Boleto',
  pix_cappta: 'Bolepix (boleto + PIX)',
  credit_card: 'Cartão de crédito',
  link: 'Link de pagamento',
};

const STATUS_LABEL: Record<string, string> = {
  pending: 'Aguardando emissão',
  issued: 'Em aberto',
  overdue: 'Vencida',
  paid: 'Paga',
  refunded: 'Estornada',
  canceled: 'Cancelada',
};

const statusVariant = (s: string): 'default' | 'secondary' | 'outline' | 'destructive' =>
  s === 'paid' ? 'default' : s === 'overdue' || s === 'refunded' ? 'destructive' : s === 'canceled' ? 'outline' : 'secondary';

const OPEN_STATUSES = ['pending', 'issued', 'overdue'];
// O contrato da Necta (BuyerCreate) exige nome, documento, e-mail, telefone e
// endereço completo do pagador em TODOS os métodos de venda. Só o link de
// pagamento não envia pagador (os dados são coletados no checkout).
const PAYER_REQUIRED_METHODS = ['pix', 'bank_slip', 'pix_cappta', 'credit_card'];
const BOLETO_METHODS = ['bank_slip', 'pix_cappta'];
// Contrato Necta: mínimo do boleto por adquirente (Rinne R$ 5,00; Barte/Getnet R$ 10,00).
const BOLETO_MIN_AMOUNT = 5;

const emptyForm = {
  establishment_id: '',
  method: 'pix', amount: '', description: '', installments: '1',
  payer_name: '', payer_document: '', payer_email: '', payer_phone: '', due_date: '',
  payer_address_street: '', payer_address_number: '', payer_address_complement: '',
  payer_address_neighborhood: '', payer_address_city: '', payer_address_state: '', payer_address_postal_code: '',
  account_id: '', is_recurring: false, recurrence_interval: 'monthly', recurrence_count: '12',
  card_holder: '', card_number: '', card_month: '', card_year: '', card_cvv: '',
  link_payment_method: 'pix',
};

const digitsOnly = (v: string) => v.replace(/\D/g, '');

const maskDocument = (v: string) => {
  const d = digitsOnly(v).slice(0, 14);
  if (d.length <= 11) {
    return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
  }
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
};

const maskPhone = (v: string) => {
  const d = digitsOnly(v).slice(0, 11);
  if (d.length <= 10) return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
};

const maskCep = (v: string) => digitsOnly(v).slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2');


export function NectaChargesPage({ companyId, dialogOnly = false, externalOpen, onExternalOpenChange, onCreated, prefill }: Props) {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [tab, setTab] = useState<'open' | 'paid' | 'recurring' | 'review' | 'all'>('open');
  const [openState, setOpenState] = useState(false);
  const open = dialogOnly ? !!externalOpen : openState;
  const setOpen = (o: boolean) => { if (dialogOnly) onExternalOpenChange?.(o); else setOpenState(o); };
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [detail, setDetail] = useState<any | null>(null);
  const [sendingWhatsapp, setSendingWhatsapp] = useState(false);
  const [openingDoc, setOpeningDoc] = useState(false);
  const [payers, setPayers] = useState<any[]>([]);
  const [cepLoading, setCepLoading] = useState(false);
  const timerRef = useRef<number | null>(null);
  const prefillKey = JSON.stringify(prefill ?? null);

  // Pré-preenche o formulário ao abrir o diálogo (ex.: emissão a partir da esteira de crédito)
  useEffect(() => {
    if (open && prefill) setForm(f => ({ ...f, ...prefill }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, prefillKey]);

  const [companyName, setCompanyName] = useState('');
  const [credentialsReady, setCredentialsReady] = useState(false);
  // Recebedor da cobrança: SEMPRE o perfil próprio da empresa na Necta.
  const [receiver, setReceiver] = useState<{ id: string; name: string; document: string } | null>(null);
  const receiverDocument = receiver?.document ?? null;

  const load = useCallback(async () => {
    const [{ data }, { data: accs }, { data: company }, { data: estabs }, { data: clients }, { data: own }] = await Promise.all([
      (supabase as any).from('necta_sales').select('*').eq('company_id', companyId).order('created_at', { ascending: false }).limit(300),
      (supabase as any).from('accounts').select('id, name').eq('company_id', companyId).order('name'),
      (supabase as any).from('companies').select('name, necta_credentials_at').eq('id', companyId).maybeSingle(),
      (supabase as any).from('necta_establishments')
        .select('id, legal_name, trade_name, document, email, phone, whatsapp, address_street, address_number, address_complement, address_district, address_city, address_state, address_zip')
        .eq('company_id', companyId).eq('is_own_profile', false).eq('origin', 'local').order('legal_name'),
      (supabase as any).from('clients_suppliers')
        .select('id, name, document, email, phone, whatsapp_phone, type')
        .eq('company_id', companyId).order('name'),
      (supabase as any).from('necta_establishments')
        .select('id, legal_name, trade_name, document, necta_establishment_id')
        .eq('company_id', companyId).eq('is_own_profile', true).maybeSingle(),
    ]);
    const ownProfile = (own as any)?.necta_establishment_id ? own : null;
    setReceiver(ownProfile
      ? { id: ownProfile.id, name: ownProfile.trade_name || ownProfile.legal_name || '', document: ownProfile.document ?? '' }
      : null);
    setForm(f => ({ ...f, establishment_id: ownProfile?.id ?? '' }));
    setCredentialsReady(!!company?.necta_credentials_at || !!ownProfile?.necta_establishment_id);
    setRows(data ?? []);
    setAccounts(accs ?? []);
    setCompanyName(company?.name ?? '');
    setPayers([
      ...(estabs ?? []).map((e: any) => ({
        key: `est-${e.id}`, origin: 'Estabelecimento',
        name: e.legal_name || e.trade_name || 'Sem nome',
        document: e.document ?? '', email: e.email ?? '', phone: e.whatsapp || e.phone || '',
        street: e.address_street ?? '', number: e.address_number ?? '', complement: e.address_complement ?? '',
        neighborhood: e.address_district ?? '', city: e.address_city ?? '', state: e.address_state ?? '',
        postal_code: e.address_zip ?? '',
      })),
      ...(clients ?? []).map((c: any) => ({
        key: `cli-${c.id}`, origin: c.type === 'supplier' ? 'Fornecedor' : 'Cliente',
        name: c.name, document: c.document ?? '', email: c.email ?? '',
        phone: c.whatsapp_phone || c.phone || '',
        street: '', number: '', complement: '', neighborhood: '', city: '', state: '', postal_code: '',
      })),
    ]);
    return data ?? [];
  }, [companyId]);

  /** Autopreenchimento a partir de um pagador já cadastrado. */
  const applyPayer = (key: string) => {
    const p = payers.find(x => x.key === key);
    if (!p) return;
    setForm(f => ({
      ...f,
      payer_name: p.name, payer_document: maskDocument(p.document), payer_email: p.email,
      payer_phone: maskPhone(p.phone),
      payer_address_street: p.street, payer_address_number: p.number,
      payer_address_complement: p.complement, payer_address_neighborhood: p.neighborhood,
      payer_address_city: p.city, payer_address_state: (p.state || '').toUpperCase().slice(0, 2),
      payer_address_postal_code: maskCep(p.postal_code),
    }));
    if (!p.street && p.postal_code) lookupCep(p.postal_code);
  };

  /** Busca endereço pelo CEP (ViaCEP) e preenche rua, bairro, cidade e UF. */
  const lookupCep = async (raw: string) => {
    const cep = digitsOnly(raw);
    if (cep.length !== 8) return;
    setCepLoading(true);
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const j = await r.json();
      if (j?.erro) { toast.error('CEP não encontrado'); return; }
      setForm(f => ({
        ...f,
        payer_address_street: j.logradouro || f.payer_address_street,
        payer_address_neighborhood: j.bairro || f.payer_address_neighborhood,
        payer_address_city: j.localidade || f.payer_address_city,
        payer_address_state: (j.uf || f.payer_address_state || '').toUpperCase().slice(0, 2),
      }));
    } catch {
      toast.error('Não foi possível consultar o CEP');
    } finally {
      setCepLoading(false);
    }
  };


  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const channel = supabase
      .channel(`necta-sales-${companyId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'necta_sales', filter: `company_id=eq.${companyId}` }, () => { load(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [companyId, load]);

  const syncOpen = useCallback(async (silent = false) => {
    if (!silent) setSyncingAll(true);
    const { data, error } = await supabase.functions.invoke('necta-sale', { body: { action: 'sync_open', company_id: companyId } });
    if (!silent) setSyncingAll(false);
    const err = error?.message ?? (data as any)?.error;
    if (err) { if (!silent) toast.error(err); return; }
    const warning = (data as any)?.warning;
    if (warning) {
      if (!silent) toast.info(warning);
      load();
      return;
    }
    if (!silent) toast.success(`${(data as any)?.synced ?? 0} cobrança(s) verificada(s)`);
    load();
  }, [companyId, load]);

  useEffect(() => {
    const hasOpen = rows.some(r => OPEN_STATUSES.includes(r.status) && (r.necta_sale_id || r.necta_payment_link_id));
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
    if (!hasOpen) return;
    timerRef.current = window.setInterval(() => { syncOpen(true); }, 120000);
    return () => { if (timerRef.current) window.clearInterval(timerRef.current); };
  }, [rows, syncOpen]);

  const issue = async (id: string, card?: Record<string, string>, linkMethod?: string) => {
    setBusyId(id);
    const { data, error } = await supabase.functions.invoke('necta-sale', {
      body: { action: 'issue', sale_id: id, credit_card: card, link_payment_method: linkMethod },
    });

    setBusyId(null);
    const err = error?.message ?? (data as any)?.error;
    if (err) { toast.error(`Falha na emissão: ${err}`); load(); return; }
    toast.success('Cobrança emitida');
    const list = await load();
    const updated = list.find((s: any) => s.id === id);
    if (updated) setDetail(updated);
  };

  const submit = async () => {
    if (!form.amount || Number(form.amount) <= 0) { toast.error('Informe o valor'); return; }
    if (form.method !== 'pix' && !form.due_date) { toast.error('Informe o vencimento'); return; }
    if (form.due_date) {
      const due = normalizeDate(form.due_date);
      if (!due) { toast.error('Data de vencimento inválida'); return; }
      if (BOLETO_METHODS.includes(form.method) && due < todayISO()) {
        toast.error('O vencimento do boleto não pode ser no passado'); return;
      }
    }
    if (BOLETO_METHODS.includes(form.method) && Number(form.amount) < BOLETO_MIN_AMOUNT) {
      toast.error(`Boleto exige valor mínimo de R$ ${BOLETO_MIN_AMOUNT},00`); return;
    }
    if (form.method === 'credit_card' && (!form.card_number || !form.card_holder)) { toast.error('Informe os dados do cartão'); return; }
    if (!form.establishment_id) {
      toast.error('Sua empresa ainda não está liberada para receber cobranças', {
        description: 'Conclua a homologação ou fale com o administrador.',
      });
      return;
    }
    if (PAYER_REQUIRED_METHODS.includes(form.method)) {
      const errors = validatePayer(form);
      if (errors.length) { toast.error(errors[0], { description: errors.slice(1).join(' ') || undefined }); return; }
      if (receiverDocument && sameDocument(form.payer_document, receiverDocument)) {
        toast.error('O pagador não pode ter o mesmo CPF/CNPJ da sua empresa', {
          description: 'Escolha outro pagador para esta cobrança.',
        });
        return;
      }
    }

    setSaving(true);

    const recurrenceCount = form.is_recurring ? Math.max(1, Number(form.recurrence_count || 1)) : 1;
    const baseDue = form.due_date ? parseLocalDate(form.due_date) : null;
    const created: any[] = [];

    for (let i = 0; i < recurrenceCount; i++) {
      let due: string | null = form.due_date || null;
      if (baseDue && i > 0) {
        const d = new Date(baseDue);
        if (form.recurrence_interval === 'weekly') d.setDate(d.getDate() + 7 * i);
        else if (form.recurrence_interval === 'yearly') d.setFullYear(d.getFullYear() + i);
        else d.setMonth(d.getMonth() + i);
        due = d.toISOString().slice(0, 10);
      }
      const { data, error } = await (supabase as any).from('necta_sales').insert({
        company_id: companyId, created_by: user?.id,
        establishment_id: form.establishment_id || null,
        method: form.method, amount: Number(form.amount),
        installments: Number(form.installments || 1),
        description: form.description || null,
        payer_name: form.payer_name || null, payer_document: form.payer_document || null,
        payer_email: form.payer_email || null, payer_phone: form.payer_phone || null,
        payer_address_street: form.payer_address_street || null,
        payer_address_number: form.payer_address_number || null,
        payer_address_complement: form.payer_address_complement || null,
        payer_address_neighborhood: form.payer_address_neighborhood || null,
        payer_address_city: form.payer_address_city || null,
        payer_address_state: form.payer_address_state || null,
        payer_address_postal_code: form.payer_address_postal_code || null,
        due_date: due, account_id: form.account_id || null,
        is_recurring: form.is_recurring, recurrence_interval: form.is_recurring ? form.recurrence_interval : null,
        recurrence_count: form.is_recurring ? recurrenceCount : null,
        recurrence_index: form.is_recurring ? i + 1 : null,
        parent_sale_id: created[0]?.id ?? null,
        status: 'pending',
      }).select('*').maybeSingle();
      if (error) { setSaving(false); toast.error(error.message); return; }
      created.push(data);
    }

    setSaving(false);
    setOpen(false);
    await onCreated?.(created);
    toast.success(recurrenceCount > 1 ? `${recurrenceCount} cobranças criadas` : 'Cobrança criada');
    const card = form.method === 'credit_card'
      ? { holderName: form.card_holder, number: form.card_number, expirationMonth: form.card_month, expirationYear: form.card_year, cvv: form.card_cvv }
      : undefined;
    const linkMethod = form.method === 'link' ? form.link_payment_method : undefined;
    setForm({ ...emptyForm });
    await load();
    // Emite a primeira imediatamente; as demais recorrências ficam para emissão sob demanda
    if (created[0]) issue(created[0].id, card, linkMethod);

  };

  const syncOne = async (id: string) => {
    setBusyId(id);
    const { data, error } = await supabase.functions.invoke('necta-sale', { body: { action: 'sync', sale_id: id } });
    setBusyId(null);
    const err = error?.message ?? (data as any)?.error;
    if (err) { toast.error(err); return; }
    const list = await load();
    const updated = list.find((s: any) => s.id === id);
    if (updated) { setDetail(d => (d && d.id === id ? updated : d)); toast.success(`Situação: ${STATUS_LABEL[updated.status] ?? updated.status}`); }
  };

  const voidSale = async (id: string) => {
    setBusyId(id);
    const { data, error } = await supabase.functions.invoke('necta-sale', { body: { action: 'void', sale_id: id } });
    setBusyId(null);
    const err = error?.message ?? (data as any)?.error;
    if (err) { toast.error(err); return; }
    toast.success('Cobrança cancelada/estornada');
    setDetail(null);
    load();
  };

  const copy = (value?: string | null, label = 'Código') => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    toast.success(`${label} copiado`);
  };

  const markReviewed = async (id: string) => {
    setBusyId(id);
    const { error } = await (supabase as any).from('necta_sales')
      .update({ reviewed_at: new Date().toISOString(), reviewed_by: user?.id ?? null })
      .eq('id', id);
    setBusyId(null);
    if (error) { toast.error(error.message); return; }
    toast.success('Marcada como revisada');
    setDetail(null);
    load();
  };

  const needsReview = (r: any) => r.needs_review && !r.reviewed_at;

  const paymentInfoFor = (sale: any): string | null => {
    if (sale.method === 'link') return sale.payment_url ?? null;
    if (sale.method === 'bank_slip' || sale.method === 'pix_cappta') return sale.pix_copy_paste ?? sale.boleto_digitable_line ?? null;
    return sale.pix_copy_paste ?? null;
  };

  /**
   * O PDF do boleto e o link de pagamento expiram na Necta, então a URL guardada
   * costuma dar 404. Buscamos o endereço atual no momento do clique.
   */
  const openDocument = async (sale: any) => {
    setOpeningDoc(true);
    const tab = window.open('', '_blank');
    const { data, error } = await supabase.functions.invoke('necta-sale', {
      body: { action: 'open_document', sale_id: sale.id },
    });
    setOpeningDoc(false);
    const url = (data as any)?.url as string | undefined;
    const err = error?.message ?? (data as any)?.error;
    if (!url) {
      tab?.close();
      const fallback = sale.boleto_url || sale.payment_url;
      if (fallback) { window.open(fallback, '_blank', 'noopener'); return; }
      toast.error(err || 'Não foi possível abrir o documento desta cobrança');
      return;
    }
    if (tab) tab.location.href = url;
    else window.open(url, '_blank', 'noopener');
    load();
  };



  const sendWhatsapp = async (sale: any) => {
    if (!sale.payer_phone) { toast.error('Cadastre o telefone do pagador para enviar por WhatsApp'); return; }
    const paymentInfo = paymentInfoFor(sale);
    if (!paymentInfo) {
      await logWhatsappAttempt({
        companyId: companyId ?? null,
        kind: 'charge',
        recipientName: sale.payer_name ?? null,
        recipientPhone: String(sale.payer_phone),
        description: sale.description || 'Cobrança',
        amount: Number(sale.amount || 0),
        method: sale.method ?? null,
        success: false,
        errorMessage: 'Ainda não há código/link para enviar',
      });
      toast.error('Ainda não há código/link para enviar');
      return;
    }
    setSendingWhatsapp(true);
    const { data, error } = await supabase.functions.invoke('send-necta-charge-whatsapp', {
      body: {
        phone: sale.payer_phone, companyName, description: sale.description || 'Cobrança',
        amount: sale.amount, method: sale.method === 'pix_cappta' ? 'pix_cappta' : sale.method, paymentInfo,
        companyId, payerName: sale.payer_name ?? null,
      },
    });
    setSendingWhatsapp(false);
    const err = error?.message ?? (data as any)?.error;
    if (err) {
      if (error) {
        // A função não respondeu: registra a tentativa aqui para não ficar fora do relatório
        await logWhatsappAttempt({
          companyId: companyId ?? null,
          kind: 'charge',
          recipientName: sale.payer_name ?? null,
          recipientPhone: String(sale.payer_phone),
          description: sale.description || 'Cobrança',
          amount: Number(sale.amount || 0),
          method: sale.method ?? null,
          success: false,
          errorMessage: error.message,
        });
      }
      toast.error(`Falha ao enviar: ${err}`, { description: (data as any)?.hint, duration: 12000 });
      return;
    }
    toast.success('Enviado por WhatsApp');
  };

  const filtered = rows.filter(r =>
    tab === 'open' ? OPEN_STATUSES.includes(r.status)
    : tab === 'paid' ? r.status === 'paid'
    : tab === 'recurring' ? r.is_recurring
    : tab === 'review' ? needsReview(r)
    : true);

  const totals = {
    open: rows.filter(r => OPEN_STATUSES.includes(r.status)).reduce((s, r) => s + Number(r.amount || 0), 0),
    paid: rows.filter(r => r.status === 'paid').reduce((s, r) => s + Number(r.amount || 0), 0),
    review: rows.filter(needsReview).length,
  };

  const newChargeDialog = (
    <>
      {/* Nova cobrança */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova cobrança</DialogTitle>
            <DialogDescription>
              A cobrança é emitida sempre em nome da sua empresa
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {!receiver && (
              <p className="text-xs text-destructive rounded-md border border-destructive/40 bg-destructive/5 p-3">
                Sua empresa ainda não está liberada para receber cobranças. Conclua a homologação ou fale com o administrador.
              </p>
            )}
            {receiver && !credentialsReady && (
              <p className="text-xs text-destructive rounded-md border border-destructive/40 bg-destructive/5 p-3">
                Aguardando a liberação da chave de cobrança da sua empresa pelo administrador.
              </p>
            )}

            <div><Label>Método</Label>
              <Select value={form.method} onValueChange={(v) => setForm(f => ({ ...f, method: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pix">PIX</SelectItem>
                  <SelectItem value="bank_slip">Boleto</SelectItem>
                  <SelectItem value="pix_cappta">Bolepix (boleto + PIX)</SelectItem>
                  <SelectItem value="credit_card">Cartão de crédito</SelectItem>
                  <SelectItem value="link">Link de pagamento</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.method === 'link' && (
              <div><Label>Forma de pagamento do link</Label>
                <Select value={form.link_payment_method} onValueChange={(v) => setForm(f => ({ ...f, link_payment_method: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="bankslip">Boleto</SelectItem>
                    <SelectItem value="credit_card">Cartão de crédito</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Valor (R$)</Label><Input type="number" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
                {BOLETO_METHODS.includes(form.method) && (
                  <p className="text-xs text-muted-foreground mt-1">Mínimo de R$ {BOLETO_MIN_AMOUNT},00 para boleto.</p>
                )}
              </div>
              <div><Label>Vencimento{form.method !== 'pix' ? ' *' : ''}</Label><Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
            </div>
            <div><Label>Descrição</Label><Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>

            {payers.length > 0 && (
              <div><Label>Usar pagador cadastrado</Label>
                <Select value="" onValueChange={applyPayer}>
                  <SelectTrigger><SelectValue placeholder="Selecione para preencher automaticamente..." /></SelectTrigger>
                  <SelectContent>
                    {payers.map(p => (
                      <SelectItem key={p.key} value={p.key}>{p.name} · {p.origin}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div><Label>Nome do pagador{PAYER_REQUIRED_METHODS.includes(form.method) ? ' *' : ''}</Label><Input value={form.payer_name} onChange={e => setForm(f => ({ ...f, payer_name: e.target.value }))} /></div>
              <div><Label>Documento (CPF/CNPJ){PAYER_REQUIRED_METHODS.includes(form.method) ? ' *' : ''}</Label><Input inputMode="numeric" value={form.payer_document} onChange={e => setForm(f => ({ ...f, payer_document: maskDocument(e.target.value) }))} /></div>
              <div><Label>E-mail{PAYER_REQUIRED_METHODS.includes(form.method) ? ' *' : ''}</Label><Input type="email" value={form.payer_email} onChange={e => setForm(f => ({ ...f, payer_email: e.target.value }))} /></div>
              <div><Label>Telefone{PAYER_REQUIRED_METHODS.includes(form.method) ? ' *' : ''}</Label><Input inputMode="tel" value={form.payer_phone} onChange={e => setForm(f => ({ ...f, payer_phone: maskPhone(e.target.value) }))} /></div>
            </div>

            <div className="border rounded-md p-3 space-y-3">
              <Label className="text-xs text-muted-foreground">
                Endereço do pagador{PAYER_REQUIRED_METHODS.includes(form.method) ? ' * (exigido pelo gateway)' : ' (opcional)'}
              </Label>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>CEP</Label>
                  <Input
                    inputMode="numeric"
                    value={form.payer_address_postal_code}
                    onChange={e => {
                      const v = maskCep(e.target.value);
                      setForm(f => ({ ...f, payer_address_postal_code: v }));
                      if (digitsOnly(v).length === 8) lookupCep(v);
                    }}
                    onBlur={e => lookupCep(e.target.value)}
                  />
                  {cepLoading && <p className="text-xs text-muted-foreground mt-1">Buscando endereço...</p>}
                </div>
                <div className="col-span-2"><Label>Rua</Label><Input value={form.payer_address_street} onChange={e => setForm(f => ({ ...f, payer_address_street: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div><Label>Número</Label><Input value={form.payer_address_number} onChange={e => setForm(f => ({ ...f, payer_address_number: e.target.value }))} /></div>
                <div><Label>Complemento</Label><Input value={form.payer_address_complement} onChange={e => setForm(f => ({ ...f, payer_address_complement: e.target.value }))} /></div>
                <div><Label>Bairro</Label><Input value={form.payer_address_neighborhood} onChange={e => setForm(f => ({ ...f, payer_address_neighborhood: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2"><Label>Cidade</Label><Input value={form.payer_address_city} onChange={e => setForm(f => ({ ...f, payer_address_city: e.target.value }))} /></div>
                <div><Label>UF</Label><Input maxLength={2} value={form.payer_address_state} onChange={e => setForm(f => ({ ...f, payer_address_state: e.target.value.toUpperCase() }))} /></div>
              </div>
            </div>


            {form.method === 'credit_card' && (
              <div className="grid grid-cols-2 gap-3 border rounded-md p-3">
                <div className="col-span-2"><Label>Nome impresso no cartão</Label><Input value={form.card_holder} onChange={e => setForm(f => ({ ...f, card_holder: e.target.value }))} /></div>
                <div className="col-span-2"><Label>Número do cartão</Label><Input value={form.card_number} onChange={e => setForm(f => ({ ...f, card_number: e.target.value }))} /></div>
                <div><Label>Mês</Label><Input placeholder="12" value={form.card_month} onChange={e => setForm(f => ({ ...f, card_month: e.target.value }))} /></div>
                <div><Label>Ano</Label><Input placeholder="2030" value={form.card_year} onChange={e => setForm(f => ({ ...f, card_year: e.target.value }))} /></div>
                <div><Label>CVV</Label><Input value={form.card_cvv} onChange={e => setForm(f => ({ ...f, card_cvv: e.target.value }))} /></div>
                <div><Label>Parcelas</Label><Input type="number" min={1} value={form.installments} onChange={e => setForm(f => ({ ...f, installments: e.target.value }))} /></div>
              </div>
            )}

            <div className="flex items-center justify-between border rounded-md p-3">

              <div>
                <Label>Cobrança recorrente</Label>
                <p className="text-xs text-muted-foreground">Gera uma cobrança por período a partir do vencimento</p>
              </div>
              <Switch checked={form.is_recurring} onCheckedChange={(v) => setForm(f => ({ ...f, is_recurring: v }))} />
            </div>
            {form.is_recurring && (
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Periodicidade</Label>
                  <Select value={form.recurrence_interval} onValueChange={(v) => setForm(f => ({ ...f, recurrence_interval: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Semanal</SelectItem>
                      <SelectItem value="monthly">Mensal</SelectItem>
                      <SelectItem value="yearly">Anual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Quantidade</Label><Input type="number" min={1} value={form.recurrence_count} onChange={e => setForm(f => ({ ...f, recurrence_count: e.target.value }))} /></div>
              </div>
            )}

          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={submit} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Criar e emitir'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
  if (dialogOnly) return newChargeDialog;

  return (
    <PaymentsListShell
      title="Vendas/Recebimentos"
      description="Consulte suas vendas e recebimentos (PIX, boleto, bolepix, cartão e link). Para emitir uma nova cobrança, use Contas a Pagar/Receber."
      onRefresh={load}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList>
            <TabsTrigger value="open">Em aberto</TabsTrigger>
            <TabsTrigger value="paid">Pagas</TabsTrigger>
            <TabsTrigger value="recurring">Recorrentes</TabsTrigger>
            <TabsTrigger value="review">Revisão{totals.review > 0 ? ` (${totals.review})` : ''}</TabsTrigger>
            <TabsTrigger value="all">Todas</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Em aberto: <strong>{brl(totals.open)}</strong> · Pagas: <strong>{brl(totals.paid)}</strong></span>
          <Button variant="outline" size="sm" onClick={() => syncOpen()} disabled={syncingAll}>
            {syncingAll ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Atualizar status
          </Button>
        </div>
      </div>

      <Card><CardContent className="p-0 overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Criada</TableHead><TableHead>Método</TableHead><TableHead>Pagador</TableHead>
            <TableHead>Vencimento</TableHead><TableHead className="text-right">Valor</TableHead>
            <TableHead>Status</TableHead><TableHead>Recorrência</TableHead><TableHead className="text-right">Ações</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {filtered.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Nenhuma cobrança</TableCell></TableRow>}
            {filtered.map(c => (
              <TableRow key={c.id} className="cursor-pointer" onClick={() => setDetail(c)}>
                <TableCell>{new Date(c.created_at).toLocaleDateString('pt-BR')}</TableCell>
                <TableCell><Badge variant="outline">{METHOD_LABEL[c.method] ?? c.method}</Badge></TableCell>
                <TableCell>{c.payer_name ?? '—'}</TableCell>
                <TableCell>{c.due_date ? parseLocalDate(c.due_date).toLocaleDateString('pt-BR') : '—'}</TableCell>
                <TableCell className="text-right">{brl(Number(c.amount || 0))}</TableCell>
                <TableCell>
                  <Badge variant={statusVariant(c.status)}>{STATUS_LABEL[c.status] ?? c.status}</Badge>
                  {needsReview(c) && <Badge variant="destructive" className="ml-1">Revisar</Badge>}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {c.is_recurring ? `${c.recurrence_index ?? 1}/${c.recurrence_count ?? 1}` : '—'}
                </TableCell>
                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                  {!c.necta_sale_id && !c.necta_payment_link_id && c.status !== 'canceled' ? (
                    <Button size="sm" variant="outline" disabled={busyId === c.id} onClick={() => issue(c.id)}>
                      {busyId === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Receipt className="h-4 w-4 mr-1" />Emitir</>}
                    </Button>
                  ) : (
                    <Button size="sm" variant="ghost" disabled={busyId === c.id} onClick={() => syncOne(c.id)}>
                      {busyId === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent></Card>

      {/* Detalhe */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cobrança {detail ? brl(Number(detail.amount || 0)) : ''}</DialogTitle>
            <DialogDescription>
              {detail?.payer_name ?? 'Pagador não informado'} · {detail ? (METHOD_LABEL[detail.method] ?? detail.method) : ''}
              {detail?.due_date ? ` · venc. ${parseLocalDate(detail.due_date).toLocaleDateString('pt-BR')}` : ''}
            </DialogDescription>
          </DialogHeader>
          {detail && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={statusVariant(detail.status)}>{STATUS_LABEL[detail.status] ?? detail.status}</Badge>
                {needsReview(detail) && <Badge variant="destructive">Precisa de revisão</Badge>}
                {detail.provider_status && <span className="text-xs text-muted-foreground">operadora: {detail.provider_status}</span>}
              </div>
              {needsReview(detail) && (
                <div className="border border-destructive/40 bg-destructive/5 rounded-md p-3 text-xs space-y-1">
                  <p className="font-medium text-destructive">Pendente de revisão manual</p>
                  <p className="text-muted-foreground">{detail.review_reason ?? 'Situação inesperada detectada nesta cobrança.'}</p>
                  <p className="text-muted-foreground">Nenhuma baixa em Contas a Receber foi revertida automaticamente — confirme se é um estorno legítimo, erro de input ou possível fraude antes de agir.</p>
                </div>
              )}
              {detail.reviewed_at && <p className="text-xs text-muted-foreground">Revisada em {new Date(detail.reviewed_at).toLocaleString('pt-BR')}</p>}
              {detail.paid_at && <p className="text-muted-foreground">Paga em {new Date(detail.paid_at).toLocaleString('pt-BR')}</p>}
              {detail.transaction_id && <p className="text-xs text-muted-foreground">Lançamento financeiro gerado automaticamente.</p>}
              {detail.payable_receivable_id && <p className="text-xs text-muted-foreground">Vinculada a um recebível em Contas a Pagar/Receber.</p>}
              {detail.sync_error && <p className="text-destructive text-xs break-words">Erro: {detail.sync_error}</p>}

              {detail.boleto_digitable_line && (
                <div><Label>Linha digitável</Label>
                  <div className="flex gap-2"><Input readOnly value={detail.boleto_digitable_line} />
                    <Button size="icon" variant="outline" onClick={() => copy(detail.boleto_digitable_line, 'Linha digitável')}><Copy className="h-4 w-4" /></Button></div>
                </div>
              )}
              {detail.pix_copy_paste && (
                <div className="space-y-2">
                  <Label>PIX copia e cola</Label>
                  <div className="flex gap-2"><Input readOnly value={detail.pix_copy_paste} />
                    <Button size="icon" variant="outline" onClick={() => copy(detail.pix_copy_paste, 'PIX')}><Copy className="h-4 w-4" /></Button></div>
                  <div className="flex flex-col items-center gap-2 rounded-md border bg-white p-4">
                    <QRCodeSVG value={detail.pix_copy_paste} size={180} />
                    <span className="text-xs text-muted-foreground">Aponte a câmera do banco para pagar</span>
                  </div>
                </div>
              )}
              {(detail.necta_sale_id || detail.necta_payment_link_id) && (
                <Button variant="outline" size="sm" onClick={() => openDocument(detail)} disabled={openingDoc}>
                  {openingDoc ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileText className="h-4 w-4 mr-2" />}
                  Abrir boleto / link
                </Button>
              )}
              {detail.last_sync_at && <p className="text-xs text-muted-foreground">Última verificação: {new Date(detail.last_sync_at).toLocaleString('pt-BR')}</p>}
            </div>
          )}
          <DialogFooter className="flex-wrap gap-2">
            {detail && needsReview(detail) && (
              <Button variant="secondary" onClick={() => markReviewed(detail.id)} disabled={busyId === detail.id}>
                {busyId === detail.id ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}Marcar como revisado
              </Button>
            )}
            {detail && !detail.necta_sale_id && !detail.necta_payment_link_id && detail.status !== 'canceled' && (
              <Button onClick={() => issue(detail.id)} disabled={busyId === detail.id}><Receipt className="h-4 w-4 mr-2" />Emitir</Button>
            )}
            {detail && (detail.necta_sale_id || detail.necta_payment_link_id) && (
              <Button variant="outline" onClick={() => syncOne(detail.id)} disabled={busyId === detail.id}><RefreshCw className="h-4 w-4 mr-2" />Consultar status</Button>
            )}
            {detail && paymentInfoFor(detail) && (
              <Button variant="outline" onClick={() => sendWhatsapp(detail)} disabled={sendingWhatsapp}>
                {sendingWhatsapp ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <MessageCircle className="h-4 w-4 mr-2" />}Enviar por WhatsApp
              </Button>
            )}
            {detail && [...OPEN_STATUSES, 'paid'].includes(detail.status) && (
              <Button variant="destructive" onClick={() => voidSale(detail.id)} disabled={busyId === detail.id}>
                <Ban className="h-4 w-4 mr-2" />{detail.status === 'paid' ? 'Estornar' : 'Cancelar'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {newChargeDialog}
    </PaymentsListShell>
  );
}
