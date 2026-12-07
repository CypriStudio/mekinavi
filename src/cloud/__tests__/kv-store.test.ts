import { afterEach, expect, it, vi } from 'vitest';
import { evaluateDemoProduct } from '../../core/ai-evaluation';
import { DEMO_PRODUCTS } from '../../core/demo-data';
import { KvStore } from '../kv-store';
import { fakeKv } from './fake-kv';

const key = 'mekinavi:store:v1';
const [product, otherProduct] = DEMO_PRODUCTS;

afterEach(() => vi.useRealTimers());

it.each([undefined, '   '])('未保存または空の値 (%s) からデモを読み込む', async (raw) => {
  const kv = fakeKv();
  if (raw !== undefined) await kv.put(key, raw);
  const { watchlist, alerts, aiHistory } = await new KvStore(kv).load();
  expect(watchlist.map(({ asin }) => asin)).toEqual(DEMO_PRODUCTS.map(({ asin }) => asin));
  expect(alerts).toEqual([]);
  expect(aiHistory).toEqual([]);
  expect(kv.put).toHaveBeenCalledTimes(raw === undefined ? 0 : 1);
});

it('監視商品の追加・編集・削除を別インスタンスでも読み込める', async () => {
  const kv = fakeKv();
  const added = { ...product, asin: 'B0CLOUD001' };
  await new KvStore(kv).upsertWatchlist(added, 1500, 3000);
  const editor = new KvStore(kv);
  expect(await editor.getWatchlist()).toContainEqual(expect.objectContaining({ asin: added.asin, cost: 1500, targetPrice: 3000 }));
  await editor.upsertWatchlist(added, 1800);
  const next = new KvStore(kv);
  expect(await next.getWatchlist()).toContainEqual(expect.objectContaining({ asin: added.asin, cost: 1800, targetPrice: 3000 }));
  expect(await next.removeWatchlist(added.asin)).toBe(true);
  expect((await new KvStore(kv).getWatchlist()).some(({ asin }) => asin === added.asin)).toBe(false);
});

it('アラート、既読状態、AI判定の履歴をKVに保存する', async () => {
  vi.useFakeTimers();
  const kv = fakeKv();
  const store = new KvStore(kv);
  await store.getWatchlist();
  const updatedAt = new Date().toISOString();
  vi.advanceTimersByTime(1000);
  const [alert] = await store.recordSnapshotAndAlerts([{ ...product, currentPrice: product.alertTarget }], updatedAt);
  expect(await new KvStore(kv).getAlerts()).toEqual([expect.objectContaining({ asin: product.asin, read: false })]);
  await new KvStore(kv).markAlertRead(alert.id);

  const verdict = evaluateDemoProduct(product);
  if (verdict.status !== 'ok') throw new Error('デモ判定に失敗しました。');
  const entry = {
    id: 'test-history', asin: product.asin, title: product.title, provider: 'demo' as const,
    verdict, evaluatedAt: new Date().toISOString(), cost: product.defaultCost,
  };
  await store.addAiHistory(entry);
  const reloaded = await new KvStore(kv).load();
  expect(reloaded.alerts).toEqual([{ ...alert, read: true }]);
  expect(reloaded.aiHistory).toEqual([entry]);
});

it('全件削除済みの保存データをデモで上書きしない', async () => {
  const kv = fakeKv();
  await kv.put(key, JSON.stringify({ watchlist: [], alerts: [], aiHistory: [] }));
  expect(await new KvStore(kv).getWatchlist()).toEqual([]);
});

it('壊れた保存データを上書きしない', async () => {
  const kv = fakeKv();
  await kv.put(key, '{"watchlist":[]}');
  await expect(new KvStore(kv).upsertWatchlist(product)).rejects.toThrow('KV の保存データの形式');
  expect(kv.put).toHaveBeenCalledTimes(1);
});

it('書き込みが429になった場合は再読込し、別のリクエストで保存された変更も反映する', async () => {
  vi.useFakeTimers();
  const kv = fakeKv();
  kv.put.mockRejectedValueOnce(new Error('KV PUT failed: 429 Too Many Requests'));
  const update = new KvStore(kv).upsertWatchlist(product, 1500);
  await vi.advanceTimersByTimeAsync(0);
  expect(kv.put).toHaveBeenCalledTimes(1);
  await new KvStore(kv).removeWatchlist(otherProduct.asin);
  await vi.advanceTimersByTimeAsync(1000);
  await expect(update).resolves.toMatchObject({ cost: 1500 });
  const saved = await new KvStore(kv).getWatchlist();
  expect(saved.find(({ asin }) => asin === product.asin)?.cost).toBe(1500);
  expect(saved.some(({ asin }) => asin === otherProduct.asin)).toBe(false);
});
