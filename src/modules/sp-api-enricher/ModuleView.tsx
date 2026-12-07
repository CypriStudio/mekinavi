/** サンプル商品の出品規制と利益を一覧で比較する。 */
import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { calculateProfitSummary, evaluateRuleBasedScreening } from '../../core/demo-data';
import type { AppModuleComponentProps } from '../../core/module-types';
import { formatRoi, formatYen, GatingBadge, ScreeningBadge } from '../../core/ui/ProductDetails';

export function ModuleView({ products, selectProduct, navigateToModule }: AppModuleComponentProps) {
  const [hideRestricted, setHideRestricted] = useState(false);
  const [hideLowProfit, setHideLowProfit] = useState(false);
  const rows = products.map((product) => ({
    product, profit: calculateProfitSummary(product), screening: evaluateRuleBasedScreening(product),
  })).filter(({ product, profit }) =>
    (!hideRestricted || product.gating !== 'restricted')
    && (!hideLowProfit || (profit.netProfit >= 500 && profit.roi !== null && profit.roi >= 15)));

  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>SP-API補完</h1>
        <p>出品規制と手数料を並べて、仕入れ候補を絞り込みます。</p>
      </div>
      <section className="panel">
        <div className="row-between"><h2>商品比較</h2><span className="badge" data-tone="accent">サンプル商品</span></div>
        <p className="muted">Keepaデータの取り込みとSP-APIによる照合は Phase 3 で対応予定です。</p>
        <div className="filter-row">
          <label><input type="checkbox" checked={hideRestricted}
            onChange={(event) => setHideRestricted(event.target.checked)} /> 出品制限ありを除外</label>
          <label><input type="checkbox" checked={hideLowProfit}
            onChange={(event) => setHideLowProfit(event.target.checked)} /> 低利益・低ROIを除外</label>
        </div>
        <div className="table-scroll" role="region" aria-label="仕入れ候補の商品比較" tabIndex={0}>
          <table>
            <thead><tr>{['商品', '出品規制', '30日平均', '仕入れ額', '手数料', '純利益', 'ROI', '一次判定', 'AI参謀']
              .map((title) => <th scope="col" key={title}>{title}</th>)}</tr></thead>
            <tbody>
              {rows.map(({ product, profit, screening }) => (
                <tr key={product.asin}>
                  <th scope="row">{product.shortTitle}<span className="small muted code block">{product.asin}</span></th>
                  <td><GatingBadge gating={product.gating} /></td>
                  <td>{formatYen(product.averagePrice30d)}</td>
                  <td>{formatYen(profit.cost)}</td>
                  <td>{formatYen(profit.totalFees)}</td>
                  <td>{formatYen(profit.netProfit)}</td>
                  <td>{formatRoi(profit.roi)}</td>
                  <td><ScreeningBadge verdict={screening.verdict} /></td>
                  <td><button type="button" className="button secondary" aria-label={`${product.shortTitle}をAIで判定`}
                    onClick={() => { selectProduct(product); navigateToModule('ai-advisor'); }}>
                    <Sparkles size={15} aria-hidden="true" /> 判定へ
                  </button></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={9}>条件に一致する商品がありません。</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
