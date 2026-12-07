/** ローカル・クラウドAPIとオフラインデモの接続をまとめる。 */
import { evaluateDemoProduct } from './ai-evaluation';
import type { AiEvaluation, AiEvaluationRequest } from './ai-evaluation';
import type {
  AiHistoryResponse, AlertReadResponse, AlertsResponse, AuthSessionResponse, CsvEnrichmentRequest, CsvEnrichmentResponse, HealthResponse,
  ProductLookupResponse, ProductsResponse, WatchlistDeleteResponse, WatchlistRefreshResponse, WatchlistResponse,
  WatchlistUpsertRequest, WatchlistUpsertResponse,
} from './api-types';
import { evaluateRuleBasedScreening, normalizeProductCode } from './demo-data';
import {
  addOfflineAiHistory, lookupOfflineProduct, offlineAiHistory, offlineAlerts, offlineCsvEnrichment,
  offlineDelete, offlineReadAlert, offlineRefresh, offlineUpsert, offlineWatchlist,
} from './offline-demo';
import { getAiProviderOption } from './settings';
import { toProduct } from './watchlist-state';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const authRequiredListeners = new Set<() => void>();
let authRevision = 0;

export function subscribeToAuthRequired(listener: () => void): () => void {
  authRequiredListeners.add(listener);
  return () => { authRequiredListeners.delete(listener); };
}

async function withDemoFallback<T>(path: string, fallback: () => T, init?: RequestInit, fallbackOnServerError = false): Promise<T> {
  const requestAuthRevision = authRevision;
  let response: Response | undefined;
  let data: unknown;
  try {
    response = await fetch(path, init);
    if (response.headers.get('content-type')?.includes('application/json')) data = await response.json();
  } catch (error) {
    if (init?.signal?.aborted) throw error;
  }
  const errorData = data as { error?: string; authRequired?: boolean } | null | undefined;
  if (response?.status === 401) {
    if (errorData?.authRequired && requestAuthRevision === authRevision) {
      authRequiredListeners.forEach((listener) => listener());
    }
    throw new ApiError(401, errorData?.error ?? '合言葉を入力してログインしてください。');
  }
  if (!response || data === undefined || (fallbackOnServerError && response.status >= 500)) return fallback();
  if (!response.ok) {
    throw new ApiError(response.status, errorData?.error ?? 'API の呼び出しに失敗しました。');
  }
  return data as T;
}

function jsonPost(request: object): RequestInit {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) };
}

export function getAuthSession(): Promise<AuthSessionResponse> {
  return withDemoFallback('/api/auth/session', () => ({ required: false, authenticated: true }), { cache: 'no-store' });
}

function authConnectionError(): never {
  throw new Error('認証APIに接続できませんでした。時間をおいて再度お試しください。');
}

export async function loginCloud(passcode: string): Promise<AuthSessionResponse> {
  const session = await withDemoFallback<AuthSessionResponse>('/api/auth/login', authConnectionError, jsonPost({ passcode }));
  authRevision++;
  return session;
}

export async function logoutCloud(): Promise<AuthSessionResponse> {
  const session = await withDemoFallback<AuthSessionResponse>('/api/auth/logout', authConnectionError, { method: 'POST' });
  authRevision++;
  return session;
}

export function getHealth(): Promise<HealthResponse> {
  return withDemoFallback('/api/health', () => ({
    status: 'offline', mode: 'demo', dataSource: 'demo', spApiConfigured: false,
    aiProviders: { demo: 'ready', gemini: 'needsSetup', cli: 'unavailable' },
  }), undefined, true);
}

export function getProducts(): Promise<ProductsResponse> {
  return withDemoFallback('/api/products', () => ({ dataSource: 'demo', products: offlineWatchlist().watchlist.map(toProduct) }), undefined, true);
}

export async function lookupProduct(code: string, signal?: AbortSignal): Promise<ProductLookupResponse | null> {
  try {
    return await withDemoFallback(`/api/products/lookup?code=${encodeURIComponent(code)}`, () => {
      const product = lookupOfflineProduct(code);
      return product ? { product, screening: evaluateRuleBasedScreening(product) } : null;
    }, { signal }, true);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function evaluateAi(request: AiEvaluationRequest): Promise<AiEvaluation> {
  return withDemoFallback('/api/ai/evaluate', () => {
    if (request.provider !== 'demo') {
      return {
        status: 'unavailable', provider: request.provider, needsSetup: false,
        message: 'ローカルAPIに接続できません。アプリを起動し直すか、デモ体験を選んでください。',
        setupSteps: getAiProviderOption(request.provider).setupSteps,
      };
    }
    const product = request.product ?? lookupOfflineProduct(request.asin);
    if (!product || (product.asin !== normalizeProductCode(request.asin) && product.jan !== normalizeProductCode(request.asin))) {
      throw new Error('該当する商品が見つかりませんでした。');
    }
    const cost = request.cost ?? product.defaultCost;
    if (!Number.isSafeInteger(cost) || cost < 0) throw new Error('仕入れ額は0円以上の整数で入力してください。');
    const verdict = evaluateDemoProduct(product, cost);
    if (verdict.status === 'ok') addOfflineAiHistory({
      id: crypto.randomUUID(), asin: product.asin, title: product.title, cost,
      provider: request.provider, verdict, evaluatedAt: new Date().toISOString(),
    });
    return verdict;
  }, jsonPost(request));
}

export function getWatchlist(): Promise<WatchlistResponse> {
  return withDemoFallback('/api/watchlist', offlineWatchlist);
}

export function upsertWatchlist(request: WatchlistUpsertRequest): Promise<WatchlistUpsertResponse> {
  return withDemoFallback('/api/watchlist', () => offlineUpsert(request), jsonPost(request));
}

export function deleteWatchlist(asin: string): Promise<WatchlistDeleteResponse> {
  return withDemoFallback(`/api/watchlist/${encodeURIComponent(asin)}`, () => offlineDelete(asin), { method: 'DELETE' });
}

export function refreshWatchlist(): Promise<WatchlistRefreshResponse> {
  return withDemoFallback('/api/watchlist/refresh', offlineRefresh, { method: 'POST' });
}

export function getAlerts(): Promise<AlertsResponse> {
  return withDemoFallback('/api/alerts', offlineAlerts);
}

export function markAlertRead(id: string): Promise<AlertReadResponse> {
  return withDemoFallback(`/api/alerts/${encodeURIComponent(id)}/read`, () => offlineReadAlert(id), { method: 'POST' });
}

export function getAiHistory(): Promise<AiHistoryResponse> {
  return withDemoFallback('/api/ai/history', offlineAiHistory);
}

export function enrichCsv(request: CsvEnrichmentRequest): Promise<CsvEnrichmentResponse> {
  return withDemoFallback('/api/enrich/csv', () => offlineCsvEnrichment(request), jsonPost(request));
}
