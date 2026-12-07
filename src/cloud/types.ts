/** Cloudflare Worker で利用するバインディングの最小限の型。 */
export interface KvNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

export interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void;
}

export interface ScheduledEventLike {
  cron: string;
  scheduledTime: number;
}

export interface CloudEnv {
  APP_MODE?: string;
  SP_API_CLIENT_ID?: string;
  SP_API_CLIENT_SECRET?: string;
  SP_API_REFRESH_TOKEN?: string;
  SP_API_SELLER_ID?: string;
  SP_API_MARKETPLACE_ID?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  NOTIFY_DISCORD_WEBHOOK_URL?: string;
  CLOUD_ACCESS_TOKEN?: string;
  MEKINAVI_KV?: KvNamespaceLike;
  ASSETS?: AssetsBinding;
}
