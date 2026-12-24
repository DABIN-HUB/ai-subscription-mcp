import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withServer } from './wire.mjs';
import metadata from '../server.json' with { type: 'json' };
import examples from '../examples/tool-calls.json' with { type: 'json' };
import manifest from '../package.json' with { type: 'json' };

test('directory version and all six published example inputs match the running stdio server', () => withServer(async ({ rpc, call, init }) => {
  assert.equal(metadata.version, manifest.version);
  assert.equal(metadata.version, init.serverInfo.version);
  const { tools } = (await rpc('tools/list')).result;
  assert.deepEqual(examples.map(x => x.name).sort(), tools.map(x => x.name).sort());
  const replies = [];
  for (const item of examples) replies.push(await call(item.name, item.arguments));
  const [price, compare, history, cost, guide, diagnosis] = replies;
  assert.equal(price.items[0].price, 11024);
  assert.equal(compare.comparable, false);
  assert.deepEqual(history.items[0].observations[0], { price: 11024, verifiedAt: '2026-12-22T00:52:27.841Z' });
  assert.equal(cost.totalMinor, 3702);
  assert.equal(guide.items[0].slug, 'first-purchase-renewal');
  assert.equal(diagnosis.items[0].id, 'card-declined');
  assert.equal(diagnosis.items[0].category, 'payment');
}));
