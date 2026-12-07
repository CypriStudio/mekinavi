/** 商品と接続先を選んでアプリ内で仕入れ判定を行う。 */
import type { AppModuleComponentProps } from '../../core/module-types';
import { getAiProviderOption } from '../../core/settings';
import { AiEvaluationAction } from '../../core/ui/AiEvaluationAction';
import { AiProviderSelector } from '../../core/ui/AiProviderSelector';
import { GatingBadge, ProductSelect } from '../../core/ui/ProductDetails';

export function ModuleView({
  products, selectedProduct, selectProduct, aiProvider, setAiProvider, evaluateAi, navigateToModule,
}: AppModuleComponentProps) {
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
        {selectedProduct ? (
          <>
            <div className="field-row">
              <ProductSelect products={products} selected={selectedProduct} onChange={selectProduct} />
              <GatingBadge gating={selectedProduct.gating} />
            </div>
            <AiEvaluationAction key={`${selectedProduct.asin}:${aiProvider}`} product={selectedProduct}
              evaluate={evaluateAi} navigate={navigateToModule} />
          </>
        ) : <p className="muted">判定できる商品がありません。</p>}
      </section>
      <section className="panel">
        <h2>AI接続先</h2>
        <AiProviderSelector value={aiProvider} onChange={setAiProvider} />
      </section>
    </div>
  );
}
