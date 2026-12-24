import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withServer } from './wire.mjs';

test('catalog preserves validity and stock; historical observations do not inherit stock', () => withServer(async ({ call }) => {
  const price = (await call('get_subscription_prices', { offerId: 'sc-02' })).items[0].evidence;
  const past = (await call('get_price_history', { offerId: 'sc-02' })).items[0].evidence;
  assert.equal(price.verifiedAt, '2026-12-22T00:52:27.841Z');
  assert.equal(price.stockStatus, 'OUT_OF_STOCK');
  assert.equal(price.expiryStatus, 'UNKNOWN');
  assert.equal(past.stockStatus, 'UNKNOWN');
  for (const e of [price, past]) {
    assert.ok(e.restrictions.length);
    assert.equal(e.sources[0].url, 'https://www.reisun.cn/ai/products');
    assert.equal(e.detailUrl, 'https://www.reisun.cn/ai/products#item-sc-02');
  }
}));

test('non-offers distinguish not applicable and preserve their own review evidence', () => withServer(async ({ call }) => {
  const estimate = (await call('calculate_subscription_cost', { monthlyCny: '12.34', months: 3 })).evidence;
  const guide = (await call('get_purchase_guide', { slug: 'first-purchase-renewal' })).items[0].evidence;
  const rule = (await call('diagnose_subscription_error', { ruleId: 'card-declined' })).items[0].evidence;
  for (const e of [estimate, guide, rule]) {
    assert.equal(e.expiryStatus, 'NOT_APPLICABLE');
    assert.equal(e.stockStatus, 'NOT_APPLICABLE');
    assert.ok(e.sources.length && e.restrictions.length);
  }
  assert.equal(estimate.verifiedAt, null);
  assert.equal(guide.sources[0].checkedAt, '2026-12-22T03:44:18Z');
  assert.equal(rule.verifiedAt, '2026-12-24');
}));

test('expiry is independent of time since observation, with unknown validity kept unknown', async () => {
  const { timing } = await import('../dist/evidence.js');
  const now = Date.parse('2026-12-24T12:00:00Z');
  assert.deepEqual(timing('2026-12-23', '2026-12-24T12:00:00Z', now), { expiryStatus: 'EXPIRED', freshness: 'RECENT' });
  assert.deepEqual(timing('2026-11-01', null, now), { expiryStatus: 'UNKNOWN', freshness: 'STALE' });
  assert.deepEqual(timing('2026-12-23', '2026-12-25T12:00:00Z', now), { expiryStatus: 'NOT_EXPIRED', freshness: 'RECENT' });
  assert.deepEqual(timing('2026-12-25', null, now), { expiryStatus: 'UNKNOWN', freshness: 'UNKNOWN' });
});
