/** 商品と仕入れ額を監視リストへ登録する共通アクション。 */
import { ChartNoAxesCombined } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../demo-data';
import type { AppModuleComponentProps } from '../module-types';

export function WatchlistRegistration({ product, cost, upsert, onOpen, label = '監視登録' }: {
  product: Product;
  cost: number;
  upsert: AppModuleComponentProps['upsertWatchlist'];
  onOpen?: (product: Product) => void;
  label?: string;
}) {
  const [pending, setPending] = useState(false);
  const [registration, setRegistration] = useState<{ product: Product; cost: number }>();
  const [error, setError] = useState('');
  const registered = registration?.cost === cost ? registration.product : undefined;

  async function register() {
    setPending(true);
    setError('');
    try {
      setRegistration({ product: await upsert({ product, cost }), cost });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '監視商品を登録できませんでした。');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="watchlist-registration">
      <div className="badge-row">
        <button type="button" className="button secondary" disabled={pending} onClick={register}
          aria-label={`${product.shortTitle}を監視登録`}>
          <ChartNoAxesCombined size={16} aria-hidden="true" />{pending ? '登録中…' : label}
        </button>
        {registered && <>
          <span className="small success" role="status">監視登録しました</span>
          {onOpen && <button type="button" className="button secondary" onClick={() => onOpen(registered)}>
            ミニKeepaを開く
          </button>}
        </>}
      </div>
      {error && <p className="small danger" role="alert">{error}</p>}
    </div>
  );
}
