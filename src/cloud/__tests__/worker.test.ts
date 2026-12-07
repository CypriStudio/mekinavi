import { afterEach, expect, it, vi } from 'vitest';
import type { AlertsResponse, WatchlistResponse } from '../../core/api-types';
import { DEMO_PRODUCTS } from '../../core/demo-data';
import { KvStore } from '../kv-store';
import type { CloudEnv } from '../types';
import worker from '../worker';
import { fakeKv } from './fake-kv';

const baseUrl = 'https://mekinavi.example.test';
const [product] = DEMO_PRODUCTS;

function request(path: string, env: CloudEnv, init?: RequestInit) {
  return worker.fetch(new Request(`${baseUrl}${path}`, init), env, { waitUntil: vi.fn() });
}

async function runScheduled(env: CloudEnv) {
  const ctx = { waitUntil: vi.fn<(task: Promise<unknown>) => void>() };
  worker.scheduled({ cron: '0 */6 * * *', scheduledTime: Date.now() }, env, ctx);
  expect(ctx.waitUntil).toHaveBeenCalledTimes(1);
  await ctx.waitUntil.mock.calls[0][0];
}

afterEach(() => vi.unstubAllGlobals());

it('KV 未設定のデモ版でもヘルスチェックと監視リストを返す', async () => {
  const env = { APP_MODE: 'demo', GEMINI_API_KEY: 'test-only' };
  await expect((await request('/api/health', env)).json()).resolves.toMatchObject({
    status: 'ok', runtime: 'cloud', mode: 'demo', cloudAuthRequired: false,
    aiProviders: { demo: 'ready', gemini: 'ready', cli: 'unavailable' },
  });
  const watchlist = await (await request('/api/watchlist', env)).json() as WatchlistResponse;
  expect(watchlist.watchlist).toHaveLength(DEMO_PRODUCTS.length);
  expect((await request(`/api/watchlist/${product.asin}`, env, { method: 'DELETE' })).status).toBe(200);
  const next = await (await request('/api/watchlist', env)).json() as WatchlistResponse;
  expect(next.watchlist).toHaveLength(DEMO_PRODUCTS.length - 1);
});

it('APIリクエスト間で同じKVに書き込み、再読込できる', async () => {
  const env = { MEKINAVI_KV: fakeKv() };
  const write = await request('/api/watchlist', env, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ asin: product.asin, cost: 2500 }),
  });
  expect(write.status).toBe(200);
  await expect((await request('/api/watchlist', env)).json()).resolves.toMatchObject({
    watchlist: expect.arrayContaining([expect.objectContaining({ asin: product.asin, cost: 2500 })]),
  });
});

it.each(['/api/health', '/api/watchlist', '/api/alerts', '/api/ai/history', '/api/unknown'])('合言葉未入力で %s を拒否する', async (path) => {
  const assets = { fetch: vi.fn() };
  const response = await request(path, { CLOUD_ACCESS_TOKEN: 'test-only', ASSETS: assets });
  expect(response.status).toBe(401);
  await expect(response.json()).resolves.toMatchObject({ authRequired: true });
  expect(assets.fetch).not.toHaveBeenCalled();
});

it('静的ファイルは Assets バインディングに任せ、未設定なら404を返す', async () => {
  const incoming = new Request(`${baseUrl}/assets/index.js`);
  const assetResponse = new Response('asset', { headers: { 'content-type': 'text/javascript' } });
  const assets = { fetch: vi.fn().mockResolvedValue(assetResponse) };
  const response = await worker.fetch(incoming, { ASSETS: assets, CLOUD_ACCESS_TOKEN: 'test-only' }, { waitUntil: vi.fn() });
  expect(assets.fetch).toHaveBeenCalledExactlyOnceWith(incoming);
  expect(response).toBe(assetResponse);
  const missing = await request('/', {});
  expect(missing.status).toBe(404);
  await expect(missing.json()).resolves.toMatchObject({ error: expect.any(String) });
});

it('Cron が価格を更新してKVにアラートを保存し、Discordに一度だけ通知する', async () => {
  const kv = fakeKv();
  const seed = new KvStore(kv);
  for (const entry of DEMO_PRODUCTS.slice(1)) await seed.removeWatchlist(entry.asin);
  await seed.upsertWatchlist(product, undefined, product.currentPrice * 2);
  const webhook = 'https://discord.example.test/alert';
  const notify = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', notify);

  const env = { MEKINAVI_KV: kv, NOTIFY_DISCORD_WEBHOOK_URL: webhook };
  await runScheduled({ ...env, CLOUD_ACCESS_TOKEN: 'test-only' });
  const watchlist = await (await request('/api/watchlist', env)).json() as WatchlistResponse;
  const item = watchlist.watchlist.find(({ asin }) => asin === product.asin);
  expect(item?.currentPrice).toBeLessThan(product.currentPrice);
  const alerts = await (await request('/api/alerts', env)).json() as AlertsResponse;
  expect(alerts).toMatchObject({ unreadAlertCount: 1, alerts: [{ asin: product.asin, currentPrice: item?.currentPrice }] });
  expect(notify).toHaveBeenCalledExactlyOnceWith(new URL(webhook), expect.objectContaining({
    method: 'POST', body: expect.stringContaining(product.asin),
  }));

  await runScheduled(env);
  expect(notify).toHaveBeenCalledTimes(1);
  const manual = await request('/api/watchlist/refresh', env, { method: 'POST' });
  await expect(manual.json()).resolves.toMatchObject({ updatedCount: 1, newAlerts: [], unreadAlertCount: 1 });
  expect(notify).toHaveBeenCalledTimes(1);
});

it('live の Cron は SP-API の価格と順位を保存し、認証情報不足時は実データを保持する', async () => {
  const kv = fakeKv();
  const marketplaceId = 'A1VC38T7YXB528';
  const seed = new KvStore(kv);
  for (const entry of DEMO_PRODUCTS.slice(1)) await seed.removeWatchlist(entry.asin);
  const fetchAmazon = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input));
    if (url.pathname === '/auth/o2/token') return Response.json({ access_token: 'test-only', expires_in: 3600 });
    if (url.pathname.startsWith('/catalog/')) return Response.json({
      asin: product.asin, salesRanks: [{ marketplaceId, displayGroupRanks: [{ rank: 1200 }] }],
    });
    if (url.pathname.endsWith('/offers')) return Response.json({ payload: { Summary: {
      BuyBoxPrices: [{ condition: 'new', LandedPrice: { CurrencyCode: 'JPY', Amount: 3900 } }],
    } } });
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchAmazon);
  const env = { MEKINAVI_KV: kv, APP_MODE: 'live' };
  await runScheduled({
    ...env, SP_API_CLIENT_ID: 'test-client', SP_API_CLIENT_SECRET: 'test-only',
    SP_API_REFRESH_TOKEN: 'test-only', SP_API_SELLER_ID: 'test-seller', SP_API_MARKETPLACE_ID: marketplaceId,
  });
  const [updated] = await new KvStore(kv).getWatchlist();
  expect(updated).toMatchObject({ source: 'sp-api', currentPrice: 3900, salesRank: 1200 });

  fetchAmazon.mockClear();
  await runScheduled(env);
  expect(fetchAmazon).not.toHaveBeenCalled();
  expect(await new KvStore(kv).getWatchlist()).toEqual([updated]);
});
