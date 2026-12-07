/** サーバーとオフラインの両方で使う Keepa CSV の利益試算。 */
import type { CsvEnrichmentRequest, CsvEnrichmentResponse, CsvEnrichedRow } from './api-types';
import { CsvParseError, parseKeepaCsv } from './csv-parser';
import type { KeepaCsvRow } from './csv-parser';
import { calculateProfitSummary, evaluateRuleBasedScreening } from './demo-data';
import type { Product } from './demo-data';
import { createProductSnapshot, estimateFees } from './product-snapshot';

export interface ResolvedProduct {
  product: Product;
  source: CsvEnrichedRow['source'];
}

export function prepareCsvEnrichment({ csvText, defaultCostRatio = 0.5 }: CsvEnrichmentRequest) {
  if (typeof csvText !== 'string' || !csvText.trim()) throw new CsvParseError('Keepa CSV の内容を入力してください。');
  if (typeof defaultCostRatio !== 'number' || !Number.isFinite(defaultCostRatio) || defaultCostRatio < 0 || defaultCostRatio > 1) {
    throw new CsvParseError('仕入れ額の割合は 0〜1 の数値で入力してください。');
  }
  return { ...parseKeepaCsv(csvText), defaultCostRatio };
}

export function enrichKeepaRow(
  row: KeepaCsvRow, ratio: number, resolved?: ResolvedProduct | null,
): CsvEnrichmentResponse['rows'][number] | undefined {
  const asin = resolved?.product.asin ?? row.asin;
  if (!asin) return undefined;
  const jan = resolved?.product.jan || row.jan || '';
  const priceFromCsv = row.buyBox || row.newPrice || 0;
  const base = resolved?.product ?? createProductSnapshot({
    asin, jan, title: row.title || asin, currentPrice: priceFromCsv, newLow: row.newPrice || priceFromCsv,
    salesRank: row.salesRank ?? 0, averagePrice30d: row.keepaAvgPrice ?? 0,
    source: 'csv', restrictionReason: 'このCSVから出品可否を確認できません。',
  });
  const usesCsvPrice = Boolean(resolved && base.currentPrice <= 0 && priceFromCsv > 0);
  const currentPrice = usesCsvPrice ? priceFromCsv : base.currentPrice;
  const estimatedCost = Math.round(currentPrice * ratio);
  const source = usesCsvPrice ? 'csv' : resolved?.source ?? 'csv';
  const product = {
    ...base, currentPrice, jan, defaultCost: estimatedCost, source,
    ...(usesCsvPrice ? {
      newLow: row.newPrice || priceFromCsv, fees: estimateFees(currentPrice), feesEstimated: true,
      pricingStatus: 'available' as const, alertTarget: Math.round(currentPrice * 0.95),
    } : {}),
  };
  const { totalFees, netProfit, roi } = calculateProfitSummary(product, estimatedCost);
  return {
    asin, jan: jan || undefined, title: product.title, keepaAvgPrice: row.keepaAvgPrice,
    currentPrice, fbaFee: totalFees, estimatedCost, profit: netProfit, roi,
    margin: currentPrice > 0 ? Math.round(netProfit / currentPrice * 1000) / 10 : null,
    restricted: product.gating === 'restricted',
    restrictionReason: product.restrictionReason || (product.gating === 'restricted' ? '出品許可が必要です。' : undefined),
    screening: evaluateRuleBasedScreening(product, estimatedCost).verdict, source, product,
  };
}

export function unresolvedCsvIssue(row: KeepaCsvRow) {
  return { row: row.row, message: 'JAN・EAN・UPC から ASIN を取得できませんでした。' };
}
