import { useState, useMemo } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { NectaAgenda, NectaFinanceSale, futureAgendaPeriod, nectaMoney } from '@/lib/nectaFinance';
import { NectaBatchSalesDrawer } from './NectaBatchSalesDrawer';
import {
  CalendarSettledDay,
  NectaSettledStatementItem,
  calendarAgendaDays,
  calendarAgendaPeriod,
  calendarDayTotals,
  calendarHistoryPeriod,
  calendarSettledDays,
} from '@/lib/financialCalendar';
import type { StatementEntry } from '@/hooks/useAccountStatement';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePayablesReceivables } from '@/hooks/usePayablesReceivables';
import { cn } from '@/lib/utils';
import { parseLocalDate } from '@/lib/dateUtils';

interface PayablesReceivablesCalendarPageProps {
  companyId: string;
  paymentsEnabled?: boolean;
}

export function PayablesReceivablesCalendarPage({ companyId, paymentsEnabled = false }: PayablesReceivablesCalendarPageProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const { user, loading: authLoading } = useAuth();

  const startDate = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
  const endDate = format(endOfMonth(currentMonth), 'yyyy-MM-dd');
  const today = format(new Date(), 'yyyy-MM-dd');
  const period = calendarAgendaPeriod(startDate, endDate, futureAgendaPeriod().from);
  const historyPeriod = calendarHistoryPeriod(startDate, endDate, today);
  const link = useQuery({
    queryKey: ['calendar-provider-link', companyId],
    enabled: paymentsEnabled && !!user && !authLoading,
    queryFn: async () => {
      const { data, error } = await supabase.from('companies').select('necta_seller_id').eq('id', companyId).single();
      if (error) throw error;
      return !!data.necta_seller_id;
    },
  });
  const agenda = useQuery<{ agenda: NectaAgenda | null; sales: NectaFinanceSale[]; warnings: string[] }>({
    queryKey: ['necta-calendar-agenda', companyId, period?.from, period?.to],
    enabled: !!period && link.data === true && !!user && !authLoading,
    staleTime: 60_000,
    retry: false,
    queryFn: async () => {
      if (!period) throw new Error('Período sem agenda futura.');
      const { data, error } = await supabase.functions.invoke('necta-api', { body: {
        action: 'receivables_agenda', company_id: companyId, start_date: period.from, end_date: period.to,
      } });
      if (error || data?.error) throw new Error(data?.error || 'Não foi possível consultar a agenda da Pagando.net.');
      return data;
    },
  });
  const history = useQuery<{ items: NectaSettledStatementItem[]; warning?: string | null }>({
    queryKey: ['necta-calendar-history', companyId, historyPeriod?.from, historyPeriod?.to],
    enabled: !!historyPeriod && link.data === true && !!user && !authLoading,
    staleTime: 60_000,
    retry: false,
    queryFn: async () => {
      if (!historyPeriod) throw new Error('Período sem histórico.');
      const { data, error } = await supabase.functions.invoke('necta-api', { body: {
        action: 'banking_statement', company_id: companyId, start_date: historyPeriod.from, end_date: historyPeriod.to,
      } });
      if (error || data?.error) throw new Error(data?.error || 'Não foi possível consultar o histórico da Pagando.net.');
      return data;
    },
  });
  const agendaDays = calendarAgendaDays(agenda.data?.agenda?.days ?? [], startDate, endDate);
  const settledDays = useMemo(() => calendarSettledDays(history.data?.items ?? [], startDate, endDate), [history.data?.items, startDate, endDate]);
  const selectedProviderDay = agendaDays.find(day => day.date === selectedDay);
  const selectedSettledDay = settledDays.find(day => day.date === selectedDay);
  const selectedBatchEntry: StatementEntry | null = !selectedProviderDay && selectedSettledDay?.batchEntry ? {
    id: selectedSettledDay.batchEntry.ref_id,
    date: selectedSettledDay.batchEntry.date,
    description: selectedSettledDay.batchEntry.description,
    amount: Math.abs(Number(selectedSettledDay.batchEntry.amount) || 0),
    type: 'income',
    balance: 0,
  } : null;

  const { payablesReceivables, loading } = usePayablesReceivables(companyId, {
    startDate,
    endDate,
    status: ['pending', 'paid']
  });

  const days = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const getRecordsForDay = (day: Date) => {
    return payablesReceivables.filter(record => {
      const refDate = record.status === 'paid' && record.paid_date ? record.paid_date : record.due_date;
      return isSameDay(parseLocalDate(refDate), day);
    });
  };
  const getRecordsForIsoDate = (isoDate: string | null) => {
    if (!isoDate) return [];
    return payablesReceivables.filter(record => (record.status === 'paid' && record.paid_date ? record.paid_date : record.due_date) === isoDate);
  };
  const selectedLocalRecords = getRecordsForIsoDate(selectedDay);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  // Get the day of week for the first day (0 = Sunday)
  const firstDayOfWeek = startOfMonth(currentMonth).getDay();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Calendário Financeiro</h1>
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" aria-label="Mês anterior" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-lg font-medium min-w-[150px] text-center">
            {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
          </span>
          <Button variant="outline" size="icon" aria-label="Próximo mês" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {paymentsEnabled && <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">Agenda Pagando.net</span>
          {(link.isFetching || agenda.isFetching || history.isFetching) && <span role="status" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Consultando...</span>}
          {link.data && (period || historyPeriod) && <Button variant="ghost" size="icon" aria-label="Atualizar agenda Pagando.net" title="Atualizar agenda Pagando.net" disabled={agenda.isFetching || history.isFetching} onClick={() => { if (period) agenda.refetch(); if (historyPeriod) history.refetch(); }}><RefreshCw className="h-4 w-4" /></Button>}
        </div>
        {(link.error || agenda.error || history.error) && <p role="alert" className="text-sm text-destructive">Dados da Pagando.net indisponíveis. <Button variant="link" onClick={() => { if (link.error) link.refetch(); if (agenda.error) agenda.refetch(); if (history.error) history.refetch(); }}>Tentar novamente</Button></p>}
        {link.data && historyPeriod && settledDays.length > 0 && <p className="text-sm text-muted-foreground">Liquidado no período: {nectaMoney(settledDays.reduce((sum, day) => sum + day.total_cents, 0))}.</p>}
        {link.data && period && agenda.data?.agenda && <p className="text-sm text-muted-foreground">Recebíveis elegíveis no período: {nectaMoney(agendaDays.reduce((sum, day) => sum + (day.gross_cents ?? 0), 0))} · sem desconto de antecipação.</p>}
        {agenda.data?.warnings?.map(warning => <p key={warning} className="text-sm text-warning">{warning}</p>)}
        {history.data?.warning && <p className="text-sm text-warning">{history.data.warning}</p>}
        {link.data && period && agenda.data && !agenda.data.agenda && <p className="text-sm text-warning">A Pagando.net não informou a agenda para este período.</p>}
      </div>}

      <Card className="p-2 sm:p-4 overflow-x-auto">
        <div className="min-w-[760px]">
        {/* Week days header */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map(day => (
            <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty cells for days before the first day of month */}
          {Array.from({ length: firstDayOfWeek }).map((_, index) => (
            <div key={`empty-${index}`} className="min-h-[120px] bg-muted/30 rounded-lg" />
          ))}

          {/* Days of the month */}
          {days.map(day => {
            const dayIso = format(day, 'yyyy-MM-dd');
            const records = getRecordsForDay(day);
            const providerDays = agendaDays.filter(item => item.date === dayIso);
            const daySettled = settledDays.filter(item => item.date === dayIso);
            const totals = calendarDayTotals(records, providerDays, daySettled);
            const hasPlanned = totals.plannedPayableCents > 0 || totals.plannedReceivableCents > 0;
            const hasRealized = totals.realizedPayableCents > 0 || totals.realizedReceivableCents > 0;
            const hasAny = records.length > 0 || providerDays.length > 0 || daySettled.length > 0;

            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "min-h-[120px] border rounded-lg p-2 hover:bg-muted/50 transition-colors",
                  isSameDay(day, new Date()) && "border-primary bg-primary/5"
                )}
              >
                <div className="text-sm font-medium mb-2">
                  {format(day, 'd')}
                </div>
                <div className="space-y-1">
                  {records.slice(0, 3).map(record => (
                    <div
                      key={record.id}
                      className={cn(
                        "text-xs p-1 rounded truncate",
                        record.status === 'paid'
                          ? 'bg-muted text-muted-foreground'
                          : record.type === 'payable'
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-success/10 text-success'
                      )}
                      title={`${record.description} (${record.status === 'paid' ? 'Realizado' : 'Previsto'}) - ${formatCurrency(Number(record.paid_amount ?? record.amount ?? 0))}`}
                    >
                      {record.status === 'paid' ? `✓ ${record.description}` : record.description}
                    </div>
                  ))}
                  {daySettled.map(item => <div key={`settled-${item.date}`} className="text-xs p-1 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" title={`Pagando.net · Liquidado — ${nectaMoney(item.total_cents)}`}>Pagando.net · Liquidado<br />{nectaMoney(item.total_cents)}</div>)}
                  {providerDays.map(item => <div key={item.date} className="text-xs p-1 rounded bg-primary/10 text-primary" title={`Agenda elegível Pagando.net — ${nectaMoney(item.gross_cents)}`}>Pagando.net<br />{nectaMoney(item.gross_cents)}</div>)}
                  {records.length > 3 && (
                    <div className="text-xs text-muted-foreground">
                      +{records.length - 3} mais
                    </div>
                  )}
                  {(hasPlanned || hasRealized) && (
                    <div className="mt-1 pt-1 border-t border-border/50 space-y-0.5">
                      {hasRealized && (
                        <div className="space-y-0.5">
                          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Realizado</div>
                          {totals.realizedPayableCents > 0 && <div className="text-xs text-destructive font-medium">-{formatCurrency(totals.realizedPayableCents / 100)}</div>}
                          {totals.realizedReceivableCents > 0 && <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">+{formatCurrency(totals.realizedReceivableCents / 100)}</div>}
                        </div>
                      )}
                      {hasPlanned && (
                        <div className="space-y-0.5">
                          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Previsto</div>
                          {totals.plannedPayableCents > 0 && <div className="text-xs text-destructive font-medium">-{formatCurrency(totals.plannedPayableCents / 100)}</div>}
                          {totals.plannedReceivableCents > 0 && <div className="text-xs text-success font-medium">+{formatCurrency(totals.plannedReceivableCents / 100)}</div>}
                        </div>
                      )}
                    </div>
                  )}
                  {hasAny && <Button variant="link" className="h-auto p-0 text-xs" onClick={() => setSelectedDay(dayIso)}>Ver agenda</Button>}
                </div>
              </div>
            );
          })}
        </div>
        </div>
      </Card>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 justify-center">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-destructive/20" />
          <span className="text-sm text-muted-foreground">A Pagar</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-success/20" />
          <span className="text-sm text-muted-foreground">A Receber</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-muted" />
          <span className="text-sm text-muted-foreground">Realizado</span>
        </div>
        {paymentsEnabled && <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-emerald-500/20" /><span className="text-sm text-muted-foreground">Pagando.net · Liquidado</span></div>}
        {paymentsEnabled && <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-primary/20" /><span className="text-sm text-muted-foreground">Pagando.net · agenda elegível</span></div>}
      </div>
      <NectaBatchSalesDrawer companyId={companyId} entry={selectedBatchEntry} onClose={() => setSelectedDay(null)} agenda={selectedProviderDay ? { day: selectedProviderDay, sales: agenda.data?.sales ?? [], warnings: agenda.data?.warnings ?? [] } : null}>
        {selectedSettledDay && selectedBatchEntry && selectedSettledDay.items.filter(i => i.ref_id !== selectedBatchEntry.id).length > 0 && (
          <section className="border-t pt-4 space-y-2">
            <h3 className="font-semibold">Outras movimentações Pagando.net do dia</h3>
            {selectedSettledDay.items.filter(i => i.ref_id !== selectedBatchEntry.id).map(item => (
              <div key={item.ref_id} className="flex gap-3 justify-between text-sm">
                <div className="min-w-0">
                  <p className="break-words">{item.event_label || item.description}</p>
                  <p className="text-xs text-muted-foreground">{item.event_kind === 'bank_transfer' ? 'Repasse ao domicílio bancário' : 'Liquidado · Pagando.net'}</p>
                </div>
                <span className="shrink-0 font-medium">{formatCurrency(Math.abs(Number(item.amount) || 0))}</span>
              </div>
            ))}
          </section>
        )}
        {selectedLocalRecords.length > 0 && <section className="border-t pt-4 space-y-3"><h3 className="font-semibold">Demais contas do dia</h3>{selectedLocalRecords.map(item => <div key={item.id} className="flex gap-3 justify-between"><div className="min-w-0"><p className="break-words">{item.description}</p><p className="text-xs text-muted-foreground">{item.status === 'paid' ? 'Realizado' : 'Previsto'} · {item.type === 'payable' ? 'A pagar' : 'A receber'} · {item.source === 'necta' ? 'Cobrança Pagando.net' : 'TAI Finance'}</p></div><span className={cn('shrink-0', item.type === 'payable' ? 'text-destructive' : 'text-success')}>{item.is_amount_pending && item.status !== 'paid' ? 'A definir' : formatCurrency(Number(item.paid_amount ?? item.amount ?? 0))}</span></div>)}</section>}
      </NectaBatchSalesDrawer>
      <Dialog open={!!selectedDay && !selectedProviderDay && !selectedBatchEntry} onOpenChange={open => { if (!open) setSelectedDay(null); }}>
        <DialogContent className="overflow-y-auto max-h-[85vh]">
          <DialogHeader><DialogTitle>Agenda · {selectedDay ? format(parseLocalDate(selectedDay), 'dd/MM/yyyy') : ''}</DialogTitle></DialogHeader>
          <div className="divide-y">
            {selectedSettledDay?.items.map(item => (
              <div key={item.ref_id} className="py-3 flex gap-3 justify-between">
                <div className="min-w-0">
                  <p className="break-words">{item.event_label || item.description}</p>
                  <p className="text-xs text-muted-foreground">Realizado · {item.event_kind === 'bank_transfer' ? 'Repasse ao domicílio bancário' : 'Pagando.net'}</p>
                </div>
                <span className="shrink-0 text-emerald-700 dark:text-emerald-400 font-medium">{formatCurrency(Math.abs(Number(item.amount) || 0))}</span>
              </div>
            ))}
            {selectedLocalRecords.map(item => <div key={item.id} className="py-3 flex gap-3 justify-between"><div className="min-w-0"><p className="break-words">{item.description}</p><p className="text-xs text-muted-foreground">{item.status === 'paid' ? 'Realizado' : 'Previsto'} · {item.type === 'payable' ? 'A pagar' : 'A receber'} · {item.source === 'necta' ? 'Cobrança Pagando.net' : 'TAI Finance'}</p></div><span className={cn('shrink-0', item.type === 'payable' ? 'text-destructive' : 'text-success')}>{item.is_amount_pending && item.status !== 'paid' ? 'A definir' : formatCurrency(Number(item.paid_amount ?? item.amount ?? 0))}</span></div>)}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
