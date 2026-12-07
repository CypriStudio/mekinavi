/** HonoルートをHTTPサーバーなしで確認する。 */
import { describe, expect, it } from 'vitest';
import { DEMO_PRODUCTS } from '../../core/demo-data';
import { app, createApp } from '../app';

const [product] = DEMO_PRODUCTS;

function evaluate(body: unknown, target = app) {
  return target.request('/api/ai/evaluate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('Hono API', () => {
  it('ヘルスチェックでモードとAI設定を返す', async () => {
    const response = await app.request('/api/health');
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: 'ok', mode: 'demo', dataSource: 'demo',
      aiProviders: { demo: 'ready', gemini: 'needsSetup', cli: 'phase3' },
    });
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
  });

  it.each(['gemini', 'cli'])('未設定の %s はセットアップ案内を返す', async (provider) => {
    const response = await evaluate({ asin: product.asin, provider });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      status: 'needsSetup', provider, needsSetup: true, setupSteps: expect.arrayContaining([expect.any(String)]),
    });
  });

  it('liveモードとGemini設定を、キーを含めずに返す', async () => {
    const target = createApp({ runtimeMode: 'live', geminiApiKey: 'test-only' });
    const health = await target.request('/api/health');
    await expect(health.json()).resolves.toMatchObject({ mode: 'live', dataSource: 'demo', aiProviders: { gemini: 'configured' } });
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
