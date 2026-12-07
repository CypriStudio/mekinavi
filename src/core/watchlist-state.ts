/** デモと保存層で共通の監視リスト、スナップショット、アラート処理。 */
import type { AiHistoryEntry, AlertsResponse, PriceAlert, WatchlistItem, WatchlistResponse } from './api-types';
import { DEMO_PRODUCTS, normalizeProductCode } from './demo-data';
import type { Product } from './demo-data';
import { toHistoryPoint } from './product-snapshot';

export interface AppStoreData {
  watchlist: WatchlistItem[];
  alerts: PriceAlert[];
  aiHistory: AiHistoryEntry[];
}

export function createSeedData(updatedAt = new Date().toISOString()): AppStoreData {
  return {
    watchlist: DEMO_PRODUCTS.map((product) => ({
      ...structuredClone(product),
      cost: product.defaultCost, targetPrice: product.alertTarget,
      updatedAt, alertTriggered: false,
    })),
    alerts: [],
    aiHistory: [],
  };
}

export function findWatchlistItem(items: readonly WatchlistItem[], code: string): WatchlistItem | undefined {
  const normalized = normalizeProductCode(code);
  return normalized ? items.find(({ asin, jan }) => normalized === asin || normalized === jan) : undefined;
}

export function toProduct(item: WatchlistItem): Product {
  const { cost, targetPrice, updatedAt, alertTriggered, ...product } = item;
  return { ...product, defaultCost: cost, alertTarget: targetPrice };
}

export function watchlistResponse(data: Pick<AppStoreData, 'watchlist' | 'alerts'>): WatchlistResponse {
  return { watchlist: data.watchlist, unreadAlertCount: data.alerts.filter((alert) => !alert.read).length };
}

export function alertsResponse(data: Pick<AppStoreData, 'alerts'>): AlertsResponse {
  return { alerts: data.alerts, unreadAlertCount: data.alerts.filter((alert) => !alert.read).length };
}

export function upsertWatchlistItem(data: AppStoreData, product: Product, cost?: number, targetPrice?: number): WatchlistItem {
  const index = data.watchlist.findIndex(({ asin }) => asin === product.asin);
  const existing = data.watchlist[index];
  const nextCost = cost ?? existing?.cost ?? product.defaultCost;
  const nextTarget = targetPrice ?? existing?.targetPrice ?? product.alertTarget;
  const item: WatchlistItem = {
    ...(existing ?? product),
    cost: nextCost, targetPrice: nextTarget, defaultCost: nextCost, alertTarget: nextTarget,
    updatedAt: new Date().toISOString(),
    alertTriggered: existing?.targetPrice === nextTarget && existing.alertTriggered,
  };
  if (index === -1) data.watchlist.push(item);
  else data.watchlist[index] = item;
  return item;
}

export function removeWatchlistItem(data: AppStoreData, asin: string): boolean {
  const index = data.watchlist.findIndex((item) => item.asin === normalizeProductCode(asin));
  if (index === -1) return false;
  data.watchlist.splice(index, 1);
  return true;
}

function updateHistory(item: WatchlistItem, snapshot: Product, date: string): Product['history'] {
  const points = item.history[90].filter((point) => point.date < date);
  points.push(toHistoryPoint(snapshot, date));
  const recent = (days: number) => {
    const cutoff = new Date(Date.parse(date) - (days - 1) * 86_400_000).toISOString().slice(0, 10);
    return points.filter((point) => point.date >= cutoff);
  };
  return { 7: recent(7), 30: recent(30), 90: recent(90) };
}

export function recordPriceSnapshots(data: AppStoreData, snapshots: readonly Product[], updatedAt: string): PriceAlert[] {
  const newAlerts: PriceAlert[] = [];
  for (const snapshot of snapshots) {
    const index = data.watchlist.findIndex(({ asin }) => asin === snapshot.asin);
    const item = data.watchlist[index];
    if (!item || item.updatedAt > updatedAt || snapshot.currentPrice <= 0 || snapshot.pricingStatus === 'unavailable') continue;

    const history = updateHistory(item, snapshot, updatedAt.slice(0, 10));
    const reachedTarget = item.targetPrice > 0 && snapshot.currentPrice <= item.targetPrice;
    data.watchlist[index] = {
      ...item, ...snapshot, jan: snapshot.jan || item.jan, history, updatedAt, alertTriggered: reachedTarget,
      cost: item.cost, targetPrice: item.targetPrice, defaultCost: item.cost, alertTarget: item.targetPrice,
      averagePrice30d: Math.round(history[30].reduce((total, point) => total + point.buyBox, 0) / history[30].length),
    };
    if (reachedTarget && !item.alertTriggered) {
      newAlerts.push({
        id: crypto.randomUUID(), asin: item.asin, title: snapshot.title,
        currentPrice: snapshot.currentPrice, targetPrice: item.targetPrice, triggeredAt: updatedAt, read: false,
      });
    }
  }
  data.alerts.unshift(...newAlerts);
  return newAlerts;
}

export function markStoredAlertRead(data: AppStoreData, id: string): PriceAlert | undefined {
  const alert = data.alerts.find((entry) => entry.id === id);
  if (alert) alert.read = true;
  return alert;
}

export function simulateDemoSnapshot(item: WatchlistItem, random = Math.random): Product {
  const price = item.currentPrice;
  if (price <= 0) return toProduct(item);
  const reference = DEMO_PRODUCTS.find(({ asin }) => asin === item.asin);
  const movement = price <= (reference?.currentPrice ?? price) * 0.93 ? 1 : -1;
  const delta = movement * Math.max(1, Math.round(price * (0.02 + random() * 0.02)));
  const rankDelta = Math.round(item.salesRank * (random() - 0.5) * 0.1);
  return {
    ...toProduct(item),
    currentPrice: Math.max(1, price + delta),
    newLow: item.newLow > 0 ? Math.max(1, item.newLow + delta) : 0,
    salesRank: item.salesRank > 0 ? Math.max(1, item.salesRank + rankDelta) : 0,
  };
}
