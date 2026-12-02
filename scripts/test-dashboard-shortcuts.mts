import assert from 'node:assert/strict';
import { rankDashboardShortcuts } from '../src/lib/dashboardShortcuts.ts';
const catalog = ['quick-entry', 'transactions', 'payments-charges', 'payables-receivables-calendar', 'payments-fees'].map(view => ({ view }));
const allowed = ['payments-charges', 'payables-receivables-calendar'];
assert.deepEqual(rankDashboardShortcuts(catalog, ['quick-entry'], { 'quick-entry': 100, 'payments-charges': 2 }, allowed).map(item => item.view), allowed, 'Atalhos excluem Gestão Financeira desativada e telas não autorizadas mesmo com histórico');
assert.deepEqual(rankDashboardShortcuts(catalog, ['quick-entry'], {}, allowed).map(item => item.view), allowed, 'Sem histórico, atalhos disponíveis incluem calendário Pagando.net');
assert.deepEqual(rankDashboardShortcuts(catalog, [], {}, []), [], 'Nenhuma permissão não cria atalhos');
console.log('Atalhos inteligentes respeitam módulos e permissões: OK');