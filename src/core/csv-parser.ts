/** Keepa CSV の読み込みと補完結果の書き出し。 */
import type { CsvEnrichedRow, CsvRowIssue } from './api-types';
import { normalizeProductCode } from './demo-data';

export interface KeepaCsvRow {
  row: number;
  asin?: string;
  jan?: string;
  title: string;
  buyBox?: number;
  newPrice?: number;
  salesRank?: number;
  keepaAvgPrice?: number;
}

export class CsvParseError extends Error {}

export function parseCsv(csvText: string): string[][] {
  const input = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let state: 'start' | 'text' | 'quoted' | 'closed' = 'start';

  function finishField() {
    row.push(field);
    field = '';
    state = 'start';
  }

  for (let index = 0; index < input.length; index++) {
    const char = input[index];
    if (state === 'quoted') {
      if (char !== '"') field += char;
      else if (input[index + 1] === '"') {
        field += '"';
        index++;
      } else state = 'closed';
      continue;
    }
    if (char === ',') finishField();
    else if (char === '\r' || char === '\n') {
      finishField();
      rows.push(row);
      row = [];
      if (char === '\r' && input[index + 1] === '\n') index++;
    } else if (char === '"' && state === 'start') state = 'quoted';
    else {
      if (state === 'closed' || char === '"') {
        throw new CsvParseError(`CSV の ${rows.length + 1} 行目の引用符を確認してください。`);
      }
      field += char;
      state = 'text';
    }
  }

  if (state === 'quoted') throw new CsvParseError('CSV に閉じていない引用符があります。');
  if (row.length || field.length || state === 'closed') {
    finishField();
    rows.push(row);
  }
  return rows;
}

const aliases = {
  asin: ['asin', 'asinコード'],
  jan: ['jan', 'janコード', 'ean', 'eanコード', 'upc', 'upcコード', 'barcode'],
  title: ['title', 'product title', '商品名', 'タイトル'],
  buyBox: ['buy box', 'buy box: current', 'buy box current', 'カート', 'カート価格', 'カート: 現在', 'カート価格: 現在'],
  newPrice: ['new', 'new: current', 'new current', 'new price', '新品', '新品最安値', '新品: 現在'],
  salesRank: ['sales rank', 'sales rank: current', 'sales rank current', '売れ筋ランキング', '売れ筋ランキング: 現在', 'ランキング'],
  keepaAvgPrice: ['average price', 'avg price', '30 day avg', 'buy box: 30 days avg.', 'buy box: 30 days avg', 'new: 30 days avg.', 'list price', '参考価格', '平均価格', 'カート: 30日平均', 'カート価格: 30日平均'],
};

function parseNumber(text: string): number | undefined {
  const clean = text.normalize('NFKC').trim()
    .replace(/^(?:JPY|¥|#)\s*/i, '').replace(/\s*(?:円|JPY)$/i, '');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(clean)) return undefined;
  const value = Math.round(Number(clean.replaceAll(',', '')));
  return Number.isSafeInteger(value) ? value : undefined;
}

export function parseKeepaCsv(csvText: string): { rows: KeepaCsvRow[]; issues: CsvRowIssue[] } {
  const [header = [], ...records] = parseCsv(csvText);
  const headers = header.map((value) => value.normalize('NFKC').replace(/🚚\uFE0F?/gu, '')
    .replace(/\s*:\s*/g, ': ').trim().toLowerCase());
  const indexes = (key: keyof typeof aliases) => aliases[key]
    .map((name) => headers.indexOf(name)).filter((index) => index !== -1);
  const columns = {
    asin: indexes('asin'), jan: indexes('jan'), title: indexes('title'),
    buyBox: indexes('buyBox'), newPrice: indexes('newPrice'),
    salesRank: indexes('salesRank'), keepaAvgPrice: indexes('keepaAvgPrice'),
  };
  if (!columns.asin.length && !columns.jan.length) {
    throw new CsvParseError('CSV の見出しに ASIN、JAN、EAN または UPC が必要です。');
  }
  const rows: KeepaCsvRow[] = [];
  const issues: CsvRowIssue[] = [];

  for (const [index, record] of records.entries()) {
    if (record.every((value) => !value.trim())) continue;
    if (record.length !== header.length) {
      issues.push({ row: index + 2, message: '見出しと列数が一致しません。' });
      continue;
    }
    const values = (key: keyof typeof columns) => columns[key].map((column) => record[column].trim());
    const asin = values('asin').map(normalizeProductCode).find((code) => /^[A-Z0-9]{10}$/.test(code));
    const jan = values('jan').map(normalizeProductCode).find((code) => /^\d{8,14}$/.test(code));
    if (!asin && !jan) {
      issues.push({ row: index + 2, message: '有効な ASIN、JAN、EAN または UPC がありません。' });
      continue;
    }
    const number = (key: keyof typeof columns) => values(key).map(parseNumber).find((value) => value !== undefined);
    rows.push({
      row: index + 2, asin, jan, title: values('title').find(Boolean) ?? '',
      buyBox: number('buyBox'), newPrice: number('newPrice'),
      salesRank: number('salesRank'), keepaAvgPrice: number('keepaAvgPrice'),
    });
  }
  return { rows, issues };
}

const exportColumns: readonly (keyof CsvEnrichedRow)[] = [
  'asin', 'jan', 'title', 'keepaAvgPrice', 'currentPrice', 'fbaFee', 'estimatedCost',
  'profit', 'roi', 'margin', 'restricted', 'restrictionReason', 'screening', 'source',
];

function escapeCsv(value: CsvEnrichedRow[keyof CsvEnrichedRow]): string {
  let text = String(value ?? '');
  // スプレッドシートで商品名や規制理由が数式として評価されることを防ぐ。
  if (typeof value === 'string' && /^\s*[=+\-@]/.test(text)) text = "'" + text;
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export function exportEnrichedRowsToCsv(rows: readonly CsvEnrichedRow[]): string {
  return '\uFEFF' + [
    exportColumns.join(','),
    ...rows.map((row) => exportColumns.map((key) => escapeCsv(row[key])).join(',')),
  ].join('\r\n') + '\r\n';
}
