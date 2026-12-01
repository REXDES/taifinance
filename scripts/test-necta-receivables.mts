import assert from 'node:assert/strict';
import { amountCents, belongsToSeller, compositionCheck, matchD30Installments, normalizeFinanceSale, normalizeOrder, summarizeAgenda } from '../supabase/functions/_shared/nectaReceivables.ts';

assert.equal(amountCents(null), null);
assert.equal(amountCents(''), null);
assert.equal(belongsToSeller({ seller: { id: 'other' } }, 'daniel'), false);
assert.equal(belongsToSeller({ seller: { id: 'daniel' } }, 'daniel'), true);
const order = normalizeOrder({ id: 'o1', saleId: 's1', installmentNumber: 2, grossAmount: 5000000, liquidAmount: 4969083, status: 'paid' }, 'm1', '2026-11-30');
assert.equal(order.installment_number, 2);
assert.equal(order.net_cents, 4969083);
assert.equal(normalizeOrder({ saleId: 's1' }, 'm1', '2026-11-30').installment_number, null);
assert.equal(compositionCheck([order], 4969083, true).verified, true);
assert.equal(compositionCheck([order], 4969083, false).verified, false);
assert.equal(compositionCheck([order], 4969084, true).difference_cents, 1);
const sale = normalizeFinanceSale({ id: 's1', installments: 10, status: 'paid', liquidAmount: 10000000 }, [order]);
assert.equal(sale.known_settled_cents, 4969083);
assert.equal(sale.remaining_cents, null, 'A paid sale and a partial history must not imply the remaining balance.');
assert.equal(normalizeFinanceSale({ id: 's1', liquidAmount: 100, royaltyAmount: 2 }, []).net_cents, 98);
const agenda = summarizeAgenda([{ datePayment: '2026-12-04', grossAmountCents: 718099, feeAmountCents: 2082, netAmountCents: 716017 }, { datePayment: '2026-12-09', grossAmountCents: 994291, feeAmountCents: 7689, netAmountCents: 986602 }]);
assert.equal(agenda.months[0].gross_cents, 1712390);
assert.equal(agenda.months[0].net_cents, 1702619);
assert.equal(agenda.months[0].fee_cents, 9771);

const danielSales = [
  { id: 'fred', seller: { id: 'daniel' }, buyer: { name: 'Frederico Ferrario' }, saleDate: '2026-10-30', paymentMethod: 'credit_card', status: 'paid', installments: 2, totalAmount: 2091284, liquidAmount: 2025409 },
  { id: 'antonio', seller: { id: 'daniel' }, buyer: { name: 'Antonio Torres' }, saleDate: '2026-10-31', paymentMethod: 'credit_card', status: 'paid', installments: 4, totalAmount: 16340236, liquidAmount: 15825519 },
  { id: 'silvana', seller: { id: 'daniel' }, buyer: { name: 'Silvana Galbetti' }, saleDate: '2026-10-14', paymentMethod: 'credit_card', status: 'paid', installments: 3, totalAmount: 2800000, liquidAmount: 2711800 },
  { id: 'paulo', seller: { id: 'daniel' }, buyer: { name: 'Paulo Sérgio' }, saleDate: '2026-10-28', paymentMethod: 'credit_card', status: 'paid', installments: 3, totalAmount: 1600000, liquidAmount: 1549600 },
  { id: 'sergio', seller: { id: 'daniel' }, buyer: { name: 'Sergio Pacheco' }, saleDate: '2026-10-28', paymentMethod: 'credit_card', status: 'paid', installments: 2, totalAmount: 1277584, liquidAmount: 1237340 },
];

const repasse49k = matchD30Installments(danielSales, 'daniel', '2026-11-30', 4969083);
assert.ok(repasse49k, 'Should match R$ 49.690,83 on 2026-11-30');
assert.deepEqual(repasse49k.orders.map(o => `${o.sale_id}:${o.installment_number}`).sort(), ['antonio:1', 'fred:1']);
assert.equal(Math.abs(repasse49k.difference_cents), 2);

const repasse9k = matchD30Installments(danielSales, 'daniel', '2026-11-13', 903933);
assert.ok(repasse9k, 'Should match R$ 9.039,33 on 2026-11-13');
assert.deepEqual(repasse9k.orders.map(o => `${o.sale_id}:${o.installment_number}`), ['silvana:1']);
assert.equal(repasse9k.difference_cents, 0);

const repasse11k = matchD30Installments(danielSales, 'daniel', '2026-11-27', 1135203);
assert.ok(repasse11k, 'Should match R$ 11.352,03 on 2026-11-27');
assert.deepEqual(repasse11k.orders.map(o => `${o.sale_id}:${o.installment_number}`).sort(), ['paulo:1', 'sergio:1']);
assert.equal(repasse11k.difference_cents, 0);

assert.equal(matchD30Installments(danielSales, 'daniel', '2026-11-30', 9999999), null, 'Unmatched amount must return null');
console.log('Necta: company isolation, exact cents, proven composition and unknown installment/balance checks passed.');