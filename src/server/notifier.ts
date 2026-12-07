/** Discord に目標価格到達を通知する。失敗は呼び出し元から切り離す。 */
import type { PriceAlert } from '../core/api-types';

export type AlertNotifier = (alert: PriceAlert) => Promise<boolean | void> | boolean | void;

export async function sendDiscordAlert(webhookUrl: string, alert: PriceAlert, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  if (!webhookUrl.trim()) return false;
  try {
    const url = new URL(webhookUrl.trim());
    if (url.protocol !== 'https:') return false;
    const title = alert.title.replace(/\s+/g, ' ').slice(0, 180);
    const yen = (amount: number) => `￥${amount.toLocaleString('ja-JP')}`;
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: `📉 目標価格に到達しました\n${title}（${alert.asin}）\n現在 ${yen(alert.currentPrice)} ／ 目標 ${yen(alert.targetPrice)}`,
        allowed_mentions: { parse: [] },
      }),
      signal: AbortSignal.timeout(5_000),
      redirect: 'error',
    });
    return response.ok;
  } catch {
    return false;
  }
}
