/** 未読の目標価格アラート。 */
import { Bell } from 'lucide-react';
import { useState } from 'react';
import type { PriceAlert } from '../../core/api-types';
import { formatYen } from '../../core/ui/ProductDetails';

export function PriceAlerts({ alerts, markRead }: {
  alerts: readonly PriceAlert[];
  markRead: (id: string) => Promise<void>;
}) {
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const unread = alerts.filter(({ read }) => !read);

  async function read(id: string) {
    setPending(id);
    setError('');
    setMessage('');
    try {
      await markRead(id);
      setMessage('アラートを既読にしました。');
    } catch {
      setError('アラートを既読にできませんでした。もう一度お試しください。');
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      {unread.length > 0 && <section className="panel price-alerts" aria-label="未読の価格アラート">
        <h2 className="icon-text"><Bell size={18} aria-hidden="true" />価格アラート <span className="small">{unread.length}件</span></h2>
        <ul>
          {unread.map((alert) => <li key={alert.id} className="row-between">
            <div>
              <strong>{alert.title}</strong>
              <p className="small">カート価格 <strong>{formatYen(alert.currentPrice)}</strong> · 目標 {formatYen(alert.targetPrice)}</p>
            </div>
            <button type="button" className="button secondary" disabled={pending !== null}
              aria-label={`${alert.title}のアラートを既読にする`} onClick={() => read(alert.id)}>
              {pending === alert.id ? '更新中…' : '既読にする'}
            </button>
          </li>)}
        </ul>
        {error && <p className="small danger" role="alert">{error}</p>}
      </section>}
      <div className="sr-only" role="status">{message}</div>
    </>
  );
}
