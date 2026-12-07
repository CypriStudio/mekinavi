/** Node.js に依存しない Hono API のルート。 */
import { Hono } from 'hono';
import type {
  AiHistoryResponse, AlertReadResponse, CsvEnrichmentResponse, HealthResponse, ProductLookupResponse,
  ProductsResponse, WatchlistDeleteResponse, WatchlistRefreshResponse, WatchlistUpsertResponse,
} from '../core/api-types';
import { enrichKeepaRow, prepareCsvEnrichment, unresolvedCsvIssue } from '../core/csv-enrichment';
import { CsvParseError } from '../core/csv-parser';
import { evaluateRuleBasedScreening, normalizeProductCode } from '../core/demo-data';
import type { Product } from '../core/demo-data';
import type { AppRuntimeMode } from '../core/module-types';
import { isAiProvider } from '../core/settings';
import { alertsResponse, findWatchlistItem, simulateDemoSnapshot, toProduct, watchlistResponse } from '../core/watchlist-state';
import { createAiProviders, getAiProviderStatuses } from './ai-provider';
import type { AiProviderOptions, AiProviders } from './ai-provider';
import type { AlertNotifier } from './notifier';
import { lookupAvailableProduct, lookupLocalProduct } from './product-lookup';
import { objectValue, parseRequestedProduct, validYen } from './request-input';
import type { SpApiLookupClient } from './sp-api-client';
import { MemoryStore } from './storage';
import type { StoreAdapter } from './storage';

export interface AppOptions extends AiProviderOptions {
  runtimeMode?: AppRuntimeMode;
  store?: StoreAdapter;
  spApiClient?: SpApiLookupClient;
  aiProviders?: AiProviders;
  notifier?: AlertNotifier;
}

export function createApp(options: AppOptions = {}) {
  const { runtimeMode = 'demo', store = new MemoryStore(), spApiClient, notifier } = options;
  const liveClient = runtimeMode === 'live' ? spApiClient : undefined;
  const dataSource = liveClient ? 'live' : 'demo';
  const providers = options.aiProviders ?? createAiProviders(options);
  const app = new Hono();

  app.onError((_, c) => c.json({ error: 'ローカルAPIで処理を完了できませんでした。保存先や接続状態を確認してください。' }, 500));
  app.use('/api/*', async (c, next) => {
    const origin = c.req.header('Origin');
    if ((c.req.method === 'POST' || c.req.method === 'DELETE') && origin && origin !== new URL(c.req.url).origin) {
      return c.json({ error: 'アプリと同じオリジンから操作してください。' }, 403);
    }
    await next();
  });

  app.get('/api/health', async (c) => c.json({
    status: 'ok', mode: runtimeMode, dataSource, spApiConfigured: Boolean(spApiClient),
    aiProviders: await getAiProviderStatuses(options),
  } satisfies HealthResponse));

  app.get('/api/products', async (c) => c.json({
    dataSource, products: (await store.getWatchlist()).map(toProduct),
  } satisfies ProductsResponse));

  app.get('/api/products/lookup', async (c) => {
    const code = normalizeProductCode(c.req.query('code') ?? '');
    if (!code) return c.json({ error: 'ASIN または JAN コードを入力してください。' }, 400);
    const { resolved, liveFailed } = await lookupAvailableProduct(code, await store.getWatchlist(), liveClient);
    if (!resolved) {
      return liveFailed
        ? c.json({ error: 'Amazon SP-API から商品を取得できませんでした。設定や接続状態を確認してください。' }, 502)
        : c.json({ error: '該当する商品が見つかりませんでした。' }, 404);
    }
    const { product } = resolved;
    return c.json({ product, screening: evaluateRuleBasedScreening(product) } satisfies ProductLookupResponse);
  });

  app.get('/api/watchlist', async (c) => c.json(watchlistResponse(await store.load())));
  app.post('/api/watchlist', async (c) => {
    const body = objectValue(await c.req.json().catch(() => null));
    const code = body?.code ?? body?.asin;
    const snapshot = body?.product === undefined ? undefined : parseRequestedProduct(body.product);
    if (!body || (code !== undefined && (typeof code !== 'string' || !normalizeProductCode(code)))
      || (body.product !== undefined && !snapshot) || (code === undefined && !snapshot)) {
      return c.json({ error: 'ASIN、JAN コード、または商品スナップショットを指定してください。' }, 400);
    }
    const { cost, targetPrice } = body;
    if ((cost !== undefined && !validYen(cost)) || (targetPrice !== undefined && !validYen(targetPrice))) {
      return c.json({ error: '仕入れ額と目標価格は0円以上の整数で入力してください。' }, 400);
    }
    const normalized = typeof code === 'string' ? normalizeProductCode(code) : snapshot!.asin;
    if (snapshot && normalized !== snapshot.asin && normalized !== snapshot.jan) {
      return c.json({ error: '商品コードとスナップショットが一致しません。' }, 400);
    }

    const watchlist = await store.getWatchlist();
    const tracked = findWatchlistItem(watchlist, normalized);
    const lookup = tracked || snapshot ? undefined : await lookupAvailableProduct(normalized, watchlist, liveClient);
    const product = tracked ?? snapshot ?? lookup?.resolved?.product;
    if (!product) {
      return lookup?.liveFailed
        ? c.json({ error: 'Amazon SP-API から商品を取得できませんでした。時間をおいて再試行してください。' }, 502)
        : c.json({ error: '監視登録する商品が見つかりませんでした。' }, 404);
    }
    return c.json({ item: await store.upsertWatchlist(product, cost, targetPrice) } satisfies WatchlistUpsertResponse);
  });

  app.delete('/api/watchlist/:asin', async (c) => {
    const removed = await store.removeWatchlist(c.req.param('asin'));
    return c.json({ removed } satisfies WatchlistDeleteResponse);
  });

  let activeRefresh: Promise<WatchlistRefreshResponse> | undefined;
  async function refreshWatchlist(): Promise<WatchlistRefreshResponse> {
    const watchlist = await store.getWatchlist();
    const updatedAt = new Date().toISOString();
    const snapshots: Product[] = [];
    const skippedAsins: string[] = [];

    for (const item of watchlist) {
      const snapshot = liveClient
        ? await liveClient.lookupProductByCode(item.asin).catch(() => null)
        : item.source === 'sp-api' ? null : simulateDemoSnapshot(item);
      if (snapshot && snapshot.asin === item.asin && snapshot.currentPrice > 0 && snapshot.pricingStatus !== 'unavailable') {
        snapshots.push(liveClient ? { ...snapshot, source: 'sp-api' } : snapshot);
      } else skippedAsins.push(item.asin);
    }

    const newAlerts = await store.recordSnapshotAndAlerts(snapshots, updatedAt);
    const data = await store.load();
    const requestedAsins = new Set(snapshots.map(({ asin }) => asin));
    const updatedCount = data.watchlist.filter((item) => item.updatedAt === updatedAt && requestedAsins.has(item.asin)).length;
    if (notifier) await Promise.allSettled(newAlerts.map(async (alert) => notifier(alert)));
    return { ...watchlistResponse(data), updatedCount, newAlerts, skippedAsins };
  }

  app.post('/api/watchlist/refresh', async (c) => {
    activeRefresh ??= refreshWatchlist().finally(() => { activeRefresh = undefined; });
    return c.json(await activeRefresh);
  });

  app.get('/api/alerts', async (c) => c.json(alertsResponse({ alerts: await store.getAlerts() })));
  app.post('/api/alerts/:id/read', async (c) => {
    const alert = await store.markAlertRead(c.req.param('id'));
    if (!alert) return c.json({ error: '該当するアラートが見つかりませんでした。' }, 404);
    return c.json({ alert } satisfies AlertReadResponse);
  });

  app.get('/api/ai/history', async (c) => c.json({ aiHistory: await store.getAiHistory() } satisfies AiHistoryResponse));
  app.post('/api/ai/evaluate', async (c) => {
    const body = objectValue(await c.req.json().catch(() => null));
    if (!body) return c.json({ error: '商品とAI接続先を指定してください。' }, 400);

    const { asin, provider, cost } = body;
    if (typeof asin !== 'string' || !normalizeProductCode(asin) || !isAiProvider(provider)) {
      return c.json({ error: '商品コードと有効なAI接続先を指定してください。' }, 400);
    }
    if (cost !== undefined && !validYen(cost)) {
      return c.json({ error: '仕入れ額は0円以上の整数で入力してください。' }, 400);
    }
    const snapshot = body.product === undefined ? undefined : parseRequestedProduct(body.product);
    if (body.product !== undefined && (!snapshot || snapshot.asin !== normalizeProductCode(asin))) {
      return c.json({ error: 'ASIN と一致する商品スナップショットを指定してください。' }, 400);
    }
    const watchlist = await store.getWatchlist();
    const local = lookupLocalProduct(asin, watchlist);
    const product = snapshot ?? local?.product ?? (await lookupAvailableProduct(asin, watchlist, liveClient)).resolved?.product;
    if (!product) return c.json({ error: '該当する商品が見つかりませんでした。' }, 404);

    const effectiveCost = cost ?? findWatchlistItem(watchlist, product.asin)?.cost ?? product.defaultCost;
    const verdict = await providers[provider](product, effectiveCost);
    if (verdict.status === 'ok') {
      await store.addAiHistory({
        id: crypto.randomUUID(), asin: product.asin, title: product.title, provider,
        verdict, evaluatedAt: new Date().toISOString(), cost: effectiveCost,
      });
    }
    return c.json(verdict);
  });

  app.post('/api/enrich/csv', async (c) => {
    const body = objectValue(await c.req.json().catch(() => null));
    const { csvText, defaultCostRatio } = body ?? {};
    if (typeof csvText !== 'string' || (defaultCostRatio !== undefined && typeof defaultCostRatio !== 'number')) {
      return c.json({ error: 'Keepa CSV の内容と仕入れ額の割合を確認してください。' }, 400);
    }
    try {
      const parsed = prepareCsvEnrichment({ csvText, defaultCostRatio });
      const watchlist = await store.getWatchlist();
      const result: CsvEnrichmentResponse = { rows: [], issues: parsed.issues };
      const products = new Map<string, Awaited<ReturnType<typeof lookupAvailableProduct>>['resolved']>();

      for (const row of parsed.rows) {
        const code = row.asin ?? row.jan!;
        if (!products.has(code)) {
          const { resolved } = await lookupAvailableProduct(code, watchlist, liveClient);
          products.set(code, resolved ?? (row.jan ? lookupLocalProduct(row.jan, watchlist) : undefined));
        }
        const enriched = enrichKeepaRow(row, parsed.defaultCostRatio, products.get(code));
        if (enriched) result.rows.push(enriched);
        else result.issues.push(unresolvedCsvIssue(row));
      }
      result.issues.sort((a, b) => a.row - b.row);
      return c.json(result);
    } catch (error) {
      if (error instanceof CsvParseError) return c.json({ error: error.message }, 400);
      throw error;
    }
  });

  return app;
}

export const app = createApp();
