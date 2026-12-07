/** 監視商品の価格履歴とリアルタイム利益試算。 */
import { useState } from 'react';
import { calculateProfitSummary } from '../../core/demo-data';
import type { HistoryPeriod, Product } from '../../core/demo-data';
import type { AppModuleComponentProps } from '../../core/module-types';
import { evaluateDemoProduct } from '../../core/ai-evaluation';
import { AiEvaluationAction } from '../../core/ui/AiEvaluationAction';
import { formatRoi, formatYen, GatingBadge, MoneyField } from '../../core/ui/ProductDetails';
import { HistoryCharts } from './HistoryCharts';
import { PriceAlerts } from './PriceAlerts';
import { WatchlistControls } from './WatchlistControls';

const periods: readonly HistoryPeriod[] = [7, 30, 90];

export function ModuleView(props: AppModuleComponentProps) {
  const { products, selectedProduct, selectProduct, alerts, markAlertRead, watchlistPending } = props;
  const [period, setPeriod] = useState<HistoryPeriod>(30);
  const product = products.find(({ asin }) => asin === selectedProduct?.asin) ?? products[0];
  const verdict = props.aiHistory.find(({ asin }) => asin === product?.asin)?.verdict;
  const [message, setMessage] = useState('');

  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>ミニKeepa</h1>
        <p>監視商品の価格推移と仕入れ利益を確認できます。</p>
      </div>
      <PriceAlerts alerts={alerts} markRead={markAlertRead} />
      <WatchlistControls upsertWatchlist={props.upsertWatchlist} refreshWatchlist={props.refreshWatchlist}
        selectProduct={selectProduct} canRefresh={products.length > 0} />
      {products.length > 0 && <div className="product-strip" aria-label="監視商品">
        {products.map((item) => (
          <button type="button" className="product-chip" key={item.asin}
            aria-pressed={product?.asin === item.asin}
            onClick={() => { setMessage(''); selectProduct(item); }}>
            <span className="status-dot" data-gating={item.gating} />
            {item.shortTitle}
            <strong>{formatYen(item.currentPrice)}</strong>
          </button>
        ))}
      </div>}
      {message && <p className="notice" role="status">{message}</p>}
      {product
        ? <ProductOverview key={product.asin} product={product} period={period} onPeriodChange={setPeriod} props={props}
          savedVerdict={verdict} onRemoved={() => setMessage(`「${product.shortTitle}」の監視を解除しました。`)} />
        : <p className="panel">{watchlistPending ? '監視商品を読み込んでいます…' : '監視中の商品がありません。'}</p>}
    </div>
  );
}

function ProductOverview({ product, period, onPeriodChange, props, savedVerdict, onRemoved }: {
  product: Product;
  period: HistoryPeriod;
  onPeriodChange: (period: HistoryPeriod) => void;
  props: AppModuleComponentProps;
  savedVerdict: AppModuleComponentProps['aiHistory'][number]['verdict'] | undefined;
  onRemoved: () => void;
}) {
  const [draftCost, setCost] = useState<number>();
  const [draftTarget, setTarget] = useState<number>();
  const [pending, setPending] = useState<'save' | 'remove' | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const cost = draftCost ?? product.defaultCost;
  const target = draftTarget ?? product.alertTarget;
  const { netProfit, roi } = calculateProfitSummary(product, cost);
  const preview = savedVerdict ?? evaluateDemoProduct(product, cost);

  async function save() {
    setPending('save');
    setMessage('');
    setError('');
    try {
      await props.upsertWatchlist({ asin: product.asin, cost, targetPrice: target });
      setCost(undefined);
      setTarget(undefined);
      setMessage('仕入れ見込額と目標アラート価格を保存しました。');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '監視設定を保存できませんでした。');
    } finally {
      setPending(null);
    }
  }

  async function remove() {
    setPending('remove');
    setMessage('');
    setError('');
    try {
      await props.removeWatchlist(product.asin);
      onRemoved();
    } catch {
      setError('監視を解除できませんでした。もう一度お試しください。');
    } finally {
      setPending(null);
    }
  }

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
              {savedVerdict ? '最新AI判定' : 'デモ判定'} {preview.rank} · 仕入れ上限 {formatYen(preview.maxPurchasePrice)}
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
        <HistoryCharts key={period} points={product.history[period]} target={target} />
      </section>
      <section className="panel">
        <div className="row-between">
          <h2>監視設定と仕入れ試算</h2>
          <button type="button" className="button secondary" disabled={pending !== null} onClick={remove}>
            {pending === 'remove' ? '解除中…' : '監視解除'}
          </button>
        </div>
        <fieldset className="field-row watchlist-edit" disabled={pending !== null}>
          <legend className="sr-only">監視設定</legend>
          <MoneyField label="仕入れ見込額（円）" value={cost} onChange={setCost} />
          <MoneyField label="目標アラート価格（円）" value={target} onChange={setTarget} />
          <button type="button" className="button secondary" onClick={save}>
            {pending === 'save' ? '保存中…' : '設定を保存'}
          </button>
        </fieldset>
        {message && <p className="small success" role="status">{message}</p>}
        {error && <p className="small danger" role="alert">{error}</p>}
        <AiEvaluationAction key={`${props.aiProvider}:${cost}`} product={product} cost={cost}
          evaluate={props.evaluateAi} navigate={props.navigateToModule} label="1クリックAI判定" />
      </section>
    </>
  );
}
