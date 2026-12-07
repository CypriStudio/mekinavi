/** 商品と接続先を選んでアプリ内で仕入れ判定を行う。 */
import { useState } from 'react';
import type { Product } from '../../core/demo-data';
import type { AppModuleComponentProps } from '../../core/module-types';
import { getAiProviderOption } from '../../core/settings';
import { AiEvaluationAction } from '../../core/ui/AiEvaluationAction';
import { AiProviderSelector } from '../../core/ui/AiProviderSelector';
import { GatingBadge, MoneyField, ProductSelect } from '../../core/ui/ProductDetails';
import { AiHistory } from './AiHistory';

export function ModuleView({
  products, selectedProduct, selectProduct, aiProvider, setAiProvider, evaluateAi, navigateToModule, watchlistPending, aiHistory,
}: AppModuleComponentProps) {
  const product = products.find(({ asin }) => asin === selectedProduct?.asin) ?? products[0];
  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>AI仕入れ参謀</h1>
        <p>商品を選び、仕入れの上限額と注意点を確かめます。</p>
      </div>
      <section className="panel">
        <div className="row-between">
          <h2>商品を判定</h2>
          <span className="badge" data-tone="accent">{getAiProviderOption(aiProvider).name}</span>
        </div>
        {product
          ? <EvaluationForm key={product.asin} product={product} products={products} selectProduct={selectProduct}
            aiProvider={aiProvider} evaluateAi={evaluateAi} navigateToModule={navigateToModule} />
          : <p className="muted">{watchlistPending
            ? '監視商品を読み込んでいます…'
            : 'ミニKeepa、バーコード検索、またはCSV補完から商品を監視登録すると、ここで判定できます。'}</p>}
      </section>
      <section className="panel">
        <h2>AI接続先</h2>
        <AiProviderSelector value={aiProvider} onChange={setAiProvider} />
      </section>
      <AiHistory entries={aiHistory} navigate={navigateToModule} />
    </div>
  );
}

function EvaluationForm({
  product, products, selectProduct, aiProvider, evaluateAi, navigateToModule,
}: Pick<AppModuleComponentProps, 'products' | 'selectProduct' | 'aiProvider' | 'evaluateAi' | 'navigateToModule'> & {
  product: Product;
}) {
  const [draftCost, setCost] = useState<number>();
  const cost = draftCost ?? product.defaultCost;
  return (
    <>
      <div className="field-row">
        <ProductSelect products={products} selected={product} onChange={selectProduct} />
        <MoneyField label="仕入れ額（円）" value={cost} onChange={setCost} />
        <GatingBadge gating={product.gating} />
      </div>
      <AiEvaluationAction key={`${aiProvider}:${cost}`} product={product} cost={cost}
        evaluate={evaluateAi} navigate={navigateToModule} />
    </>
  );
}
