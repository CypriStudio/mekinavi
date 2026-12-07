/** AI判定結果または接続先の準備状況。 */
import type { AiEvaluation } from '../ai-evaluation';
import { AiSetupGuide } from './AiProviderSelector';
import { formatYen, ScreeningBadge } from './ProductDetails';

export function AiEvaluationCard({ result, onOpenSettings }: { result: AiEvaluation; onOpenSettings: () => void }) {
  if (result.status !== 'ok') {
    return (
      <section className="panel" aria-label="AI接続先の準備">
        <h2>{result.needsSetup ? '30秒セットアップ' : 'AI接続先の状態'}</h2>
        <p>{result.message}</p>
        <AiSetupGuide provider={result.provider} steps={result.setupSteps} />
        <button type="button" className="button secondary" onClick={onOpenSettings}>設定を開く</button>
      </section>
    );
  }

  const tone = { S: 'success', A: 'success', B: 'warning', C: 'warning', D: 'danger' }[result.rank];
  return (
    <section className="panel result-card" aria-label="AI仕入れ判定" aria-live="polite">
      <div className="row-between">
        <h2>AI仕入れ判定</h2>
        <ScreeningBadge verdict={result.screening} />
      </div>
      <div className="result-summary">
        <span className="rank" data-tone={tone} aria-label={`ランク ${result.rank}`}>{result.rank}</span>
        <div><p className="small muted">仕入れ上限額</p><p className="metric-value">{formatYen(result.maxPurchasePrice)}</p></div>
      </div>
      <p>{result.recommendation}</p>
      <ul className="bullets">{result.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul>
    </section>
  );
}
