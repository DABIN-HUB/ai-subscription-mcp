import { z } from 'zod';
import type { Offer } from './source.js';

export const id = z.string().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const strictInput = <T extends z.ZodRawShape>(shape: T) => z.strictObject(shape, { error: 'Unexpected input fields.' });
export const plans = {
  plus: 'chatgpt', pro100: 'chatgpt', pro200: 'chatgpt', pro500: 'chatgpt', go: 'chatgpt',
  codex: 'codex', 'gemini-pro': 'gemini', 'gemini-ultra': 'gemini', 'gro-plus': 'gro', 'gro-premium': 'gro',
} as const;
export const plan = z.enum(Object.keys(plans) as (keyof typeof plans)[]);
export const region = z.enum(['PH', 'US', 'SE', 'CL', 'EG', 'MULTI', 'GLOBAL', 'UNKNOWN']);
export const duration = strictInput({ unit: z.enum(['DAY', 'MONTH', 'YEAR']), amount: z.number().int().min(1).max(3660) });
export const minor = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const paging = { limit: z.number().int().min(1).max(20).default(10), offset: z.number().int().min(0).max(1000).default(0) };
export const query = strictInput({
  offerId: id.optional(), product: z.enum(['chatgpt', 'codex', 'gemini', 'gro']).optional(), plan: plan.optional(),
  region: region.optional(), duration: duration.optional(), currency: z.literal('CNY').optional(),
  minPriceMinor: minor.optional(), maxPriceMinor: minor.optional(), ...paging,
}).refine(q => (q.minPriceMinor === undefined && q.maxPriceMinor === undefined || q.currency !== undefined) &&
  (q.minPriceMinor ?? 0) <= (q.maxPriceMinor ?? Number.MAX_SAFE_INTEGER) &&
  (!q.product || !q.plan || plans[q.plan] === q.product), { message: 'Incompatible query filters.' });
type Query = z.output<typeof query>;

export function matchesTerms(row: Offer, q: Query) {
  return (!q.offerId || row.id === q.offerId) && (!q.product || productOf(row.plan) === q.product) &&
    (!q.plan || row.plan === q.plan) && (!q.region || row.region === q.region) &&
    (!q.duration || (row.duration?.unit === q.duration.unit && row.duration.amount === q.duration.amount));
}
export function productOf(value: string) {
  return Object.hasOwn(plans, value) ? plans[value as keyof typeof plans] : null;
}
export function matchesPrice(price: number | null, currency: string | null, q: Query) {
  return (!q.currency || currency === q.currency) &&
    (q.minPriceMinor === undefined || price !== null && price >= q.minPriceMinor) &&
    (q.maxPriceMinor === undefined || price !== null && price <= q.maxPriceMinor);
}
export function page<T>(items: T[], { limit, offset }: Query) {
  const next = offset + limit;
  return { items: items.slice(offset, next), total: items.length, nextOffset: next < items.length ? next : null };
}
