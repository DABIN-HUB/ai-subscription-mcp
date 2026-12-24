import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { estimateMinor, parseMonthlyCnyMinor } from './cost.js';

import guides from './data/guides.json' with { type: 'json' };
import diagnosis from './data/diagnosis.json' with { type: 'json' };
import { id, query, matchesTerms, matchesPrice, productOf, page, strictInput } from './query.js';
import { noEvidence, nonOffer, priceEvidence } from './evidence.js';
import { createPriceSource, type Offer } from './source.js';

function response(data: Record<string, unknown>, isError = false) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data) }], structuredContent: data, ...(isError ? { isError } : {}) };
}
const notFound = () => response({ status: 'NOT_FOUND', evidence: noEvidence }, true);
const found = (items: unknown[]) => response({ status: 'OK', dataVersion: 1, items });
const readOnly = { readOnlyHint: true, destructiveHint: false } as const;

function priced(row: Offer) {
  return { ...row, product: productOf(row.plan), evidence: priceEvidence(row.verifiedAt, row.detailUrl, [row.source], row.priceValidUntil, row.stockStatus, [
    'Reference observation, not a checkout quote or a current availability check.',
    `Eligibility: ${row.eligibility}.`, `Delivery: ${row.deliveryMethod ?? 'UNKNOWN'}.`,
  ]) };
}

export function registerTools(server: McpServer, load = createPriceSource({ online: process.env.AI_SUBSCRIPTION_MCP_PUBLIC_DATA === '1' })) {
  server.registerTool('get_subscription_prices', { description: 'Filter reference prices by offer, product, plan, region, exact subscription term and inclusive CNY minor-unit bounds. Not live checkout.', inputSchema: query, annotations: readOnly }, async q => {
    const { catalog, mode, acquiredAt } = await load();
    const dataSource = { mode, acquiredAt };
    const items = catalog.items.filter(row => matchesTerms(row, q) && matchesPrice(row.price, row.currency, q)).map(priced);
    return items.length ? response({ status: 'OK', dataVersion: 1, dataSource, ...page(items, q) }) : response({ status: 'NOT_FOUND', evidence: noEvidence, dataSource }, true);
  });
  server.registerTool('compare_plans', { description: 'Compare 2–10 distinct offer IDs; no ranking across different or unknown commercial terms.', inputSchema: strictInput({ offerIds: z.array(id).min(2).max(10).refine(ids => new Set(ids).size === ids.length) }), annotations: readOnly }, async ({ offerIds }) => {
    const { catalog, mode, acquiredAt } = await load();
    const dataSource = { mode, acquiredAt };
    const items = offerIds.map(key => catalog.items.find(item => item.id === key));
    if (items.some(item => !item)) return response({ status: 'NOT_FOUND', evidence: noEvidence, dataSource }, true);
    function terms(item: Offer) {
      if (item.price == null || !item.currency || !item.duration || !item.deliveryMethod ||
          [item.region, item.billingPeriod, item.eligibility].includes('UNKNOWN')) return null;
      return JSON.stringify([item.currency, item.region, item.billingPeriod, item.duration.unit, item.duration.amount, item.deliveryMethod, item.eligibility, item.sourceType, item.recordType]);
    }
    const keys = items.map(item => terms(item!));
    const comparable = keys[0] !== null && keys.every(key => key === keys[0]);
    return response({ status: 'OK', dataVersion: 1, dataSource, comparable, items: items.map(row => priced(row!)),
      priceSpreadMinor: comparable ? Math.max(...items.map(item => item!.price!)) - Math.min(...items.map(item => item!.price!)) : null });
  });
  server.registerTool('get_price_history', { description: 'Filter recorded prices; offer terms use the catalog, price bounds apply to individual observations.', inputSchema: query, annotations: readOnly }, async q => {
    const { catalog, history, mode, acquiredAt } = await load();
    const dataSource = { mode, acquiredAt };
    const eligible = new Map(catalog.items.filter(row => matchesTerms(row, q)).map(row => [row.id, row]));
    const items = history.items.flatMap(({ id, currency, source, detailUrl, observations }) => {
      const offer = eligible.get(id);
      const matching = observations.filter(row => matchesPrice(row.price, currency, q));
      const latest = matching.reduce<string | null>((latest, row) => latest === null || Date.parse(row.verifiedAt) > Date.parse(latest) ? row.verifiedAt : latest, null);
      return offer && latest ? [{ id, currency, source, detailUrl, observations: matching, product: productOf(offer.plan),
        evidence: priceEvidence(latest, detailUrl, [source], null, 'UNKNOWN', ['Historical observations do not contain stock, expiry, or historical restrictions.', 'Offer filters use current dataset metadata, not historical terms.']) }] : [];
    });
    return items.length ? response({ status: 'OK', dataVersion: 1, dataSource, ...page(items, q) }) : response({ status: 'NOT_FOUND', evidence: noEvidence, dataSource }, true);
  });
  server.registerTool('calculate_subscription_cost', { description: 'Estimate a constant monthly CNY amount over 1–60 months, excluding taxes, fees and FX.', inputSchema: strictInput({ monthlyCny: z.string().max(16), months: z.number().int().min(1).max(60) }), annotations: readOnly }, ({ monthlyCny, months }) => {
    const monthlyMinor = parseMonthlyCnyMinor(monthlyCny);
    const totalMinor = monthlyMinor === null ? null : estimateMinor(monthlyMinor, months);
    const evidence = nonOffer(null, 'https://www.reisun.cn/ai/tools/cost', [{ name: 'Caller-supplied monthly CNY amount' }], ['Constant monthly rate estimate; excludes taxes, fees and FX. Not a price quote.']);
    return totalMinor === null ? response({ status: 'INVALID_AMOUNT', evidence }, true) : response({ status: 'ESTIMATE', currency: 'CNY', monthlyMinor, months, totalMinor, evidence });
  });
  server.registerTool('get_purchase_guide', { description: 'Find reviewed purchase-guide summaries by slug; omit slug to list.', inputSchema: strictInput({ slug: id.optional() }), annotations: readOnly }, ({ slug }) => {
    const items = guides.items.filter(item => !slug || item.slug === slug).map(row => ({ ...row, evidence: nonOffer(row.sources.map(source => source.checkedAt).sort().at(0) ?? null, row.detailUrl, row.sources, ['Reviewed public guide summary, not account-specific advice or a purchase action.']) }));
    return items.length ? found(items) : notFound();
  });
  server.registerTool('diagnose_subscription_error', { description: 'Look up public troubleshooting steps by rule ID or category (omit both to list); never input credentials or logs.', inputSchema: strictInput({ ruleId: id.optional(), category: z.enum(['payment', 'duplicate', 'arrival', 'renewal', 'membership', 'login', 'refund', 'codex-usage', 'codex-network', 'gemini']).optional() }), annotations: readOnly }, ({ ruleId, category }) => {
    const items = diagnosis.items.filter(item => (!ruleId || item.id === ruleId) && (!category || item.category === category)).map(row => ({ ...row, evidence: nonOffer(row.reviewedOn, row.detailUrl, row.sources, [row.appliesTo, 'Possible causes only; no account, order, or live service status is verified.']) }));
    return items.length ? found(items) : notFound();
  });
}
