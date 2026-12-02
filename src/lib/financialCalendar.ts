import type { NectaAgendaDay } from './nectaFinance';

export interface NectaSettledStatementItem {
  ref_id: string;
  date: string;
  description: string;
  event_kind?: 'sales_batch' | 'bank_transfer' | 'fee' | 'other';
  event_label?: string | null;
  can_expand_sales?: boolean;
  direction: 'in' | 'out' | 'neutral';
  amount: number;
}

export interface CalendarSettledDay {
  date: string;
  total_cents: number;
  items: NectaSettledStatementItem[];
  batchEntry: NectaSettledStatementItem | null;
}

/** Only future provider dates are available through the read-only agenda. */
export function calendarAgendaPeriod(start: string, end: string, tomorrow: string) {
  const from = start < tomorrow ? tomorrow : start;
  return from > end ? null : { from, to: end };
}

/** Past provider dates up to today come from the live banking statement. */
export function calendarHistoryPeriod(start: string, end: string, today: string) {
  const to = end > today ? today : end;
  return start > to ? null : { from: start, to };
}

export function calendarAgendaDays(days: NectaAgendaDay[], start: string, end: string) {
  return days.filter(day => day.date >= start && day.date <= end
    && (day.gross_cents === null || day.gross_cents !== 0));
}

export function calendarSettledDays(items: NectaSettledStatementItem[], start: string, end: string): CalendarSettledDay[] {
  const byDate = new Map<string, NectaSettledStatementItem[]>();
  for (const item of items) {
    if (item.date < start || item.date > end || item.direction === 'neutral') continue;
    if (item.event_kind !== 'sales_batch' && item.event_kind !== 'bank_transfer') continue;
    const list = byDate.get(item.date) ?? [];
    list.push(item);
    byDate.set(item.date, list);
  }
  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dayItems]) => {
      const batches = dayItems.filter(i => i.event_kind === 'sales_batch' && i.direction === 'in');
      const basis = batches.length > 0 ? batches : dayItems;
      const total_cents = basis.reduce((sum, i) => sum + Math.round(Math.abs(Number(i.amount) || 0) * 100), 0);
      const batchEntry = dayItems.find(i => i.can_expand_sales || (i.event_kind === 'sales_batch' && i.direction === 'in')) ?? null;
      return { date, total_cents, items: dayItems, batchEntry };
    })
    .filter(day => day.total_cents > 0);
}

/** Never substitute the discounted anticipation net for the scheduled amount. */
export function calendarReceivableCents(local: Array<{ amount: number | null; is_amount_pending: boolean }>, agenda: NectaAgendaDay[]) {
  return local.reduce((sum, item) => sum + (item.is_amount_pending ? 0 : Math.round((item.amount ?? 0) * 100)), 0)
    + agenda.reduce((sum, item) => sum + (item.gross_cents ?? 0), 0);
}

export function calendarDayTotals(
  local: Array<{ type: 'payable' | 'receivable'; status: string; amount: number | null; paid_amount?: number | null; is_amount_pending: boolean }>,
  agenda: NectaAgendaDay[],
  settled: CalendarSettledDay[],
) {
  let plannedPayableCents = 0;
  let plannedReceivableCents = agenda.reduce((sum, item) => sum + (item.gross_cents ?? 0), 0);
  let realizedPayableCents = 0;
  let realizedReceivableCents = settled.reduce((sum, item) => sum + item.total_cents, 0);

  for (const item of local) {
    if (item.status === 'paid') {
      const value = item.paid_amount ?? (item.is_amount_pending ? 0 : (item.amount ?? 0));
      const cents = Math.round(Number(value || 0) * 100);
      if (item.type === 'payable') realizedPayableCents += cents;
      else realizedReceivableCents += cents;
    } else if (!item.is_amount_pending) {
      const cents = Math.round(Number(item.amount ?? 0) * 100);
      if (item.type === 'payable') plannedPayableCents += cents;
      else plannedReceivableCents += cents;
    }
  }
  return { plannedPayableCents, plannedReceivableCents, realizedPayableCents, realizedReceivableCents };
}