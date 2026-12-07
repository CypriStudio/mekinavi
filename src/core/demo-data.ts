/** 共通のサンプル商品と仕入れ試算。金額はすべて円。 */
export type HistoryPeriod = 7 | 30 | 90;
export type GatingStatus = 'allowed' | 'restricted' | 'unknown';
export type ScreeningVerdict = '有望' | '要注意' | 'NG除外';
export type AiRank = 'S' | 'A' | 'B' | 'C' | 'D';

export interface HistoryPoint {
  date: string;
  buyBox: number;
  newLow: number;
  salesRank: number;
  sellers: number;
}

export interface Product {
  asin: string;
  jan: string;
  title: string;
  shortTitle: string;
  category: string;
  brand?: string;
  imageUrl?: string;
  currentPrice: number;
  newLow: number;
  averagePrice30d: number;
  salesRank: number;
  sellerCount: number;
  fees: { referral: number; fulfillment: number; storage: number; total?: number };
  defaultCost: number;
  alertTarget: number;
  gating: GatingStatus;
  restrictionReason?: string;
  source?: 'sp-api' | 'demo' | 'csv';
  pricingStatus?: 'available' | 'unavailable';
  sellerListingPrice?: number;
  feesEstimated?: boolean;
  history: Record<HistoryPeriod, readonly HistoryPoint[]>;
  demoAiVerdict: { rank: AiRank; risk: string };
}

type DemoSeed = Omit<Product, 'averagePrice30d' | 'history'>;

function createDemoProduct(seed: DemoSeed, variation: number): Product {
  const points = Array.from({ length: 90 }, (_, index): HistoryPoint => {
    const daysAgo = 89 - index;
    const date = new Date(Date.UTC(2026, 11, 7 - daysAgo)).toISOString().slice(0, 10);
    const movement = daysAgo === 0 ? 0 : Math.round((Math.sin(daysAgo / 4 + variation) * 140
      + Math.cos(daysAgo / 11) * 90 + ((daysAgo * 13) % 7) * 12) / 10) * 10;
    return {
      date,
      buyBox: seed.currentPrice + movement,
      newLow: seed.newLow + movement,
      salesRank: Math.max(1, seed.salesRank + (daysAgo === 0 ? 0 : ((daysAgo * 47) % 690) - 345)),
      sellers: daysAgo === 0 ? seed.sellerCount : Math.max(1, seed.sellerCount + Math.round(Math.sin(daysAgo / 8) * 2)),
    };
  });
  const recent = points.slice(-30);
  return {
    ...seed,
    history: { 7: points.slice(-7), 30: recent, 90: points },
    averagePrice30d: Math.round(recent.reduce((sum, point) => sum + point.buyBox, 0) / recent.length),
  };
}

// 商品名、識別コード、価格履歴は動作確認用のサンプル。
export const DEMO_PRODUCTS: readonly Product[] = [
  createDemoProduct({
    asin: 'B0DEMO0001', jan: '4900001000015', title: '折りたたみ式 電気ケトル 0.8L ホワイト',
    shortTitle: '電気ケトル', category: 'ホーム＆キッチン', currentPrice: 4280, newLow: 4120,
    salesRank: 1482, sellerCount: 5, fees: { referral: 428, fulfillment: 493, storage: 30 },
    defaultCost: 2200, alertTarget: 3980, gating: 'allowed',
    demoAiVerdict: { rank: 'A', risk: '出品者の増加時はカート価格の下落に注意してください。' },
  }, 1),
  createDemoProduct({
    asin: 'B0DEMO0002', jan: '4900001000022', title: 'USB-C 急速充電器 65W 2ポート',
    shortTitle: 'USB-C 充電器', category: '家電＆カメラ', currentPrice: 3980, newLow: 3890,
    salesRank: 2610, sellerCount: 16, fees: { referral: 398, fulfillment: 413, storage: 25 },
    defaultCost: 2750, alertTarget: 3680, gating: 'allowed',
    demoAiVerdict: { rank: 'B', risk: '同価格帯の出品が多く、価格競争が起きやすい商品です。' },
  }, 2),
  createDemoProduct({
    asin: 'B0DEMO0003', jan: '4900001000039', title: '限定色 ワイヤレス ゲームコントローラー',
    shortTitle: 'ゲームコントローラー', category: 'テレビゲーム', currentPrice: 6980, newLow: 6770,
    salesRank: 882, sellerCount: 3, fees: { referral: 1054, fulfillment: 473, storage: 30 },
    defaultCost: 4300, alertTarget: 6400, gating: 'restricted',
    demoAiVerdict: { rank: 'D', risk: 'このアカウントでは出品許可の取得が必要です。' },
  }, 3),
  createDemoProduct({
    asin: 'B0DEMO0004', jan: '4900001000046', title: '密閉フードストッカー 角型 3個セット',
    shortTitle: 'フードストッカー', category: 'ホーム＆キッチン', currentPrice: 2980, newLow: 2880,
    salesRank: 3370, sellerCount: 4, fees: { referral: 298, fulfillment: 473, storage: 35 },
    defaultCost: 1380, alertTarget: 2790, gating: 'unknown',
    demoAiVerdict: { rank: 'C', risk: '仕入れ前にご自身のアカウントで出品可否を確認してください。' },
  }, 4),
];

export function normalizeProductCode(code: string): string {
  return code.normalize('NFKC').trim().toUpperCase();
}

export function findDemoProduct(code: string): Product | undefined {
  const normalized = normalizeProductCode(code);
  return DEMO_PRODUCTS.find(({ asin, jan }) => asin === normalized || jan === normalized);
}

export function calculateProfitSummary(product: Product, cost = product.defaultCost) {
  const { referral, fulfillment, storage } = product.fees;
  const totalFees = product.fees.total ?? referral + fulfillment + storage;
  const netProfit = product.currentPrice - totalFees - cost;
  const roi = cost > 0 ? Math.round((netProfit / cost) * 1000) / 10 : null;
  return { cost, totalFees, netProfit, roi };
}

export function evaluateRuleBasedScreening(product: Product, cost = product.defaultCost) {
  const profit = calculateProfitSummary(product, cost);
  const result = (verdict: ScreeningVerdict, reason: string) => ({ verdict, reason });

  if (product.gating === 'restricted') return result('NG除外', '出品許可が必要です。');
  if (profit.netProfit <= 0) return result('NG除外', '手数料と仕入れ額を引くと利益が残りません。');
  if (product.gating === 'unknown') return result('要注意', '出品可否を確認してください。');
  if (profit.netProfit < 500 || (profit.roi !== null && profit.roi < 15)) {
    return result('要注意', '利益500円またはROI 15%の目安を下回ります。');
  }
  if (product.sellerCount >= 12) return result('要注意', '出品者が多く、価格競争に注意が必要です。');
  return result('有望', '出品可能で、利益とROIが目安を満たしています。');
}
