/** API 停止時のデモ状態。ブラウザー保存を利用できない場合はセッション中に保持する。 */
import type { AiHistoryEntry, CsvEnrichmentRequest, CsvEnrichmentResponse, WatchlistUpsertRequest } from './api-types';
import { getBrowserStorage, readPreference, writePreference } from './browser-storage';
import { enrichKeepaRow, prepareCsvEnrichment, unresolvedCsvIssue } from './csv-enrichment';
import { findDemoProduct, normalizeProductCode } from './demo-data';
import {
  alertsResponse, createSeedData, findWatchlistItem, markStoredAlertRead, recordPriceSnapshots,
  removeWatchlistItem, simulateDemoSnapshot, toProduct, upsertWatchlistItem, watchlistResponse,
} from './watchlist-state';
import type { AppStoreData } from './watchlist-state';

const storageKey = 'mekinavi:offline-demo';
let state: AppStoreData | undefined;

function data(): AppStoreData {
  if (state) return state;
  try {
    const saved = JSON.parse(
      readPreference(getBrowserStorage(), storageKey, 'sedoripulse:offline-demo') ?? 'null',
    ) as AppStoreData | null;
    if (Array.isArray(saved?.watchlist) && Array.isArray(saved.alerts) && Array.isArray(saved.aiHistory)) {
      return state = saved;
    }
  } catch {
    // 保存データの初期化はデモ状態に限定する。
  }
  return state = createSeedData();
}

function change<T>(apply: (current: AppStoreData) => T): T {
  const result = apply(data());
  writePreference(getBrowserStorage(), storageKey, JSON.stringify(data()));
  return structuredClone(result);
}

export function lookupOfflineProduct(code: string) {
  const item = findWatchlistItem(data().watchlist, code);
  return item ? toProduct(item) : findDemoProduct(code);
}

export function offlineWatchlist() {
  return structuredClone(watchlistResponse(data()));
}

export function offlineUpsert(request: WatchlistUpsertRequest) {
  const code = normalizeProductCode(request.code ?? request.asin ?? request.product?.asin ?? '');
  const product = lookupOfflineProduct(code) ?? request.product;
  if (!product || (product.asin !== code && product.jan !== code)) throw new Error('監視登録する商品が見つかりませんでした。');
  for (const value of [request.cost, request.targetPrice]) {
    if (value !== undefined && (!Number.isSafeInteger(value) || value < 0)) {
      throw new Error('仕入れ額と目標価格は0円以上の整数で入力してください。');
    }
  }
  return change((current) => ({ item: upsertWatchlistItem(current, product, request.cost, request.targetPrice) }));
}

export function offlineDelete(asin: string) {
  return change((current) => ({ removed: removeWatchlistItem(current, asin) }));
}

export function offlineRefresh() {
  return change((current) => {
    const snapshots = current.watchlist.map((item) => simulateDemoSnapshot(item));
    const updatedAt = new Date().toISOString();
    const newAlerts = recordPriceSnapshots(current, snapshots, updatedAt);
    const skippedAsins = snapshots.filter((product) => product.currentPrice <= 0 || product.pricingStatus === 'unavailable')
      .map(({ asin }) => asin);
    const updatedCount = current.watchlist.filter((item) => item.updatedAt === updatedAt && !skippedAsins.includes(item.asin)).length;
    return { ...watchlistResponse(current), updatedCount, newAlerts, skippedAsins };
  });
}

export function offlineAlerts() {
  return structuredClone(alertsResponse(data()));
}

export function offlineReadAlert(id: string) {
  return change((current) => {
    const alert = markStoredAlertRead(current, id);
    if (!alert) throw new Error('該当するアラートが見つかりませんでした。');
    return { alert };
  });
}

export function offlineAiHistory() {
  return { aiHistory: structuredClone(data().aiHistory) };
}

export function addOfflineAiHistory(entry: AiHistoryEntry) {
  change((current) => { current.aiHistory.unshift(entry); });
}

export function offlineCsvEnrichment(request: CsvEnrichmentRequest): CsvEnrichmentResponse {
  const parsed = prepareCsvEnrichment(request);
  const result: CsvEnrichmentResponse = { rows: [], issues: parsed.issues };
  for (const row of parsed.rows) {
    const product = (row.asin && lookupOfflineProduct(row.asin)) || (row.jan && lookupOfflineProduct(row.jan));
    const resolved = product ? { product, source: product.source ?? ('demo' as const) } : undefined;
    const enriched = enrichKeepaRow(row, parsed.defaultCostRatio, resolved);
    if (enriched) result.rows.push(enriched);
    else result.issues.push(unresolvedCsvIssue(row));
  }
  result.issues.sort((a, b) => a.row - b.row);
  return result;
}
