import { expect, it, vi } from 'vitest';
import { sendDiscordAlert } from '../notifier';

const alert = {
  id: 'test', asin: 'B0TEST0001', title: '@everyone テスト商品',
  currentPrice: 4000, targetPrice: 4100, triggeredAt: '2026-12-07T00:00:00Z', read: false,
};

it('価格到達を Discord に通知し、商品名からメンションを発行しない', async () => {
  const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
  expect(await sendDiscordAlert('https://example.test/webhook', alert, fetchImpl)).toBe(true);
  const request = fetchImpl.mock.calls[0][1];
  expect(JSON.parse(request?.body as string)).toMatchObject({
    content: expect.stringContaining('現在 ￥4,000 ／ 目標 ￥4,100'), allowed_mentions: { parse: [] },
  });
});

it('未設定とネットワーク障害を通知失敗として処理する', async () => {
  const fetchImpl = vi.fn().mockRejectedValue(new Error('network'));
  expect(await sendDiscordAlert('', alert, fetchImpl)).toBe(false);
  expect(fetchImpl).not.toHaveBeenCalled();
  expect(await sendDiscordAlert('https://example.test/webhook', alert, fetchImpl)).toBe(false);
});
