/** AI判定結果または接続先の準備状況。 */
import type { AiEvaluation } from '../ai-evaluation';
import type { AiRank } from '../demo-data';
import { AiSetupGuide } from './AiProviderSelector';
import { formatYen, ScreeningBadge } from './ProductDetails';

const rankTones = { S: 'success', A: 'success', B: 'warning', C: 'warning', D: 'danger' };

export function AiRankBadge({ rank, compact = false }: { rank: AiRank; compact?: boolean }) {
  return <span className={compact ? 'badge' : 'rank'} data-tone={rankTones[rank]} aria-label={`ランク ${rank}`}>{rank}</span>;
}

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

  return (
    <section className="panel result-card" aria-label="AI仕入れ判定" aria-live="polite">
      <div className="row-between">
        <h2>AI仕入れ判定</h2>
        <ScreeningBadge verdict={result.screening} />
      </div>
      <div className="result-summary">
        <AiRankBadge rank={result.rank} />
        <div><p className="small muted">仕入れ上限額</p><p className="metric-value">{formatYen(result.maxPurchasePrice)}</p></div>
      </div>
      <p>{result.summary ?? result.recommendation}</p>
      <ul className="bullets" aria-label="リスクと確認事項">
        {result.risks.map((risk, index) => <li key={index}>{risk}</li>)}
      </ul>
    </section>
  );
}
