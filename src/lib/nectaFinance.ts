export interface NectaOrder {
  id: string;
  sale_id: string;
  merchant_settlement_id: string;
  date: string;
  installment_number: number | null;
  gross_cents: number | null;
  fee_cents: number | null;
  net_cents: number | null;
  status: string;
}
export interface NectaFinanceSale {
  id: string;
  external_id: string;
  buyer_name: string;
  date: string;
  payment_method: string;
  card_brand: string;
  installments: number;
  gross_cents: number | null;
  net_cents: number | null;
  status: string;
  known_settled_cents: number | null;
  remaining_cents: number | null;
  orders: NectaOrder[];
}
export interface NectaAgendaDay {
  date: string;
  gross_cents: number | null;
  debit_cents: number | null;
  contract_cents: number | null;
  fee_cents: number | null;
  net_cents: number | null;
}
export interface NectaAgenda {
  days: NectaAgendaDay[];
  months: Array<{ month: string; gross_cents: number | null; fee_cents: number | null; net_cents: number | null }>;
  gross_cents: number | null;
  fee_cents: number | null;
  net_cents: number | null;
}
export const nectaMoney = (cents: number | null | undefined) => cents === null || cents === undefined
  ? 'Não informado'
  : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);

export const nectaDate = (value: string) => value ? new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR') : 'Não informada';

export function futureAgendaPeriod() {
  const localToday = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const tomorrow = new Date(`${localToday}T00:00:00`);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const end = new Date(tomorrow);
  end.setFullYear(end.getFullYear() + 1);
  const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return { from: iso(tomorrow), to: iso(end) };
}