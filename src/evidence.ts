const REVIEW_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export function timing(verifiedAt: string | null, validUntil: string | null, now: number) {
  const checked = verifiedAt === null ? NaN : Date.parse(verifiedAt);
  const expiry = validUntil === null ? NaN : Date.parse(validUntil);
  return {
    expiryStatus: !Number.isFinite(expiry) ? 'UNKNOWN' : now >= expiry ? 'EXPIRED' : 'NOT_EXPIRED',
    freshness: !Number.isFinite(checked) || checked > now ? 'UNKNOWN' : now - checked >= REVIEW_WINDOW_MS ? 'STALE' : 'RECENT',
  };
}

export function nonOffer(verifiedAt: string | null, detailUrl: string | null, sources: object[], restrictions: string[]) {
  return { verifiedAt, detailUrl, sources, restrictions, expiryStatus: 'NOT_APPLICABLE', stockStatus: 'NOT_APPLICABLE', freshness: verifiedAt === null ? 'NOT_APPLICABLE' : timing(verifiedAt, null, Date.now()).freshness };
}

export function priceEvidence(verifiedAt: string, detailUrl: string, sources: object[], validUntil: string | null, stockStatus: string, restrictions: string[]) {
  return { verifiedAt, detailUrl, sources, restrictions, stockStatus, priceValidUntil: validUntil, ...timing(verifiedAt, validUntil, Date.now()) };
}

export const noEvidence = { verifiedAt: null, detailUrl: null, sources: [], restrictions: ['No matching source record.'], expiryStatus: 'UNKNOWN', stockStatus: 'UNKNOWN', freshness: 'UNKNOWN' };
