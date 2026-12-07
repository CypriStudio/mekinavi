/** 商品画面に共通の表示形式と手数料・判定バッジ。 */
import type { GatingStatus, Product, ScreeningVerdict } from '../demo-data';

const yen = new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' });
const integer = new Intl.NumberFormat('ja-JP');

export function formatYen(value: number): string {
  return yen.format(value);
}

export function formatNumber(value: number): string {
  return integer.format(value);
}

export function formatRoi(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(1)}%`;
}

const gatingBadges = {
  allowed: { label: '出品OK', tone: 'success' },
  restricted: { label: '出品制限あり', tone: 'danger' },
  unknown: { label: '出品可否を要確認', tone: 'warning' },
};

export function GatingBadge({ gating }: { gating: GatingStatus }) {
  const { label, tone } = gatingBadges[gating];
  return <span className="badge" data-tone={tone}>{label}</span>;
}

const verdictTones = { '有望': 'success', '要注意': 'warning', 'NG除外': 'danger' };

export function ScreeningBadge({ verdict }: { verdict: ScreeningVerdict }) {
  return <span className="badge" data-tone={verdictTones[verdict]}>{verdict}</span>;
}

export function ProductSelect({ products, selected, onChange }: {
  products: readonly Product[];
  selected: Product;
  onChange: (product: Product) => void;
}) {
  return (
    <label className="field">
      商品
      <select value={selected.asin} onChange={(event) => {
        const product = products.find(({ asin }) => asin === event.target.value);
        if (product) onChange(product);
      }}>
        {products.map(({ asin, title }) => <option key={asin} value={asin}>{title}</option>)}
      </select>
    </label>
  );
}

export function MoneyField({ label, value, onChange }: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="field">
      {label}
      <input type="number" min={0} step={1} value={value} onChange={(event) => {
        const next = event.target.valueAsNumber;
        if (event.target.value === '') onChange(0);
        else if (Number.isSafeInteger(next) && next >= 0) onChange(next);
      }} />
    </label>
  );
}
