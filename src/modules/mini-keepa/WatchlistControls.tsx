/** 監視登録と手動の価格更新。 */
import { Plus, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { normalizeProductCode } from '../../core/demo-data';
import type { AppModuleComponentProps } from '../../core/module-types';

type ControlsProps = Pick<AppModuleComponentProps, 'upsertWatchlist' | 'refreshWatchlist' | 'selectProduct'> & {
  canRefresh: boolean;
};

export function WatchlistControls({ upsertWatchlist, refreshWatchlist, selectProduct, canRefresh }: ControlsProps) {
  const [pending, setPending] = useState<'add' | 'refresh' | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const code = normalizeProductCode(String(fields.get('code') ?? ''));
    const cost = fields.get('cost');
    const targetPrice = fields.get('targetPrice');
    setMessage('');
    setError('');
    if (!/^(?:[A-Z0-9]{10}|\d{8,14})$/.test(code)) {
      setError('10桁のASIN、または8〜14桁のバーコードを入力してください。');
      return;
    }
    setPending('add');
    try {
      const item = await upsertWatchlist({
        code, cost: cost ? Number(cost) : undefined, targetPrice: targetPrice ? Number(targetPrice) : undefined,
      });
      selectProduct(item);
      form.reset();
      setMessage(`「${item.shortTitle}」を監視リストに登録しました。`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '監視商品を登録できませんでした。');
    } finally {
      setPending(null);
    }
  }

  async function refresh() {
    setPending('refresh');
    setMessage('');
    setError('');
    try {
      const { updatedCount, newAlerts, skippedAsins } = await refreshWatchlist();
      const skipped = skippedAsins.length ? ` ${skippedAsins.length}件の価格を取得できませんでした。` : '';
      setMessage(`${updatedCount}件を更新しました。新着アラート ${newAlerts.length}件。${skipped}`);
    } catch {
      setError('価格を更新できませんでした。接続を確認して、もう一度お試しください。');
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="panel">
      <div className="row-between">
        <h2>監視商品を追加</h2>
        <button type="button" className="button secondary" onClick={refresh} disabled={!canRefresh || pending !== null}>
          <RefreshCw size={16} aria-hidden="true" />{pending === 'refresh' ? '価格を更新中…' : '今すぐ価格更新'}
        </button>
      </div>
      <form className="field-row" onSubmit={add}>
        <label className="field grow">ASIN または JAN
          <input name="code" placeholder="例 B0DEMO0001" required autoComplete="off" spellCheck={false} />
        </label>
        <label className="field">仕入れ見込額（円・任意）
          <input name="cost" type="number" min={0} step={1} />
        </label>
        <label className="field">目標アラート価格（円・任意）
          <input name="targetPrice" type="number" min={0} step={1} />
        </label>
        <button type="submit" className="button" disabled={pending !== null}>
          <Plus size={16} aria-hidden="true" />{pending === 'add' ? '登録中…' : '監視登録'}
        </button>
      </form>
      {message && <p className="small success" role="status">{message}</p>}
      {error && <p className="small danger" role="alert">{error}</p>}
    </section>
  );
}
