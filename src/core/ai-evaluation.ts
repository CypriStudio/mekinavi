/** デモ判定とAI APIの共通リクエスト・レスポンス。 */
import { calculateProfitSummary, evaluateRuleBasedScreening } from './demo-data';
import type { AiRank, Product, ScreeningVerdict } from './demo-data';
import type { AiProvider } from './settings';

export interface AiEvaluationRequest {
  asin: string;
  provider: AiProvider;
  cost?: number;
  product?: Product;
}

export type AiEvaluation =
  | {
    status: 'ok';
    provider: AiProvider;
    rank: AiRank;
    maxPurchasePrice: number;
    screening: ScreeningVerdict;
    risks: string[];
    recommendation: string;
    summary?: string;
  }
  | {
    status: 'needsSetup' | 'unavailable';
    provider: AiProvider;
    needsSetup: boolean;
    message: string;
    setupSteps: readonly string[];
  };

export function evaluateDemoProduct(product: Product, cost = product.defaultCost): AiEvaluation {
  const { verdict, reason } = evaluateRuleBasedScreening(product, cost);
  const { totalFees } = calculateProfitSummary(product, cost);
  const proceeds = product.currentPrice - totalFees;
  // 目安の純利益500円とROI 15%を両方確保できる金額。
  const maxPurchasePrice = product.gating === 'allowed'
    ? Math.max(0, Math.min(proceeds - 500, Math.floor(proceeds / 1.15)))
    : 0;
  return {
    status: 'ok',
    provider: 'demo',
    rank: verdict === 'NG除外' ? 'D' : verdict === '要注意' && product.demoAiVerdict.rank === 'A'
      ? 'B' : product.demoAiVerdict.rank,
    maxPurchasePrice,
    screening: verdict,
    risks: [
      reason,
      product.demoAiVerdict.risk,
      `30日平均は￥${product.averagePrice30d.toLocaleString('ja-JP')}です。価格の変動を確認してください。`,
    ],
    recommendation: verdict === '有望'
      ? '仕入れ上限額を目安に、少量から検討してください。'
      : '仕入れを保留し、出品可否と利益の見込みを確認してください。',
  };
}
