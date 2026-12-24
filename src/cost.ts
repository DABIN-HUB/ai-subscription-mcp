/** Parse a positive CNY monthly amount without floating-point rounding. */
export function parseMonthlyCnyMinor(input: string): number | null {
  const text = input.trim();
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ''] = text.split('.');
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return minor > 0 && minor <= 100_000_000 ? minor : null;
}

/** Estimate a constant monthly charge; no tax, fee, or exchange-rate adjustment is implied. */
export function estimateMinor(monthlyMinor: number, months: number): number | null {
  if (!Number.isSafeInteger(monthlyMinor) || monthlyMinor < 1 || monthlyMinor > 100_000_000) return null;
  if (!Number.isInteger(months) || months < 1 || months > 60) return null;
  return monthlyMinor * months;
}
