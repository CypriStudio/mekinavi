/** 標準モジュールで共有する監視データとAI履歴。 */
import { useEffect, useRef, useState } from 'react';
import * as api from './api-client';
import type { AiHistoryEntry, PriceAlert, WatchlistItem, WatchlistUpsertRequest } from './api-types';
import type { Product } from './demo-data';
import type { AiProvider } from './settings';

export function useLocalData(aiProvider: AiProvider) {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [watchlistPending, setWatchlistPending] = useState(true);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [aiHistory, setAiHistory] = useState<AiHistoryEntry[]>([]);
  const [watchlistError, setWatchlistError] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const watchlistQueue = useRef<Promise<unknown>>(Promise.resolve());
  const historyRequest = useRef(0);

  async function loadAiHistory() {
    const request = ++historyRequest.current;
    try {
      const response = await api.getAiHistory();
      if (request === historyRequest.current) {
        setAiHistory(response.aiHistory);
        setHistoryError(false);
      }
    } catch {
      if (request === historyRequest.current) setHistoryError(true);
    }
  }

  useEffect(() => {
    let active = true;
    watchlistQueue.current = Promise.allSettled([api.getWatchlist(), api.getAlerts()]).then(([items, prices]) => {
      if (!active) return;
      if (items.status === 'fulfilled') setWatchlist(items.value.watchlist);
      if (prices.status === 'fulfilled') setAlerts(prices.value.alerts);
      setWatchlistError(items.status === 'rejected' || prices.status === 'rejected');
      setWatchlistPending(false);
    });
    void loadAiHistory();
    return () => {
      active = false;
      historyRequest.current++;
    };
  }, []);

  function updateWatchlist<T>(operation: () => Promise<T>): Promise<T> {
    const result = watchlistQueue.current.then(operation);
    watchlistQueue.current = result.catch(() => undefined);
    return result;
  }

  function upsertWatchlist(input: WatchlistUpsertRequest) {
    return updateWatchlist(async () => {
      const { item } = await api.upsertWatchlist(input);
      setWatchlist((previous) => previous.some(({ asin }) => asin === item.asin)
        ? previous.map((entry) => entry.asin === item.asin ? item : entry)
        : [...previous, item]);
      return item;
    });
  }

  function removeWatchlist(asin: string) {
    return updateWatchlist(async () => {
      await api.deleteWatchlist(asin);
      setWatchlist((previous) => previous.filter((entry) => entry.asin !== asin));
    });
  }

  function refreshWatchlist() {
    return updateWatchlist(async () => {
      const response = await api.refreshWatchlist();
      setWatchlist(response.watchlist);
      setAlerts((previous) => {
        const known = new Set(previous.map(({ id }) => id));
        return [...response.newAlerts.filter(({ id }) => !known.has(id)), ...previous];
      });
      try {
        const { alerts: latest } = await api.getAlerts();
        setAlerts(latest);
        setWatchlistError(false);
      } catch {
        setWatchlistError(true);
      }
      return response;
    });
  }

  function markAlertRead(id: string) {
    return updateWatchlist(async () => {
      const { alert } = await api.markAlertRead(id);
      setAlerts((previous) => previous.map((entry) => entry.id === id ? alert : entry));
    });
  }

  async function evaluateAi(product: Product, cost?: number) {
    const result = await api.evaluateAi({ asin: product.asin, provider: aiProvider, cost, product });
    if (result.status === 'ok') await loadAiHistory();
    return result;
  }

  const dataNotice = [
    watchlistError && '監視リストまたは価格アラートを読み込めませんでした。',
    historyError && 'AI判定履歴を読み込めませんでした。',
  ].filter(Boolean).join(' ');

  return {
    watchlist, watchlistPending, alerts, aiHistory, dataNotice,
    unreadAlertCount: alerts.filter(({ read }) => !read).length,
    upsertWatchlist, removeWatchlist, refreshWatchlist, markAlertRead, evaluateAi,
  };
}
