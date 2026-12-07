/** サーバー切断と、APIが返した入力エラーを区別する。 */
import { afterEach, expect, it, vi } from 'vitest';
import {
  deleteWatchlist, enrichCsv, evaluateAi, getAiHistory, getAlerts, getAuthSession, getHealth, getProducts, getWatchlist,
  loginCloud, logoutCloud, lookupProduct, markAlertRead, refreshWatchlist, subscribeToAuthRequired, upsertWatchlist,
} from '../api-client';
import { DEMO_PRODUCTS } from '../demo-data';

const [product] = DEMO_PRODUCTS;
afterEach(() => vi.unstubAllGlobals());

it('接続できない場合は商品検索とAIデモ判定を継続する', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  await expect(getAuthSession()).resolves.toEqual({ required: false, authenticated: true });
  await expect(getHealth()).resolves.toMatchObject({ status: 'offline', mode: 'demo' });
  await expect(getProducts()).resolves.toEqual({ dataSource: 'demo', products: DEMO_PRODUCTS });
  await expect(lookupProduct(product.jan)).resolves.toMatchObject({ product: { asin: product.asin } });
  await expect(lookupProduct('UNKNOWN')).resolves.toBeNull();
  await expect(evaluateAi({ asin: product.asin, provider: 'demo' })).resolves.toMatchObject({ status: 'ok' });
  await expect(evaluateAi({ asin: product.asin, provider: 'gemini' }))
    .resolves.toMatchObject({ status: 'unavailable', provider: 'gemini' });
});

it('認証が必要な401をオフラインデモに切り替えず、ログイン画面に通知する', async () => {
  const listener = vi.fn();
  const unsubscribe = subscribeToAuthRequired(listener);
  try {
    const protectedApi = vi.fn().mockImplementation(() => Response.json({ error: 'ログインが必要です。', authRequired: true }, { status: 401 }));
    vi.stubGlobal('fetch', protectedApi);
    await expect(getHealth()).rejects.toMatchObject({ status: 401, message: 'ログインが必要です。' });
    await expect(refreshWatchlist()).rejects.toMatchObject({ status: 401 });
    expect(listener).toHaveBeenCalledTimes(2);
    protectedApi.mockResolvedValueOnce(new Response('Unauthorized', { status: 401 }));
    await expect(getWatchlist()).rejects.toMatchObject({ status: 401 });
  } finally {
    unsubscribe();
  }
});

it('合言葉をJSONで送り、サーバーの認証状態とログインエラーを返す', async () => {
  const fetchApi = vi.fn()
    .mockResolvedValueOnce(Response.json({ required: true, authenticated: false }))
    .mockResolvedValueOnce(Response.json({ error: '合言葉が違います。' }, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ required: true, authenticated: true }))
    .mockResolvedValueOnce(Response.json({ required: true, authenticated: false }));
  vi.stubGlobal('fetch', fetchApi);
  await expect(getAuthSession()).resolves.toEqual({ required: true, authenticated: false });
  await expect(loginCloud('間違い')).rejects.toThrow('合言葉が違います。');
  await expect(loginCloud('テスト用')).resolves.toEqual({ required: true, authenticated: true });
  expect(fetchApi).toHaveBeenNthCalledWith(3, '/api/auth/login', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ passcode: 'テスト用' }),
  }));
  await expect(logoutCloud()).resolves.toEqual({ required: true, authenticated: false });
  expect(fetchApi).toHaveBeenLastCalledWith('/api/auth/logout', { method: 'POST' });
});

it('ログイン前に送ったリクエストから401が遅れて届いても画面をロックし直さない', async () => {
  let finishRequest!: (response: Response) => void;
  const pending = new Promise<Response>((resolve) => { finishRequest = resolve; });
  const fetchApi = vi.fn()
    .mockReturnValueOnce(pending)
    .mockResolvedValueOnce(Response.json({ required: true, authenticated: true }));
  vi.stubGlobal('fetch', fetchApi);
  const listener = vi.fn();
  const unsubscribe = subscribeToAuthRequired(listener);
  try {
    const watchlist = getWatchlist();
    await loginCloud('テスト用');
    finishRequest(Response.json({ authRequired: true }, { status: 401 }));
    await expect(watchlist).rejects.toMatchObject({ status: 401 });
    expect(listener).not.toHaveBeenCalled();
  } finally {
    unsubscribe();
  }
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
