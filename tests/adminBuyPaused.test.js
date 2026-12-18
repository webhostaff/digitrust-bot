'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kb = require('../utils/keyboard');

const flat = (k) => JSON.stringify(k);

test('V168.12: a paused product shows a dead button to customers, a Buy button to the admin', () => {
  const asUser = kb.productDetailKb(5, false, null, true, false);
  assert.ok(flat(asUser).includes('noop'), 'customer sees the disabled notice');
  assert.ok(!flat(asUser).includes('buy_5'), 'customer cannot buy a paused product');

  const asAdmin = kb.productDetailKb(5, false, null, true, true);
  assert.ok(flat(asAdmin).includes('buy_5'), 'admin keeps a working Buy button');
  assert.ok(flat(asAdmin).includes('Buy stock (admin)'), 'and it is labelled for the admin');
});

test('V168.12: an in-stock product is unchanged (normal Buy for everyone)', () => {
  const inStock = kb.productDetailKb(5, true, null, false, false);
  assert.ok(flat(inStock).includes('buy_5'));
});
