import { FinancierAdminCard } from '@/components/credit/anticipation/FinancierAdminCard';
import { PaymentsBrandName, paymentsBrandName } from '@/contexts/ModuleBrandingContext';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Loader2, QrCode, MessageSquare, Building2, Wrench, ArrowLeft, ChevronRight, KeyRound, CheckCircle2, Trash2 } from 'lucide-react';
import { NectaRegistrationPage } from '@/components/payments/NectaRegistrationPage';
import { normalizePixKey, validatePixKey, type PixKeyType } from '@/lib/pixUtils';

interface CompanySettingsContentProps {
  companyId: string | null;
  showPicker?: boolean; // se true, força exibir lista de empresas para escolher (modo admin)
  showModulesTab?: boolean; // só admin/supervisor pode ver/alterar módulos
  onSaved?: () => void;
  variant?: 'dialog' | 'page';
  onCancel?: () => void; // apenas usado no variante dialog
}

const NOTIFY_DAYS_OPTIONS = [
  { value: 0, label: 'No dia do vencimento' },
  { value: 1, label: '1 dia antes' },
  { value: 2, label: '2 dias antes' },
  { value: 3, label: '3 dias antes' },
  { value: 5, label: '5 dias antes' },
  { value: 7, label: '7 dias antes' },
];

const UF_OPTIONS = [
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA',
  'PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'
];

export function CompanySettingsContent({
  companyId,
  showPicker = false,
  showModulesTab = false,
  onSaved,
  variant = 'dialog',
  onCancel,
}: CompanySettingsContentProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [companiesList, setCompaniesList] = useState<Array<{ id: string; name: string; fantasy_name: string | null; cnpj: string | null; color: string }>>([]);
  const [pickedId, setPickedId] = useState<string | null>(null);

  // companyId resolvido: o que vem da prop OU o escolhido na lista
  const effectiveCompanyId = companyId ?? pickedId;
  const showList = showPicker && !pickedId;

  // Dados cadastrais
  const [companyName, setCompanyName] = useState('');
  const [fantasyName, setFantasyName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');

  // PIX
  const [pixKey, setPixKey] = useState('');
  const [pixKeyType, setPixKeyType] = useState('');
  const [pixHolderName, setPixHolderName] = useState('');
  const [pixCity, setPixCity] = useState('');

  // WhatsApp
  const [whatsappNotifyEnabled, setWhatsappNotifyEnabled] = useState(false);
  const [whatsappNotifyDaysBefore, setWhatsappNotifyDaysBefore] = useState<number[]>([0]);
  const [whatsappNotifyTime, setWhatsappNotifyTime] = useState('08:00');

  // Módulos
  const [financeModuleEnabled, setFinanceModuleEnabled] = useState(true);
  const [machinesModuleEnabled, setMachinesModuleEnabled] = useState(false);
  const [creditModuleEnabled, setCreditModuleEnabled] = useState(false);
  const [anticipationModuleEnabled, setAnticipationModuleEnabled] = useState(false);
  const [bankDigitalModuleEnabled, setBankDigitalModuleEnabled] = useState(false);
  const [paymentsModuleEnabled, setPaymentsModuleEnabled] = useState(false);
  const [nectaCredentialsAt, setNectaCredentialsAt] = useState<string | null>(null);
  const [nectaClientSecret, setNectaClientSecret] = useState('');
  const [nectaSecretKey, setNectaSecretKey] = useState('');
  const [removingCredentials, setRemovingCredentials] = useState(false);

  // Reset picked when picker mode is re-entered
  useEffect(() => {
    if (showPicker) {
      setPickedId(null);
    }
  }, [showPicker]);

  // Load companies list for picker
  useEffect(() => {
    if (!showList) return;
    (async () => {
      const { data } = await supabase
        .from('companies')
        .select('id, name, fantasy_name, cnpj, color')
        .order('name');
      setCompaniesList((data as any) || []);
    })();
  }, [showList]);

  useEffect(() => {
    if (effectiveCompanyId) {
      loadSettings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompanyId]);

  const loadSettings = async () => {
    if (!effectiveCompanyId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('id', effectiveCompanyId)
        .single();

      if (error) throw error;

      if (data) {
        const d = data as any;
        setCompanyName(d.name || '');
        setFantasyName(d.fantasy_name || '');
        setCnpj(d.cnpj || '');
        setCompanyEmail(d.email || '');
        setCompanyPhone(d.phone || '');
        setAddress(d.address || '');
        setCity(d.city || '');
        setState(d.state || '');
        setZipCode(d.zip_code || '');
        setPixKey(d.pix_key || '');
        setPixKeyType(d.pix_key_type || '');
        setPixHolderName(d.pix_holder_name || '');
        setPixCity(d.pix_city || '');
        setWhatsappNotifyEnabled(d.whatsapp_notify_enabled || false);
        setWhatsappNotifyDaysBefore(d.whatsapp_notify_days_before || [0]);
        setWhatsappNotifyTime(d.whatsapp_notify_time || '08:00');
        setMachinesModuleEnabled(!!d.machines_module_enabled);
        setFinanceModuleEnabled(d.finance_module_enabled !== false);
        setCreditModuleEnabled(!!d.credit_module_enabled);
        setAnticipationModuleEnabled(!!d.anticipation_module_enabled);
        setBankDigitalModuleEnabled(!!d.bank_digital_module_enabled);
        setPaymentsModuleEnabled(!!d.payments_module_enabled);
        setNectaCredentialsAt(d.necta_credentials_at || null);
        setNectaClientSecret('');
        setNectaSecretKey('');
      }
    } catch (error) {
      console.error('Error loading company settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!effectiveCompanyId) return;
    const cs = nectaClientSecret.trim();
    const sk = nectaSecretKey.trim();
    if (paymentsModuleEnabled && ((cs && !sk) || (!cs && sk))) {
      toast.error('Informe tanto a Client Secret quanto a Secret Key, ou deixe ambos em branco.');
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase
        .from('companies')
        .update({
          whatsapp_notify_enabled: whatsappNotifyEnabled,
          whatsapp_notify_days_before: whatsappNotifyDaysBefore,
          whatsapp_notify_time: whatsappNotifyTime,
          ...(showModulesTab ? { finance_module_enabled: financeModuleEnabled } : {}),
          machines_module_enabled: machinesModuleEnabled,
          credit_module_enabled: creditModuleEnabled,
          anticipation_module_enabled: anticipationModuleEnabled,
          bank_digital_module_enabled: bankDigitalModuleEnabled,
          payments_module_enabled: paymentsModuleEnabled,
        } as any)
        .eq('id', effectiveCompanyId);


      if (error) throw error;

      // Cria a conta espelho "Conta Pagando.net" automaticamente quando o módulo está ligado (idempotente).
      if (paymentsModuleEnabled) {
        const { error: mirrorError } = await (supabase as any)
          .rpc('ensure_necta_mirror_account', { _company_id: effectiveCompanyId });
        if (mirrorError) {
          console.error('Error provisioning Necta mirror account:', mirrorError);
          toast.warning(`Configurações salvas, mas a Conta ${paymentsBrandName()} não pôde ser criada agora.`);
        }

        if (cs && sk) {
          const { data: credData, error: credError } = await supabase.functions.invoke('necta-api', {
            body: {
              action: 'set_company_credentials',
              company_id: effectiveCompanyId,
              client_secret: cs,
              secret_key: sk,
            },
          });
          if (credError || credData?.error) {
            const msg = credData?.error || credError?.message || 'Não foi possível validar as chaves de API.';
            toast.error(msg);
            return;
          }
          setNectaCredentialsAt(new Date().toISOString());
          setNectaClientSecret('');
          setNectaSecretKey('');
        }
      }

      toast.success('Configurações salvas com sucesso!');
      onSaved?.();
      onCancel?.();
    } catch (error) {
      console.error('Error saving company settings:', error);
      toast.error('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveCredentials = async () => {
    if (!effectiveCompanyId) return;
    setRemovingCredentials(true);
    try {
      const { data, error } = await supabase.functions.invoke('necta-api', {
        body: { action: 'clear_company_credentials', company_id: effectiveCompanyId },
      });
      if (error || data?.error) {
        toast.error(data?.error || error?.message || 'Erro ao remover chaves de API');
        return;
      }
      setNectaCredentialsAt(null);
      setNectaClientSecret('');
      setNectaSecretKey('');
      toast.success('Chaves de API removidas.');
    } finally {
      setRemovingCredentials(false);
    }
  };

  const toggleDay = (day: number) => {
    setWhatsappNotifyDaysBefore(prev =>
      prev.includes(day)
        ? prev.filter(d => d !== day)
        : [...prev, day].sort((a, b) => a - b)
    );
  };

  const selectedFromList = companiesList.find(c => c.id === pickedId);
  const isPage = variant === 'page';

  const headerTitle = showList
    ? 'Selecionar Empresa'
    : selectedFromList
      ? `Configurações — ${selectedFromList.name}`
      : 'Gerenciar Empresa';
  const headerDescription = showList
    ? 'Escolha uma empresa para configurar.'
    : 'Configure o perfil, notificações e módulos da empresa.';

  const header = (
    <div className="flex items-center gap-3 flex-shrink-0">
      {showPicker && pickedId && (
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setPickedId(null)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
      )}
      <div className="min-w-0">
        <h2 className={`font-semibold leading-tight tracking-tight ${isPage ? 'text-2xl' : 'text-lg'}`}>
          {headerTitle}
        </h2>
        <p className="text-sm text-muted-foreground truncate">{headerDescription}</p>
      </div>
    </div>
  );

  const body = showList ? (
    <div className={isPage ? 'space-y-2' : 'flex-1 overflow-y-auto -mx-6 px-6 py-2 space-y-2'}>
      {companiesList.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">Nenhuma empresa cadastrada.</p>
      ) : (
        companiesList.map((c) => (
          <button
            key={c.id}
            onClick={() => setPickedId(c.id)}
            className="w-full flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-accent transition-colors text-left"
          >
            <div
              className="w-9 h-9 rounded flex items-center justify-center text-sm font-bold text-primary-foreground flex-shrink-0"
              style={{ backgroundColor: c.color?.startsWith('#') ? c.color : `hsl(${c.color})` }}
            >
              {c.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-foreground truncate">{c.name}</div>
              {(c.fantasy_name || c.cnpj) && (
                <div className="text-xs text-muted-foreground truncate">
                  {c.fantasy_name}{c.fantasy_name && c.cnpj ? ' • ' : ''}{c.cnpj}
                </div>
              )}
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          </button>
        ))
      )}
    </div>
  ) : loading ? (
    <div className="flex items-center justify-center py-8">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  ) : (
    <Tabs defaultValue="cadastro" className={isPage ? 'space-y-4' : 'flex-1 overflow-hidden flex flex-col'}>
      <TabsList className={`grid w-full ${showModulesTab ? 'grid-cols-3' : 'grid-cols-2'} flex-shrink-0`}>
        <TabsTrigger value="cadastro" className="flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" />
          Cadastro
        </TabsTrigger>
        <TabsTrigger value="whatsapp" className="flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5" />
          WhatsApp
        </TabsTrigger>
        {showModulesTab && (
          <TabsTrigger value="modulos" className="flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5" />
            Módulos
          </TabsTrigger>
        )}
      </TabsList>

      <div className={isPage ? 'space-y-4' : 'flex-1 overflow-y-auto mt-4'} style={isPage ? undefined : { maxHeight: '55vh' }}>
        <TabsContent value="cadastro" className="mt-0 space-y-4">
          <NectaRegistrationPage companyId={effectiveCompanyId!} embedded paymentsEnabled={paymentsModuleEnabled} onSaved={onSaved} />
        </TabsContent>

        <TabsContent value="whatsapp" className="mt-0 space-y-4">
          <p className="text-sm text-muted-foreground">
            Configure lembretes automáticos por WhatsApp para contas a pagar e receber.
          </p>

          <div className="flex items-center justify-between">
            <Label htmlFor="notify-enabled">Ativar notificações</Label>
            <Switch
              id="notify-enabled"
              checked={whatsappNotifyEnabled}
              onCheckedChange={setWhatsappNotifyEnabled}
            />
          </div>

          {whatsappNotifyEnabled && (
            <>
              <div className="space-y-3">
                <Label>Quando notificar</Label>
                <div className="space-y-2">
                  {NOTIFY_DAYS_OPTIONS.map((option) => (
                    <div key={option.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`day-${option.value}`}
                        checked={whatsappNotifyDaysBefore.includes(option.value)}
                        onCheckedChange={() => toggleDay(option.value)}
                      />
                      <label
                        htmlFor={`day-${option.value}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        {option.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Horário de envio</Label>
                <Input
                  type="time"
                  value={whatsappNotifyTime}
                  onChange={(e) => setWhatsappNotifyTime(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  As mensagens serão enviadas próximo a este horário (horário de Brasília).
                </p>
              </div>
            </>
          )}
        </TabsContent>

        {showModulesTab && (
          <TabsContent value="modulos" className="mt-0 space-y-4">
            <div className="border-b border-border py-4">
              <div className="flex items-start justify-between gap-4">
                <Label htmlFor="finance-module" className="text-base">Gestão Financeira (inclui Lance Rápido)</Label>
                <Switch id="finance-module" checked={financeModuleEnabled} onCheckedChange={setFinanceModuleEnabled} />
              </div>
            </div>
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <Label className="text-base flex items-center gap-2">
                    <Wrench className="w-4 h-4" />
                    Máquinas & Locação
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Habilita o módulo de gestão de máquinas, equipamentos, ferramentas, manutenções, operadores, mecânicos e locações.
                    Quando ativo, surge uma nova seção no menu lateral. Compras e manutenções geram contas a pagar; locações geram contas a receber (à vista ou parceladas).
                  </p>
                </div>
                <Switch
                  checked={machinesModuleEnabled}
                  onCheckedChange={setMachinesModuleEnabled}
                />
              </div>
            </div>
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <Label className="text-base flex items-center gap-2">
                    <Wrench className="w-4 h-4" />
                    Gestão de Crédito
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Habilita o módulo de venda a prazo: consulta de crédito (RedeBE), motor de decisão, biometria por IA, contrato digital e geração de parcelas em contas a receber.
                  </p>
                </div>
                <Switch checked={creditModuleEnabled} onCheckedChange={setCreditModuleEnabled} />
              </div>
            </div>
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <Label className="text-base flex items-center gap-2">
                    <Wrench className="w-4 h-4" />
                    Antecipação de Recebíveis
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Libera o menu Antecipação (dentro de Gestão de Crédito) para esta empresa ceder títulos ou atuar como financiador.
                  </p>
                </div>
                <Switch checked={anticipationModuleEnabled} onCheckedChange={setAnticipationModuleEnabled} />
              </div>
            </div>
            {effectiveCompanyId && <FinancierAdminCard companyId={effectiveCompanyId} moduleEnabled={anticipationModuleEnabled} />}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <Label className="text-base flex items-center gap-2">
                    <Wrench className="w-4 h-4" />
                    Banco Digital
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Habilita o módulo de Banco Digital (BaaS Unida): conexões bancárias, contas digitais e operações via API. Quando ativo, surge o item "Banco Digital" no menu lateral desta empresa.
                  </p>
                </div>
                <Switch checked={bankDigitalModuleEnabled} onCheckedChange={setBankDigitalModuleEnabled} />
              </div>
            </div>
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <Label className="text-base flex items-center gap-2">
                    <Wrench className="w-4 h-4" />
                    <PaymentsBrandName />
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Habilita meios de pagamento via <PaymentsBrandName /> (cobranças, vendas e extrato) e ativa automaticamente a Conta <PaymentsBrandName /> espelhada na gestão financeira. Ao desligar, menus e conta são ocultados sem apagar dados.
                  </p>
                </div>
                <Switch checked={paymentsModuleEnabled} onCheckedChange={setPaymentsModuleEnabled} />
              </div>
              {paymentsModuleEnabled && (
                <div className="pt-3 border-t border-border space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-sm font-medium flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      Chaves de API (opcional)
                    </Label>
                    {nectaCredentialsAt && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Validada em {new Date(nectaCredentialsAt).toLocaleDateString('pt-BR')}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                          onClick={handleRemoveCredentials}
                          disabled={removingCredentials || saving}
                        >
                          {removingCredentials ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5 mr-1" />}
                          Remover
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="necta-client-secret" className="text-xs text-muted-foreground">
                        Client Secret (API Key)
                      </Label>
                      <Input
                        id="necta-client-secret"
                        type="password"
                        autoComplete="off"
                        placeholder={nectaCredentialsAt ? '•••••••• (digite para substituir)' : 'Cole o Client Secret'}
                        value={nectaClientSecret}
                        onChange={(e) => setNectaClientSecret(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="necta-secret-key" className="text-xs text-muted-foreground">
                        Secret Key
                      </Label>
                      <Input
                        id="necta-secret-key"
                        type="password"
                        autoComplete="off"
                        placeholder={nectaCredentialsAt ? '•••••••• (digite para substituir)' : 'Cole a Secret Key'}
                        value={nectaSecretKey}
                        onChange={(e) => setNectaSecretKey(e.target.value)}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Opcional: se não preencher, o sistema usa o vínculo automático da empresa. As chaves são validadas ao salvar e nunca voltam a ser exibidas.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>
        )}
      </div>
    </Tabs>
  );

  const footer = (
    <div className={isPage ? 'flex justify-end gap-2 pt-2' : 'flex-shrink-0 mt-4'}>
      <Button variant="outline" onClick={onCancel}>
        {showList ? 'Fechar' : 'Cancelar'}
      </Button>
      {!showList && (
        <Button onClick={handleSave} disabled={saving || loading}>
          {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Salvar
        </Button>
      )}
    </div>
  );

  if (isPage) {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6">
        {header}
        {body}
        {footer}
      </div>
    );
  }

  return (
    <>
      {header}
      {body}
      {footer}
    </>
  );
}

interface CompanySettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string | null;
  showPicker?: boolean; // se true, força exibir lista de empresas para escolher (modo admin)
  showModulesTab?: boolean; // só admin/supervisor pode ver/alterar módulos
  onSaved?: () => void;
}

export function CompanySettingsDialog({ open, onOpenChange, companyId, showPicker = false, showModulesTab = false, onSaved }: CompanySettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Título apenas para acessibilidade; o conteúdo renderiza o cabeçalho visível. */}
        <DialogTitle className="sr-only">Gerenciar Empresa</DialogTitle>
        <CompanySettingsContent
          key={open ? 'open' : 'closed'}
          companyId={companyId}
          showPicker={showPicker}
          showModulesTab={showModulesTab}
          onSaved={onSaved}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
