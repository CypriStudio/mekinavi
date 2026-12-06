/** モジュールの登録・実行に使う共通の型。 */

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
}

/** 各モジュールの index.ts から公開する定義。 */
export interface AppModuleDefinition {
  manifest: ModuleManifest;
  /** 機能を有効にするときに必要な準備を行う。 */
  activate?(context: AppModuleContext): void | Promise<void>;
  /** 機能を無効にするときに後片付けを行う。 */
  deactivate?(context: AppModuleContext): void | Promise<void>;
  /** Phase 2 で画面をつなぐための差し込み口。 */
  render?(context: AppModuleContext): unknown;
}
