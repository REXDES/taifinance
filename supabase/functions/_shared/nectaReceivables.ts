// Provider amounts are cents. Unknown amounts and installment numbers stay null.
export const amountCents = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number) : null;
};

export const providerList = (value: any): any[] => {
  if (Array.isArray(value)) return value;
  const list = value?.data ?? value?.items ?? value?.orders ?? value?.receivables;
  return Array.isArray(list) ? list : [];
};

export const belongsToSeller = (row: any, sellerId: string): boolean =>
  String(row?.seller?.id ?? row?.sellerId ?? row?.establishment?.id ?? row?.establishmentId ?? '') === sellerId;

export const statusName = (value: any): string =>
  String(typeof value === 'string' ? value : value?.name ?? value?.code ?? '').toLowerCase();

export function normalizeOrder(order: any, merchantId: string, date: string) {
  const sale = order?.sale ?? order?.order ?? {};
  const gross = amountCents(order?.grossAmountCents ?? order?.grossAmount ?? order?.totalAmount);
  const net = amountCents(order?.netAmountCents ?? order?.netAmount ?? order?.liquidAmount);
  const fee = amountCents(order?.feeAmountCents ?? order?.feeAmount);
  const installment = Number(order?.installmentNumber ?? order?.installment?.number);
  return {
    id: String(order?.id ?? ''),
    sale_id: String(order?.saleId ?? order?.orderId ?? sale?.id ?? ''),
    merchant_settlement_id: merchantId,
    date: String(order?.paymentDate ?? order?.settlementDate ?? date).slice(0, 10),
    installment_number: Number.isInteger(installment) && installment > 0 ? installment : null,
    gross_cents: gross,
    fee_cents: fee ?? (gross !== null && net !== null ? gross - net : null),
    net_cents: net,
    status: statusName(order?.status),
  };
}

export function normalizeFinanceSale(sale: any, orders: ReturnType<typeof normalizeOrder>[]) {
  const id = String(sale?.id ?? '');
  const linked = orders.filter(order => order.sale_id === id);
  const known = linked.filter(order => ['paid', 'settled', 'completed', 'succeeded'].includes(order.status) && order.net_cents !== null);
  const liquid = amountCents(sale?.liquidAfterSplits ?? sale?.liquidAmount);
  const royalty = amountCents(sale?.royaltyAmount) ?? 0;
  return {
    id,
    external_id: String(sale?.externalId ?? ''),
    buyer_name: String(sale?.buyer?.name ?? 'Cliente não identificado'),
    date: String(sale?.saleDate ?? sale?.createdAt ?? '').slice(0, 10),
    payment_method: String(sale?.paymentMethod ?? ''),
    card_brand: String(sale?.cardBrand ?? ''),
    installments: Number(sale?.installments) || 1,
    gross_cents: amountCents(sale?.totalAmount),
    net_cents: liquid === null ? null : liquid - royalty,
    status: statusName(sale?.status),
    known_settled_cents: known.length ? known.reduce((sum, order) => sum + (order.net_cents ?? 0), 0) : null,
    // A paid card sale does not prove settlement to the merchant. Never divide
    // the sale total or subtract an incomplete settlement history to invent a balance.
    remaining_cents: amountCents(sale?.remainingReceivableAmountCents ?? sale?.remainingReceivableAmount),
    orders: linked,
  };
}

export function summarizeAgenda(rows: any[]) {
  const days = rows.map(row => ({
    date: String(row?.datePayment ?? '').slice(0, 10),
    gross_cents: amountCents(row?.grossAmountCents),
    debit_cents: amountCents(row?.debitAmountCents),
    contract_cents: amountCents(row?.contractAmountCents),
    fee_cents: amountCents(row?.feeAmountCents),
    net_cents: amountCents(row?.netAmountCents),
  })).filter(row => /^\d{4}-\d{2}-\d{2}$/.test(row.date)).sort((a, b) => a.date.localeCompare(b.date));
  const grouped = new Map<string, typeof days>();
  for (const day of days) {
    const month = day.date.slice(0, 7);
    grouped.set(month, [...(grouped.get(month) ?? []), day]);
  }
  const sum = (list: typeof days, key: 'gross_cents' | 'fee_cents' | 'net_cents') =>
    list.every(row => row[key] !== null) ? list.reduce((total, row) => total + (row[key] ?? 0), 0) : null;
  return {
    days,
    months: Array.from(grouped, ([month, values]) => ({ month, gross_cents: sum(values, 'gross_cents'), fee_cents: sum(values, 'fee_cents'), net_cents: sum(values, 'net_cents') })),
    gross_cents: sum(days, 'gross_cents'), fee_cents: sum(days, 'fee_cents'), net_cents: sum(days, 'net_cents'),
  };
}

export function compositionCheck(orders: ReturnType<typeof normalizeOrder>[], expected: number, directLink: boolean) {
  const total = orders.length && orders.every(order => order.net_cents !== null)
    ? orders.reduce((sum, order) => sum + (order.net_cents ?? 0), 0) : null;
  return { total_cents: total, difference_cents: total === null ? null : expected - total, verified: directLink && total === expected };
}

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function diffDaysIso(a: string, b: string): number {
  const msA = new Date(`${a}T12:00:00Z`).getTime();
  const msB = new Date(`${b}T12:00:00Z`).getTime();
  return Math.round((msA - msB) / 86_400_000);
}

export interface D30Candidate {
  sale: any;
  order: ReturnType<typeof normalizeOrder>;
  dayDelta: number;
}

// Matches credit-card installments maturing around settlementDate (D+30 * k, window -3..+4 days)
// whose net sum matches expectedCents within cent-rounding tolerance.
export function matchD30Installments(sales: any[], sellerId: string, settlementDate: string, expectedCents: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(settlementDate) || expectedCents <= 0) return null;
  const candidates: D30Candidate[] = [];

  for (const sale of sales) {
    if (!belongsToSeller(sale, sellerId)) continue;
    if (statusName(sale?.status) !== 'paid') continue;
    if (String(sale?.paymentMethod ?? '').toLowerCase() !== 'credit_card') continue;
    const saleDate = String(sale?.saleDate ?? sale?.createdAt ?? '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(saleDate) || saleDate >= settlementDate) continue;

    const installments = Math.max(1, Number(sale?.installments) || 1);
    const grossTotal = amountCents(sale?.totalAmount);
    const liquidRaw = amountCents(sale?.liquidAfterSplits ?? sale?.liquidAmount);
    const royalty = amountCents(sale?.royaltyAmount) ?? 0;
    const netTotal = liquidRaw === null ? null : liquidRaw - royalty;
    if (netTotal === null || netTotal <= 0) continue;

    for (let k = 1; k <= installments; k++) {
      const maturity = addDaysIso(saleDate, k * 30);
      const delta = diffDaysIso(settlementDate, maturity);
      if (delta >= -3 && delta <= 4) {
        const netCents = Math.round(netTotal / installments);
        const grossCents = grossTotal !== null ? Math.round(grossTotal / installments) : null;
        const feeCents = grossCents !== null ? grossCents - netCents : null;
        candidates.push({
          sale,
          dayDelta: Math.abs(delta),
          order: {
            id: `d30:${sale.id}:${k}`,
            sale_id: String(sale.id ?? ''),
            merchant_settlement_id: '',
            date: settlementDate,
            installment_number: k,
            gross_cents: grossCents,
            fee_cents: feeCents,
            net_cents: netCents,
            status: 'settled_d30',
          },
        });
        break;
      }
    }
  }

  if (!candidates.length || candidates.length > 24) return null;

  let best: { chosen: D30Candidate[]; diff: number; deltaSum: number } | null = null;
  const maxSubset = Math.min(candidates.length, 10);

  const search = (idx: number, chosen: D30Candidate[], sum: number, deltaSum: number) => {
    if (chosen.length > 0) {
      const diff = Math.abs(expectedCents - sum);
      const tolerance = Math.min(5, chosen.length * 2);
      if (diff <= tolerance) {
        if (!best || diff < best.diff || (diff === best.diff && deltaSum < best.deltaSum)) {
          best = { chosen: [...chosen], diff, deltaSum };
        }
      }
    }
    if (chosen.length >= maxSubset || idx >= candidates.length) return;
    if (sum > expectedCents + 5) return;
    for (let i = idx; i < candidates.length; i++) {
      const c = candidates[i];
      chosen.push(c);
      search(i + 1, chosen, sum + (c.order.net_cents ?? 0), deltaSum + c.dayDelta);
      chosen.pop();
    }
  };

  search(0, [], 0, 0);
  if (!best) return null;
  const matched = best as { chosen: D30Candidate[]; diff: number; deltaSum: number };
  const orders = matched.chosen.map(c => c.order);
  const matchedSales = matched.chosen.map(c => normalizeFinanceSale(c.sale, orders));
  const total_cents = orders.reduce((s, o) => s + (o.net_cents ?? 0), 0);
  return { orders, sales: matchedSales, total_cents, difference_cents: expectedCents - total_cents };
}