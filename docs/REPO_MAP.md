# リポジトリ地図

> このファイルは自動生成されます。手で編集せず、更新には `npm run map` を実行してください。

## ディレクトリ構成

```text
.
|-- .editorconfig
|-- .env.example
|-- .gitattributes
|-- .gitignore
|-- AGENTS.md
|-- LICENSE
|-- README.md
|-- docs/
|   |-- 00_concept/
|   |   |-- CONCEPT.md
|   |   \-- images/
|   |       |-- 01_keepa_feasibility.jpg
|   |       \-- 02_community_tool_concept.jpg
|   |-- 01_architecture/
|   |   |-- APP_FOUNDATION.md
|   |   |-- MODULE_SPEC.md
|   |   |-- PHASE3_SPEC.md
|   |   \-- PHASE5_CLOUD_SPEC.md
|   |-- 02_ui_ux/
|   |   |-- README.md
|   |   \-- UI_UX_SPEC.md
|   |-- 03_decisions/
|   |   |-- ADR-001_tech_stack_and_harness.md
|   |   \-- ADR-002_ai_advisor_and_barcode.md
|   |-- 04_guides/
|   |   |-- AI_AND_SP_API_GUIDE.md
|   |   |-- CLOUD_DEPLOY_GUIDE.md
|   |   |-- CUSTOMIZE_PLUGIN_GUIDE.md
|   |   \-- SETUP_WIN_MAC.md
|   |-- REPO_MAP.md
|   \-- STATUS.md
|-- index.html
|-- package-lock.json
|-- package.json
|-- public/
|   \-- favicon.svg
|-- scratch/
|   \-- README.md
|-- scripts/
|   |-- cloud-deploy.mjs
|   |-- compat/
|   |   \-- fsevents/
|   |       |-- index.mjs
|   |       \-- package.json
|   |-- dev.mjs
|   |-- generate-repo-map.mjs
|   |-- harness-check.mjs
|   \-- verify.mjs
|-- src/
|   |-- App.tsx
|   |-- cloud/
|   |   |-- __tests__/
|   |   |   |-- auth.test.ts
|   |   |   |-- fake-kv.ts
|   |   |   |-- kv-store.test.ts
|   |   |   \-- worker.test.ts
|   |   |-- auth.ts
|   |   |-- kv-store.ts
|   |   |-- types.ts
|   |   \-- worker.ts
|   |-- core/
|   |   |-- __tests__/
|   |   |   |-- api-client.test.ts
|   |   |   |-- csv-parser.test.ts
|   |   |   |-- demo-data.test.ts
|   |   |   \-- module-registry.test.ts
|   |   |-- ai-evaluation.ts
|   |   |-- api-client.ts
|   |   |-- api-types.ts
|   |   |-- browser-storage.ts
|   |   |-- csv-enrichment.ts
|   |   |-- csv-parser.ts
|   |   |-- demo-data.ts
|   |   |-- module-registry.ts
|   |   |-- module-types.ts
|   |   |-- offline-demo.ts
|   |   |-- product-snapshot.ts
|   |   |-- settings.ts
|   |   |-- theme.ts
|   |   |-- ui/
|   |   |   |-- AiEvaluationAction.tsx
|   |   |   |-- AiEvaluationCard.tsx
|   |   |   |-- AiProviderSelector.tsx
|   |   |   |-- AppShell.tsx
|   |   |   |-- CloudAuthGate.tsx
|   |   |   |-- ModuleLifecycle.tsx
|   |   |   |-- PluginManagerView.tsx
|   |   |   |-- ProductDetails.tsx
|   |   |   |-- SettingsView.tsx
|   |   |   \-- WatchlistRegistration.tsx
|   |   |-- use-local-data.ts
|   |   \-- watchlist-state.ts
|   |-- index.css
|   |-- main.tsx
|   |-- modules/
|   |   |-- _template/
|   |   |   |-- README.md
|   |   |   |-- index.ts
|   |   |   \-- module.json
|   |   |-- ai-advisor/
|   |   |   |-- AiHistory.tsx
|   |   |   |-- ModuleView.tsx
|   |   |   |-- README.md
|   |   |   |-- index.ts
|   |   |   \-- module.json
|   |   |-- barcode-research/
|   |   |   |-- CameraScanner.tsx
|   |   |   |-- ModuleView.tsx
|   |   |   |-- README.md
|   |   |   |-- __tests__/
|   |   |   |   |-- barcode.test.ts
|   |   |   |   \-- retail-reader.test.ts
|   |   |   |-- barcode.ts
|   |   |   |-- camera-decoder.ts
|   |   |   |-- index.ts
|   |   |   |-- module.json
|   |   |   \-- retail-reader.ts
|   |   |-- mini-keepa/
|   |   |   |-- HistoryCharts.tsx
|   |   |   |-- ModuleView.tsx
|   |   |   |-- PriceAlerts.tsx
|   |   |   |-- README.md
|   |   |   |-- WatchlistControls.tsx
|   |   |   |-- index.ts
|   |   |   \-- module.json
|   |   \-- sp-api-enricher/
|   |       |-- CsvResults.tsx
|   |       |-- ModuleView.tsx
|   |       |-- README.md
|   |       |-- __tests__/
|   |       |   \-- csv-workspace.test.ts
|   |       |-- csv-workspace.ts
|   |       |-- index.ts
|   |       \-- module.json
|   |-- server/
|   |   |-- __tests__/
|   |   |   |-- ai-provider.test.ts
|   |   |   |-- app.test.ts
|   |   |   |-- notifier.test.ts
|   |   |   |-- sp-api-client.test.ts
|   |   |   \-- storage.test.ts
|   |   |-- ai-provider.ts
|   |   |-- ai-verdict.ts
|   |   |-- app.ts
|   |   |-- cli-ai-runner.ts
|   |   |-- cli-process.ts
|   |   |-- index.ts
|   |   |-- json-file-store.ts
|   |   |-- notifier.ts
|   |   |-- product-lookup.ts
|   |   |-- request-input.ts
|   |   |-- sp-api-client.ts
|   |   |-- sp-api-models.ts
|   |   |-- storage.ts
|   |   \-- watchlist-refresh.ts
|   \-- styles/
|       |-- cloud-auth.css
|       \-- module-workflows.css
|-- tsconfig.json
|-- vite.config.ts
|-- vitest.config.ts
\-- wrangler.jsonc
```

## ゾーン別ファイル一覧

### ルート設定（Root config）

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `.editorconfig` | 12 | — |
| `.env.example` | 33 | メキナビ（Mekinavi）環境変数テンプレート |
| `.gitattributes` | 24 | Enforce LF line endings across Windows and macOS for cross-platform consistency |
| `.gitignore` | 35 | Dependencies |
| `AGENTS.md` | 70 | AGENTS.md — プロジェクト共通ルール（ハーネス憲法） |
| `LICENSE` | 21 | — |
| `README.md` | 109 | メキナビ（Mekinavi） |
| `index.html` | 13 | — |
| `package-lock.json` | 3725 | — |
| `package.json` | 45 | — |
| `tsconfig.json` | 18 | — |
| `vite.config.ts` | 26 | Web開発サーバーとCSSの設定。 |
| `vitest.config.ts` | 9 | ブラウザー起動不要で共通ロジックとHonoのルートを検証する。 |
| `wrangler.jsonc` | 26 | — |

### docs/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `docs/00_concept/CONCEPT.md` | 49 | メキナビ（Mekinavi）コンセプト・背景整理（CONCEPT.md） |
| `docs/00_concept/images/01_keepa_feasibility.jpg` | - (binary) | — |
| `docs/00_concept/images/02_community_tool_concept.jpg` | - (binary) | — |
| `docs/01_architecture/APP_FOUNDATION.md` | 69 | アプリ基盤アーキテクチャ（APP_FOUNDATION.md） |
| `docs/01_architecture/MODULE_SPEC.md` | 81 | オプション（プラグイン）標準規格（MODULE_SPEC.md） |
| `docs/01_architecture/PHASE3_SPEC.md` | 72 | Phase 3 実装仕様書（PHASE3_SPEC.md） |
| `docs/01_architecture/PHASE5_CLOUD_SPEC.md` | 38 | Phase 5 クラウド版設計仕様書（PHASE5_CLOUD_SPEC.md） |
| `docs/02_ui_ux/README.md` | 13 | UI/UX設計エリア（docs/02_ui_ux/） |
| `docs/02_ui_ux/UI_UX_SPEC.md` | 121 | UI/UX 設計仕様書（UI_UX_SPEC.md） |
| `docs/03_decisions/ADR-001_tech_stack_and_harness.md` | 54 | ADR-001: 技術スタック・クロスプラットフォーム方針・ハーネス構成 |
| `docs/03_decisions/ADR-002_ai_advisor_and_barcode.md` | 41 | ADR-002: AI仕入れ参謀のアプリ内完結方式とバーコード（JAN）リサーチ標準搭載 |
| `docs/04_guides/AI_AND_SP_API_GUIDE.md` | 73 | AI接続先 ＆ Amazon SP-API 設定ガイド（非エンジニア向け） |
| `docs/04_guides/CLOUD_DEPLOY_GUIDE.md` | 100 | 無料クラウド版 公開ガイド（Cloudflare Workers・24時間稼働＆スマホ対応） |
| `docs/04_guides/CUSTOMIZE_PLUGIN_GUIDE.md` | 59 | オプション機能追加 ＆ 勉強用カスタマイズガイド |
| `docs/04_guides/SETUP_WIN_MAC.md` | 81 | 初回起動ガイド（Windows / macOS 対応） |
| `docs/REPO_MAP.md` | - (auto) | 自動生成されるリポジトリ地図 |
| `docs/STATUS.md` | 59 | プロジェクト進捗・ステータス（STATUS.md） |

### src/（アプリ入口）

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/App.tsx` | 195 | 画面切替、モジュール設定、商品データをまとめる。 |
| `src/index.css` | 272 | メキナビ（Mekinavi）の配色・レイアウト・共通コントロール。 |
| `src/main.tsx` | 10 | ブラウザーでReactアプリを起動する。 |

### src/core/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/core/__tests__/api-client.test.ts` | 98 | サーバー切断と、APIが返した入力エラーを区別する。 |
| `src/core/__tests__/csv-parser.test.ts` | 56 | — |
| `src/core/__tests__/demo-data.test.ts` | 42 | 仕入れ試算、一次判定、サンプル履歴の整合性を確認する。 |
| `src/core/__tests__/module-registry.test.ts` | 67 | 自動検出順序と有効設定の読み書きを確認する。 |
| `src/core/ai-evaluation.ts` | 56 | デモ判定とAI APIの共通リクエスト・レスポンス。 |
| `src/core/api-client.ts` | 156 | ローカル・クラウドAPIとオフラインデモの接続をまとめる。 |
| `src/core/api-types.ts` | 106 | サーバーとブラウザーで共有するAPIの応答型。 |
| `src/core/browser-storage.ts` | 26 | 永続化を利用できないブラウザーでもセッション中の操作を継続する。 |
| `src/core/csv-enrichment.ts` | 58 | サーバーとオフラインの両方で使う Keepa CSV の利益試算。 |
| `src/core/csv-parser.ts` | 140 | Keepa CSV の読み込みと補完結果の書き出し。 |
| `src/core/demo-data.ts` | 126 | 共通のサンプル商品と仕入れ試算。金額はすべて円。 |
| `src/core/module-registry.ts` | 44 | フォルダからのモジュール検出と有効状態の永続化。 |
| `src/core/module-types.ts` | 81 | モジュールの登録・実行に使う共通の型。 |
| `src/core/offline-demo.ts` | 105 | API 停止時のデモ状態。ブラウザー保存を利用できない場合はセッション中に保持する。 |
| `src/core/product-snapshot.ts` | 35 | 実データ・CSV の商品で共通の初期値と手数料概算。 |
| `src/core/settings.ts` | 79 | 実行モードとAI接続先の設定、画面に表示する設定ガイド。 |
| `src/core/theme.ts` | 37 | OS設定を初期値に使い、手動切替はブラウザーに保存する。 |
| `src/core/ui/AiEvaluationAction.tsx` | 44 | 商品ごとの1クリック判定と結果表示。 |
| `src/core/ui/AiEvaluationCard.tsx` | 41 | AI判定結果または接続先の準備状況。 |
| `src/core/ui/AiProviderSelector.tsx` | 48 | 設定とAI参謀で共有する接続先選択とセットアップ案内。 |
| `src/core/ui/AppShell.tsx` | 153 | アプリ共通のナビゲーションとクイック検索。 |
| `src/core/ui/CloudAuthGate.tsx` | 50 | 合言葉保護が有効なときに表示するログイン画面。 |
| `src/core/ui/ModuleLifecycle.tsx` | 35 | 有効なモジュールの準備と後片付けを順番に実行する。 |
| `src/core/ui/PluginManagerView.tsx` | 52 | モジュールのオン・オフと追加手順。 |
| `src/core/ui/ProductDetails.tsx` | 69 | 商品画面に共通の表示形式と手数料・判定バッジ。 |
| `src/core/ui/SettingsView.tsx` | 71 | 稼働環境、SP-API 動作モード、AI 接続先の設定。 |
| `src/core/ui/WatchlistRegistration.tsx` | 48 | 商品と仕入れ額を監視リストへ登録する共通アクション。 |
| `src/core/use-local-data.ts` | 112 | 標準モジュールで共有する監視データとAI履歴。 |
| `src/core/watchlist-state.ts` | 120 | デモと保存層で共通の監視リスト、スナップショット、アラート処理。 |

### src/server/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/server/__tests__/ai-provider.test.ts` | 96 | — |
| `src/server/__tests__/app.test.ts` | 249 | HonoルートをHTTPサーバーなしで確認する。 |
| `src/server/__tests__/notifier.test.ts` | 23 | — |
| `src/server/__tests__/sp-api-client.test.ts` | 124 | — |
| `src/server/__tests__/storage.test.ts` | 108 | — |
| `src/server/ai-provider.ts` | 104 | AI 接続先ごとの判定アダプター。 |
| `src/server/ai-verdict.ts` | 47 | Gemini とローカル CLI の共通判定フォーマット。 |
| `src/server/app.ts` | 198 | Node.js に依存しない Hono API のルート。 |
| `src/server/cli-ai-runner.ts` | 119 | インストール済みの AI CLI を使ったローカル仕入れ判定。 |
| `src/server/cli-process.ts` | 104 | 許可したローカル CLI の実行ファイル解決とプロセス管理。 |
| `src/server/index.ts` | 47 | .env を読み込み、PC 内で Hono API を起動する。 |
| `src/server/json-file-store.ts` | 39 | ローカル Node.js 用の JSON ファイル保存アダプター。 |
| `src/server/notifier.ts` | 27 | Discord に目標価格到達を通知する。失敗は呼び出し元から切り離す。 |
| `src/server/product-lookup.ts` | 28 | 商品の検索順とフォールバックを API 間で共有する。 |
| `src/server/request-input.ts` | 49 | 外部から渡された JSON と商品スナップショットの入力確認。 |
| `src/server/sp-api-client.ts` | 175 | 日本向け Amazon Selling Partner API の商品検索。 |
| `src/server/sp-api-models.ts` | 130 | Amazon SP-API の応答から使用する項目。 |
| `src/server/storage.ts` | 103 | 保存先に依存しないアプリのデータアクセス。 |
| `src/server/watchlist-refresh.ts` | 36 | 手動更新と定期更新で共通の価格監視処理。 |

### src/cloud/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/cloud/__tests__/auth.test.ts` | 90 | — |
| `src/cloud/__tests__/fake-kv.ts` | 10 | — |
| `src/cloud/__tests__/kv-store.test.ts` | 84 | — |
| `src/cloud/__tests__/worker.test.ts` | 126 | — |
| `src/cloud/auth.ts` | 78 | Web Crypto と同一オリジンの Cookie を使ったクラウド版の合言葉認証。 |
| `src/cloud/kv-store.ts` | 39 | リクエストごとに Cloudflare KV から状態を読み込む保存アダプター。 |
| `src/cloud/types.ts` | 33 | Cloudflare Worker で利用するバインディングの最小限の型。 |
| `src/cloud/worker.ts` | 61 | Cloudflare Workers で API、静的ファイル、定期価格監視を提供する。 |

### src/modules/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/modules/_template/README.md` | 12 | 追加オプションの作り方 |
| `src/modules/_template/index.ts` | 14 | 追加オプションをアプリに登録する入口。 |
| `src/modules/_template/module.json` | 13 | フォルダをコピーして、コミュニティ向けの追加機能を作るためのひな形です。 |
| `src/modules/ai-advisor/AiHistory.tsx` | 60 | 保存済みのAI判定を比較し、当時の判定内容を表示する。 |
| `src/modules/ai-advisor/ModuleView.tsx` | 60 | 商品と接続先を選んでアプリ内で仕入れ判定を行う。 |
| `src/modules/ai-advisor/README.md` | 7 | AI仕入れ参謀 |
| `src/modules/ai-advisor/index.ts` | 9 | AI仕入れ参謀をアプリに登録する。 |
| `src/modules/ai-advisor/module.json` | 12 | 仕入れランク・上限額・注意点をAIで判定し、結果を履歴で見直せます。 |
| `src/modules/barcode-research/CameraScanner.tsx` | 123 | カメラ映像と読み取り処理の寿命をこの画面に限定する。 |
| `src/modules/barcode-research/ModuleView.tsx` | 124 | ASIN/JAN検索と出品可否・利益の一次判定。 |
| `src/modules/barcode-research/README.md` | 7 | バーコード検索 |
| `src/modules/barcode-research/__tests__/barcode.test.ts` | 28 | — |
| `src/modules/barcode-research/__tests__/retail-reader.test.ts` | 29 | — |
| `src/modules/barcode-research/barcode.ts` | 25 | カメラから読み取った小売バーコードを商品検索用に整える。 |
| `src/modules/barcode-research/camera-decoder.ts` | 92 | ブラウザー内蔵の読み取りを優先し、必要に応じてZXingで読み取る。 |
| `src/modules/barcode-research/index.ts` | 9 | バーコード検索をアプリに登録する。 |
| `src/modules/barcode-research/module.json` | 12 | カメラやASIN・JAN入力で商品を検索し、出品可否と仕入れの目安を確認します。 |
| `src/modules/barcode-research/retail-reader.ts` | 101 | ZXing 0.21 の UPC-E 読取を補う小売バーコードリーダー。 |
| `src/modules/mini-keepa/HistoryCharts.tsx` | 212 | 価格と順位・出品者数を、同じ日付軸で表示する。 |
| `src/modules/mini-keepa/ModuleView.tsx` | 154 | 監視商品の価格履歴とリアルタイム利益試算。 |
| `src/modules/mini-keepa/PriceAlerts.tsx` | 51 | 未読の目標価格アラート。 |
| `src/modules/mini-keepa/README.md` | 7 | ミニKeepa |
| `src/modules/mini-keepa/WatchlistControls.tsx` | 86 | 監視登録と手動の価格更新。 |
| `src/modules/mini-keepa/index.ts` | 9 | ミニKeepaをアプリに登録する。 |
| `src/modules/mini-keepa/module.json` | 12 | 監視商品の価格と順位を記録し、目標価格アラートと仕入れ利益を確認できます。 |
| `src/modules/sp-api-enricher/CsvResults.tsx` | 140 | 補完結果の比較、監視登録、AI判定とCSV出力。 |
| `src/modules/sp-api-enricher/ModuleView.tsx` | 123 | Keepa CSV の取込・補完ワークスペース。 |
| `src/modules/sp-api-enricher/README.md` | 7 | SP-API補完 |
| `src/modules/sp-api-enricher/__tests__/csv-workspace.test.ts` | 60 | — |
| `src/modules/sp-api-enricher/csv-workspace.ts` | 45 | Keepa CSV のファイルエンコードと画面上の絞り込み。 |
| `src/modules/sp-api-enricher/index.ts` | 9 | SP-API補完をアプリに登録する。 |
| `src/modules/sp-api-enricher/module.json` | 12 | Keepa CSVに出品規制・手数料・利益率を加え、候補を絞り込んで出力できます。 |

### scripts/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `scripts/cloud-deploy.mjs` | 24 | フロントエンドをビルドしてから Cloudflare Workers にデプロイする。 |
| `scripts/compat/fsevents/index.mjs` | 2 | 任意のネイティブ監視を無効にし、呼び出し元のNode.js監視へ切り替える。 |
| `scripts/compat/fsevents/package.json` | 7 | — |
| `scripts/dev.mjs` | 45 | ViteとローカルAPIを同時に起動し、終了時に両方を停止する。 |
| `scripts/generate-repo-map.mjs` | 195 | リポジトリの構成を Markdown にまとめる。 |
| `scripts/harness-check.mjs` | 217 | リポジトリ構成とモジュール規格を検証する。 |
| `scripts/verify.mjs` | 32 | ハーネス・型チェック・テスト・ビルドを順に実行する。 |

### scratch/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `scratch/README.md` | 7 | scratch/（試作・実験用の隔離フォルダ） |

### その他

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `public/favicon.svg` | 5 | — |
| `src/styles/cloud-auth.css` | 14 | — |
| `src/styles/module-workflows.css` | 121 | 標準モジュールの操作・状態表示。 |

## 登録モジュール

| ID | Name | Category | Default Enabled | Demo Mode | SP-API Required |
| --- | --- | --- | --- | --- | --- |
| template-option | 追加オプションのひな形 | optional | false | true | false |
| ai-advisor | AI仕入れ参謀 | core | true | true | false |
| barcode-research | バーコード検索 | core | true | true | true |
| mini-keepa | ミニKeepa | core | true | true | true |
| sp-api-enricher | SP-API補完 | core | true | true | true |
