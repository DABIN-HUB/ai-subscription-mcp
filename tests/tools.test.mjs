import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withServer } from './wire.mjs';

const cases = [
  ['get_subscription_prices', { offerId: 'sc-01' }, x => assert.equal(x.items[0].price, 11024)],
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
