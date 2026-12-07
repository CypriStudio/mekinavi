/** 実データ・CSV の商品で共通の初期値と手数料概算。 */
import type { HistoryPoint, Product } from './demo-data';

export function estimateFees(price: number): Product['fees'] {
  return { referral: Math.round(price * 0.10), fulfillment: price > 0 ? 450 : 0, storage: 0 };
}

export function toHistoryPoint(product: Product, date: string): HistoryPoint {
  return {
    date, buyBox: product.currentPrice, newLow: product.newLow,
    salesRank: product.salesRank, sellers: product.sellerCount,
  };
}

export function createProductSnapshot(
  values: Pick<Product, 'asin' | 'jan' | 'title' | 'currentPrice'> & Partial<Product>,
  date = new Date().toISOString().slice(0, 10),
): Product {
  const { title, currentPrice } = values;
  const product: Product = {
    shortTitle: title, category: '未分類', newLow: currentPrice, averagePrice30d: 0,
    salesRank: 0, sellerCount: 0, defaultCost: Math.round(currentPrice * 0.5),
    alertTarget: Math.round(currentPrice * 0.95), gating: 'unknown',
    demoAiVerdict: { rank: 'C', risk: '仕入れ前に価格推移と出品可否を確認してください。' },
    history: { 7: [], 30: [], 90: [] },
    fees: estimateFees(currentPrice), feesEstimated: true,
    pricingStatus: currentPrice > 0 ? 'available' : 'unavailable',
    ...values,
  };
  if (!values.history && currentPrice > 0) {
    const point = toHistoryPoint(product, date);
    product.history = { 7: [point], 30: [point], 90: [point] };
  }
  return product;
}
