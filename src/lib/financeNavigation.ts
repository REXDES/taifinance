/** UI availability only; backend operations retain their own authorization. */
export const DEFAULT_PAYMENTS_ACTIVITY_VIEW = 'consolidated';

export function canOpenEstablishments(isSupervisor: boolean, mode: 'admin' | 'normal') {
  return isSupervisor && mode === 'admin';
}

export interface FinanceModuleAccess {
  financeEnabled?: boolean;
  paymentsEnabled?: boolean;
  machinesEnabled?: boolean;
}

const FINANCIAL_VIEWS = new Set([
  'quick-entry', 'accounts', 'transactions', 'transfers',
  'payables-receivables', 'balance', 'statement', 'statement-import',
  'categories', 'tags', 'clients-suppliers', 'category-report', 'tag-report',
  'cash-flow', 'payables-receivables-report', 'payables-receivables-calendar',
  'payables-receivables-flow', 'boletos',
]);

/** Shared provider registries and statements remain available in their own modules. */
export function isFinanceViewAvailable(view: string, access: FinanceModuleAccess) {
  if (access.financeEnabled !== false || !FINANCIAL_VIEWS.has(view)) return true;
  if (access.paymentsEnabled && ['statement', 'categories', 'tags', 'clients-suppliers', 'payables-receivables-calendar'].includes(view)) return true;
  return !!access.machinesEnabled && view === 'clients-suppliers';
}