/** サーバー切断と、APIが返した入力エラーを区別する。 */
import { afterEach, expect, it, vi } from 'vitest';
import { evaluateAi, getHealth, getProducts, lookupProduct } from '../api-client';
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
