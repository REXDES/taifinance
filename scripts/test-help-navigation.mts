import assert from 'node:assert/strict';
import { helpDestination } from '../src/lib/helpNavigation.ts';

assert.equal(helpDestination('help:statement', ['statement']), 'statement');
assert.equal(helpDestination('help:admin-users', ['statement']), null, 'Help cannot open unauthorized admin screens');
assert.equal(helpDestination('help:quick-entry', ['payments-dashboard', 'statement']), null, 'Quick entry stays unavailable with finance disabled');
assert.equal(helpDestination('javascript:alert(1)', ['statement']), null);
assert.equal(helpDestination('https://example.com', ['statement']), null);
console.log('Help navigation checks passed');