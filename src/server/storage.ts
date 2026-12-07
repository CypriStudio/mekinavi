/** 保存先に依存しないアプリのデータアクセス。 */
import type { AiHistoryEntry, PriceAlert, WatchlistItem } from '../core/api-types';
import type { Product } from '../core/demo-data';
import {
  createSeedData, markStoredAlertRead, recordPriceSnapshots, removeWatchlistItem, upsertWatchlistItem,
} from '../core/watchlist-state';
import type { AppStoreData } from '../core/watchlist-state';

export type { AppStoreData } from '../core/watchlist-state';

export interface StoreAdapter {
  load(): Promise<AppStoreData>;
  getWatchlist(): Promise<WatchlistItem[]>;
  upsertWatchlist(product: Product, cost?: number, targetPrice?: number): Promise<WatchlistItem>;
  removeWatchlist(asin: string): Promise<boolean>;
  recordSnapshotAndAlerts(snapshots: readonly Product[], updatedAt?: string): Promise<PriceAlert[]>;
  getAlerts(): Promise<PriceAlert[]>;
  markAlertRead(id: string): Promise<PriceAlert | undefined>;
  getAiHistory(): Promise<AiHistoryEntry[]>;
  addAiHistory(entry: AiHistoryEntry): Promise<void>;
}

export class MemoryStore implements StoreAdapter {
  private data?: AppStoreData;
  private pending: Promise<unknown> = Promise.resolve();
  private readonly seededAt = new Date().toISOString();

  constructor(private readonly seed?: AppStoreData) {}

  protected async readInitialData(): Promise<AppStoreData> {
    return this.seed ? structuredClone(this.seed) : createSeedData(this.seededAt);
  }

  protected async persist(_data: AppStoreData): Promise<void> {}

  protected async readDataForChange(): Promise<AppStoreData> {
    return this.data ??= await this.readInitialData();
  }

  protected retryWrite(_error: unknown): boolean | Promise<boolean> {
    return false;
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.pending.then(operation);
    this.pending = next.catch(() => {});
    return next;
  }

  async load(): Promise<AppStoreData> {
    return this.enqueue(async () => structuredClone(this.data ??= await this.readInitialData()));
  }

  private change<T>(mutate: (data: AppStoreData) => T): Promise<T> {
    return this.enqueue(async () => {
      const write = async () => {
        const next = structuredClone(await this.readDataForChange());
        const result = mutate(next);
        await this.persist(next);
        this.data = next;
        return structuredClone(result);
      };
      try {
        return await write();
      } catch (error) {
        if (await this.retryWrite(error)) return write();
        throw error;
      }
    });
  }

  async getWatchlist() {
    return (await this.load()).watchlist;
  }

  upsertWatchlist(product: Product, cost?: number, targetPrice?: number) {
    return this.change((data) => upsertWatchlistItem(data, product, cost, targetPrice));
  }

  removeWatchlist(asin: string) {
    return this.change((data) => removeWatchlistItem(data, asin));
  }

  recordSnapshotAndAlerts(snapshots: readonly Product[], updatedAt = new Date().toISOString()) {
    return this.change((data) => recordPriceSnapshots(data, snapshots, updatedAt));
  }

  async getAlerts() {
    return (await this.load()).alerts;
  }

  markAlertRead(id: string) {
    return this.change((data) => markStoredAlertRead(data, id));
  }

  async getAiHistory() {
    return (await this.load()).aiHistory;
  }

  addAiHistory(entry: AiHistoryEntry) {
    return this.change((data) => { data.aiHistory.unshift(entry); });
  }
}
