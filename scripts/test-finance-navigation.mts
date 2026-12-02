import assert from 'node:assert/strict';
import { canOpenEstablishments } from '../src/lib/financeNavigation.ts';
assert.equal(canOpenEstablishments(true, 'admin'), true);
assert.equal(canOpenEstablishments(true, 'normal'), false);
assert.equal(canOpenEstablishments(false, 'admin'), false);
assert.equal(canOpenEstablishments(false, 'normal'), false);
console.log('Credenciamento disponível somente para supervisor no ADM: OK');