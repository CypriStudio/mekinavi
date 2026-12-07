/** ローカルAPIとブラウザーで共有する応答型。 */
import type { Product, evaluateRuleBasedScreening } from './demo-data';
import type { AppRuntimeMode } from './module-types';

export interface HealthResponse {
  status: 'ok' | 'offline';
  mode: AppRuntimeMode;
  dataSource: 'demo' | 'live';
  aiProviders: { demo: 'ready'; gemini: 'needsSetup' | 'configured'; cli: 'phase3' };
}

export interface ProductsResponse {
  dataSource: HealthResponse['dataSource'];
  products: readonly Product[];
}

export interface ProductLookupResponse {
  product: Product;
  screening: ReturnType<typeof evaluateRuleBasedScreening>;
}
