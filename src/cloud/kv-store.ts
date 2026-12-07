/** リクエストごとに Cloudflare KV から状態を読み込む保存アダプター。 */
import { MemoryStore } from '../server/storage';
import type { AppStoreData } from '../server/storage';
import type { KvNamespaceLike } from './types';

const storageKey = 'mekinavi:store:v1';

export class KvStore extends MemoryStore {
  constructor(private readonly namespace: KvNamespaceLike) {
    super();
  }

  protected override async readInitialData(): Promise<AppStoreData> {
    const raw = await this.namespace.get(storageKey);
    if (!raw?.trim()) return super.readInitialData();

    const data = JSON.parse(raw) as AppStoreData | null;
    if (!Array.isArray(data?.watchlist) || !Array.isArray(data.alerts) || !Array.isArray(data.aiHistory)) {
      throw new Error('KV の保存データの形式を確認してください。');
    }
    return data;
  }

  protected override readDataForChange(): Promise<AppStoreData> {
    // 商品取得などの待機中に保存された変更を取り込んでから更新する。
    return this.readInitialData();
  }

  protected override persist(data: AppStoreData): Promise<void> {
    return this.namespace.put(storageKey, JSON.stringify(data));
  }

  protected override async retryWrite(error: unknown): Promise<boolean> {
    if (!(error instanceof Error) || !error.message.includes('KV PUT failed: 429')) return false;
    // KV は同じキーへ毎秒1回書き込める。最新の状態から変更をやり直す。
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    return true;
  }
}
