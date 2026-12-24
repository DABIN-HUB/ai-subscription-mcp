import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { estimateMinor, parseMonthlyCnyMinor } from './cost.js';
import catalog from './data/catalog.json' with { type: 'json' };
import history from './data/history.json' with { type: 'json' };
import guides from './data/guides.json' with { type: 'json' };
import diagnosis from './data/diagnosis.json' with { type: 'json' };
import { id, query, matchesTerms, matchesPrice, productOf, page } from './query.js';

export type Offer = (typeof catalog.items)[number];
function response(data: Record<string, unknown>, isError = false) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data) }], structuredContent: data, ...(isError ? { isError } : {}) };
}
const notFound = () => response({ status: 'NOT_FOUND' }, true);
const found = (items: unknown[]) => response({ status: 'OK', dataVersion: 1, items });

export function registerTools(server: McpServer) {
  server.registerTool('get_subscription_prices', { description: 'Filter reference prices by offer, product, plan, region, exact subscription term and inclusive CNY minor-unit bounds. Not live checkout.', inputSchema: query }, q => {
    const items = catalog.items.filter(row => matchesTerms(row, q) && matchesPrice(row.price, row.currency, q)).map(row => ({ ...row, product: productOf(row.plan) }));
    return items.length ? response({ status: 'OK', dataVersion: 1, ...page(items, q) }) : notFound();
  });
  server.registerTool('compare_plans', { description: 'Compare 2–10 distinct offer IDs; no ranking across different or unknown commercial terms.', inputSchema: z.strictObject({ offerIds: z.array(id).min(2).max(10).refine(ids => new Set(ids).size === ids.length) }) }, ({ offerIds }) => {
    const items = offerIds.map(key => catalog.items.find(item => item.id === key));
    if (items.some(item => !item)) return notFound();
    function terms(item: (typeof catalog.items)[number]) {
      if (item.price == null || !item.currency || !item.duration || !item.deliveryMethod ||
          [item.region, item.billingPeriod, item.eligibility].includes('UNKNOWN')) return null;
      return JSON.stringify([item.currency, item.region, item.billingPeriod, item.duration.unit, item.duration.amount, item.deliveryMethod, item.eligibility, item.sourceType, item.recordType]);
    }
    const keys = items.map(item => terms(item!));
    const comparable = keys[0] !== null && keys.every(key => key === keys[0]);
    return response({ status: 'OK', dataVersion: 1, comparable, items,
      priceSpreadMinor: comparable ? Math.max(...items.map(item => item!.price!)) - Math.min(...items.map(item => item!.price!)) : null });
  });
  server.registerTool('get_price_history', { description: 'Filter recorded prices; offer terms use the catalog, price bounds apply to individual observations.', inputSchema: query }, q => {
    const eligible = new Map(catalog.items.filter(row => matchesTerms(row, q)).map(row => [row.id, row]));
    const items = history.items.flatMap(({ id, currency, source, detailUrl, observations }) => {
      const offer = eligible.get(id);
      const matching = observations.filter(row => matchesPrice(row.price, currency, q));
      return offer && matching.length ? [{ id, currency, source, detailUrl, observations: matching, product: productOf(offer.plan) }] : [];
    });
    return items.length ? response({ status: 'OK', dataVersion: 1, ...page(items, q) }) : notFound();
  });
  server.registerTool('calculate_subscription_cost', { description: 'Estimate a constant monthly CNY amount over 1–60 months, excluding taxes, fees and FX.', inputSchema: z.strictObject({ monthlyCny: z.string().max(16), months: z.number().int().min(1).max(60) }) }, ({ monthlyCny, months }) => {
    const monthlyMinor = parseMonthlyCnyMinor(monthlyCny);
    const totalMinor = monthlyMinor === null ? null : estimateMinor(monthlyMinor, months);
    return totalMinor === null ? response({ status: 'INVALID_AMOUNT' }, true) : response({ status: 'ESTIMATE', currency: 'CNY', monthlyMinor, months, totalMinor });
  });
  server.registerTool('get_purchase_guide', { description: 'Find reviewed purchase-guide summaries by slug; omit slug to list.', inputSchema: z.strictObject({ slug: id.optional() }) }, ({ slug }) => {
    const items = guides.items.filter(item => !slug || item.slug === slug);
    return items.length ? found(items) : notFound();
  });
  server.registerTool('diagnose_subscription_error', { description: 'Look up public troubleshooting steps by rule ID or category (omit both to list); never input credentials or logs.', inputSchema: z.strictObject({ ruleId: id.optional(), category: z.enum(['payment', 'duplicate', 'arrival', 'renewal', 'membership', 'login', 'refund', 'codex-usage', 'codex-network', 'gemini']).optional() }) }, ({ ruleId, category }) => {
    const items = diagnosis.items.filter(item => (!ruleId || item.id === ruleId) && (!category || item.category === category));
    return items.length ? found(items) : notFound();
  });
}
