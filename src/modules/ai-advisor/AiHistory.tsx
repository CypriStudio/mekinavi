/** 保存済みのAI判定を比較し、当時の判定内容を表示する。 */
import { useEffect, useId, useRef, useState } from 'react';
import type { AiHistoryEntry } from '../../core/api-types';
import { getAiProviderOption } from '../../core/settings';
import { AiEvaluationCard, AiRankBadge } from '../../core/ui/AiEvaluationCard';
import { SETTINGS_PAGE } from '../../core/ui/AppShell';
import { formatYen } from '../../core/ui/ProductDetails';

const dateTime = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'short', timeStyle: 'short' });

export function AiHistory({ entries, navigate }: {
  entries: readonly AiHistoryEntry[];
  navigate: (id: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>();
  const detail = useRef<HTMLDivElement>(null);
  const detailId = useId();
  const selected = entries.find(({ id }) => id === selectedId);
  useEffect(() => {
    detail.current?.focus();
  }, [selectedId]);

  return (
    <section className="panel">
      <h2>AI判定履歴</h2>
      {!entries.length && <p className="muted">仕入れ判定を実行すると、ここに結果が保存されます。</p>}
      {selected && <div ref={detail} id={detailId} className="workflow-decision history-detail" tabIndex={-1}
        role="region" aria-label={`${selected.title}の保存済み判定`}>
        <p><strong>{selected.title}</strong> <span className="small muted code">{selected.asin}</span></p>
        <p className="small muted">
          <time dateTime={selected.evaluatedAt}>{dateTime.format(new Date(selected.evaluatedAt))}</time>
          {' · '}{getAiProviderOption(selected.provider).name} · 判定時の仕入れ額 {formatYen(selected.cost)}
        </p>
        <AiEvaluationCard result={selected.verdict} onOpenSettings={() => navigate(SETTINGS_PAGE)} />
      </div>}
      {entries.length > 0 && <div className="table-scroll history-table" role="region" aria-label="AI判定履歴の一覧" tabIndex={0}>
        <table>
          <thead><tr>{['判定日時', '商品', 'ランク', '仕入れ上限額', '接続先']
            .map((heading) => <th scope="col" key={heading}>{heading}</th>)}</tr></thead>
          <tbody>
            {entries.map((entry) => <tr key={entry.id} data-selected={entry.id === selectedId}
              onClick={() => setSelectedId(entry.id)}>
              <td><time dateTime={entry.evaluatedAt}>{dateTime.format(new Date(entry.evaluatedAt))}</time></td>
              <th scope="row" className="workflow-product-cell">
                <button type="button" className="history-entry" aria-pressed={entry.id === selectedId}
                  aria-controls={entry.id === selectedId ? detailId : undefined}
                  onClick={(event) => { event.stopPropagation(); setSelectedId(entry.id); }}>
                  {entry.title}<span className="small muted code block">{entry.asin}</span>
                </button>
              </th>
              <td><AiRankBadge rank={entry.verdict.rank} compact /></td>
              <td>{formatYen(entry.verdict.maxPurchasePrice)}</td>
              <td>{getAiProviderOption(entry.provider).name}</td>
            </tr>)}
          </tbody>
        </table>
      </div>}
    </section>
  );
}
