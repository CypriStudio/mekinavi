/** 監視サンプルの商品切替、価格履歴、リアルタイム利益試算。 */
import { useState } from 'react';
import { calculateProfitSummary } from '../../core/demo-data';
import type { HistoryPeriod, Product } from '../../core/demo-data';
import type { AppModuleComponentProps } from '../../core/module-types';
import { evaluateDemoProduct } from '../../core/ai-evaluation';
import { AiEvaluationAction } from '../../core/ui/AiEvaluationAction';
import { formatRoi, formatYen, GatingBadge, MoneyField } from '../../core/ui/ProductDetails';
import { HistoryCharts } from './HistoryCharts';

const periods: readonly HistoryPeriod[] = [7, 30, 90];

export function ModuleView(props: AppModuleComponentProps) {
  const { products, selectedProduct, selectProduct } = props;
  const [period, setPeriod] = useState<HistoryPeriod>(30);

  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>ミニKeepa</h1>
        <p>監視商品の価格推移と仕入れ利益を確認できます。</p>
      </div>
      <div className="product-strip" aria-label="監視商品">
        {products.map((product) => (
          <button type="button" className="product-chip" key={product.asin} aria-pressed={selectedProduct?.asin === product.asin}
            onClick={() => selectProduct(product)}>
            <span className="status-dot" data-gating={product.gating} />
            {product.shortTitle}
            <strong>{formatYen(product.currentPrice)}</strong>
          </button>
        ))}
      </div>
      {selectedProduct
        ? <ProductOverview key={selectedProduct.asin} product={selectedProduct} period={period} onPeriodChange={setPeriod} props={props} />
        : <p className="panel">監視中の商品がありません。</p>}
    </div>
  );
}

function ProductOverview({ product, period, onPeriodChange, props }: {
  product: Product;
  period: HistoryPeriod;
  onPeriodChange: (period: HistoryPeriod) => void;
  props: AppModuleComponentProps;
}) {
  const [cost, setCost] = useState(product.defaultCost);
  const [target, setTarget] = useState(product.alertTarget);
  const { netProfit, roi } = calculateProfitSummary(product, cost);
  const preview = evaluateDemoProduct(product, cost);

  return (
    <>
      <section className="panel product-header">
        <div>
          <p className="small muted">{product.category} <span className="code">{product.asin}</span></p>
          <h2>{product.title}</h2>
        </div>
        <div className="badge-row">
          <GatingBadge gating={product.gating} />
          {preview.status === 'ok' && (
            <span className="badge" data-tone="accent">
              デモ判定 {preview.rank} · 仕入れ上限 {formatYen(preview.maxPurchasePrice)}
            </span>
          )}
        </div>
      </section>
      <dl className="metrics">
        <div className="panel"><dt>現在カート価格</dt><dd>{formatYen(product.currentPrice)}</dd></div>
        <div className="panel"><dt>アラート目標価格</dt><dd>{formatYen(target)}</dd></div>
        <div className="panel"><dt>想定純利益</dt><dd className={netProfit > 0 ? 'success' : 'danger'}>{formatYen(netProfit)}</dd></div>
        <div className="panel"><dt>ROI</dt><dd>{formatRoi(roi)}</dd></div>
      </dl>
      <section className="panel history-panel">
        <div className="row-between">
          <h2>価格とランキングの推移</h2>
          <div className="segmented" aria-label="表示期間">
            {periods.map((value) => (
              <button key={value} type="button" aria-pressed={period === value} onClick={() => onPeriodChange(value)}>{value}日</button>
            ))}
          </div>
        </div>
        <HistoryCharts points={product.history[period]} target={target} />
      </section>
      <section className="panel">
        <h2>仕入れの試算</h2>
        <div className="field-row">
          <MoneyField label="仕入れ見込額（円）" value={cost} onChange={setCost} />
          <MoneyField label="アラート目標価格（円）" value={target} onChange={setTarget} />
        </div>
        <AiEvaluationAction key={`${props.aiProvider}:${cost}`} product={product} cost={cost}
          evaluate={props.evaluateAi} navigate={props.navigateToModule} label="1クリックAI判定" />
      </section>
    </>
  );
}
