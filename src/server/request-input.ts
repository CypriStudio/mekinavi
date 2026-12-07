/** 外部から渡された JSON と商品スナップショットの入力確認。 */
import { findDemoProduct, normalizeProductCode } from '../core/demo-data';
import type { Product } from '../core/demo-data';
import { createProductSnapshot } from '../core/product-snapshot';

export function objectValue(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}

export function validYen(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function parseRequestedProduct(value: unknown): Product | undefined {
  const raw = objectValue(value);
  if (!raw || typeof raw.asin !== 'string' || typeof raw.title !== 'string' || !raw.title.trim() || !validYen(raw.currentPrice)) {
    return undefined;
  }
  const asin = normalizeProductCode(raw.asin);
  if (!/^[A-Z0-9]{10}$/.test(asin)) return undefined;
  const jan = typeof raw.jan === 'string' ? normalizeProductCode(raw.jan) : '';
  if (jan && !/^\d{8,14}$/.test(jan)) return undefined;
  const fees = objectValue(raw.fees);
  if (raw.fees !== undefined && (!fees || !validYen(fees.referral) || !validYen(fees.fulfillment) || !validYen(fees.storage)
    || (fees.total !== undefined && !validYen(fees.total)))) return undefined;

  const product: Parameters<typeof createProductSnapshot>[0] = {
    asin, jan, title: raw.title.trim(), currentPrice: raw.currentPrice,
    gating: raw.gating === 'allowed' || raw.gating === 'restricted' ? raw.gating : 'unknown',
    source: raw.source === 'sp-api' || raw.source === 'demo' ? raw.source : 'csv',
  };
  const demo = findDemoProduct(asin);
  if (demo) product.demoAiVerdict = demo.demoAiVerdict;
  for (const key of ['newLow', 'averagePrice30d', 'salesRank', 'sellerCount', 'defaultCost', 'alertTarget'] as const) {
    const amount = raw[key];
    if (amount === undefined) continue;
    if (!validYen(amount)) return undefined;
    product[key] = amount;
  }
  for (const key of ['shortTitle', 'category', 'brand', 'restrictionReason'] as const) {
    if (typeof raw[key] === 'string' && raw[key].trim()) product[key] = raw[key];
  }
  if (fees) {
    const { referral, fulfillment, storage, total } = fees as Product['fees'];
    product.fees = { referral, fulfillment, storage, ...(total === undefined ? {} : { total }) };
    product.feesEstimated = raw.feesEstimated !== false;
  }
  return createProductSnapshot(product);
}
