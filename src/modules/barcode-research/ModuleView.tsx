/** ASIN/JAN検索と出品可否・利益の一次判定。 */
import { Camera, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { calculateProfitSummary, evaluateRuleBasedScreening } from '../../core/demo-data';
import type { AppModuleComponentProps } from '../../core/module-types';
import type { ProductLookupResponse } from '../../core/api-types';
import { AiEvaluationAction } from '../../core/ui/AiEvaluationAction';
import { formatNumber, formatRoi, formatYen, GatingBadge, MoneyField, ScreeningBadge } from '../../core/ui/ProductDetails';
import { WatchlistRegistration } from '../../core/ui/WatchlistRegistration';
import { keepaProductUrl } from './barcode';
import { CameraScanner, DemoBarcodeButtons } from './CameraScanner';

export function ModuleView(props: AppModuleComponentProps) {
  const { query, lookupResult, lookupProduct, lookupPending, lookupError, lookupCameraOpen, setLookupCameraOpen } = props;
  const cameraButton = (
    <button type="button" className="button secondary scan-camera-button" onClick={() => setLookupCameraOpen(true)}>
      <Camera size={17} aria-hidden="true" /> カメラで読み取る（スマホ店舗向け）
    </button>
  );

  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>バーコード検索</h1>
        <p>ASIN・JANの入力やバーコードリーダーで商品を検索し、出品可否と利益を確認できます。</p>
      </div>
      <section className="panel scan-panel">
        <h2>商品を検索</h2>
        {!lookupCameraOpen && <div className="scan-camera-mobile">{cameraButton}</div>}
        <LookupForm key={query} query={query} lookupProduct={lookupProduct} />
        <p className="small muted">PCでは手入力やUSB・Bluetoothリーダーが便利です。店舗でのカメラ読取は、無料クラウド版をスマホで開いて使えます。</p>
        {!lookupCameraOpen && <>
          <div className="scan-camera-desktop">{cameraButton}</div>
          <DemoBarcodeButtons onSelect={lookupProduct} />
        </>}
      </section>
      {lookupCameraOpen && <CameraScanner onScan={lookupProduct} onClose={() => setLookupCameraOpen(false)} />}

      {(lookupPending || lookupError || (query && !lookupResult)) && <div aria-live="polite">
        {lookupPending && <p className="notice">「{query}」を検索しています…</p>}
        {!lookupPending && lookupError && <p className="notice" role="alert">{lookupError}</p>}
        {!lookupPending && !lookupError && query && !lookupResult && (
          <p className="notice">「{query}」に一致する商品が見つかりませんでした。デモ商品で検索を試せます。</p>
        )}
      </div>}
      {lookupResult && <LookupResult key={lookupResult.product.asin} lookup={lookupResult} props={props} />}
    </div>
  );
}

function LookupForm({ query, lookupProduct }: { query: string; lookupProduct: (code: string) => void }) {
  const [code, setCode] = useState(query);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.trim()) lookupProduct(code);
  }

  return (
    <form className="field-row" onSubmit={submit} role="search" aria-label="バーコード検索">
      <label className="field grow">ASIN または JAN
        <input value={code} onChange={(event) => setCode(event.target.value)}
          autoComplete="off" spellCheck={false} placeholder="例 B0DEMO0001" />
      </label>
      <button type="submit" className="button" disabled={!code.trim()}><Search size={17} aria-hidden="true" /> 検索</button>
    </form>
  );
}

function LookupResult({ lookup, props }: { lookup: ProductLookupResponse; props: AppModuleComponentProps }) {
  const { product } = lookup;
  const [cost, setCost] = useState(product.defaultCost);
  const { netProfit, roi, totalFees } = calculateProfitSummary(product, cost);
  const { verdict, reason } = cost === product.defaultCost ? lookup.screening : evaluateRuleBasedScreening(product, cost);
  return (
    <>
      <section className="panel product-header" aria-label="商品検索結果">
        <div className="lookup-product">
          {product.imageUrl && <img src={product.imageUrl} className="lookup-product-image" width={72} height={72}
            alt="" referrerPolicy="no-referrer" />}
          <div>
            <p className="small muted">{product.category}</p>
            <h2>{product.title}</h2>
            <p className="small muted code">ASIN {product.asin}{product.jan && ` · JAN ${product.jan}`}</p>
          </div>
        </div>
        <div className="badge-row"><GatingBadge gating={product.gating} /><ScreeningBadge verdict={verdict} /></div>
      </section>
      <dl className="metrics">
        <div className="panel"><dt>カート価格</dt><dd>{formatYen(product.currentPrice)}</dd></div>
        <div className="panel"><dt>新品最安値</dt><dd>{formatYen(product.newLow)}</dd></div>
        <div className="panel"><dt>売れ筋ランキング</dt><dd>{formatNumber(product.salesRank)}位</dd></div>
        <div className="panel"><dt>出品者数</dt><dd>{formatNumber(product.sellerCount)}人</dd></div>
      </dl>
      <section className="panel">
        <div className="row-between"><h2>利益試算と無料の一次判定</h2><ScreeningBadge verdict={verdict} /></div>
        <p className="muted">{reason}</p>
        <div className="field-row">
          <MoneyField label="仕入れ額（円）" value={cost} onChange={setCost} />
          <div>
            <p>FBA手数料{product.feesEstimated ? '（概算）' : ''} {formatYen(totalFees)} · 純利益 {formatYen(netProfit)} · ROI {formatRoi(roi)}</p>
            <p className="muted small">
              販売 {formatYen(product.fees.referral)} ／ 配送 {formatYen(product.fees.fulfillment)} ／ 保管 {formatYen(product.fees.storage)}
            </p>
          </div>
        </div>
      </section>
      <div className="panel">
        <div className="badge-row lookup-actions">
          <WatchlistRegistration product={product} cost={cost} upsert={props.upsertWatchlist}
            label="ミニKeepaへ監視登録" onOpen={(registered) => {
              props.selectProduct(registered);
              props.navigateToModule('mini-keepa');
            }} />
          <a href={keepaProductUrl(product.asin)} target="_blank" rel="noreferrer">
            Keepa無料版で過去価格を見る ↗
          </a>
        </div>
        <AiEvaluationAction key={`${props.aiProvider}:${cost}`} product={product} cost={cost}
          evaluate={props.evaluateAi} navigate={props.navigateToModule} label="アプリ内で1クリックAI判定" />
      </div>
    </>
  );
}
