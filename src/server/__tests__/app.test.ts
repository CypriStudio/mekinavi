/** HonoルートをHTTPサーバーなしで確認する。 */
import { describe, expect, it, vi } from 'vitest';
import { DEMO_PRODUCTS } from '../../core/demo-data';
import { createSeedData } from '../../core/watchlist-state';
import { app, createApp } from '../app';
import { MemoryStore } from '../storage';

const [product] = DEMO_PRODUCTS;

function post(target: ReturnType<typeof createApp>, path: string, body?: unknown) {
  return target.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function evaluate(body: unknown, target = app) {
  return post(target, '/api/ai/evaluate', body);
}

describe('Hono API', () => {
  it('ヘルスチェックでモードとAI設定を返す', async () => {
    const response = await app.request('/api/health');
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: 'ok', mode: 'demo', dataSource: 'demo', runtime: 'local',
      spApiConfigured: false, aiProviders: { demo: 'ready', gemini: 'needsSetup', cli: 'unavailable' },
    });
  });

  it('ローカル版は合言葉なしで利用できる', async () => {
    const response = await app.request('/api/auth/session');
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ required: false, authenticated: true });
  });

  it('商品一覧を返す', async () => {
    const response = await app.request('/api/products');
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ dataSource: 'demo', products: DEMO_PRODUCTS });
  });

  it.each([product.asin.toLowerCase(), product.jan])('コード %s で商品と一次判定を返す', async (code) => {
    const response = await app.request(`/api/products/lookup?code=${code}`);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      product: { asin: product.asin }, screening: { verdict: '有望' },
    });
  });

  it('空欄の検索を400、見つからない商品を404で返す', async () => {
    expect((await app.request('/api/products/lookup')).status).toBe(400);
    expect((await app.request('/api/products/lookup?code=UNKNOWN')).status).toBe(404);
  });

  it('デモAIが構造化判定を返し、変更された仕入れ費用も反映する', async () => {
    const response = await evaluate({ asin: product.asin, provider: 'demo' });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      status: 'ok', provider: 'demo', rank: 'A', screening: '有望', maxPurchasePrice: 2829,
      risks: [expect.any(String), expect.any(String), expect.any(String)],
    });
    const expensive = await evaluate({ asin: product.asin, provider: 'demo', cost: 3500 });
    await expect(expensive.json()).resolves.toMatchObject({ rank: 'D', screening: 'NG除外' });
    const withSnapshot = await evaluate({ asin: product.asin, provider: 'demo', product });
    await expect(withSnapshot.json()).resolves.toMatchObject({ rank: 'A', maxPurchasePrice: 2829 });
  });

  it.each(['gemini', 'cli'])('未設定の %s はセットアップ案内を返す', async (provider) => {
    const response = await evaluate({ asin: product.asin, provider });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      status: 'needsSetup', provider, needsSetup: true, setupSteps: expect.arrayContaining([expect.any(String)]),
    });
  });

  it('liveモードとGemini設定を、キーを含めずに返す', async () => {
    const target = createApp({
      runtimeMode: 'live', geminiApiKey: 'test-only',
      fetchImpl: vi.fn().mockResolvedValue(Response.json({}, { status: 403 })),
    });
    const health = await target.request('/api/health');
    await expect(health.json()).resolves.toMatchObject({ mode: 'live', dataSource: 'demo', aiProviders: { gemini: 'ready' } });
    const evaluation = await evaluate({ asin: product.asin, provider: 'gemini' }, target);
    await expect(evaluation.json()).resolves.toMatchObject({ status: 'unavailable', needsSetup: false });
  });

  it('不正な接続先、金額、商品コードを拒否する', async () => {
    expect((await evaluate({ asin: product.asin, provider: 'unknown' })).status).toBe(400);
    expect((await evaluate({ asin: product.asin, provider: 'demo', cost: -1 })).status).toBe(400);
    expect((await evaluate({ asin: product.asin, provider: 'demo', cost: 10.5 })).status).toBe(400);
    expect((await evaluate({ asin: 'UNKNOWN', provider: 'demo' })).status).toBe(404);
  });
});

describe('Phase 3A API', () => {
  it('JAN で監視設定を更新し、商品一覧に反映して削除できる', async () => {
    const target = createApp();
    await expect((await target.request('/api/watchlist')).json()).resolves.toMatchObject({
      watchlist: expect.arrayContaining([expect.objectContaining({ asin: product.asin, cost: product.defaultCost })]),
      unreadAlertCount: 0,
    });
    const updated = await post(target, '/api/watchlist', { code: product.jan, cost: 2500, targetPrice: 3500 });
    await expect(updated.json()).resolves.toMatchObject({ item: { asin: product.asin, cost: 2500, targetPrice: 3500 } });
    await expect((await target.request('/api/products')).json()).resolves.toMatchObject({
      products: expect.arrayContaining([expect.objectContaining({ asin: product.asin, defaultCost: 2500, alertTarget: 3500 })]),
    });
    const path = `/api/watchlist/${product.asin.toLowerCase()}`;
    await expect((await target.request(path, { method: 'DELETE' })).json()).resolves.toEqual({ removed: true });
    await expect((await target.request(path, { method: 'DELETE' })).json()).resolves.toEqual({ removed: false });
    expect((await post(target, '/api/watchlist', { asin: product.asin, targetPrice: -1 })).status).toBe(400);
    expect((await post(target, '/api/watchlist', { asin: 'UNKNOWN' })).status).toBe(404);
  });

  it('デモ更新で価格と履歴を保存し、アラートを一度通知して既読にできる', async () => {
    const notifier = vi.fn().mockRejectedValue(new Error('webhook failure'));
    const seed = createSeedData();
    const target = createApp({ notifier, store: new MemoryStore({ ...seed, watchlist: seed.watchlist.slice(0, 1) }) });
    await post(target, '/api/watchlist', { asin: product.asin, targetPrice: product.currentPrice });
    const refresh = await post(target, '/api/watchlist/refresh');
    expect(refresh.status).toBe(200);
    const refreshed = await refresh.json();
    expect(refreshed).toMatchObject({ updatedCount: 1, unreadAlertCount: 1, skippedAsins: [] });
    const [alert] = refreshed.newAlerts;
    expect(alert).toMatchObject({ asin: product.asin, read: false });
    expect(alert.currentPrice).toBeLessThan(product.currentPrice);
    const item = refreshed.watchlist.find(({ asin }: { asin: string }) => asin === product.asin);
    expect(item.history[7].at(-1).buyBox).toBe(alert.currentPrice);
    expect(notifier).toHaveBeenCalledExactlyOnceWith(alert);
    await expect((await post(target, '/api/watchlist/refresh')).json()).resolves.toMatchObject({ newAlerts: [] });
    expect(notifier).toHaveBeenCalledTimes(1);
    const read = await post(target, `/api/alerts/${alert.id}/read`);
    await expect(read.json()).resolves.toMatchObject({ alert: { read: true } });
    await expect((await target.request('/api/alerts')).json()).resolves.toMatchObject({ unreadAlertCount: 0, alerts: [{ read: true }] });
    expect((await post(target, '/api/alerts/missing/read')).status).toBe(404);
  });

  it('live の商品検索を優先し、失敗時は既知の商品へフォールバックする', async () => {
    const liveProduct = { ...product, currentPrice: 4500, source: 'sp-api' as const };
    const lookupProductByCode = vi.fn().mockResolvedValueOnce(liveProduct).mockRejectedValue(new Error('offline'));
    const target = createApp({ runtimeMode: 'live', spApiClient: { lookupProductByCode } });
    await expect((await target.request('/api/health')).json()).resolves.toMatchObject({ spApiConfigured: true, dataSource: 'live' });
    const path = `/api/products/lookup?code=${product.asin}`;
    await expect((await target.request(path)).json()).resolves.toMatchObject({ product: { currentPrice: 4500 } });
    await expect((await target.request(path)).json()).resolves.toMatchObject({ product: { currentPrice: product.currentPrice } });
    expect((await target.request('/api/products/lookup?code=B0TEST9999')).status).toBe(502);
    const demo = createApp({ spApiClient: { lookupProductByCode } });
    await demo.request(path);
    expect(lookupProductByCode).toHaveBeenCalledTimes(3);
  });

  it('live の更新で有効な価格だけを保存し、取得失敗の ASIN を返す', async () => {
    const lookupProductByCode = vi.fn(async (asin: string) => asin === product.asin
      ? { ...product, currentPrice: 3500, salesRank: 1200 } : null);
    const target = createApp({ runtimeMode: 'live', spApiClient: { lookupProductByCode } });
    const body = await (await post(target, '/api/watchlist/refresh')).json();
    expect(body.watchlist[0]).toMatchObject({ currentPrice: 3500, salesRank: 1200 });
    expect(body.newAlerts).toMatchObject([{ asin: product.asin, currentPrice: 3500 }]);
    expect(body.skippedAsins).toEqual(DEMO_PRODUCTS.slice(1).map(({ asin }) => asin));
  });

  it('デモ更新で保存済みの実価格をシミュレーションで上書きしない', async () => {
    const store = new MemoryStore({ watchlist: [], alerts: [], aiHistory: [] });
    const realProduct = { ...product, asin: 'B0TEST0001', currentPrice: 6500, source: 'sp-api' as const };
    const target = createApp({ store });
    await expect((await post(target, '/api/watchlist', { product: realProduct })).json())
      .resolves.toMatchObject({ item: { asin: realProduct.asin, source: 'sp-api' } });
    const response = await post(target, '/api/watchlist/refresh');
    await expect(response.json()).resolves.toMatchObject({
      updatedCount: 0, skippedAsins: [realProduct.asin], watchlist: [{ currentPrice: 6500 }], newAlerts: [],
    });
  });

  it('監視リストとスナップショットで判定し、成功だけを履歴に保存する', async () => {
    const target = createApp();
    await post(target, '/api/watchlist', { asin: product.asin, cost: 2550 });
    await evaluate({ asin: product.asin, provider: 'demo' }, target);
    await evaluate({ asin: product.asin, provider: 'gemini' }, target);
    const snapshot = { ...product, asin: 'B0TEST0001', title: 'CSVからの仕入れ候補', currentPrice: 5000 };
    const evaluation = await evaluate({ asin: snapshot.asin, product: snapshot, provider: 'demo', cost: 2000 }, target);
    await expect(evaluation.json()).resolves.toMatchObject({ status: 'ok' });
    expect((await evaluate({ asin: product.asin, product: snapshot, provider: 'demo' }, target)).status).toBe(400);
    await expect((await target.request('/api/ai/history')).json()).resolves.toMatchObject({ aiHistory: [
      { asin: snapshot.asin, title: snapshot.title, cost: 2000, provider: 'demo', verdict: { status: 'ok' } },
      { asin: product.asin, cost: 2550, provider: 'demo' },
    ] });
  });

  it('CSV をデモ・CSV データで補完し、異常行を分離する', async () => {
    const target = createApp();
    const response = await post(target, '/api/enrich/csv', {
      csvText: `ASIN,商品名,カート,参考価格\n${product.asin},サンプル,3900,4100\nB0TEST0001,CSV商品,3000,3200\nNG,エラー,100,100`,
      defaultCostRatio: 0.4,
    });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ rows: [
      { asin: product.asin, source: 'demo', currentPrice: 4280, keepaAvgPrice: 4100, estimatedCost: 1712, fbaFee: 951 },
      { asin: 'B0TEST0001', source: 'csv', currentPrice: 3000, estimatedCost: 1200, profit: 1050, roi: 87.5,
        margin: 35, screening: '要注意', product: { gating: 'unknown' } },
    ], issues: [{ row: 4 }] });
    expect((await post(target, '/api/enrich/csv', { csvText: '商品名\n商品' })).status).toBe(400);
    expect((await post(target, '/api/enrich/csv', { csvText: 'ASIN', defaultCostRatio: 1.5 })).status).toBe(400);
  });

  it('CSV の実 API 補完で規制と手数料を反映し、重複 ASIN を再検索しない', async () => {
    const lookupProductByCode = vi.fn().mockResolvedValue({
      ...product, gating: 'restricted', restrictionReason: '承認が必要です。', fees: { ...product.fees, total: 900 },
    });
    const target = createApp({ runtimeMode: 'live', spApiClient: { lookupProductByCode } });
    const response = await post(target, '/api/enrich/csv', { csvText: `ASIN,New\n${product.asin},3900\n${product.asin},4000` });
    const { rows } = await response.json();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ source: 'sp-api', fbaFee: 900, restricted: true, restrictionReason: '承認が必要です。', screening: 'NG除外' });
    expect(lookupProductByCode).toHaveBeenCalledExactlyOnceWith(product.asin);
  });

  it('外部オリジンからの書き込みを拒否する', async () => {
    const response = await createApp().request('/api/watchlist/refresh', {
      method: 'POST', headers: { Origin: 'https://example.test' },
    });
    expect(response.status).toBe(403);
  });

  describe('ローカル開発時のオリジン検証', () => {
    const apiOrigin = 'http://127.0.0.1:8787';
    const allowedOrigins = ['http://127.0.0.1:5173', 'http://localhost:5173'];

    it.each([
      ...allowedOrigins.map((origin) => ({ origin, status: 200 })),
      { origin: apiOrigin, status: 200 },
      { origin: 'https://example.test', status: 403 },
      { origin: 'http://localhost:5174', status: 403 },
    ])('$origin からの POST と DELETE に $status を返す', async ({ origin, status }) => {
      const target = createApp({ allowedOrigins });
      const response = await target.request(`${apiOrigin}/api/watchlist`, {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ asin: product.asin }),
      });
      expect(response.status).toBe(status);

      const deletion = await target.request(`${apiOrigin}/api/watchlist/${product.asin}`, {
        method: 'DELETE', headers: { Origin: origin },
      });
      expect(deletion.status).toBe(status);
    });
  });
});
