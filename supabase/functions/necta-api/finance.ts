import { marketplaceCreds, nectaRequest } from '../_shared/nectaSeller.ts';
import { amountCents, belongsToSeller, compositionCheck, matchD30Installments, normalizeFinanceSale, normalizeOrder, providerList, summarizeAgenda } from '../_shared/nectaReceivables.ts';

const read = (path: string, query?: Record<string, unknown>) =>
  nectaRequest(path, 'GET', undefined, query, marketplaceCreds(), false);

// Bounds protect the upstream API; any truncated read is explicitly reported.
async function pages(path: string, query: Record<string, unknown>, warnings: string[]) {
  const all: any[] = [];
  for (let page = 1; page <= 20; page++) {
    const result = await read(path, { ...query, page, limit: 100 });
    const rows = providerList(result);
    all.push(...rows);
    const total = amountCents(result?.total ?? result?.meta?.total);
    if (Array.isArray(result) || !rows.length || (total !== null ? all.length >= total : rows.length < 100)) return all;
  }
  warnings.push('Consulta parcial: limite de páginas atingido.');
  return all;
}

async function sellerSettlements(sellerId: string, warnings: string[], date?: string) {
  const batches = await pages('/settlements', date ? { paymentDate: date } : {}, warnings);
  const merchants: any[] = [];
  for (let offset = 0; offset < batches.length; offset += 4) {
    if (offset >= 80) { warnings.push('Romaneios parciais: limite de lotes atingido.'); break; }
    await Promise.all(batches.slice(offset, offset + 4).map(async batch => {
      if (!batch?.id) return;
      const rows = providerList(await read(`/settlements/${encodeURIComponent(batch.id)}/merchants`));
      for (const merchant of rows) {
        if (!belongsToSeller(merchant, sellerId)) continue;
        merchants.push({ ...merchant, parent_id: batch.id, payment_date: String(merchant.paymentDate ?? batch.paymentDate ?? '').slice(0, 10) });
      }
    }));
  }
  return merchants;
}

async function merchantOrders(merchant: any) {
  if (!merchant?.id) return [];
  const rows = providerList(await read(`/merchant-settlements/${encodeURIComponent(merchant.id)}/orders`));
  return rows.map(row => normalizeOrder(row, String(merchant.id), merchant.payment_date));
}

export async function receivablesAgenda(sellerId: string, from: string, to: string) {
  const warnings: string[] = [];
  const [agendaResult, salesResult, settlementResult] = await Promise.allSettled([
    // Simulation is read-only; NEVER call POST /anticipations (which moves money).
    nectaRequest(`/sellers/${sellerId}/anticipations/simulate`, 'POST', { dateSince: from, dateUntil: to }, undefined, marketplaceCreds(), false),
    pages('/sales', { sellerId }, warnings),
    sellerSettlements(sellerId, warnings),
  ]);
  if (agendaResult.status === 'rejected') warnings.push('A agenda antecipável não pôde ser consultada na Pagando.net.');
  if (salesResult.status === 'rejected') warnings.push('As vendas não puderam ser consultadas na Pagando.net.');
  if (settlementResult.status === 'rejected') warnings.push('Os romaneios não puderam ser consultados na Pagando.net.');
  const orders: ReturnType<typeof normalizeOrder>[] = [];
  const merchants = settlementResult.status === 'fulfilled' ? settlementResult.value : [];
  for (let offset = 0; offset < Math.min(merchants.length, 80); offset += 4) {
    const results = await Promise.allSettled(merchants.slice(offset, offset + 4).map(merchantOrders));
    for (const result of results) {
      if (result.status === 'fulfilled') orders.push(...result.value);
      else warnings.push('Um romaneio não pôde ser detalhado.');
    }
  }
  if (merchants.length > 80) warnings.push('Detalhes de romaneios parciais: limite de consultas atingido.');
  const sales = (salesResult.status === 'fulfilled' ? salesResult.value : [])
    .filter(row => belongsToSeller(row, sellerId) && String(row.paymentMethod).toLowerCase() === 'credit_card')
    .map(row => normalizeFinanceSale(row, orders));
  const agenda = agendaResult.status === 'fulfilled' ? summarizeAgenda(providerList(agendaResult.value)) : null;
  if (agenda && agenda.days.some(row => row.date < from || row.date > to)) {
    warnings.push('A Pagando.net retornou datas fora do período solicitado.');
  }
  return { agenda, sales, from, to, warnings: [...new Set(warnings)], sale_balances_available: sales.some(sale => sale.remaining_cents !== null) };
}

export async function settlementComposition(sellerId: string, date: string, refId: string) {
  const warnings: string[] = [];
  const statement = await read(`/banking/establishments/${sellerId}/statement`, { date_from: date, date_to: date });
  const rawRows = providerList(statement?.statement ?? statement?.transactions ?? statement);
  const row = rawRows.find(row => String(row?.movement_id ?? row?.id ?? '') === refId);
  if (!row) return { orders: [], sales: [], verified: false, warnings: ['Movimentação não localizada no extrato oficial; atualize o extrato.'] };
  const expected = Math.abs(amountCents(row.amount ?? row.value) ?? 0);
  const explicitMerchantId = String(row.merchant_settlement_id ?? row.merchantSettlementId ?? '');
  const explicitBatchId = String(row.settlement_id ?? row.settlementId ?? '');
  const merchants = await sellerSettlements(sellerId, warnings, date);
  const candidates = merchants.filter(merchant => {
    if (explicitMerchantId) return String(merchant.id) === explicitMerchantId;
    if (explicitBatchId) return String(merchant.parent_id) === explicitBatchId;
    return merchant.payment_date === date && amountCents(merchant.netAmount ?? merchant.liquidAmount ?? merchant.amount) === expected;
  });
  if (candidates.length !== 1) {
    if (candidates.length === 0) {
      const allSales = await pages('/sales', { sellerId }, warnings).catch(() => []);
      const d30 = matchD30Installments(allSales, sellerId, date, expected);
      if (d30) {
        return {
          orders: d30.orders,
          sales: d30.sales,
          expected_cents: expected,
          total_cents: d30.total_cents,
          difference_cents: d30.difference_cents,
          verified: false,
          matched_by_schedule: true,
          warnings: ['Composição conciliada automaticamente pelo vencimento D+30 das vendas aprovadas (o gateway não disponibilizou romaneio oficial para este repasse).'],
        };
      }
    }
    return { orders: [], sales: [], expected_cents: expected, verified: false, matched_by_schedule: false, warnings: [candidates.length ? 'Mais de um romaneio corresponde ao valor e à data; vínculo não confirmado.' : 'A Pagando.net não retornou romaneio vinculado a este repasse. Não é possível comprovar as vendas e parcelas que o compõem.'] };
  }
  const orders = await merchantOrders(candidates[0]);
  const sales = [];
  for (const id of [...new Set(orders.map(order => order.sale_id).filter(Boolean))].slice(0, 100)) {
    try {
      const sale = await read(`/sales/${encodeURIComponent(id)}`);
      if (belongsToSeller(sale, sellerId)) sales.push(normalizeFinanceSale(sale, orders));
    } catch { warnings.push('Uma venda vinculada não pôde ser detalhada.'); }
  }
  const check = compositionCheck(orders, expected, Boolean(explicitMerchantId || explicitBatchId));
  if (!explicitMerchantId && !explicitBatchId) warnings.push('Correspondência apenas por data e valor; a API não forneceu vínculo direto com o repasse.');
  if (check.difference_cents !== null && check.difference_cents !== 0) warnings.push('O total do romaneio difere do repasse.');
  return { orders, sales, expected_cents: expected, ...check, merchant_settlement_id: String(candidates[0].id), warnings };
}