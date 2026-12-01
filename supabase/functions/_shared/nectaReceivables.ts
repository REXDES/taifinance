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