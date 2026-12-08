# プロジェクト進捗・ステータス（STATUS.md）

> 最終更新: 2026-12-08

## 現在地

- **現在のフェーズ**: `v0.1.0 公開完了（オンラインデモ・GitHub Release 解説動画・勉強用README整備済み）`
- **次のステップ**: `コミュニティメンバーによる試用・オンラインワーク活用・SP-API実接続＆追加プラグインのフィードバック反映`

---

## 全体ロードマップ

| Phase | 内容 | 状態 |
| :--- | :--- | :---: |
| **Phase 0** | **ハーネス構築**（Git・フォルダ規約・プラグイン規格・自動地図・品質チェック・Codex連携ルール） | ✅ 完了 |
| **Phase 1** | **UI/UX設計**（全体レイアウト・ナビゲーション・3本柱＋バーコード検索＋アプリ内AI参謀＋プラグイン管理の設計＆モック） | ✅ 完了 |
| **Phase 2** | **アプリ基盤＋プラグインコア実装**（Vite + React + Tailwind + Hono、デモモード、着脱式モジュールローダー） | ✅ 完了 |
| **Phase 3** | **標準モジュール本格実装（ローカルPC版）**（ミニKeepa永続保存＆監視 / バーコード実カメラ読取 / Keepa CSV取込＆SP-API実連携 / Gemini API＆ローカルCLI実判定） | ✅ 完了 |
| **Phase 4** | **GitHub公開準備＆ドキュメント整備**（正式名称「メキナビ / Mekinavi」へリネーム・`LICENSE`・Win/Mac起動ガイド・AI/SP-API設定ガイド・勉強用プラグイン自作ガイド） | ✅ 完了 |
| **Phase 5** | **24時間稼働 無料クラウド版対応**（Cloudflare Workers Static Assets + KV永続保存 + Cron自動価格監視 + 合言葉保護 + 無料クラウド公開ガイド） | ✅ 完了 |

---

## 直近の決定事項

- アプリ正式名称は **「メキナビ（Mekinavi）」**（目利き＋ナビゲーションの造語）に決定
- 技術スタックは **TypeScript単一言語（Vite + React + Tailwind CSS + Hono）**、Pure JS/TS 構成で Win/Mac 完全互換を徹底（[`ADR-001`](./03_decisions/ADR-001_tech_stack_and_harness.md)）
- **AI仕入れ参謀はアプリ内1クリック完結（接続先ハイブリッド：無料枠API / ローカルCLI / デモ）**、**バーコード（JAN）リサーチを標準搭載**（[`ADR-002`](./03_decisions/ADR-002_ai_advisor_and_barcode.md)）
- UI/UX は **左サイドバー型・ライト/ダーク任意切替・KeepaのUXを活かす独立コックピット** として確定（[`UI_UX_SPEC.md`](./02_ui_ux/UI_UX_SPEC.md)）
- オプション機能は **プラグインB方式**（`src/modules/` に1機能＝1フォルダで追加・共有可能）
- 開発体制は **Gemini 4 Neon（設計・進行・レビュー）＋ Codex（コーディング実装）** の分業

## 次にやること

1. コミュニティへリポジトリ・オンラインデモ（`https://mekinavi.papi4gaming.workers.dev`）・解説動画（GitHub Release `v0.1.0`）を共有
2. 現役大口セラーによる SP-API 実接続テストや、メンバーによる追加プラグイン共有・フィードバックの反映

## 直近の公開・品質改善（2026-12-08）

- Cloudflare Workers へアカウント不要のオンライン体験デモを公開（`https://mekinavi.papi4gaming.workers.dev`）。
- GitHub Release `v0.1.0` を作成し、解説動画（`Mekinavi_guide_final.mp4`）とサムネイルを公開。
- `README.md` にデモURL・解説動画・非エンジニア向けエール＆ハーネス解説・SP-API共同検証案内を追記。
- 実機 E2E 総点検（全12フロー）を実施し、`npm run dev` のプロキシ経由 POST/DELETE で発生していた 403 オリジン不一致を修正（回帰テスト追加）。
- `public/favicon.svg` を追加し、初期表示時の `/favicon.ico` 404 コンソールエラーを解消。
- バーコード検索画面を「PC＝ASIN/JAN入力・USB/Bluetoothリーダー主役」「スマホ幅＝店舗カメラ読取ボタン最上部主役」へ改善。
- ご本人の複製ボイスナレーション＋純粋インストBGM＋実機録画（スマホ店舗スキャンPiP付き）による1分51秒の解説動画を制作。

## Phase 3A 完了項目

- ローカル JSON 保存、監視スナップショット、目標価格アラートと Discord 通知、AI 判定履歴を追加。
- Amazon SP-API と Gemini API の実クライアント、ローカル AI CLI、Keepa CSV 補完・出力、ブラウザーのオフラインデモに対応。

## Phase 3B 完了項目

- 監視商品の登録・解除・価格更新、目標価格アラートの既読化、ホバー・タップ・キー操作に連動する2段チャートを実装。
- カメラによる JAN・EAN・UPC 読取と、検索結果からの監視登録・AI判定・Keepaへのリンクを追加。
- UTF-8・Shift_JIS の Keepa CSV 取込、出品可否と利益による絞り込み、CSV出力、行ごとの監視登録・AI判定に対応。
- AI仕入れ参謀で仕入れ額を指定して判定でき、保存済み判定の総評とリスクを再表示できる。
