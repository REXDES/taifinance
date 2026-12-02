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
import { calendarAgendaDays, calendarAgendaPeriod, calendarReceivableCents } from '@/lib/financialCalendar';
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
  const period = calendarAgendaPeriod(startDate, endDate, futureAgendaPeriod().from);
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
  const agendaDays = calendarAgendaDays(agenda.data?.agenda?.days ?? [], startDate, endDate);
  const selectedProviderDay = agendaDays.find(day => day.date === selectedDay);

  const { payablesReceivables, loading } = usePayablesReceivables(companyId, {
    startDate,
    endDate,
    status: ['pending']
  });

  const days = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const getRecordsForDay = (day: Date) => {
    return payablesReceivables.filter(record => 
      isSameDay(parseLocalDate(record.due_date), day)
    );
  };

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
          {(link.isFetching || agenda.isFetching) && <span role="status" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Consultando...</span>}
          {link.data && period && <Button variant="ghost" size="icon" aria-label="Atualizar agenda Pagando.net" title="Atualizar agenda Pagando.net" disabled={agenda.isFetching} onClick={() => agenda.refetch()}><RefreshCw className="h-4 w-4" /></Button>}
        </div>
        {(link.error || agenda.error) && <p role="alert" className="text-sm text-destructive">Agenda indisponível. <Button variant="link" onClick={() => link.error ? link.refetch() : agenda.refetch()}>Tentar novamente</Button></p>}
        {link.data && !period && <p className="text-sm text-muted-foreground">A Pagando.net disponibiliza nesta consulta somente a agenda futura, a partir de amanhã.</p>}
        {link.data && period && agenda.data?.agenda && <p className="text-sm text-muted-foreground">Recebíveis elegíveis no período: {nectaMoney(agendaDays.reduce((sum, day) => sum + (day.gross_cents ?? 0), 0))} · sem desconto de antecipação.</p>}
        {agenda.data?.warnings?.map(warning => <p key={warning} className="text-sm text-warning">{warning}</p>)}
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
            const records = getRecordsForDay(day);
            const payables = records.filter(r => r.type === 'payable');
            const receivables = records.filter(r => r.type === 'receivable');
            const providerDays = agendaDays.filter(item => item.date === format(day, 'yyyy-MM-dd'));
            const totalPayable = payables.reduce((sum, r) => sum + (r.is_amount_pending ? 0 : Number(r.amount)), 0);
            const totalReceivable = calendarReceivableCents(receivables, providerDays) / 100;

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
                        record.type === 'payable' 
                          ? 'bg-destructive/10 text-destructive'
                          : 'bg-success/10 text-success'
                      )}
                      title={`${record.description} - ${formatCurrency(Number(record.amount))}`}
                    >
                      {record.description}
                    </div>
                  ))}
                  {providerDays.map(item => <div key={item.date} className="text-xs p-1 rounded bg-primary/10 text-primary" title={`Agenda elegível Pagando.net — ${nectaMoney(item.gross_cents)}`}>Pagando.net<br />{nectaMoney(item.gross_cents)}</div>)}
                  {records.length > 3 && (
                    <div className="text-xs text-muted-foreground">
                      +{records.length - 3} mais
                    </div>
                  )}
                  {(records.length > 0 || providerDays.length > 0) && (
                    <div className="mt-1 pt-1 border-t border-border/50 space-y-0.5">
                      {totalPayable > 0 && (
                        <div className="text-xs text-destructive font-medium">
                          -{formatCurrency(totalPayable)}
                        </div>
                      )}
                      {totalReceivable > 0 && (
                        <div className="text-xs text-success font-medium">
                          +{formatCurrency(totalReceivable)}
                        </div>
                      )}
                    </div>
                  )}
                  {(records.length > 0 || providerDays.length > 0) && <Button variant="link" className="h-auto p-0 text-xs" onClick={() => setSelectedDay(format(day, 'yyyy-MM-dd'))}>Ver agenda</Button>}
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
        {paymentsEnabled && <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-primary/20" /><span className="text-sm text-muted-foreground">Pagando.net · agenda elegível</span></div>}
      </div>
      <NectaBatchSalesDrawer companyId={companyId} entry={null} onClose={() => setSelectedDay(null)} agenda={selectedProviderDay ? { day: selectedProviderDay, sales: agenda.data?.sales ?? [], warnings: agenda.data?.warnings ?? [] } : null}>
        {payablesReceivables.some(item => item.due_date === selectedDay) && <section className="border-t pt-4 space-y-3"><h3 className="font-semibold">Demais contas do dia</h3>{payablesReceivables.filter(item => item.due_date === selectedDay).map(item => <div key={item.id} className="flex gap-3 justify-between"><div className="min-w-0"><p className="break-words">{item.description}</p><p className="text-xs text-muted-foreground">{item.type === 'payable' ? 'A pagar' : 'A receber'} · {item.source === 'necta' ? 'Cobrança Pagando.net' : 'TAI Finance'}</p></div><span className={cn('shrink-0', item.type === 'payable' ? 'text-destructive' : 'text-success')}>{item.is_amount_pending ? 'A definir' : formatCurrency(Number(item.amount))}</span></div>)}</section>}
      </NectaBatchSalesDrawer>
      <Dialog open={!!selectedDay && !selectedProviderDay} onOpenChange={open => { if (!open) setSelectedDay(null); }}>
        <DialogContent className="overflow-y-auto max-h-[85vh]">
          <DialogHeader><DialogTitle>Agenda · {selectedDay ? format(parseLocalDate(selectedDay), 'dd/MM/yyyy') : ''}</DialogTitle></DialogHeader>
          <div className="divide-y">
            {payablesReceivables.filter(item => item.due_date === selectedDay).map(item => <div key={item.id} className="py-3 flex gap-3 justify-between"><div className="min-w-0"><p className="break-words">{item.description}</p><p className="text-xs text-muted-foreground">{item.type === 'payable' ? 'A pagar' : 'A receber'} · {item.source === 'necta' ? 'Cobrança Pagando.net' : 'TAI Finance'}</p></div><span className={cn('shrink-0', item.type === 'payable' ? 'text-destructive' : 'text-success')}>{item.is_amount_pending ? 'A definir' : formatCurrency(Number(item.amount))}</span></div>)}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
