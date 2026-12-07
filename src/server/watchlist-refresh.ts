/** 手動更新と定期更新で共通の価格監視処理。 */
import type { WatchlistRefreshResponse } from '../core/api-types';
import type { Product } from '../core/demo-data';
import { simulateDemoSnapshot, watchlistResponse } from '../core/watchlist-state';
import type { AlertNotifier } from './notifier';
import type { SpApiLookupClient } from './sp-api-client';
import type { StoreAdapter } from './storage';

interface RefreshOptions {
  store: StoreAdapter;
  liveClient?: SpApiLookupClient;
  notifier?: AlertNotifier;
}

export async function refreshWatchlistItems({ store, liveClient, notifier }: RefreshOptions): Promise<WatchlistRefreshResponse> {
  const watchlist = await store.getWatchlist();
  const updatedAt = new Date().toISOString();
  const snapshots: Product[] = [];
  const skippedAsins: string[] = [];

  for (const item of watchlist) {
    const snapshot = liveClient
      ? await liveClient.lookupProductByCode(item.asin).catch(() => null)
      : item.source === 'sp-api' ? null : simulateDemoSnapshot(item);
    if (snapshot && snapshot.asin === item.asin && snapshot.currentPrice > 0 && snapshot.pricingStatus !== 'unavailable') {
      snapshots.push(liveClient ? { ...snapshot, source: 'sp-api' } : snapshot);
    } else skippedAsins.push(item.asin);
  }

  const newAlerts = snapshots.length ? await store.recordSnapshotAndAlerts(snapshots, updatedAt) : [];
  const data = await store.load();
  const requestedAsins = new Set(snapshots.map(({ asin }) => asin));
  const updatedCount = data.watchlist.filter((item) => item.updatedAt === updatedAt && requestedAsins.has(item.asin)).length;
  if (notifier) await Promise.allSettled(newAlerts.map(async (alert) => notifier(alert)));
  return { ...watchlistResponse(data), updatedCount, newAlerts, skippedAsins };
}
