/** 商品の検索順とフォールバックを API 間で共有する。 */
import type { ResolvedProduct } from '../core/csv-enrichment';
import { findDemoProduct } from '../core/demo-data';
import { findWatchlistItem, toProduct } from '../core/watchlist-state';
import type { WatchlistItem } from '../core/api-types';
import type { SpApiLookupClient } from './sp-api-client';

export function lookupLocalProduct(code: string, watchlist: readonly WatchlistItem[]): ResolvedProduct | undefined {
  const tracked = findWatchlistItem(watchlist, code);
  if (tracked) return { product: toProduct(tracked), source: tracked.source ?? (findDemoProduct(tracked.asin) ? 'demo' : 'csv') };
  const demo = findDemoProduct(code);
  return demo ? { product: demo, source: 'demo' } : undefined;
}

export async function lookupAvailableProduct(
  code: string, watchlist: readonly WatchlistItem[], liveClient?: SpApiLookupClient,
): Promise<{ resolved?: ResolvedProduct; liveFailed: boolean }> {
  let liveFailed = false;
  if (liveClient) {
    try {
      const product = await liveClient.lookupProductByCode(code);
      if (product) return { resolved: { product: { ...product, source: 'sp-api' }, source: 'sp-api' }, liveFailed };
    } catch {
      liveFailed = true;
    }
  }
  return { resolved: lookupLocalProduct(code, watchlist), liveFailed };
}
