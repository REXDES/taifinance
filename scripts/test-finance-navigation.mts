import assert from 'node:assert/strict';
import { canOpenEstablishments, isFinanceViewAvailable, DEFAULT_PAYMENTS_ACTIVITY_VIEW } from '../src/lib/financeNavigation.ts';
assert.equal(DEFAULT_PAYMENTS_ACTIVITY_VIEW, 'consolidated');
assert.equal(canOpenEstablishments(true, 'admin'), true);
assert.equal(canOpenEstablishments(true, 'normal'), false);
assert.equal(canOpenEstablishments(false, 'admin'), false);
assert.equal(canOpenEstablishments(false, 'normal'), false);
console.log('Credenciamento disponível somente para supervisor no ADM: OK');
assert.equal(isFinanceViewAvailable('quick-entry', { financeEnabled: false, paymentsEnabled: true }), false);
assert.equal(isFinanceViewAvailable('quick-entry', { financeEnabled: true }), true);
for (const view of ['accounts', 'transactions', 'transfers', 'balance', 'statement-import', 'payables-receivables']) {
  assert.equal(isFinanceViewAvailable(view, { financeEnabled: false }), false, view);
}
assert.equal(isFinanceViewAvailable('payments-dashboard', { financeEnabled: false, paymentsEnabled: true }), true);
assert.equal(isFinanceViewAvailable('dashboard', { financeEnabled: false, paymentsEnabled: true }), true, 'Início preserva atalhos sem Gestão Financeira');
assert.equal(isFinanceViewAvailable('dashboard', { financeEnabled: false, machinesEnabled: true }), true);
assert.equal(isFinanceViewAvailable('payables-receivables-calendar', { financeEnabled: false, paymentsEnabled: true }), true, 'Calendário compartilhado com Pagando.net');
assert.equal(isFinanceViewAvailable('payables-receivables-calendar', { financeEnabled: false, paymentsEnabled: false }), false);
for (const view of ['statement', 'categories', 'tags', 'clients-suppliers']) {
  assert.equal(isFinanceViewAvailable(view, { financeEnabled: false, paymentsEnabled: true }), true, view);
}
assert.equal(isFinanceViewAvailable('clients-suppliers', { financeEnabled: false, machinesEnabled: true }), true);
console.log('Gestão Financeira inclui Lance Rápido e preserva acessos compartilhados: OK');