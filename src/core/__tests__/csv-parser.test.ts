import { describe, expect, it } from 'vitest';
import type { CsvEnrichedRow } from '../api-types';
import { CsvParseError, exportEnrichedRowsToCsv, parseCsv, parseKeepaCsv } from '../csv-parser';

describe('Keepa CSV', () => {
  it('BOM、CRLF、英語見出し、引用符内の改行とカンマを読み取る', () => {
    const csv = '\uFEFFASIN,Title,Buy Box 🚚: Current,New,Sales Rank,EAN,UPC,Buy Box 🚚: 30 days avg.\r\n'
      + 'B0TEST0001,"Kettle, ""White""\r\n0.8L","¥4,280","JPY 4,100","#1,482",4900001000015,012345678901,"¥4,215"\r\n';
    expect(parseKeepaCsv(csv)).toEqual({
      rows: [{
        row: 2, asin: 'B0TEST0001', jan: '4900001000015', title: 'Kettle, "White"\r\n0.8L',
        buyBox: 4280, newPrice: 4100, salesRank: 1482, keepaAvgPrice: 4215,
      }],
      issues: [],
    });
  });

  it('日本語見出し、全角文字と整数円への丸めを扱う', () => {
    const csv = ' ASIN ,商品名,カート,新品,売れ筋ランキング,JAN,参考価格\n'
      + 'ｂ０ｔｅｓｔ０００２,充電器,"￥３，９８０",3890円,"２，６１０",４９００００１００００２２,3980.50円';
    expect(parseKeepaCsv(csv).rows[0]).toMatchObject({
      asin: 'B0TEST0002', jan: '4900001000022', title: '充電器', buyBox: 3980,
      newPrice: 3890, salesRank: 2610, keepaAvgPrice: 3981,
    });
  });

  it('空行を除外し、不正な列数と識別子を行番号付きで報告する', () => {
    const csv = 'ASIN,Title,Buy Box,EAN,UPC\ninvalid,だめ,100,-,-\n\nB0TEST0003,不足\n,,USD 123,,001234567890';
    const result = parseKeepaCsv(csv);
    expect(result.issues.map(({ row }) => row)).toEqual([2, 4]);
    expect(result.rows[0]).toMatchObject({ row: 5, jan: '001234567890', buyBox: undefined });
  });

  it('区切りのない空フィールドを保持し、壊れた CSV の理由を返す', () => {
    expect(parseCsv('""')).toEqual([['']]);
    expect(parseCsv('x,y,')).toEqual([['x', 'y', '']]);
    expect(() => parseCsv('x,"閉じていない')).toThrow(CsvParseError);
    expect(() => parseCsv('x,"引用"後ろに文字')).toThrow(CsvParseError);
    expect(() => parseKeepaCsv('Title,New\n項目,10')).toThrow('ASIN');
  });

  it('補完結果を BOM、CRLF、エスケープ、空の任意項目付きで書き出す', () => {
    const row: CsvEnrichedRow = {
      asin: 'B0TEST0001', title: '商品 "白",\nケトル', currentPrice: 4300, fbaFee: 800,
      estimatedCost: 1900, profit: 1600, roi: 84.2, margin: 37.2,
      restricted: true, restrictionReason: '=SUM(1,2)', screening: 'NG除外', source: 'sp-api',
    };
    const csv = exportEnrichedRowsToCsv([row]);
    expect(csv.startsWith('\uFEFFasin,jan,title')).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(parseCsv(csv)[1]).toEqual([
      row.asin, '', row.title, '', '4300', '800', '1900', '1600', '84.2', '37.2',
      'true', "'=SUM(1,2)", 'NG除外', 'sp-api',
    ]);
  });
});
