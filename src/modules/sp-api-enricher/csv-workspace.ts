/** Keepa CSV のファイルエンコードと画面上の絞り込み。 */
import type { CsvEnrichedRow } from '../../core/api-types';

export const sampleKeepaCsv = [
  'ASIN,商品名,カート,新品,売れ筋ランキング,カート: 30日平均',
  'B0DEMO0001,折りたたみ式 電気ケトル,4280,4100,1482,4215',
  'B0DEMO0002,USB-C 急速充電器,3980,3850,2080,4015',
  'B0DEMO0003,ワイヤレス ゲームコントローラー,7480,7200,1270,7350',
  'B0CSV00001,仕入れ候補 サンプル商品,3200,3150,3500,3300',
  ',商品コードがない行,2800,2750,4200,2900',
].join('\n');

export function decodeCsvFile(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    try {
      return new TextDecoder('shift-jis', { fatal: true }).decode(bytes);
    } catch {
      throw new Error('CSV を読み込めませんでした。UTF-8 または Shift_JIS で保存してからお試しください。');
    }
  }
}

export type CsvSort = 'original' | 'roi' | 'profit';

export function selectEnrichedRows<Row extends CsvEnrichedRow>(rows: readonly Row[], {
  hideRestricted, hideLowRoi, sort,
}: {
  hideRestricted: boolean;
  hideLowRoi: boolean;
  sort: CsvSort;
}): Row[] {
  const visible = rows.filter((row) => (!hideRestricted || !row.restricted)
    && (!hideLowRoi || (row.profit >= 0 && row.roi !== null && row.roi >= 15)));
  if (sort === 'roi') {
    visible.sort((a, b) => {
      if (a.roi === null) return b.roi === null ? 0 : 1;
      if (b.roi === null) return -1;
      return b.roi - a.roi;
    });
  }
  if (sort === 'profit') visible.sort((a, b) => b.profit - a.profit);
  return visible;
}
