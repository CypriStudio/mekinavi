# Phase 3 実装仕様書（PHASE3_SPEC.md）

Phase 3 では、Phase 2 で構築したアプリ基盤と4つの標準モジュールを**ローカルPCで実務利用できる本実装**へ引き上げます。
開発は **Phase 3A（バックエンド・永続化・実連携コア）** と **Phase 3B（標準4モジュールの本格UI・カメラ読取・CSV取込）** の2段階で進めます。

---

## 1. Phase 3A：バックエンド＆実連携コア仕様

### 1-1. ローカル永続保存層（`src/server/storage.ts`）
- **Win / Mac 完全互換・Pure JS/TS**：C++ネイティブビルド不要。`node:fs/promises` + `node:path` で `data/store.json` へアトミック書き込み（一時ファイル作成→リネーム）する。
- **クラウド移植用の抽象化**：`StoreAdapter` インターフェースを定義し、ローカルNode版は `JsonFileStore`、テスト・クラウド基盤は `MemoryStore`（将来 Cloudflare KV / D1 等）に差し替え可能にする。
- **保存スキーマ（`AppStoreData`）**：
  - `watchlist`: 監視商品配列（`Product` をベースに `cost`, `targetPrice`, `updatedAt`, `alertTriggered` を管理。初回起動時は `DEMO_PRODUCTS` でシードし、すぐ体験可能）
  - `alerts`: 目標価格到達アラート履歴（`id`, `asin`, `title`, `currentPrice`, `targetPrice`, `triggeredAt`, `read`）
  - `aiHistory`: AI仕入れ参謀の判定履歴（`id`, `asin`, `title`, `provider`, `verdict`, `evaluatedAt`, `cost`）

### 1-2. Amazon SP-API 実クライアント（`src/server/sp-api-client.ts`）
- 外部重量SDKは入れず、Node 20+ 標準の `fetch` のみで軽量・透明に実装する。
- **動作モード**：
  - `APP_MODE=live` かつ `SP_API_CLIENT_ID` / `SP_API_CLIENT_SECRET` / `SP_API_REFRESH_TOKEN` / `SP_API_SELLER_ID` が設定済みのとき実 API を呼ぶ。
  - それ以外（または `APP_MODE=demo`）は安全にデモデータで動作する。
- **対応API**：
  1. LWA アクセストークン取得（`POST https://api.amazon.com/auth/o2/token`、メモリキャッシュ付き）
  2. Catalog Items API（`GET /catalog/2022-04-01/items` — ASIN または EAN/JAN 検索）
  3. Product Pricing API（`GET /products/pricing/v0/price` — カート/新品最安・出品者数）
  4. Listings Restrictions API（`GET /listings/2021-08-01/restrictions` — **自分のアカウントの出品規制チェック**）
  5. Product Fees API（`POST /products/fees/v0/items/{asin}/feesEstimate` — **正確なFBA手数料算出**）
- すべての `fetch` 呼び出しは DI（依存注入）可能とし、実ネットワークなしで Vitest 単体テストを網羅する。

### 1-3. AI仕入れ参謀 実プロバイダー（`src/server/ai-provider.ts` / `src/server/cli-ai-runner.ts`）
- **`demo`**：既存のルール＋デモ構造化判定（即答・¥0）
- **`gemini`**：
  - `.env` の `GEMINI_API_KEY`（任意で `GEMINI_MODEL`、既定 `gemini-2.5-flash`）を使用。
  - 標準 `fetch` で Gemini REST API（`generateContent`、`responseMimeType: "application/json"`）を呼び、S〜D ランク・仕入れ上限額（整数円）・総評・リスク3点を厳格バリデーションして返す。
  - キー未設定時は従来通り `needsSetup: true` と30秒セットアップ案内を返す。
- **`cli`**：
  - ローカルPC版のみ対応。`LOCAL_AI_CLI`（`auto` / `codex` / `claude` / `gemini`）に従い、導入済みCLIを `node:child_process`（`shell: false`、タイムアウト付き、コマンドインジェクション防止）で呼び出し、返却されたJSONを抽出・検証する。
  - 未導入・失敗時はクラッシュさせず、分かりやすい日本語メッセージとセットアップ案内を返す。
- 判定成功時は自動で `storage.addAiHistory(...)` に保存する。

### 1-4. Keepa CSV パーサー＆一括補完（`src/core/csv-parser.ts`）
- Keepa エクスポート CSV（英語ヘッダー `ASIN`, `Title`, `Buy Box`, `New`, `Sales Rank` 等および日本語ヘッダー `商品名`, `カート`, `新品`, `売れ筋ランキング` 等）を柔軟にパース（RFC4180 のクォート・カンマ・BOM 対応、Pure TS）。
- 抽出された行に対して出品規制・FBA手数料・想定仕入額・純利益・ROI・無料一次判定を一括付与して返す。

### 1-5. 拡張 API エンドポイント（`src/server/app.ts`）
- `GET /api/watchlist` — 監視商品一覧と未読アラート数を返す
- `POST /api/watchlist` — 商品を監視リストへ登録または更新（`asin`/`code`, `cost`, `targetPrice`）
- `DELETE /api/watchlist/:asin` — 監視リストから削除
- `POST /api/watchlist/refresh` — 監視中商品の最新価格・順位スナップショットを取得・追記し、目標価格を下回った商品のアラートを生成（`NOTIFY_DISCORD_WEBHOOK_URL` 設定時は任意でDiscord通知も送信）
- `GET /api/alerts` / `POST /api/alerts/:id/read` — アラート一覧・既読化
- `GET /api/ai/history` — AI仕入れ参謀の判定履歴一覧を返す
- `POST /api/ai/evaluate` — 実判定（`demo` / `gemini` / `cli`）を実行し、結果を履歴へ自動保存
- `POST /api/enrich/csv` — Keepa CSV テキストを受け取り、出品規制・FBA手数料・純利益・ROI・一次判定付き一覧を返す

---

## 2. Phase 3B：標準4モジュールの本格 UI 仕様

1. **ミニKeepa（`src/modules/mini-keepa/`）**
   - 監視リストへの商品追加（ASIN/JAN入力）・削除・仕入れ見込額＆目標価格の永続保存
   - 「今すぐ価格更新」ボタン＆目標価格到達アラート通知バナー（既読化対応）
   - 2段連動チャートに**マウスホバー／タップ連動ツールチップ**（日付・カート価格・新品最安・順位・出品者数のクロスヘア同期表示）を実装
2. **バーコード検索（`src/modules/barcode-research/`）**
   - **ブラウザカメラでの実バーコード（JAN / EAN-13）スキャン**（ネイティブ `BarcodeDetector` 優先 ＋ Pure JS フォールバック `@zxing/browser` で Win/Mac/スマホ全環境対応、カメラ権限拒否時の丁寧な案内付き）
   - スキャン結果から **「📈 ミニKeepaへ監視登録」**・**「✨ 1クリックAI判定」**・**「Keepa無料版で過去価格を見る ↗」** がすべて実動作
3. **SP-API補完（`src/modules/sp-api-enricher/`）**
   - **Keepa CSV のドラッグ＆ドロップ / ファイル選択取込**（＋サンプルCSV1クリック試用）
   - 「規制NGを除外」「赤字・低ROI除外」フィルタ、ROI順ソート、1クリックで「ミニKeepa登録」「AI判定」「結果CSVダウンロード」
4. **AI仕入れ参謀（`src/modules/ai-advisor/`）**
   - 接続先選択（非エンジニア向け説明付き）＋1クリック実判定＋ローディング／未設定誘導
   - **永続保存された判定履歴一覧**（ランク・仕入れ上限額・接続先・日時で比較・クリックで詳細再表示）
