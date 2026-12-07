/** Amazon SP-API の応答から使用する項目。 */
import type { Product } from '../core/demo-data';

export interface CatalogItem {
  asin: string;
  summaries?: Array<{
    marketplaceId: string;
    itemName?: string;
    brand?: string;
    websiteDisplayGroupName?: string;
    browseClassification?: { displayName?: string };
  }>;
  identifiers?: Array<{ marketplaceId: string; identifiers: Array<{ identifierType: string; identifier: string }> }>;
  images?: Array<{ marketplaceId: string; images: Array<{ variant: string; link: string }> }>;
  salesRanks?: Array<{
    marketplaceId: string;
    displayGroupRanks?: Array<{ rank: number }>;
    classificationRanks?: Array<{ rank: number }>;
  }>;
}

interface Money {
  CurrencyCode?: string;
  Amount?: number;
}

interface OfferPrice {
  condition?: string;
  ListingPrice?: Money;
  LandedPrice?: Money;
  Shipping?: Money;
}

export interface PricingResponse {
  payload?: Array<{ status?: string; Product?: { Offers?: Array<{ BuyingPrice?: OfferPrice }> } }>;
}

export interface ItemOffersResponse {
  payload?: {
    status?: string;
    Summary?: {
      TotalOfferCount?: number;
      BuyBoxPrices?: OfferPrice[];
      LowestPrices?: OfferPrice[];
    };
    Offers?: Array<OfferPrice & { IsBuyBoxWinner?: boolean }>;
  };
}

export interface RestrictionsResponse {
  restrictions?: Array<{ reasons?: Array<{ message?: string }> }>;
}

export interface FeesResponse {
  payload?: {
    FeesEstimateResult?: {
      Status?: string;
      FeesEstimate?: {
        TotalFeesEstimate?: Money;
        FeeDetailList?: Array<{ FeeType: string; FinalFee?: Money; FeeAmount?: Money }>;
      };
    };
  };
}

function yen(money?: Money): number | undefined {
  const value = money?.Amount;
  if (value === undefined || !Number.isFinite(value) || value < 0) return undefined;
  if (money?.CurrencyCode && money.CurrencyCode !== 'JPY') return undefined;
  const rounded = Math.round(value);
  return Number.isSafeInteger(rounded) ? rounded : undefined;
}

function landedPrice(offer?: OfferPrice): number | undefined {
  if (!offer) return undefined;
  const landed = yen(offer.LandedPrice);
  if (landed !== undefined) return landed;
  const listing = yen(offer.ListingPrice);
  return listing === undefined ? undefined : listing + (yen(offer.Shipping) ?? 0);
}

function lowest(prices?: readonly OfferPrice[]): number | undefined {
  const amounts = (prices ?? []).map(landedPrice).filter((value): value is number => value !== undefined && value > 0);
  return amounts.length ? Math.min(...amounts) : undefined;
}

export function marketPricing(response?: ItemOffersResponse): Pick<Product, 'currentPrice' | 'newLow' | 'sellerCount'> {
  const payload = response?.payload;
  const summary = payload?.Summary;
  const offers = payload?.Offers;
  const buyBox = lowest(summary?.BuyBoxPrices) ?? lowest(offers?.filter(({ IsBuyBoxWinner }) => IsBuyBoxWinner));
  const low = lowest(summary?.LowestPrices) ?? lowest(offers);
  return {
    currentPrice: buyBox ?? low ?? 0,
    newLow: low ?? buyBox ?? 0,
    sellerCount: summary?.TotalOfferCount ?? offers?.length ?? 0,
  };
}

export function ownListingPrice(response?: PricingResponse): number | undefined {
  const offers = response?.payload?.flatMap((item) => item.Product?.Offers ?? []) ?? [];
  return lowest(offers.flatMap(({ BuyingPrice }) => BuyingPrice ? [BuyingPrice] : []));
}

export function gatingDetails(response?: RestrictionsResponse): Pick<Product, 'gating' | 'restrictionReason'> {
  const restrictions = response?.restrictions;
  if (!Array.isArray(restrictions)) {
    return { gating: 'unknown', restrictionReason: 'Amazon の出品可否を確認できませんでした。' };
  }
  if (!restrictions.length) return { gating: 'allowed' };
  const reasons = restrictions.flatMap(({ reasons }) => reasons ?? []).map(({ message }) => message).filter(Boolean);
  return { gating: 'restricted', restrictionReason: [...new Set(reasons)].join(' / ') || '出品許可が必要です。' };
}

export function parseFees(response?: FeesResponse): Product['fees'] | undefined {
  const result = response?.payload?.FeesEstimateResult;
  const estimate = result?.FeesEstimate;
  const total = yen(estimate?.TotalFeesEstimate);
  if (result?.Status !== 'Success' || total === undefined) return undefined;
  const details = estimate?.FeeDetailList ?? [];
  const amount = (matches: (type: string) => boolean) => details
    .filter((fee) => matches(fee.FeeType))
    .reduce((sum, fee) => sum + (yen(fee.FinalFee ?? fee.FeeAmount) ?? 0), 0);
  return {
    referral: amount((type) => type === 'ReferralFee'),
    fulfillment: amount((type) => type.startsWith('FBA') && !type.includes('Storage')),
    storage: amount((type) => type.includes('Storage')),
    total,
  };
}
