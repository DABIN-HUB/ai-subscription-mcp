import { z } from 'zod';
import bundledCatalog from './data/catalog.json' with { type: 'json' };
import bundledHistory from './data/history.json' with { type: 'json' };
import { duration, id, minor, plan, region } from './query.js';

const ORIGIN = 'https://www.reisun.cn';
const CATALOG = `${ORIGIN}/ai-catalog.json`;
const HISTORY = `${ORIGIN}/ai/data/history/prices.json`;
const STORE = `${ORIGIN}/ai/products`;
const SIZE = 512 * 1024;
const TTL = 300_000;
const MAX_CACHE_AGE = 86_400_000;
const utc = z.iso.datetime().refine(value => Number.isFinite(Date.parse(value)));
const label = z.string().max(160).regex(/\S/);
const source = z.strictObject({ name: label, url: z.literal(STORE) });
const detail = z.string().max(150).regex(/^https:\/\/www\.reisun\.cn\/ai\/products#item-[a-z0-9-]+$/);
const offer = z.strictObject({
  id, slug: id, brand: label, productName: label, plan, region,
  billingPeriod: z.enum(['MONTHLY', 'QUARTERLY', 'SEMIANNUAL', 'ANNUAL', 'ONE_TIME', 'UNKNOWN']),
  duration: duration.nullable(), currency: z.literal('CNY'), price: minor, deliveryMethod: label.nullable(),
  eligibility: z.enum(['STANDARD', 'DISCOUNT', 'FIRST_PURCHASE', 'EXPIRED_RENEWAL', 'ACTIVE_RENEWAL', 'UNKNOWN', 'NOT_APPLICABLE']),
  stockStatus: z.enum(['IN_STOCK', 'OUT_OF_STOCK', 'UNKNOWN', 'DISCONTINUED']), verifiedAt: utc, priceValidUntil: utc.nullable(),
  detailUrl: detail, sourceType: z.literal('THIRD_PARTY_QUOTE'), recordType: z.literal('REFERENCE'), source, dataVersion: z.literal(1),
}).refine(row => row.slug === row.id && row.detailUrl === `${STORE}#item-${row.id}` &&
  (row.priceValidUntil === null || Date.parse(row.priceValidUntil) >= Date.parse(row.verifiedAt)));
export type Offer = z.infer<typeof offer>;
const series = z.strictObject({
  id, currency: z.literal('CNY'), detailUrl: detail, source, latestPrice: minor, latestVerifiedAt: utc, minPrice: minor, maxPrice: minor,
  observations: z.array(z.strictObject({ verifiedAt: utc, price: minor })).min(1).max(100),
  change: z.strictObject({ amount: z.number().int(), percentage: z.string().max(32).regex(/^-?\d+\.\d{4}$/), verifiedAt: utc }).optional(),
}).refine(row => {
  const times = row.observations.map(obs => Date.parse(obs.verifiedAt));
  const prices = row.observations.map(obs => obs.price);
  const latest = row.observations.at(-1)!;
  return times.every((time, i) => i === 0 || time > times[i - 1]) && row.latestPrice === latest.price && row.latestVerifiedAt === latest.verifiedAt &&
    row.minPrice === Math.min(...prices) && row.maxPrice === Math.max(...prices);
});
const catalogSchema = z.strictObject({ dataVersion: z.literal(1), items: z.array(offer).min(1).max(250) });
const historySchema = z.strictObject({ dataVersion: z.literal(1), items: z.array(series).min(1).max(250) });

function pricePair(rawCatalog: unknown, rawHistory: unknown, now?: number) {
  const catalog = catalogSchema.parse(rawCatalog), history = historySchema.parse(rawHistory);
  const byId = new Map(catalog.items.map(row => [row.id, row]));
  if (byId.size !== catalog.items.length || history.items.length !== byId.size || new Set(history.items.map(row => row.id)).size !== byId.size ||
      !history.items.every(row => {
        const item = byId.get(row.id);
        return item && row.currency === item.currency && row.detailUrl === item.detailUrl && row.source.name === item.source.name &&
          row.latestPrice === item.price && row.latestVerifiedAt === item.verifiedAt && (now === undefined || Date.parse(item.verifiedAt) <= now);
      })) throw new Error('Inconsistent catalog and history.');
  return { catalog, history };
}
const bundled = pricePair(bundledCatalog, bundledHistory);

type Mode = 'BUNDLED_OFFLINE' | 'PUBLIC_FETCH' | 'PUBLIC_CACHE' | 'STALE_PUBLIC_CACHE' | 'BUNDLED_FALLBACK';
type PricePair = ReturnType<typeof pricePair>;
type Dataset = PricePair & { mode: Mode; acquiredAt: string | null };

async function readJson(url: typeof CATALOG | typeof HISTORY, fetcher: typeof fetch, signal: AbortSignal) {
  const response = await fetcher(url, { method: 'GET', redirect: 'error', credentials: 'omit', headers: { accept: 'application/json' }, signal });
  const body = response.body;
  if (!response.ok || response.redirected || (response.url && response.url !== url) ||
      !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '') || !body ||
      Number(response.headers.get('content-length')) > SIZE) {
    void body?.cancel().catch(() => {});
    throw new Error('Invalid source response.');
  }
  const reader = body.getReader(), bytes = new Uint8Array(SIZE);
  let size = 0;
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      if (size + next.value.byteLength > SIZE) throw new Error('Source body too large.');
      bytes.set(next.value, size);
      size += next.value.byteLength;
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size))) as unknown;
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function createPriceSource({ online, fetcher = fetch, now = Date.now }: { online: boolean; fetcher?: typeof fetch; now?: () => number }): () => Promise<Dataset> {
  let good: { data: PricePair; time: number } | undefined, pending: Promise<Dataset> | undefined, failedAt = -Infinity;
  function local(mode: 'BUNDLED_OFFLINE' | 'BUNDLED_FALLBACK'): Dataset { return { ...bundled, mode, acquiredAt: null }; }
  function cache(mode: 'PUBLIC_FETCH' | 'PUBLIC_CACHE' | 'STALE_PUBLIC_CACHE'): Dataset {
    return { ...good!.data, mode, acquiredAt: new Date(good!.time).toISOString() };
  }
  function fallback() {
    return good && now() >= good.time && now() - good.time < MAX_CACHE_AGE ? cache('STALE_PUBLIC_CACHE') : local('BUNDLED_FALLBACK');
  }
  async function refresh() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const [catalog, history] = await Promise.all([readJson(CATALOG, fetcher, controller.signal), readJson(HISTORY, fetcher, controller.signal)]);
      const time = now();
      good = { data: pricePair(catalog, history, time), time };
      return cache('PUBLIC_FETCH');
    } catch {
      failedAt = now();
      return fallback();
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
  }
  return async () => {
    if (!online) return local('BUNDLED_OFFLINE');
    const t = now();
    if (good && t >= good.time && t - good.time < TTL) return cache('PUBLIC_CACHE');
    if (t >= failedAt && t - failedAt < 30_000) return fallback();
    return pending ??= refresh().finally(() => { pending = undefined; });
  };
}
