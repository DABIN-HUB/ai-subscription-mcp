import assert from 'node:assert/strict';
import { test } from 'node:test';
import catalog from '../src/data/catalog.json' with { type: 'json' };
import history from '../src/data/history.json' with { type: 'json' };
const { createPriceSource } = await import('../dist/source.js');
const json = value => new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } });
const base = Date.parse('2026-12-24T12:00:00Z');

test('unresponsive source is aborted and falls back without fabricating a fetch time', { timeout: 6500 }, async () => {
  let aborted = 0;
  const load = createPriceSource({ online: true, fetcher: async (_url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => { aborted++; reject(signal.reason); }, { once: true });
  }) });
  const result = await load();
  assert.equal(aborted, 2);
  assert.equal(result.mode, 'BUNDLED_FALLBACK');
  assert.equal(result.acquiredAt, null);
});

test('offline source never fetches and identifies the real bundled data', async () => {
  let calls = 0;
  const load = createPriceSource({ online: false, fetcher: async () => { calls++; throw Error(); } });
  const result = await load();
  assert.equal(calls, 0);
  assert.equal(result.mode, 'BUNDLED_OFFLINE');
  assert.equal(result.catalog.items[0].price, 11024);
});

test('fixed-source fetch coalesces, caches, and keeps original evidence on refresh failure', async () => {
  const urls = [];
  let now = base, fail = false;
  const load = createPriceSource({ online: true, now: () => now, fetcher: async (url, init) => {
    assert.equal(init.method, 'GET');
    assert.equal(init.redirect, 'error');
    assert.equal(init.credentials, 'omit');
    assert.ok(init.signal);
    urls.push(url);
    if (fail) throw Error('network fixture');
    return json(url.endsWith('/ai-catalog.json') ? catalog : history);
  } });
  const [a, b] = await Promise.all([load(), load()]);
  assert.equal(a.mode, 'PUBLIC_FETCH');
  assert.deepEqual(a, b);
  assert.deepEqual(urls, ['https://www.reisun.cn/ai-catalog.json', 'https://www.reisun.cn/ai/data/history/prices.json']);
  assert.equal((await load()).mode, 'PUBLIC_CACHE');
  assert.equal(urls.length, 2);
  now += 300_000;
  fail = true;
  const fallback = await load();
  assert.equal(fallback.mode, 'STALE_PUBLIC_CACHE');
  assert.equal(fallback.acquiredAt, '2026-12-24T12:00:00.000Z');
  assert.equal(fallback.catalog.items[0].verifiedAt, '2026-12-22T00:52:27.841Z');
  assert.equal((await load()).mode, 'STALE_PUBLIC_CACHE');
  assert.equal(urls.length, 4);
  now += 86_400_000;
  assert.equal((await load()).mode, 'BUNDLED_FALLBACK');
});

for (const [name, bad] of [
  ['unsupported version', () => json({ ...catalog, dataVersion: 2 })],
  ['malformed JSON', () => new Response('{', { headers: { 'content-type': 'application/json' } })],
  ['invalid record', () => json({ ...catalog, items: [{ ...catalog.items[0], price: -1 }] })],
  ['oversize body without Content-Length', () => new Response('x'.repeat(512 * 1024 + 1), { headers: { 'content-type': 'application/json' } })],
  ['HTML', () => new Response('<html>', { headers: { 'content-type': 'text/html' } })],
  ['redirect response', () => Response.redirect('https://www.reisun.cn/other')],
  ['non-success response', () => new Response('', { status: 503 })],
  ['catalog/history mismatch', () => json({ ...catalog, items: catalog.items.slice(1) })],
]) test(`${name} cannot replace bundled evidence`, async () => {
  const load = createPriceSource({ online: true, now: () => base, fetcher: async url => url.endsWith('/ai-catalog.json') ? bad() : json(history) });
  const result = await load();
  assert.equal(result.mode, 'BUNDLED_FALLBACK');
  assert.equal(result.acquiredAt, null);
  assert.equal(result.catalog.items[0].price, 11024);
});
