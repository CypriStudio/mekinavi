/** Node.jsに依存しないローカルAPIのルート。 */
import { Hono } from 'hono';
import type { HealthResponse, ProductLookupResponse, ProductsResponse } from '../core/api-types';
import { DEMO_PRODUCTS, evaluateRuleBasedScreening, findDemoProduct, normalizeProductCode } from '../core/demo-data';
import type { AppRuntimeMode } from '../core/module-types';
import { isAiProvider } from '../core/settings';
import { createAiProviders } from './ai-provider';

interface AppOptions {
  runtimeMode?: AppRuntimeMode;
  geminiApiKey?: string;
}

export function createApp({ runtimeMode = 'demo', geminiApiKey }: AppOptions = {}) {
  const app = new Hono();
  const providers = createAiProviders(geminiApiKey);

  app.get('/api/health', (c) => c.json({
    status: 'ok',
    mode: runtimeMode,
    dataSource: 'demo',
    aiProviders: { demo: 'ready', gemini: geminiApiKey?.trim() ? 'configured' : 'needsSetup', cli: 'phase3' },
  } satisfies HealthResponse));

  app.get('/api/products', (c) => c.json({
    dataSource: 'demo', products: DEMO_PRODUCTS,
  } satisfies ProductsResponse));

  app.get('/api/products/lookup', (c) => {
    const code = normalizeProductCode(c.req.query('code') ?? '');
    if (!code) return c.json({ error: 'ASIN または JAN コードを入力してください。' }, 400);
    const product = findDemoProduct(code);
    if (!product) return c.json({ error: '該当するサンプル商品が見つかりませんでした。' }, 404);

    return c.json({ product, screening: evaluateRuleBasedScreening(product) } satisfies ProductLookupResponse);
  });

  app.post('/api/ai/evaluate', async (c) => {
    const body: unknown = await c.req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return c.json({ error: '商品とAI接続先を指定してください。' }, 400);
    }

    const { asin, provider, cost } = body as Record<string, unknown>;
    if (typeof asin !== 'string' || !normalizeProductCode(asin) || !isAiProvider(provider)) {
      return c.json({ error: '商品コードと有効なAI接続先を指定してください。' }, 400);
    }
    if (cost !== undefined && (typeof cost !== 'number' || !Number.isSafeInteger(cost) || cost < 0)) {
      return c.json({ error: '仕入れ額は0円以上の整数で入力してください。' }, 400);
    }

    const product = findDemoProduct(asin);
    if (!product) return c.json({ error: '該当するサンプル商品が見つかりませんでした。' }, 404);
    return c.json(await providers[provider](product, cost));
  });

  return app;
}

export const app = createApp();
