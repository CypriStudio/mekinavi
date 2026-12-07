import { describe, expect, it } from 'vitest';
import type { CsvEnrichedRow } from '../../../core/api-types';
import { offlineCsvEnrichment } from '../../../core/offline-demo';
import { decodeCsvFile, sampleKeepaCsv, selectEnrichedRows } from '../csv-workspace';

describe('decodeCsvFile', () => {
  it('decodes UTF-8 with an optional BOM', () => {
    const text = 'ASIN,商品名\r\nB0TEST0001,充電器\r\n';
    expect(decodeCsvFile(new TextEncoder().encode(text).buffer)).toBe(text);
    expect(decodeCsvFile(new TextEncoder().encode('\uFEFF' + text).buffer)).toBe(text);
  });

  it('falls back to Shift_JIS after UTF-8 fails', () => {
    const bytes = new Uint8Array([65, 83, 73, 78, 44, 0x8f, 0xa4, 0x95, 0x69, 0x96, 0xbc]);
    expect(decodeCsvFile(bytes.buffer)).toBe('ASIN,商品名');
  });

  it('reports invalid text in both encodings', () => {
    expect(() => decodeCsvFile(new Uint8Array([0x82]).buffer)).toThrow(/UTF-8 または Shift_JIS/);
  });
});

const fixture: CsvEnrichedRow = {
  asin: 'B0TEST0001', title: '商品', currentPrice: 1000, fbaFee: 100, estimatedCost: 500,
  profit: 100, roi: 15, margin: 10, restricted: false, screening: '要注意', source: 'csv',
};
const rows = [
  fixture,
  { ...fixture, asin: 'B0TEST0002', profit: 500, roi: 45, restricted: true },
  { ...fixture, asin: 'B0TEST0003', profit: 800, roi: 35 },
  { ...fixture, asin: 'B0TEST0004', profit: -1, roi: -0.1 },
  { ...fixture, asin: 'B0TEST0005', profit: 10, roi: 14.9 },
  { ...fixture, asin: 'B0TEST0006', profit: 900, roi: null },
];
const noFilters = { hideRestricted: false, hideLowRoi: false };

describe('selectEnrichedRows', () => {
  it('applies both filters, retaining the 15% boundary', () => {
    const selected = selectEnrichedRows(rows, { hideRestricted: true, hideLowRoi: true, sort: 'original' });
    expect(selected).toEqual([rows[0], rows[2]]);
  });

  it('sorts ROI with unknown values last and can sort by profit without changing the source order', () => {
    expect(selectEnrichedRows(rows, { ...noFilters, sort: 'roi' })).toEqual([
      rows[1], rows[2], rows[0], rows[4], rows[3], rows[5],
    ]);
    expect(selectEnrichedRows(rows, { ...noFilters, sort: 'profit' })).toEqual([
      rows[5], rows[2], rows[1], rows[0], rows[4], rows[3],
    ]);
    expect(selectEnrichedRows(rows, { ...noFilters, sort: 'original' })).toEqual(rows);
  });
});

it('provides an offline sample with a restricted product, an unknown product, and an issue', () => {
  const result = offlineCsvEnrichment({ csvText: sampleKeepaCsv });
  expect(result.rows).toHaveLength(4);
  expect(result.rows.some(({ restricted }) => restricted)).toBe(true);
  expect(result.rows.some(({ product }) => product.gating === 'unknown')).toBe(true);
  expect(result.issues).toMatchObject([{ row: 6 }]);
});
