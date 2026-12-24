import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withServer } from './wire.mjs';

const names = ['calculate_subscription_cost', 'compare_plans', 'diagnose_subscription_error', 'get_price_history', 'get_purchase_guide', 'get_subscription_prices'];
for (const version of ['2025-11-25', '2026-07-28']) {
  test(`${version}: exact read-only surface with no resources or prompts`, () => withServer(async ({ rpc, init }) => {
    assert.deepEqual(init.capabilities, { tools: { listChanged: false } });
    const { result } = await rpc('tools/list');
    assert.deepEqual(result.tools.map(tool => tool.name).sort(), names);
    for (const tool of result.tools) {
      assert.equal(tool.annotations?.readOnlyHint, true);
      assert.equal(tool.annotations?.destructiveHint, false);
      assert.equal(tool.inputSchema.additionalProperties, false);
    }
    for (const name of ['create_order', 'pay_order', 'read_account', 'run_command', 'read_file', 'fetch_url']) {
      const reply = await rpc('tools/call', { name, arguments: {} });
      assert.equal(reply.error?.code, -32602);
    }
    for (const method of ['resources/list', 'prompts/list']) assert.equal((await rpc(method)).error?.code, -32601);
    const oversized = await rpc('tools/call', { name: 'compare_plans', arguments: { offerIds: Array(40).fill('sc-01') } });
    assert.equal(oversized.result?.isError, true);
    assert.match(oversized.result.content[0].text, /maximum of 32 elements/);
    if (version === '2026-07-28') assert.equal((await rpc('subscriptions/listen', { tools: { listChanged: true } })).error?.code, -32603);
  }, version));
}

test('unsupported argument keys are rejected and not reflected in the tool result', () => withServer(async ({ rpc }) => {
  const marker = 'synthetic-unrecognized-argument';
  const reply = await rpc('tools/call', { name: 'diagnose_subscription_error', arguments: { ruleId: 'card-declined', [marker]: 'example', url: 'https://example.invalid', path: 'example.txt' } });
  assert.equal(reply.result?.isError, true);
  assert.ok(!JSON.stringify(reply).includes(marker));
}));
