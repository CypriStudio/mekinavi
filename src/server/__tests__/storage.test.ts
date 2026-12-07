import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { evaluateDemoProduct } from '../../core/ai-evaluation';
import { DEMO_PRODUCTS } from '../../core/demo-data';
import { JsonFileStore } from '../json-file-store';
import { MemoryStore } from '../storage';

const [product] = DEMO_PRODUCTS;
const tempDirectories: string[] = [];

async function tempStorePath() {
  const directory = await mkdtemp(join(tmpdir(), 'sedori-test-'));
  tempDirectories.push(directory);
  return join(directory, 'data', 'store.json');
}

afterEach(async () => {
  await Promise.all(tempDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

const demoVerdict = evaluateDemoProduct(product);
if (demoVerdict.status !== 'ok') throw new Error('デモ判定を取得できませんでした。');

describe.each([
  { name: 'MemoryStore', create: async () => new MemoryStore() },
  { name: 'JsonFileStore', create: async () => new JsonFileStore(await tempStorePath()) },
])('$name', ({ create }) => {
  it('シード、監視商品の更新・追加・削除を扱う', async () => {
    const store = await create();
    expect(await store.getWatchlist()).toHaveLength(DEMO_PRODUCTS.length);
    const original = (await store.getWatchlist())[0];
    original.history[90] = [];
    expect((await store.getWatchlist())[0].history[90]).toHaveLength(90);
    const updated = await store.upsertWatchlist(product, 0, 4000);
    expect(updated).toMatchObject({ cost: 0, targetPrice: 4000, alertTriggered: false });
    expect((await store.upsertWatchlist(product, 50)).targetPrice).toBe(4000);
    const added = { ...product, asin: 'B0TEST0001' };
    await store.upsertWatchlist(added);
    expect(await store.removeWatchlist(added.asin.toLowerCase())).toBe(true);
    expect(await store.removeWatchlist(added.asin)).toBe(false);
  });

  it('価格到達を一度記録し、上昇後の再到達を記録できる', async () => {
    const store = await create();
    await store.upsertWatchlist(product, 2000, 4000);
    const snapshots = [{ ...product, currentPrice: 4000 }];
    const simultaneous = await Promise.all([
      store.recordSnapshotAndAlerts(snapshots), store.recordSnapshotAndAlerts(snapshots),
    ]);
    expect(simultaneous.flat()).toHaveLength(1);
    const [alert] = await store.getAlerts();
    expect(alert).toMatchObject({ asin: product.asin, currentPrice: 4000, targetPrice: 4000, read: false });
    expect(await store.markAlertRead(alert.id)).toMatchObject({ read: true });
    const [{ history, averagePrice30d }] = await store.getWatchlist();
    expect(history[90].at(-1)?.buyBox).toBe(4000);
    expect(new Set(history[90].map(({ date }) => date)).size).toBe(history[90].length);
    expect(averagePrice30d).toBeGreaterThan(0);
    await store.recordSnapshotAndAlerts([{ ...product, currentPrice: 4100 }]);
    expect(await store.recordSnapshotAndAlerts(snapshots)).toHaveLength(1);
    expect(await store.getAlerts()).toHaveLength(2);
  });

  it('取得失敗の価格で履歴やアラートを変更しない', async () => {
    const store = await create();
    const before = await store.getWatchlist();
    expect(await store.recordSnapshotAndAlerts([{ ...product, currentPrice: 0, pricingStatus: 'unavailable' }])).toEqual([]);
    expect(await store.getWatchlist()).toEqual(before);
  });
});

it('JSON を再読込して監視設定、アラート、判定履歴を復元する', async () => {
  const path = await tempStorePath();
  const store = new JsonFileStore(path);
  expect(await store.getWatchlist()).toHaveLength(DEMO_PRODUCTS.length);
  const entry = {
    id: 'history-test', asin: product.asin, title: product.title, provider: 'demo' as const,
    verdict: demoVerdict, evaluatedAt: new Date().toISOString(), cost: 1800,
  };
  await Promise.all([
    store.upsertWatchlist(product, 1800, product.currentPrice),
    store.addAiHistory(entry),
  ]);
  const [alert] = await store.recordSnapshotAndAlerts([product]);
  await store.markAlertRead(alert.id);

  const reopened = new JsonFileStore(path);
  expect(await reopened.getAiHistory()).toEqual([entry]);
  expect(await reopened.getWatchlist()).toMatchObject([{ cost: 1800, alertTriggered: true }, ...DEMO_PRODUCTS.slice(1)]);
  expect(await reopened.getAlerts()).toEqual([{ ...alert, read: true }]);
  expect(JSON.parse(await readFile(path, 'utf8')).aiHistory).toHaveLength(1);
  expect(await readdir(join(path, '..'))).toEqual(['store.json']);
});

it('書き込みに失敗した変更を取り消し、同じインスタンスで再試行できる', async () => {
  class FailingStore extends MemoryStore {
    override async persist() {
      if (this.fail) throw new Error('test write failure');
    }
    fail = true;
  }
  const store = new FailingStore();
  await expect(store.upsertWatchlist(product, 1234)).rejects.toThrow('test write failure');
  expect((await store.getWatchlist())[0].cost).toBe(product.defaultCost);
  store.fail = false;
  expect((await store.upsertWatchlist(product, 1234)).cost).toBe(1234);
});
