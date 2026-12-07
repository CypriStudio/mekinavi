/** ローカルAPIに接続し、切断時もサンプルで操作を続けられるようにする。 */
import { evaluateDemoProduct } from './ai-evaluation';
import type { AiEvaluation, AiEvaluationRequest } from './ai-evaluation';
import type { HealthResponse, ProductLookupResponse, ProductsResponse } from './api-types';
import { DEMO_PRODUCTS, evaluateRuleBasedScreening, findDemoProduct } from './demo-data';
import { getAiProviderOption } from './settings';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function withDemoFallback<T>(path: string, fallback: () => T, init?: RequestInit): Promise<T> {
  try {
    const response = await fetch(path, init);
    if (response.status >= 500 || !response.headers.get('content-type')?.includes('application/json')) {
      return fallback();
    }
    const data = await response.json();
    if (!response.ok) throw new ApiError(response.status, data.error ?? 'API の呼び出しに失敗しました。');
    return data as T;
  } catch (error) {
    if (init?.signal?.aborted || error instanceof ApiError) throw error;
    return fallback();
  }
}

export function getHealth(): Promise<HealthResponse> {
  return withDemoFallback('/api/health', () => ({
    status: 'offline',
    mode: 'demo',
    dataSource: 'demo',
    aiProviders: { demo: 'ready', gemini: 'needsSetup', cli: 'phase3' },
  }));
}

export function getProducts(): Promise<ProductsResponse> {
  return withDemoFallback('/api/products', () => ({ dataSource: 'demo', products: DEMO_PRODUCTS }));
}

export async function lookupProduct(code: string, signal?: AbortSignal): Promise<ProductLookupResponse | null> {
  try {
    return await withDemoFallback(`/api/products/lookup?code=${encodeURIComponent(code)}`, () => {
      const product = findDemoProduct(code);
      return product ? { product, screening: evaluateRuleBasedScreening(product) } : null;
    }, { signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function evaluateAi(request: AiEvaluationRequest): Promise<AiEvaluation> {
  return withDemoFallback('/api/ai/evaluate', () => {
    if (request.provider !== 'demo') {
      return {
        status: 'unavailable',
        provider: request.provider,
        needsSetup: false,
        message: 'ローカルAPIに接続できません。アプリを起動し直すか、デモ体験を選んでください。',
        setupSteps: getAiProviderOption(request.provider).setupSteps,
      };
    }
    const product = findDemoProduct(request.asin);
    if (!product) throw new Error('該当するサンプル商品が見つかりませんでした。');
    return evaluateDemoProduct(product, request.cost);
  }, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
}
