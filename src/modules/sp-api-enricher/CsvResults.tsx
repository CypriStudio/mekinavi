/** 補完結果の比較、監視登録、AI判定とCSV出力。 */
import { Download, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AiEvaluation } from '../../core/ai-evaluation';
import type { CsvEnrichmentResponse } from '../../core/api-types';
import { exportEnrichedRowsToCsv } from '../../core/csv-parser';
import type { AppModuleComponentProps } from '../../core/module-types';
import { AiEvaluationCard } from '../../core/ui/AiEvaluationCard';
import { SETTINGS_PAGE } from '../../core/ui/AppShell';
import { formatRoi, formatYen, GatingBadge, ScreeningBadge } from '../../core/ui/ProductDetails';
import { WatchlistRegistration } from '../../core/ui/WatchlistRegistration';
import { selectEnrichedRows } from './csv-workspace';
import type { CsvSort } from './csv-workspace';

type Row = CsvEnrichmentResponse['rows'][number];
type Evaluation = { row: Row; status: 'pending' | 'error' } | { row: Row; status: 'done'; result: AiEvaluation };
type ResultsProps = Pick<AppModuleComponentProps, 'upsertWatchlist' | 'evaluateAi' | 'navigateToModule'> & {
  result: CsvEnrichmentResponse;
};

export function CsvResults({ result, upsertWatchlist, evaluateAi, navigateToModule }: ResultsProps) {
  const [hideRestricted, setHideRestricted] = useState(false);
  const [hideLowRoi, setHideLowRoi] = useState(false);
  const [sort, setSort] = useState<CsvSort>('original');
  const [evaluation, setEvaluation] = useState<Evaluation>();
  const rows = selectEnrichedRows(result.rows, { hideRestricted, hideLowRoi, sort });
  const originalIndex = new Map(result.rows.map((row, index) => [row, index]));
  const totals = [
    ['取込件数', result.rows.length + result.issues.length], ['出品OK', result.rows.filter((row) => row.product.gating === 'allowed').length],
    ['規制NG除外', result.rows.filter(({ restricted }) => restricted).length], ['要確認行', result.issues.length],
  ];

  async function runAi(row: Row) {
    setEvaluation({ row, status: 'pending' });
    try {
      const verdict = await evaluateAi(row.product, row.estimatedCost);
      setEvaluation({ row, status: 'done', result: verdict });
    } catch {
      setEvaluation({ row, status: 'error' });
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([exportEnrichedRowsToCsv(rows)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'keepa-enriched.csv';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <dl className="metrics" aria-label="CSV取込の集計">
        {totals.map(([label, total]) => <div className="panel" key={label}><dt>{label}</dt><dd>{total}件</dd></div>)}
      </dl>
      {result.issues.length > 0 && <details className="panel csv-issues">
        <summary>要確認行の詳細</summary>
        <ul className="bullets">
          {result.issues.map(({ row, message }) => <li key={row}>{row}行目　{message}</li>)}
        </ul>
      </details>}
      {evaluation && <CsvDecision key={originalIndex.get(evaluation.row)} evaluation={evaluation}
        onOpenSettings={() => navigateToModule(SETTINGS_PAGE)} />}
      <section className="panel">
        <div className="row-between">
          <h2>補完結果 <span className="muted small">表示 {rows.length}件</span></h2>
          <button type="button" className="button secondary" disabled={!rows.length} onClick={download}
            title="表示中の行を表示順にダウンロード">
            <Download size={16} aria-hidden="true" />結果CSVをダウンロード
          </button>
        </div>
        <div className="filter-row csv-filters">
          <label><input type="checkbox" checked={hideRestricted}
            onChange={(event) => setHideRestricted(event.target.checked)} /> 規制NGを除外</label>
          <label><input type="checkbox" checked={hideLowRoi}
            onChange={(event) => setHideLowRoi(event.target.checked)} /> 赤字・低ROI（15%未満）を除外</label>
          <label className="field">並び順
            <select value={sort} onChange={(event) => setSort(event.target.value as CsvSort)}>
              <option value="original">元の順</option>
              <option value="roi">ROI高い順</option>
              <option value="profit">純利益高い順</option>
            </select>
          </label>
        </div>
        <div className="table-scroll" role="region" aria-label="CSVの商品比較" tabIndex={0}>
          <table className="csv-results-table">
            <thead><tr>{['商品', '出品規制', 'Keepa平均', '販売価格', '仕入れ額', 'FBA手数料', '純利益', 'ROI', '一次判定', '操作']
              .map((title) => <th scope="col" key={title}>{title}</th>)}</tr></thead>
            <tbody>
              {rows.map((row) => <tr key={originalIndex.get(row)}>
                <th scope="row" className="workflow-product-cell">
                  {row.title}<span className="small muted code block">{row.asin}</span>
                </th>
                <td>
                  <GatingBadge gating={row.product.gating} />
                  {row.restrictionReason && <p className="small muted workflow-product-cell">{row.restrictionReason}</p>}
                </td>
                <td>{row.keepaAvgPrice === undefined ? '—' : formatYen(row.keepaAvgPrice)}</td>
                <td>{row.currentPrice > 0 ? formatYen(row.currentPrice) : '—'}</td>
                <td>{formatYen(row.estimatedCost)}</td>
                <td>{formatYen(row.fbaFee)}{row.product.feesEstimated && <span className="small muted block">概算</span>}</td>
                <td className={row.profit < 0 ? 'danger' : 'success'}>{formatYen(row.profit)}</td>
                <td>{formatRoi(row.roi)}</td>
                <td><ScreeningBadge verdict={row.screening} /></td>
                <td><div className="csv-row-actions">
                  <WatchlistRegistration product={row.product} cost={row.estimatedCost} upsert={upsertWatchlist} />
                  <button type="button" className="button secondary" onClick={() => runAi(row)}
                    aria-label={`${row.title}をAI判定`} disabled={evaluation?.status === 'pending'}>
                    <Sparkles size={15} aria-hidden="true" />{evaluation?.status === 'pending' && evaluation.row === row ? '判定中…' : 'AI判定'}
                  </button>
                </div></td>
              </tr>)}
              {!rows.length && <tr><td colSpan={10}>表示条件に一致する商品がありません。</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function CsvDecision({ evaluation, onOpenSettings }: { evaluation: Evaluation; onOpenSettings: () => void }) {
  const element = useRef<HTMLElement>(null);

  useEffect(() => {
    element.current?.focus();
  }, [evaluation.row]);

  return (
    <section ref={element} className="panel workflow-decision" tabIndex={-1} aria-label={`${evaluation.row.title}のAI判定`}>
      <h2>{evaluation.row.title}</h2>
      {evaluation.status === 'pending' && <p className="muted" role="status">判定中…</p>}
      {evaluation.status === 'error' && <p className="danger" role="alert">判定を取得できませんでした。もう一度お試しください。</p>}
      {evaluation.status === 'done' && <AiEvaluationCard result={evaluation.result} onOpenSettings={onOpenSettings} />}
    </section>
  );
}
