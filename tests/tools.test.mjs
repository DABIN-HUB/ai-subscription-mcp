import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withServer } from './wire.mjs';

const cases = [
  ['get_subscription_prices', { offerId: 'sc-01' }, x => { assert.equal(x.items[0].price, 11024); assert.deepEqual(x.dataSource, { mode: 'BUNDLED_OFFLINE', acquiredAt: null }); }],
  ['compare_plans', { offerIds: ['sc-01', 'sc-03'] }, x => assert.equal(x.comparable, false)],
  ['get_price_history', { offerId: 'sc-01' }, x => assert.deepEqual(x.items[0].observations, [{ price: 11024, verifiedAt: '2026-12-22T00:52:27.841Z' }])],
  ['calculate_subscription_cost', { monthlyCny: '12.34', months: 3 }, x => assert.equal(x.totalMinor, 3702)],
  ['get_purchase_guide', { slug: 'first-purchase-renewal' }, x => assert.equal(x.items[0].detailUrl, 'https://www.reisun.cn/ai/guides/first-purchase-renewal')],
  ['diagnose_subscription_error', { ruleId: 'card-declined' }, x => {
    assert.equal(x.items[0].category, 'payment');
    assert.match(x.items[0].escalation.url, /6614161/);
    assert.equal(x.items[0].steps.length, 2);
  }],
];
for (const [name, args, check] of cases) test(name, () => withServer(async ({ call }) => check(await call(name, args))));

test('catalog filters intersect stable product, plan, region, exact term and inclusive minor-unit bounds', () => withServer(async ({ call }) => {
  const filters = { product: 'chatgpt', plan: 'plus', region: 'PH', currency: 'CNY', minPriceMinor: 11024, maxPriceMinor: 11024, duration: { unit: 'MONTH', amount: 1 } };
  for (const tool of ['get_subscription_prices', 'get_price_history']) {
    const result = await call(tool, filters);
    assert.deepEqual(result.items.map(row => row.id), ['sc-01']);
  }
  assert.equal((await call('get_subscription_prices', { ...filters, duration: { unit: 'DAY', amount: 1 } })).status, 'NOT_FOUND');
}));

test('inverted price range and range without currency are rejected at the wire boundary', () => withServer(async ({ rpc }) => {
  for (const args of [{ currency: 'CNY', minPriceMinor: 2, maxPriceMinor: 1 }, { minPriceMinor: 1 }, { product: 'unknown-product' }, { limit: 21 }]) {
    const reply = await rpc('tools/call', { name: 'get_subscription_prices', arguments: args });
    assert.ok(reply.error?.code === -32602 || reply.result?.isError === true);
  }
}));

test('catalog pagination is bounded and advances without duplicate offers', () => withServer(async ({ call }) => {
  const first = await call('get_subscription_prices', { limit: 2 });
  assert.equal(first.items.length, 2);
  assert.equal(first.nextOffset, 2);
  const second = await call('get_subscription_prices', { limit: 2, offset: first.nextOffset });
  assert.equal(second.items.length, 2);
  assert.ok(second.items.every(row => !first.items.some(previous => previous.id === row.id)));
}));
