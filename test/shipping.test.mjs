import test from 'node:test';
import assert from 'node:assert/strict';
import { shippingCents } from '../src/shipping.mjs';

// Acceptance examples agreed with the store team, independent of production code.
const target = 7500;

test('standard shipping one cent below the threshold', () => {
  assert.equal(shippingCents(target - 1), 599);
});

test('free shipping at the threshold', () => {
  assert.equal(shippingCents(target), 0);
});

test('free shipping one cent above the threshold', () => {
  assert.equal(shippingCents(target + 1), 0);
});

test('invalid amounts are rejected', () => {
  for (const invalid of [-1, 12.5, Infinity, NaN, '5000', null]) {
    assert.throws(() => shippingCents(invalid), RangeError);
  }
});
