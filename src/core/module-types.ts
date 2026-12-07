/** モジュールの登録・実行に使う共通の型。 */
import type { ComponentType } from 'react';
import type { AiEvaluation } from './ai-evaluation';
import type {
  AiHistoryEntry, CsvEnrichmentResponse, PriceAlert, ProductLookupResponse,
  WatchlistItem, WatchlistRefreshResponse, WatchlistUpsertRequest,
} from './api-types';
import type { Product } from './demo-data';
import type { AiProvider } from './settings';

/** 標準の柱は core、コミュニティの追加機能は optional。 */
export type ModuleCategory = 'core' | 'optional';

/** 各モジュールの module.json に記載する情報。 */
export interface ModuleManifest {
  /** フォルダ名と一致する kebab-case の ID。 */
  id: string;
  name: string;
  /** 例 0.1.0。 */
  version: string;
  description: string;
  category: ModuleCategory;
  defaultEnabled: boolean;
  supportsDemoMode: boolean;
  /** 実データでの動作に SP-API が必要か。 */
  requiresSpApi: boolean;
  /** 数値が小さいほどメニューの上に表示する。 */
  navOrder: number;
  icon: string;
  author?: string;
}

/** デモデータを使う demo と、実データを使う live。 */
export type AppRuntimeMode = 'demo' | 'live';

/** コアが各モジュールのフックに渡す実行情報。 */
export interface AppModuleContext {
  readonly mode: AppRuntimeMode;
  readonly aiProvider?: AiProvider;
}

export interface AppModuleComponentProps {
  context: AppModuleContext;
  products: readonly Product[];
  watchlist: readonly WatchlistItem[];
  watchlistPending: boolean;
  alerts: readonly PriceAlert[];
  unreadAlertCount: number;
  aiHistory: readonly AiHistoryEntry[];
  upsertWatchlist: (input: WatchlistUpsertRequest) => Promise<WatchlistItem>;
  removeWatchlist: (asin: string) => Promise<void>;
  refreshWatchlist: () => Promise<WatchlistRefreshResponse>;
  markAlertRead: (id: string) => Promise<void>;
  enrichKeepaCsv: (csvText: string, defaultCostRatio?: number) => Promise<CsvEnrichmentResponse>;
  selectedProduct: Product | null;
  selectProduct: (product: Product) => void;
  query: string;
  lookupResult: ProductLookupResponse | null;
  lookupPending: boolean;
  lookupError: string | null;
  lookupProduct: (code: string) => void;
  lookupCameraOpen: boolean;
  setLookupCameraOpen: (open: boolean) => void;
  navigateToModule: (id: string) => void;
  aiProvider: AiProvider;
  setAiProvider: (provider: AiProvider) => void;
  evaluateAi: (product: Product, cost?: number) => Promise<AiEvaluation>;
}

/** 各モジュールの index.ts から公開する定義。 */
export interface AppModuleDefinition {
  manifest: ModuleManifest;
  /** 機能を有効にするときに必要な準備を行う。 */
  activate?(context: AppModuleContext): void | Promise<void>;
  /** 機能を無効にするときに後片付けを行う。 */
  deactivate?(context: AppModuleContext): void | Promise<void>;
  /** Reactで表示するモジュール画面。 */
  Component?: ComponentType<AppModuleComponentProps>;
  /** 既存モジュール用の画面差し込み口。 */
  render?(context: AppModuleContext): unknown;
}
