import assert from 'node:assert/strict';
import {
  calendarAgendaPeriod,
  calendarAgendaDays,
  calendarHistoryPeriod,
  calendarSettledDays,
  calendarReceivableCents,
  calendarDayTotals,
} from '../src/lib/financialCalendar.ts';
assert.deepEqual(calendarAgendaPeriod('2026-12-01', '2026-12-31', '2026-12-03'), { from: '2026-12-03', to: '2026-12-31' });
assert.equal(calendarAgendaPeriod('2026-11-01', '2026-11-30', '2026-12-03'), null);
assert.deepEqual(calendarHistoryPeriod('2026-12-01', '2026-12-31', '2026-12-02'), { from: '2026-12-01', to: '2026-12-02' });
assert.deepEqual(calendarHistoryPeriod('2026-11-01', '2026-11-30', '2026-12-02'), { from: '2026-11-01', to: '2026-11-30' });
assert.equal(calendarHistoryPeriod('2027-01-01', '2027-01-31', '2026-12-02'), null);
const day = { date: '2026-12-15', gross_cents: 4969083, debit_cents: null, contract_cents: null, fee_cents: 100000, net_cents: 4869083 };
assert.equal(calendarReceivableCents([{ amount: 100, is_amount_pending: false }], [day]), 4979083, 'Combine TAI with scheduled provider amount, not anticipation net');
assert.equal(calendarReceivableCents([{ amount: 100, is_amount_pending: true }], [day]), 4969083, 'Unknown local amounts do not enter totals');
assert.deepEqual(calendarAgendaDays([day, { ...day, date: '2027-01-01' }], '2026-12-01', '2026-12-31'), [day]);
assert.equal(calendarAgendaDays([{ ...day, gross_cents: null }], '2026-12-01', '2026-12-31')[0].gross_cents, null);
const settled = calendarSettledDays([
  { ref_id: 'b1', date: '2026-11-20', description: 'Lote vendas', event_kind: 'sales_batch', can_expand_sales: true, direction: 'in', amount: 17986.88 },
  { ref_id: 't1', date: '2026-11-20', description: 'Repasse', event_kind: 'bank_transfer', direction: 'out', amount: 17986.88 },
  { ref_id: 'n1', date: '2026-11-20', description: 'Saldo', event_kind: 'other', direction: 'neutral', amount: 500 },
  { ref_id: 't2', date: '2026-11-25', description: 'Repasse', event_kind: 'bank_transfer', direction: 'out', amount: 49690.83 },
], '2026-11-01', '2026-11-30');
assert.equal(settled.length, 2);
assert.equal(settled[0].total_cents, 1798688, 'Prefer sales_batch inflow without double counting same-day bank_transfer');
assert.equal(settled[0].batchEntry?.ref_id, 'b1');
assert.equal(settled[1].total_cents, 4969083);
assert.equal(settled[1].batchEntry, null);
const totals = calendarDayTotals(
  [
    { type: 'payable', status: 'pending', amount: 200, is_amount_pending: false },
    { type: 'receivable', status: 'paid', amount: 150, paid_amount: 145, is_amount_pending: false },
  ],
  [day],
  [settled[0]],
);
assert.equal(totals.plannedPayableCents, 20000);
assert.equal(totals.plannedReceivableCents, 4969083);
assert.equal(totals.realizedPayableCents, 0);
assert.equal(totals.realizedReceivableCents, 14500 + 1798688);
console.log('Calendário: agenda futura, liquidações passadas, previsto/realizado separados: OK');
