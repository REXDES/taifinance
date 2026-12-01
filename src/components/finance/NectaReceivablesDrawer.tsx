import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { NectaAgenda, NectaFinanceSale, futureAgendaPeriod, nectaDate, nectaMoney } from '@/lib/nectaFinance';
import { NectaSaleBreakdown } from './NectaSaleBreakdown';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, RefreshCw, Search, ChevronDown, ChevronUp } from 'lucide-react';

interface AgendaResponse { agenda: NectaAgenda | null; sales: NectaFinanceSale[]; warnings: string[] }

export function NectaReceivablesDrawer({ companyId, open, onClose }: { companyId: string; open: boolean; onClose: () => void }) {
  const { user, loading: authLoading } = useAuth();
  const [period, setPeriod] = useState(futureAgendaPeriod);
  const [draft, setDraft] = useState(period);
  const [search, setSearch] = useState('');
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [saleId, setSaleId] = useState<string | null>(null);
  const [dateError, setDateError] = useState('');
  const query = useQuery<AgendaResponse>({
    queryKey: ['necta-receivables-agenda', companyId, period.from, period.to],
    enabled: open && !!companyId && !!user && !authLoading,
    staleTime: 60_000, retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('necta-api', { body: {
        action: 'receivables_agenda', company_id: companyId, start_date: period.from, end_date: period.to, force_refresh: true,
      } });
      if (error || data?.error) throw new Error(data?.error || 'Não foi possível consultar a agenda na Pagando.net.');
      return data;
    },
  });
  const selectedSale = query.data?.sales.find(sale => sale.id === saleId);
  const sales = (query.data?.sales ?? []).filter(sale => `${sale.buyer_name} ${sale.id} ${sale.external_id}`.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR')));
  const agenda = query.data?.agenda;
  const applyPeriod = () => {
    const span = new Date(`${draft.to}T00:00:00`).getTime() - new Date(`${draft.from}T00:00:00`).getTime();
    if (!draft.from || !draft.to || draft.from < futureAgendaPeriod().from || !Number.isFinite(span) || span < 0 || span > 2 * 366 * 86400000) {
      setDateError('Selecione um período futuro de até dois anos.'); return;
    }
    setDateError(''); setPeriod(draft); setExpandedMonth(null);
  };
  return <Sheet open={open} onOpenChange={value => { if (!value) onClose(); }}>
    <SheetContent className="w-full sm:max-w-4xl overflow-y-auto">
      <SheetHeader><SheetTitle>Recebíveis de cartão</SheetTitle><SheetDescription>Agenda antecipável da Pagando.net · {nectaDate(period.from)} a {nectaDate(period.to)}</SheetDescription></SheetHeader>
      <div className="space-y-5 py-5">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-end gap-3">
          <div className="min-w-0 sm:min-w-40 sm:flex-1"><Label htmlFor="agenda-from">Data inicial</Label><Input id="agenda-from" type="date" value={draft.from} min={futureAgendaPeriod().from} onChange={e => setDraft({ ...draft, from: e.target.value })} /></div>
          <div className="min-w-0 sm:min-w-40 sm:flex-1"><Label htmlFor="agenda-to">Data final</Label><Input id="agenda-to" type="date" value={draft.to} onChange={e => setDraft({ ...draft, to: e.target.value })} /></div>
          <Button variant="outline" onClick={applyPeriod} disabled={query.isFetching}><Search className="h-4 w-4 mr-2" />Consultar</Button>
          <Button variant="outline" size="icon" aria-label="Atualizar agenda" title="Atualizar agenda" onClick={() => query.refetch()} disabled={query.isFetching}><RefreshCw className="h-4 w-4" /></Button>
        </div>
        {dateError && <p role="alert" className="text-sm text-destructive">{dateError}</p>}
        {query.isFetching ? <div role="status" className="flex justify-center items-center gap-2 py-10 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Consultando agenda e romaneios...</div>
          : query.error ? <div role="alert" className="space-y-3 text-destructive"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Tentar novamente</Button></div>
          : query.data && <>
            {query.data.warnings.map(warning => <p key={warning} className="text-sm text-warning border-l-2 border-warning pl-3">{warning}</p>)}
            {agenda && <>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y py-4">
                <div><dt className="text-sm text-muted-foreground">Agenda elegível no período</dt><dd className="text-xl font-bold">{nectaMoney(agenda.gross_cents)}</dd></div>
                <div><dt className="text-sm text-muted-foreground">Taxa simulada de antecipação</dt><dd className="text-xl font-bold text-warning">{nectaMoney(agenda.fee_cents)}</dd></div>
                <div><dt className="text-sm text-muted-foreground">Líquido se antecipar</dt><dd className="text-xl font-bold text-primary">{nectaMoney(agenda.net_cents)}</dd></div>
              </dl>
              <p className="text-sm text-muted-foreground">Consulta sem antecipação efetivada. As taxas são da simulação, não do repasse normal; valores elegíveis não representam toda a carteira nem dinheiro já disponível em conta.</p>
            </>}
            <Tabs defaultValue="months">
              <TabsList><TabsTrigger value="months">Por mês</TabsTrigger><TabsTrigger value="sales">Por venda</TabsTrigger></TabsList>
              <TabsContent value="months" className="space-y-4">
                {!agenda ? <p className="text-sm text-muted-foreground py-6">Agenda indisponível na Pagando.net.</p> : !agenda.months.length ? <p className="text-sm text-muted-foreground py-6">Nenhum recebível elegível no período.</p> : <>
                  <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Mês</TableHead><TableHead className="text-right">Agenda elegível</TableHead><TableHead className="text-right">Taxa antecipação</TableHead><TableHead className="text-right">Líquido se antecipar</TableHead><TableHead><span className="sr-only">Detalhes</span></TableHead></TableRow></TableHeader>
                    <TableBody>{agenda.months.map(month => <TableRow key={month.month}>
                      <TableCell className="whitespace-nowrap">{new Date(`${month.month}-01T00:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">{nectaMoney(month.gross_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(month.fee_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(month.net_cents)}</TableCell>
                      <TableCell><Button variant="ghost" size="icon" aria-label={`Detalhar ${month.month}`} title="Detalhar datas" onClick={() => setExpandedMonth(expandedMonth === month.month ? null : month.month)}>{expandedMonth === month.month ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</Button></TableCell>
                    </TableRow>)}</TableBody></Table></div>
                  {expandedMonth && <section className="border-t pt-3 space-y-2"><h3 className="font-semibold">Datas de recebimento · {expandedMonth}</h3><div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Pagamento previsto</TableHead><TableHead className="text-right">Agenda</TableHead><TableHead className="text-right">Débitos / contratos</TableHead><TableHead className="text-right">Líquido se antecipar</TableHead></TableRow></TableHeader>
                    <TableBody>{agenda.days.filter(day => day.date.startsWith(expandedMonth)).map(day => <TableRow key={day.date}><TableCell className="whitespace-nowrap">{nectaDate(day.date)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(day.gross_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(day.debit_cents)} / {nectaMoney(day.contract_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(day.net_cents)}</TableCell></TableRow>)}</TableBody>
                  </Table></div></section>}
                </>}
              </TabsContent>
              <TabsContent value="sales" className="space-y-4">
                <p className="text-sm text-warning">A agenda por data não identifica a venda nem a parcela de origem. O saldo por venda aparece somente quando informado pela Pagando.net.</p>
                <Label htmlFor="agenda-search">Cliente ou referência da venda</Label><Input id="agenda-search" value={search} onChange={e => setSearch(e.target.value)} />
                <p className="text-xs text-muted-foreground">Vendas de cartão de todo o histórico consultado; o período acima filtra a agenda.</p>
                {!sales.length ? <p className="text-sm text-muted-foreground py-6">Nenhuma venda de cartão encontrada.</p> : <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Cliente / venda</TableHead><TableHead>Parcelas</TableHead><TableHead className="text-right">Líquido da venda</TableHead><TableHead className="text-right">Liquidado em romaneios</TableHead><TableHead className="text-right">Ainda a receber</TableHead><TableHead><span className="sr-only">Detalhar</span></TableHead></TableRow></TableHeader>
                  <TableBody>{sales.map(sale => <TableRow key={sale.id}><TableCell><p className="font-medium min-w-36">{sale.buyer_name}</p><p className="text-xs text-muted-foreground">{nectaDate(sale.date)} · {sale.id.slice(0, 8)}</p></TableCell><TableCell><Badge variant="outline">{sale.installments}x</Badge></TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(sale.net_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(sale.known_settled_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{nectaMoney(sale.remaining_cents)}</TableCell><TableCell><Button variant="ghost" size="icon" aria-label={`Detalhar venda de ${sale.buyer_name}`} title="Detalhar venda" onClick={() => setSaleId(sale.id)}><Search className="h-4 w-4" /></Button></TableCell></TableRow>)}</TableBody>
                </Table></div>}
                {selectedSale && <NectaSaleBreakdown sale={selectedSale} />}
              </TabsContent>
            </Tabs>
          </>}
      </div>
    </SheetContent>
  </Sheet>;
}