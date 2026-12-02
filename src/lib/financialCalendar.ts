import type { NectaAgendaDay } from './nectaFinance';

/** Only future provider dates are available through the read-only agenda. */
export function calendarAgendaPeriod(start: string, end: string, tomorrow: string) {
  const from = start < tomorrow ? tomorrow : start;
  return from > end ? null : { from, to: end };
}

export function calendarAgendaDays(days: NectaAgendaDay[], start: string, end: string) {
  return days.filter(day => day.date >= start && day.date <= end
    && (day.gross_cents === null || day.gross_cents !== 0));
}

/** Never substitute the discounted anticipation net for the scheduled amount. */
export function calendarReceivableCents(local: Array<{ amount: number | null; is_amount_pending: boolean }>, agenda: NectaAgendaDay[]) {
  return local.reduce((sum, item) => sum + (item.is_amount_pending ? 0 : Math.round((item.amount ?? 0) * 100)), 0)
    + agenda.reduce((sum, item) => sum + (item.gross_cents ?? 0), 0);
}