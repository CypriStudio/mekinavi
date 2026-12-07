/** サーバー切断と、APIが返した入力エラーを区別する。 */
import { afterEach, expect, it, vi } from 'vitest';
import {
  deleteWatchlist, enrichCsv, evaluateAi, getAiHistory, getAlerts, getHealth, getProducts, getWatchlist,
  lookupProduct, markAlertRead, refreshWatchlist, upsertWatchlist,
} from '../api-client';
import { DEMO_PRODUCTS } from '../demo-data';

const [product] = DEMO_PRODUCTS;
afterEach(() => vi.unstubAllGlobals());

it('接続できない場合は商品検索とAIデモ判定を継続する', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  await expect(getHealth()).resolves.toMatchObject({ status: 'offline', mode: 'demo' });
  await expect(getProducts()).resolves.toEqual({ dataSource: 'demo', products: DEMO_PRODUCTS });
  await expect(lookupProduct(product.jan)).resolves.toMatchObject({ product: { asin: product.asin } });
  await expect(lookupProduct('UNKNOWN')).resolves.toBeNull();
  await expect(evaluateAi({ asin: product.asin, provider: 'demo' })).resolves.toMatchObject({ status: 'ok' });
  await expect(evaluateAi({ asin: product.asin, provider: 'gemini' }))
    .resolves.toMatchObject({ status: 'unavailable', provider: 'gemini' });
});

it('APIが返した入力エラーをサンプル結果で上書きしない', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: '入力エラー' }, { status: 400 })));
  await expect(lookupProduct('')).rejects.toThrow('入力エラー');
});

it('API切断中も監視設定・通知・判定履歴・CSVをデモで試せる', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
  const watchlist = await getWatchlist();
  expect(watchlist.watchlist).toHaveLength(DEMO_PRODUCTS.length);
  const update = await upsertWatchlist({ code: product.jan, targetPrice: product.currentPrice });
  expect(update.item.targetPrice).toBe(product.currentPrice);
  const { newAlerts } = await refreshWatchlist();
  const [alert] = newAlerts;
  expect(alert.asin).toBe(product.asin);
  expect((await getAlerts()).unreadAlertCount).toBe(1);
  expect((await markAlertRead(alert.id)).alert.read).toBe(true);
  await evaluateAi({ asin: product.asin, provider: 'demo', cost: 2000 });
  expect((await getAiHistory()).aiHistory[0]).toMatchObject({ asin: product.asin, cost: 2000 });
  expect((await enrichCsv({ csvText: `ASIN,New\n${product.asin},3990` })).rows[0]).toMatchObject({ source: 'demo' });
  expect((await deleteWatchlist(product.asin)).removed).toBe(true);
  expect((await getWatchlist()).watchlist).toHaveLength(DEMO_PRODUCTS.length - 1);
});
