/** 日本向け Amazon Selling Partner API の商品検索。 */
import { normalizeProductCode } from '../core/demo-data';
import type { Product } from '../core/demo-data';
import { createProductSnapshot } from '../core/product-snapshot';
import { gatingDetails, marketPricing, ownListingPrice, parseFees } from './sp-api-models';
import type { CatalogItem, FeesResponse, ItemOffersResponse, PricingResponse, RestrictionsResponse } from './sp-api-models';

export interface SpApiConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  sellerId: string;
  marketplaceId: string;
  endpoint?: string;
  lwaEndpoint?: string;
}

export interface SpApiLookupClient {
  lookupProductByCode(code: string): Promise<Product | null>;
}

export function isSpApiConfigured(config?: Partial<SpApiConfig>): config is SpApiConfig {
  return Boolean(config && [config.clientId, config.clientSecret, config.refreshToken, config.sellerId, config.marketplaceId]
    .every((value) => value?.trim()));
}

const catalogPath = '/catalog/2022-04-01/items';
const pricingPath = '/products/pricing/v0';

function identifierType(code: string): string | undefined {
  if (/^[A-Z0-9]{10}$/.test(code)) return 'ASIN';
  if (!/^\d{8,14}$/.test(code)) return undefined;
  if (code.length === 12) return 'UPC';
  if (code.length === 14 || code.length === 11 || code.length === 9) return 'GTIN';
  return 'EAN';
}

export class SpApiClient implements SpApiLookupClient {
  private token?: { value: string; expiresAt: number };
  private tokenRequest?: Promise<string>;
  private readonly pendingLookups = new Map<string, Promise<Product | null>>();

  constructor(private readonly config: SpApiConfig, private readonly fetchImpl: typeof fetch = fetch) {}

  private async refreshToken(): Promise<string> {
    try {
      const response = await this.fetchImpl(new URL('/auth/o2/token', this.config.lwaEndpoint ?? 'https://api.amazon.com'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          client_id: this.config.clientId.trim(), client_secret: this.config.clientSecret.trim(),
          refresh_token: this.config.refreshToken.trim(),
        }),
        signal: AbortSignal.timeout(10_000),
        redirect: 'error',
      });
      if (!response.ok) throw new Error();
      const token = await response.json() as { access_token?: string; expires_in?: number };
      if (typeof token.access_token !== 'string' || !token.access_token || !Number.isFinite(token.expires_in)
        || token.expires_in! <= 0) throw new Error();
      const lifetime = token.expires_in! * 1000;
      this.token = { value: token.access_token, expiresAt: Date.now() + lifetime - Math.min(60_000, lifetime / 10) };
      return token.access_token;
    } catch {
      throw new Error('Amazon SP-API の認証に失敗しました。設定とアプリの認可を確認してください。');
    }
  }

  private accessToken(): Promise<string> {
    if (this.token && this.token.expiresAt > Date.now()) return Promise.resolve(this.token.value);
    return this.tokenRequest ??= this.refreshToken().finally(() => { this.tokenRequest = undefined; });
  }

  private async request<T>(path: string, params: Record<string, string>, body?: object): Promise<T | null> {
    const send = async (token: string) => {
      const url = new URL(path, this.config.endpoint ?? 'https://sellingpartnerapi-fe.amazon.com');
      url.search = new URLSearchParams(params).toString();
      return this.fetchImpl(url, {
        method: body ? 'POST' : 'GET',
        headers: {
          'x-amz-access-token': token,
          'User-Agent': 'SedoriPulse/0.1 (Language=TypeScript)',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(10_000),
        redirect: 'error',
      });
    };
    const token = await this.accessToken();
    try {
      let response = await send(token);
      if (response.status === 401) {
        if (this.token?.value === token) this.token = undefined;
        response = await send(await this.accessToken());
      }
      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('Retry-After') ?? 2);
        if (Number.isFinite(retryAfter) && retryAfter >= 0 && retryAfter <= 3) {
          await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
          response = await send(await this.accessToken());
        }
      }
      if (response.status === 404) return null;
      if (!response.ok) throw new Error();
      return await response.json() as T;
    } catch {
      throw new Error('Amazon SP-API からデータを取得できませんでした。権限や接続状態を確認してください。');
    }
  }

  lookupProductByCode(rawCode: string): Promise<Product | null> {
    const code = normalizeProductCode(rawCode);
    const type = identifierType(code);
    if (!type) return Promise.resolve(null);
    const existing = this.pendingLookups.get(code);
    if (existing) return existing;
    const lookup = this.lookup(code, type).finally(() => this.pendingLookups.delete(code));
    this.pendingLookups.set(code, lookup);
    return lookup;
  }

  private async lookup(code: string, type: string): Promise<Product | null> {
    const marketplace = this.config.marketplaceId.trim();
    const catalogParams = {
      marketplaceIds: marketplace,
      includedData: 'summaries,identifiers,images,salesRanks',
    };
    const item = type === 'ASIN'
      ? await this.request<CatalogItem>(`${catalogPath}/${code}`, catalogParams)
      : (await this.request<{ items?: CatalogItem[] }>(catalogPath, {
        ...catalogParams, identifiers: code, identifiersType: type,
      }))?.items?.[0];

    if (!item || !/^[A-Z0-9]{10}$/.test(item.asin)) return null;
    const { asin } = item;
    const [prices, ownPrice, gating] = await Promise.all([
      this.request<ItemOffersResponse>(`${pricingPath}/items/${asin}/offers`, {
        MarketplaceId: marketplace, ItemCondition: 'New',
      }).then((response) => marketPricing(response ?? undefined)).catch(() => marketPricing()),
      this.request<PricingResponse>(`${pricingPath}/price`, {
        MarketplaceId: marketplace, ItemType: 'Asin', Asins: asin, ItemCondition: 'New',
      }).then((response) => ownListingPrice(response ?? undefined)).catch(() => undefined),
      this.request<RestrictionsResponse>('/listings/2021-08-01/restrictions', {
        asin, sellerId: this.config.sellerId.trim(), marketplaceIds: marketplace,
        conditionType: 'new_new', reasonLocale: 'ja_JP',
      }).then((response) => gatingDetails(response ?? undefined)).catch(() => gatingDetails()),
    ]);
    const fees = prices.currentPrice > 0
      ? await this.request<FeesResponse>(`/products/fees/v0/items/${asin}/feesEstimate`, {}, {
        FeesEstimateRequest: {
          MarketplaceId: marketplace, IsAmazonFulfilled: true, Identifier: asin,
          PriceToEstimateFees: { ListingPrice: { CurrencyCode: 'JPY', Amount: prices.currentPrice } },
        },
      }).then((response) => parseFees(response ?? undefined)).catch(() => undefined)
      : undefined;
    const fromMarketplace = (entry: { marketplaceId: string }) => entry.marketplaceId === marketplace;
    const summary = item.summaries?.find(fromMarketplace);
    const images = item.images?.find(fromMarketplace)?.images;
    const ranks = item.salesRanks?.find(fromMarketplace);
    const jan = item.identifiers?.find(fromMarketplace)?.identifiers.find(({ identifierType, identifier }) =>
      ['EAN', 'UPC', 'JAN', 'GTIN'].includes(identifierType) && /^\d{8,14}$/.test(identifier));
    return createProductSnapshot({
      asin, jan: type === 'ASIN' ? jan?.identifier ?? '' : code,
      title: summary?.itemName || asin, category: summary?.browseClassification?.displayName || summary?.websiteDisplayGroupName || '未分類',
      brand: summary?.brand, imageUrl: images?.find(({ variant }) => variant === 'MAIN')?.link ?? images?.[0]?.link,
      source: 'sp-api',
      salesRank: ranks?.displayGroupRanks?.[0]?.rank ?? ranks?.classificationRanks?.[0]?.rank ?? 0,
      ...prices, ...gating, sellerListingPrice: ownPrice,
      ...(fees ? { fees, feesEstimated: false } : {}),
    });
  }
}
