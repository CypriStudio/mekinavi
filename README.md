# コミュニティ独自「AIせどりツール」（仮称）

> **Keepaの強み × 無料SP-API × 従量課金ゼロのAI連携** でつくる、コミュニティ向けのオープンソース＆プラグイン拡張型せどり支援ツール。

本リポジトリは、プログラミング未経験のコミュニティメンバーでも **Windows / Mac のどちらでも簡単に動かせて、AIと一緒に自分の欲しい機能（オプション）を付け替え・勉強できる** ことを最優先に設計しています。

## 現在の開発ステータス

- **Phase 3（標準モジュールのローカル実装）**：デモで4つの標準機能を利用できます。進捗は [`docs/STATUS.md`](./docs/STATUS.md) にまとめています。
- **次のステップ**：Phase 4（GitHub公開準備・ドキュメント整備）
- **プロジェクト全体のフォルダ地図**：[`docs/REPO_MAP.md`](./docs/REPO_MAP.md)（自動生成）

## 4つの標準機能（プラグインB方式モジュール）

1. **ミニKeepa ＆ 価格アラート**（監視商品の順位・価格・出品者推移の記録と目標価格通知）
2. **バーコード（JAN）＆ ASIN リサーチ**（カメラ読取・リーダー・手入力から出品規制・現在価格・利益を即表示）
3. **Keepaデータ × SP-API補完**（Keepa CSVの取込と出力、出品規制チェック、FBA手数料・純利益・ROIの比較）
4. **アプリ内1クリック AI仕入れ参謀**（S〜D評価・仕入れ上限額・リスクの表示と履歴保存。接続先はデモ / Gemini API / ローカルCLIから選択可能）

＋ **デモモード標準搭載**（大口アカウントなしでもすぐ体験可能）
＋ **プラグインB方式**（`src/modules/` にフォルダを追加するだけで新オプションを自由に着脱可能）

## 動作環境（Windows / Mac 共通）

- **Node.js 20 以上（LTS推奨）**
- `.env` に値を設定する場合は Node.js 20.12 以上を使ってください。
- すべての管理コマンドは OS 非依存（Node.js スクリプト）で統一しています。

```bash
npm install
npm run dev
```

ターミナルに表示された Vite の URL（既定は `http://127.0.0.1:5173`）を開きます。クイック検索で `B0DEMO0001` または `4900001000015` を入力すると、デモ商品の利益試算と AI 判定を試せます。

カメラを使う場合は、このPCから上記のローカルURLを開くか、HTTPSでアプリにアクセスして、ブラウザーでカメラを許可します。バーコード検索のデモコードや、SP-API補完のサンプルCSVでも操作を試せます。

```bash
# プロジェクト地図（docs/REPO_MAP.md）を更新
npm run map

# ハーネス・型チェック・テスト・ビルドを実行
npm run verify
```

## ドキュメント案内

- [`AGENTS.md`](./AGENTS.md) — AIエージェント・開発者向けの共通ルール
- [`docs/00_concept/CONCEPT.md`](./docs/00_concept/CONCEPT.md) — プロジェクトの背景・コンセプト
- [`docs/01_architecture/MODULE_SPEC.md`](./docs/01_architecture/MODULE_SPEC.md) — オプション（プラグイン）追加ガイド＆規格
- [`docs/02_ui_ux/README.md`](./docs/02_ui_ux/README.md) — UI/UX設計資料
- [`docs/03_decisions/ADR-001_tech_stack_and_harness.md`](./docs/03_decisions/ADR-001_tech_stack_and_harness.md) — 技術選定とハーネス設計の意思決定ログ
- [`docs/03_decisions/ADR-002_ai_advisor_and_barcode.md`](./docs/03_decisions/ADR-002_ai_advisor_and_barcode.md) — AI参謀ハイブリッド方式＆バーコード検索の意思決定ログ
