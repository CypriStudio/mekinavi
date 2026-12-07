import { BarcodeFormat, BitArray, DecodeHintType, NotFoundException } from '@zxing/library';
import { expect, it } from 'vitest';
import { RetailBarcodeReader } from '../retail-reader';

const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A]]]);
const barcodeRuns = [1, 1, 1, 2, 3, 1, 1, 2, 1, 2, 2, 1, 3, 2, 1, 2, 2, 1, 2, 1, 1, 1, 4, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1];

function barcodeRow(quietAfter: number): BitArray {
  const row = new BitArray(80 + barcodeRuns.reduce((sum, width) => sum + width * 4, 0) + quietAfter);
  let start = 80;
  for (const [index, width] of barcodeRuns.entries()) {
    const end = start + width * 4;
    if (index % 2 === 0) row.setRange(start, end);
    start = end;
  }
  return row;
}

it('decodes a UPC-E scanline through the same reader the camera uses', () => {
  const reader = new RetailBarcodeReader(hints);
  const result = reader.decodeRow(0, barcodeRow(80), hints);
  expect(result.getBarcodeFormat()).toBe(BarcodeFormat.UPC_E);
  expect(result.getText()).toBe('04252614');
});

it('rejects UPC-E without a quiet zone after the guard', () => {
  const reader = new RetailBarcodeReader(hints);
  expect(() => reader.decodeRow(0, barcodeRow(2), hints)).toThrow(NotFoundException);
});
