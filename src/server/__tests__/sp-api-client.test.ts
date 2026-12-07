import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSpApiConfigured, SpApiClient } from '../sp-api-client';

const config = {
  clientId: 'test-id', clientSecret: 'test-secret', refreshToken: 'test-refresh',
  sellerId: 'test-seller', marketplaceId: 'A1VC38T7YXB528',
};
const { marketplaceId } = config;
const asin = 'B0TEST0001';
const jan = '4900001000015';
const money = (Amount: number) => ({ CurrencyCode: 'JPY', Amount });
const item = {
  asin, summaries: [{ marketplaceId, itemName: 'テスト商品', brand: 'ブランド', browseClassification: { displayName: '家電' } }],
  identifiers: [{ marketplaceId, identifiers: [{ identifierType: 'EAN', identifier: jan }] }],
  images: [{ marketplaceId, images: [{ variant: 'MAIN', link: 'https://example.test/product.jpg' }] }],
  salesRanks: [{ marketplaceId, displayGroupRanks: [{ rank: 725 }] }],
};

function fakeAmazon({ blocked = true, errors = [] as string[], expires = 3600 } = {}) {
  return vi.fn<typeof fetch>(async (input, options) => {
    const url = new URL(input.toString());
    if (errors.some((pattern) => url.pathname.includes(pattern))) {
      return Response.json({ errors: [{ message: config.clientSecret }] }, { status: 403 });
    }
    if (url.pathname === '/auth/o2/token') {
      const params = new URLSearchParams(options?.body as URLSearchParams);
      expect(params.get('refresh_token')).toBe(config.refreshToken);
      expect(params.get('client_secret')).toBe(config.clientSecret);
      return Response.json({ access_token: 'mock-access', expires_in: expires });
    }
    expect(new Headers(options?.headers).get('x-amz-access-token')).toBe('mock-access');
    if (url.pathname.endsWith('/' + asin)) return Response.json(item);
    if (url.pathname.startsWith('/catalog/')) return Response.json({ items: [item] });
    if (url.pathname.endsWith('/offers')) {
      return Response.json({ payload: { Summary: {
        BuyBoxPrices: [{ condition: 'new', LandedPrice: money(4000) }],
        LowestPrices: [{ condition: 'new', LandedPrice: money(3800) }], TotalOfferCount: 6,
      } } });
    }
    if (url.pathname.endsWith('/price')) {
      return Response.json({ payload: [{ Product: { Offers: [{ BuyingPrice: { ListingPrice: money(4200) } }] } }] });
    }
    if (url.pathname.endsWith('/restrictions')) {
      expect(url.searchParams.get('sellerId')).toBe(config.sellerId);
      return Response.json({ restrictions: blocked ? [{ reasons: [{ message: '出品許可が必要です。' }] }] : [] });
    }
    if (url.pathname.endsWith('/feesEstimate')) {
      expect(options?.method).toBe('POST');
      expect(JSON.parse(options?.body as string).FeesEstimateRequest).toMatchObject({
        IsAmazonFulfilled: true, PriceToEstimateFees: { ListingPrice: money(4000) },
      });
      return Response.json({ payload: { FeesEstimateResult: { Status: 'Success', FeesEstimate: {
        TotalFeesEstimate: money(890),
        FeeDetailList: [
          { FeeType: 'ReferralFee', FinalFee: money(400) },
          { FeeType: 'FBAFees', FinalFee: money(490) },
        ],
      } } } });
    }
    throw new Error('unexpected URL');
  });
}

afterEach(() => vi.useRealTimers());

describe('Amazon SP-API', () => {
  it('設定の有無を判定する', () => {
    expect(isSpApiConfigured(config)).toBe(true);
    expect(isSpApiConfigured({ ...config, sellerId: ' ' })).toBe(false);
    expect(isSpApiConfigured()).toBe(false);
  });

  it('ASIN と JAN を検索し、並行呼び出しで LWA トークンを共有する', async () => {
    const fetchImpl = fakeAmazon();
    const client = new SpApiClient(config, fetchImpl);
    const [byAsin, byJan] = await Promise.all([client.lookupProductByCode(asin.toLowerCase()), client.lookupProductByCode(jan)]);
    expect(byAsin).toMatchObject({
      asin, jan, title: 'テスト商品', category: '家電', brand: 'ブランド', imageUrl: 'https://example.test/product.jpg',
      salesRank: 725, currentPrice: 4000, newLow: 3800, sellerCount: 6, sellerListingPrice: 4200,
      gating: 'restricted', restrictionReason: '出品許可が必要です。',
      fees: { referral: 400, fulfillment: 490, storage: 0, total: 890 }, feesEstimated: false,
    });
    expect(byJan).toMatchObject({ asin, jan });
    const urls = fetchImpl.mock.calls.map(([input]) => new URL(input.toString()));
    expect(urls.filter((url) => url.pathname === '/auth/o2/token')).toHaveLength(1);
    const search = urls.find((url) => url.searchParams.get('identifiers') === jan);
    expect(search?.searchParams.get('identifiersType')).toBe('EAN');
    expect(search?.searchParams.get('marketplaceIds')).toBe(marketplaceId);
    expect(await client.lookupProductByCode('入力エラー')).toBeNull();
  });

  it('有効期限が近づいたトークンを再取得し、規制なしを出品可とする', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const fetchImpl = fakeAmazon({ expires: 20, blocked: false });
    const client = new SpApiClient(config, fetchImpl);
    expect(await client.lookupProductByCode(asin)).toMatchObject({ gating: 'allowed' });
    vi.setSystemTime(Date.now() + 21_000);
    await client.lookupProductByCode(asin);
    expect(fetchImpl.mock.calls.filter(([input]) => input.toString().includes('/auth/o2/token'))).toHaveLength(2);
  });

  it('一部取得失敗では出品可否を未知とし、手数料の概算を明示する', async () => {
    const client = new SpApiClient(config, fakeAmazon({ errors: ['restrictions', 'feesEstimate'] }));
    expect(await client.lookupProductByCode(asin)).toMatchObject({
      currentPrice: 4000, feesEstimated: true, fees: { referral: 400, fulfillment: 450 },
      gating: 'unknown', restrictionReason: 'Amazon の出品可否を確認できませんでした。',
    });
  });

  it('市場価格が取得できない場合に販売者自身の価格を市場価格として使わない', async () => {
    const fetchImpl = fakeAmazon({ errors: ['/offers'] });
    const client = new SpApiClient(config, fetchImpl);
    expect(await client.lookupProductByCode(asin)).toMatchObject({
      pricingStatus: 'unavailable', sellerListingPrice: 4200, currentPrice: 0, newLow: 0,
    });
    expect(fetchImpl.mock.calls.some(([input]) => input.toString().includes('feesEstimate'))).toBe(false);
  });

  it('認証エラーで外部の応答内容を返さない', async () => {
    const client = new SpApiClient(config, fakeAmazon({ errors: ['/auth/o2/token'] }));
    await expect(client.lookupProductByCode(asin)).rejects.toThrow('認証に失敗しました');
    await expect(client.lookupProductByCode(asin)).rejects.not.toThrow(config.clientSecret);
  });
});
