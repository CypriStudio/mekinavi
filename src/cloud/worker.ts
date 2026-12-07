/** Cloudflare Workers で API、静的ファイル、定期価格監視を提供する。 */
import { createApp } from '../server/app';
import { sendDiscordAlert } from '../server/notifier';
import type { AlertNotifier } from '../server/notifier';
import { isSpApiConfigured, SpApiClient } from '../server/sp-api-client';
import { MemoryStore } from '../server/storage';
import { refreshWatchlistItems } from '../server/watchlist-refresh';
import { cloudAuthMiddleware } from './auth';
import { KvStore } from './kv-store';
import type { CloudEnv, ExecutionContextLike, ScheduledEventLike } from './types';

const demoStores = new WeakMap<CloudEnv, MemoryStore>();
const fetchImpl: typeof fetch = (input, init) => fetch(input, init);

function demoStore(env: CloudEnv): MemoryStore {
  let store = demoStores.get(env);
  if (!store) {
    store = new MemoryStore();
    demoStores.set(env, store);
  }
  return store;
}

function cloudServices(env: CloudEnv) {
  const config = {
    clientId: env.SP_API_CLIENT_ID,
    clientSecret: env.SP_API_CLIENT_SECRET,
    refreshToken: env.SP_API_REFRESH_TOKEN,
    sellerId: env.SP_API_SELLER_ID,
    marketplaceId: env.SP_API_MARKETPLACE_ID?.trim() || 'A1VC38T7YXB528',
  };
  const webhookUrl = env.NOTIFY_DISCORD_WEBHOOK_URL?.trim();
  const notifier: AlertNotifier | undefined = webhookUrl ? (alert) => sendDiscordAlert(webhookUrl, alert, fetchImpl) : undefined;
  return {
    runtimeMode: env.APP_MODE === 'live' ? 'live' as const : 'demo' as const,
    store: env.MEKINAVI_KV ? new KvStore(env.MEKINAVI_KV) : demoStore(env),
    spApiClient: isSpApiConfigured(config) ? new SpApiClient(config, fetchImpl) : undefined,
    notifier,
  };
}

export function createCloudApp(env: CloudEnv) {
  return createApp({
    ...cloudServices(env), runtime: 'cloud', fetchImpl,
    geminiApiKey: env.GEMINI_API_KEY, geminiModel: env.GEMINI_MODEL,
    authMiddleware: cloudAuthMiddleware(env.CLOUD_ACCESS_TOKEN),
  });
}

export default {
  async fetch(request: Request, env: CloudEnv, _ctx: ExecutionContextLike): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path.startsWith('/api/')) return createCloudApp(env).fetch(request);
    return env.ASSETS?.fetch(request) ?? Response.json({ error: 'ページが見つかりませんでした。' }, { status: 404 });
  },

  scheduled(_event: ScheduledEventLike, env: CloudEnv, ctx: ExecutionContextLike): void {
    const { store, runtimeMode, spApiClient, notifier } = cloudServices(env);
    ctx.waitUntil(refreshWatchlistItems({ store, liveClient: runtimeMode === 'live' ? spApiClient : undefined, notifier }));
  },
};
