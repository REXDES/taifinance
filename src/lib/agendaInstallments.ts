import type { NectaFinanceSale } from './nectaFinance';

export interface AgendaInstallment {
  sale: NectaFinanceSale;
  number: number;
  gross_cents: number | null;
  fee_cents: number | null;
  net_cents: number | null;
  source: 'provider' | 'estimated';
}

// Keep cent remainders in the final installment, never change the sale total.
function portion(total: number | null, count: number, number: number) {
  if (total === null || !Number.isSafeInteger(total) || total < 0) return null;
  const base = Math.floor(total / count);
  return number === count ? total - base * (count - 1) : base;
}

function projectedDate(date: string, number: number) {
  const value = new Date(`${date}T00:00:00`);
  if (!Number.isFinite(value.getTime())) return '';
  value.setDate(value.getDate() + 30 * number);
  while (value.getDay() === 0 || value.getDay() === 6) value.setDate(value.getDate() + 1);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

/** Provider orders take precedence. D+30 rows are projections, never settlement evidence. */
export function agendaInstallmentsForDay(sales: NectaFinanceSale[], date: string): AgendaInstallment[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const result: AgendaInstallment[] = [];
  for (const sale of sales) {
    if (sale.payment_method.toLowerCase() !== 'credit_card' || !Number.isInteger(sale.installments) || sale.installments < 1 || sale.installments > 120) continue;
    for (let number = 1; number <= sale.installments; number++) {
      const orders = sale.orders.filter(order => order.installment_number === number);
      // An existing provider date must never be overridden by an estimated date.
      if (orders.length) {
        const order = orders.find(order => order.date === date && !['cancelled', 'canceled', 'voided', 'refunded'].includes(order.status));
        if (order) result.push({ sale, number, gross_cents: order.gross_cents, fee_cents: order.fee_cents, net_cents: order.net_cents, source: 'provider' });
        continue;
      }
      if (sale.status !== 'paid' || sale.remaining_cents === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(sale.date) || projectedDate(sale.date, number) !== date) continue;
      const gross = portion(sale.gross_cents, sale.installments, number);
      const net = portion(sale.net_cents, sale.installments, number);
      result.push({ sale, number, gross_cents: gross, net_cents: net, fee_cents: gross === null || net === null ? null : gross - net, source: 'estimated' });
    }
  }
  return result;
}