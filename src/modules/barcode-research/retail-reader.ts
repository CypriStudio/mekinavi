/** ZXing 0.21 の UPC-E 読取を補う小売バーコードリーダー。 */
import { BarcodeFormat, MultiFormatOneDReader, NotFoundException, Result, ResultPoint } from '@zxing/library';
import type { BitArray, DecodeHintType } from '@zxing/library';
import { normalizeScannedBarcode } from './barcode';

const startGuard = Int32Array.of(1, 1, 1);
const endGuard = Int32Array.of(1, 1, 1, 1, 1, 1);
const oddDigits = [
  [3, 2, 1, 1], [2, 2, 2, 1], [2, 1, 2, 2], [1, 4, 1, 1], [1, 1, 3, 2],
  [1, 2, 3, 1], [1, 1, 1, 4], [1, 3, 1, 2], [1, 2, 1, 3], [3, 1, 1, 2],
];
// 偶数パターンは奇数パターンの幅を逆順に並べる。
const digitPatterns = [
  ...oddDigits,
  ...oddDigits.map((widths) => [...widths].reverse()),
].map((widths) => Int32Array.from(widths));
// 6桁の奇偶パターンで、先頭の番号体系（0/1）と末尾のチェック数字を表す。
const parityByCheckDigit = [
  [0x38, 0x34, 0x32, 0x31, 0x2C, 0x26, 0x23, 0x2A, 0x29, 0x25],
  [0x07, 0x0B, 0x0D, 0x0E, 0x13, 0x19, 0x1C, 0x15, 0x16, 0x1A],
];
const maxVariance = 0.24;
const maxRunVariance = 0.7;

function sum(widths: Int32Array): number {
  return widths.reduce((total, width) => total + width, 0);
}

function checkedUpcE(digits: string, parity: number): string {
  const system = parityByCheckDigit.findIndex((patterns) => patterns.includes(parity));
  if (system === -1) throw new NotFoundException();
  const check = parityByCheckDigit[system].indexOf(parity);
  const code = `${system}${digits}${check}`;
  const upcA = normalizeScannedBarcode(code, 'upc_e');
  if (!upcA) throw new NotFoundException();
  const checksum = [...upcA].reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 3 : 1), 0);
  if (checksum % 10 !== 0) throw new NotFoundException();
  return code;
}

export class RetailBarcodeReader extends MultiFormatOneDReader {
  override decodeRow(rowNumber: number, row: BitArray, hints: Map<DecodeHintType, unknown>): Result {
    try {
      return super.decodeRow(rowNumber, row, hints);
    } catch (error) {
      if (!(error instanceof NotFoundException)) throw error;
    }

    const starts = new Int32Array(startGuard.length);
    const size = row.getSize();
    for (let start = row.getNextSet(0); start < size; start = row.getNextSet(row.getNextUnset(start))) {
      try {
        RetailBarcodeReader.recordPattern(row, start, starts);
        const startWidth = sum(starts);
        if (start < startWidth || !row.isRange(start - startWidth, start, false)) continue;
        if (RetailBarcodeReader.patternMatchVariance(starts, startGuard, maxRunVariance) >= maxVariance) continue;
        return this.decodeUpcE(rowNumber, row, start, start + startWidth);
      } catch (error) {
        if (!(error instanceof NotFoundException)) throw error;
      }
    }
    throw new NotFoundException();
  }

  private decodeUpcE(rowNumber: number, row: BitArray, start: number, digitStart: number): Result {
    const widths = new Int32Array(4);
    let digits = '';
    let parity = 0;
    let offset = digitStart;

    for (let index = 0; index < 6; index++) {
      RetailBarcodeReader.recordPattern(row, offset, widths);
      let bestPattern = -1;
      let bestVariance = maxVariance;
      for (const [patternIndex, pattern] of digitPatterns.entries()) {
        const variance = RetailBarcodeReader.patternMatchVariance(widths, pattern, maxRunVariance);
        if (variance < bestVariance) {
          bestPattern = patternIndex;
          bestVariance = variance;
        }
      }
      if (bestPattern === -1) throw new NotFoundException();
      digits += String(bestPattern % 10);
      parity = (parity << 1) | Number(bestPattern >= 10);
      offset += sum(widths);
    }

    const ending = new Int32Array(endGuard.length);
    RetailBarcodeReader.recordPattern(row, offset, ending);
    const endWidth = sum(ending);
    const end = offset + endWidth;
    const hasQuietZone = end + endWidth <= row.getSize() && row.isRange(end, end + endWidth, false);
    if (!hasQuietZone || RetailBarcodeReader.patternMatchVariance(ending, endGuard, maxRunVariance) >= maxVariance) {
      throw new NotFoundException();
    }
    const code = checkedUpcE(digits, parity);
    return new Result(code, new Uint8Array(), 0, [
      new ResultPoint(start, rowNumber), new ResultPoint(end, rowNumber),
    ], BarcodeFormat.UPC_E);
  }
}
