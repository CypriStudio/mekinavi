import { describe, expect, it } from 'vitest';
import { keepaProductUrl, normalizeScannedBarcode } from '../barcode';

describe('normalizeScannedBarcode', () => {
  it('normalizes full-width JAN input and keeps leading zeroes', () => {
    expect(normalizeScannedBarcode(' ４９００００１００００１５ ', 'ean_13')).toBe('4900001000015');
    expect(normalizeScannedBarcode('01234565', 'ean_8')).toBe('01234565');
    expect(normalizeScannedBarcode('042100005264', 'upc_a')).toBe('042100005264');
  });

  it('expands each UPC-E compression pattern for UPC lookup', () => {
    expect(normalizeScannedBarcode('04252614', 'upc_e')).toBe('042100005264');
    expect(normalizeScannedBarcode('01234531', 'upc_e')).toBe('012300000451');
    expect(normalizeScannedBarcode('01234543', 'upc_e')).toBe('012340000053');
    expect(normalizeScannedBarcode('11234565', 'upc_e')).toBe('112345000065');
  });

  it('rejects the wrong format length and non-numeric input', () => {
    expect(normalizeScannedBarcode('04252614', 'ean_13')).toBeNull();
    expect(normalizeScannedBarcode('0425AB14', 'ean_8')).toBeNull();
    expect(normalizeScannedBarcode('24252614', 'upc_e')).toBeNull();
  });
});

it('builds an encoded link to the Japanese Keepa product page', () => {
  expect(keepaProductUrl('B0DEMO0001')).toBe('https://keepa.com/#!product/5-B0DEMO0001');
  expect(keepaProductUrl('A/B#C')).toBe('https://keepa.com/#!product/5-A%2FB%23C');
});
