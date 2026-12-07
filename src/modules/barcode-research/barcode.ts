/** カメラから読み取った小売バーコードを商品検索用に整える。 */
import { normalizeProductCode } from '../../core/demo-data';

const barcodeLengths = { ean_13: 13, ean_8: 8, upc_a: 12, upc_e: 8 } as const;
export type RetailBarcodeFormat = keyof typeof barcodeLengths;
export const retailBarcodeFormats = Object.keys(barcodeLengths) as RetailBarcodeFormat[];

export function normalizeScannedBarcode(raw: string, format: RetailBarcodeFormat): string | null {
  const code = normalizeProductCode(raw);
  if (!/^\d+$/.test(code) || code.length !== barcodeLengths[format]) return null;
  if (format !== 'upc_e') return code;

  // SP-API へは短縮UPC（UPC-E）を12桁のUPC-Aに展開して渡す。
  const [system, a, b, c, d, e, suffix, check] = code;
  if (system !== '0' && system !== '1') return null;
  const body = '012'.includes(suffix) ? `${a}${b}${suffix}0000${c}${d}${e}`
    : suffix === '3' ? `${a}${b}${c}00000${d}${e}`
      : suffix === '4' ? `${a}${b}${c}${d}00000${e}`
        : `${a}${b}${c}${d}${e}0000${suffix}`;
  return system + body + check;
}

export function keepaProductUrl(asin: string): string {
  return `https://keepa.com/#!product/5-${encodeURIComponent(asin)}`;
}
