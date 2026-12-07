/** Gemini とローカル CLI の共通判定フォーマット。 */
import type { AiRank, Product } from '../core/demo-data';
import { calculateProfitSummary } from '../core/demo-data';

export interface AiVerdict {
  rank: AiRank;
  maxPurchasePrice: number;
  summary: string;
  risks: string[];
}

export function parseAiVerdict(value: unknown): AiVerdict | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const { rank, maxPurchasePrice, summary, risks } = value as Record<string, unknown>;
  if (rank !== 'S' && rank !== 'A' && rank !== 'B' && rank !== 'C' && rank !== 'D') return undefined;
  if (typeof maxPurchasePrice !== 'number' || !Number.isSafeInteger(maxPurchasePrice) || maxPurchasePrice < 0) return undefined;
  if (typeof summary !== 'string' || !summary.trim()) return undefined;
  if (!Array.isArray(risks) || risks.length !== 3 || !risks.every((risk) => typeof risk === 'string' && risk.trim())) {
    return undefined;
  }
  return { rank, maxPurchasePrice, summary: summary.trim(), risks: risks.map((risk: string) => risk.trim()) };
}

export function buildAiPrompt(product: Product, cost: number): string {
  const { totalFees, netProfit, roi } = calculateProfitSummary(product, cost);
  const details = {
    販売価格円: product.currentPrice || null,
    新品最安値円: product.newLow || null,
    平均価格30日円: product.averagePrice30d || null,
    売れ筋順位: product.salesRank || null,
    新品出品数: product.sellerCount,
    出品可否: { allowed: '出品可', restricted: '要許可', unknown: '未確認' }[product.gating],
    仕入額円: cost,
    手数料円: totalFees,
    手数料が概算: product.feesEstimated ?? false,
    純利益円: product.currentPrice ? netProfit : null,
    ROIパーセント: product.currentPrice ? roi : null,
  };
  return [
    '日本のAmazon向け仕入れアドバイザーとして、以下の数値だけで仕入れ可否を判定してください。',
    'null の値は未取得です。出品に許可が必要な場合は D、仕入れ上限は 0 円にしてください。',
    '日本語で短い総評と3つのリスクを記載し、次の形式の JSON オブジェクトのみを返してください。',
    '{"rank":"S/A/B/C/D のいずれか","maxPurchasePrice":0,"summary":"総評","risks":["リスク1","リスク2","リスク3"]}',
    'maxPurchasePrice は 0 以上の整数円です。外部ツールやファイルは不要です。',
    JSON.stringify(details),
  ].join('\n');
}
