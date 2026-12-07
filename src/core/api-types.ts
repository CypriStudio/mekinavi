/** サーバーとブラウザーで共有するAPIの応答型。 */
import type { AiEvaluation } from './ai-evaluation';
import type { Product, ScreeningVerdict, evaluateRuleBasedScreening } from './demo-data';
import type { AppRuntimeMode } from './module-types';
import type { AiProvider } from './settings';

export interface HealthResponse {
  status: 'ok' | 'offline';
  mode: AppRuntimeMode;
  dataSource: 'demo' | 'live';
  runtime?: 'local' | 'cloud';
  cloudAuthRequired?: boolean;
  spApiConfigured: boolean;
  aiProviders: { demo: 'ready'; gemini: 'needsSetup' | 'ready'; cli: 'ready' | 'needsSetup' | 'unavailable' };
}

export interface AuthSessionResponse {
  required: boolean;
  authenticated: boolean;
}

export interface ProductsResponse {
  dataSource: HealthResponse['dataSource'];
  products: readonly Product[];
}

export interface ProductLookupResponse {
  product: Product;
  screening: ReturnType<typeof evaluateRuleBasedScreening>;
}

export interface WatchlistItem extends Product {
  cost: number;
  targetPrice: number;
  updatedAt: string;
  alertTriggered: boolean;
}

export interface PriceAlert {
  id: string;
  asin: string;
  title: string;
  currentPrice: number;
  targetPrice: number;
  triggeredAt: string;
  read: boolean;
}

export interface AiHistoryEntry {
  id: string;
  asin: string;
  title: string;
  provider: AiProvider;
  verdict: Extract<AiEvaluation, { status: 'ok' }>;
  evaluatedAt: string;
  cost: number;
}

export interface WatchlistUpsertRequest {
  asin?: string;
  code?: string;
  product?: Product;
  cost?: number;
  targetPrice?: number;
}

export interface WatchlistResponse {
  watchlist: WatchlistItem[];
  unreadAlertCount: number;
}

export interface WatchlistUpsertResponse { item: WatchlistItem }
export interface WatchlistDeleteResponse { removed: boolean }
export interface WatchlistRefreshResponse extends WatchlistResponse {
  updatedCount: number;
  newAlerts: PriceAlert[];
  skippedAsins: string[];
}

export interface AlertsResponse { alerts: PriceAlert[]; unreadAlertCount: number }
export interface AlertReadResponse { alert: PriceAlert }
export interface AiHistoryResponse { aiHistory: AiHistoryEntry[] }

export interface CsvEnrichedRow {
  asin: string;
  jan?: string;
  title: string;
  keepaAvgPrice?: number;
  currentPrice: number;
  fbaFee: number;
  estimatedCost: number;
  profit: number;
  roi: number | null;
  margin: number | null;
  restricted: boolean;
  restrictionReason?: string;
  screening: ScreeningVerdict;
  source: 'sp-api' | 'demo' | 'csv';
}

export interface CsvEnrichmentRequest { csvText: string; defaultCostRatio?: number }
export interface CsvRowIssue { row: number; message: string }
export interface CsvEnrichmentResponse {
  rows: (CsvEnrichedRow & { product: Product })[];
  issues: CsvRowIssue[];
}
