# メキナビ（Mekinavi）

> **「目利き」＋「ナビゲーション」** — Amazon公式 SP-API × アプリ内1クリックAI参謀 × 自由に付け替えできるプラグイン構造でつくる、コミュニティ向けの無料オープンソースせどり支援ツール＆AI開発勉強用リポジトリ。

### まずはここから体験（アカウント・インストール不要）

- **🌐 オンライン体験デモ（PC / スマホ対応）**：**[https://mekinavi.papi4gaming.workers.dev](https://mekinavi.papi4gaming.workers.dev)**
  - ログイン不要・3秒で全画面を触れます（スマホで開くと店舗仕入れ向けのカメラ読取UIも確認できます）。
- **🎬 解説動画（1分51秒・1080p / 本人複製ボイスTTS＋オリジナルBGM）**：**[動画を視聴・ダウンロード（GitHub Release v0.1.0）](https://github.com/CypriStudio/mekinavi/releases/download/v0.1.0/Mekinavi_guide_final.mp4)**（[リリースページを見る](https://github.com/CypriStudio/mekinavi/releases/tag/v0.1.0)）

[![メキナビ解説動画（クリックでMP4を開く）](https://github.com/CypriStudio/mekinavi/releases/download/v0.1.0/Mekinavi_video_thumb.png)](https://github.com/CypriStudio/mekinavi/releases/download/v0.1.0/Mekinavi_guide_final.mp4)

---

## このリポジトリに込めた想い・楽しみ方

**メキナビ（Mekinavi）** は、実用のせどり支援ツールであると同時に、コミュニティの皆さんに向けた **「AI開発の勉強用・オンラインワークの題材」** として公開しています。

1. **非エンジニアでもここまで作れる！というエール**
   - プログラミング専門職でなくても、AIとの役割分担と設計ドキュメントを整えることで、Webアプリ・クラウド自動監視・さらには **TTS（音声合成）と自動録画を使った解説動画** まで一気通貫で作れる実例として公開しています。
2. **勉強用にどんどんいじってください（オンラインワークのネタに）**
   - `src/modules/_template/` をコピーして普段のAIに欲しい機能を伝えるだけで、自分のオプション機能を追加できます。壊してもやり直せるので、ぜひ実験台として使ってください。
3. **「ハーネスの組み方」の参考と応用例として**
   - これが唯一の正解というわけではありませんが、「AIが迷子にならず、安全に開発し続けるための仕組み（ハーネス）」の具体例として以下をそのまま残しています。ご自身の別プロジェクトへの応用にもどうぞ。
     - [`AGENTS.md`](./AGENTS.md) — AIエージェント共通ルール・マルチエージェント役割分担
     - [`scripts/harness-check.mjs`](./scripts/harness-check.mjs) — フォルダ規約・Win/Mac互換・プラグイン規格・秘密情報混入の自動チェック
     - [`docs/REPO_MAP.md`](./docs/REPO_MAP.md) — `npm run map` で自動更新されるプロジェクト地図
     - [`docs/03_decisions/`](./docs/03_decisions/) — 設計判断の記録（ADR）

> **Amazon SP-API の実認証テストについて（コミュニティ共同検証のお願い）**
> デモモードでの全画面E2E動作・公式仕様に沿ったモック自動テスト（110件）はすべて検証済みですが、**Amazon SP-API の本番キー（大口出品者アカウント専用）を使った実疎通確認は未検証**です。現役の大口セラーの方で試していただける方は、動作レポートや改善PR・Issueをぜひお寄せください！

---

## 主な特徴

- **デモモード標準搭載**：Amazon大口アカウントやAIのAPIキーがなくても、起動した瞬間（または上のデモURL）から全画面を体験できます。
- **固定費を最小化**：Keepaの有料課金を必須にせず、手元のPCやCloudflare Workers無料枠で無料〜極小コストから運用できます（Keepa無料版リンク・Keepa CSV一括補完に対応）。
- **プラグインB方式**：`src/modules/` にフォルダを1つ置くだけで、自分だけの機能（オプション）を自由に追加・ON/OFF・コミュニティ共有できます。
- **Windows / macOS 完全互換**：TypeScript 単一言語・Pure JS 構成（C++ネイティブビルドなし）で、環境構築エラーを防ぎます。

## 標準搭載の4つの機能

| 機能 | できること |
| :--- | :--- |
| **📈 ミニKeepa ＆ 価格アラート** | 監視商品の価格・売れ筋順位・出品者数を保存し、2段連動チャートで確認。目標価格を下回ったら通知（任意で Discord 通知・クラウド6時間定期監視にも対応）。 |
| **📷 バーコード（JAN）＆ ASIN 検索** | PCでは手入力やUSB/Bluetoothリーダーで高速検索、スマホ（無料クラウド版）では店舗カメラ読取が主役。**自分のアカウントでの出品規制チェック**・正確なFBA手数料・純利益/ROI・無料一次判定を1画面で表示。 |
| **🛡️ Keepa CSV × SP-API補完** | Keepaから書き出したCSV（UTF-8 / Shift_JIS）をドラッグ＆ドロップで一括精査。出品規制NGや低ROIをワンクリック除外し、結果をCSV出力。 |
| **✨ アプリ内1クリック AI仕入れ参謀** | 外部チャットへのコピペ往復なしで、アプリ内から1クリック判定（S〜Dランク・初心者向け仕入れ上限額・リスク3点）＆履歴保存。接続先は **デモ / Gemini API（おすすめ・無料枠あり） / サブスクCLI** から選択可能。 |

---

## 3ステップで手元のPC起動（Windows / macOS 共通）

必要なものは **Node.js 20 以上（20.12+ 推奨）** だけです。
詳しい導入手順（Node.js の入れ方・ターミナルの開き方・よくある質問）は **[初回起動ガイド（Win / Mac対応）](./docs/04_guides/SETUP_WIN_MAC.md)** をご覧ください。

```bash
# 1. 必要なパッケージをインストール
npm install

# 2. アプリを起動（画面とローカルAPIが同時に立ち上がります）
npm run dev
```

3. ターミナルに表示された `http://127.0.0.1:5173` をブラウザで開きます。

> **まずはデモで体験！**
> 画面上部の検索バーに **`4900001000015`** または **`B0DEMO0001`** と入れて Enter を押すだけで、バーコード検索 → 出品規制＆利益試算 → 1クリックAI判定まで一通り試せます。

---

## はじめての方・勉強用ガイド一覧

| ガイド | 対象・内容 |
| :--- | :--- |
| **[初回起動ガイド（Win / Mac）](./docs/04_guides/SETUP_WIN_MAC.md)** | 非エンジニア向け。ダウンロードから起動・終了・つまずき対策まで |
| **[AI接続先 ＆ SP-API 設定ガイド](./docs/04_guides/AI_AND_SP_API_GUIDE.md)** | 「AI接続先はどれを選ぶ？」の迷わない解説、`.env` の作り方、APIキーを安全に扱うルール |
| **[無料クラウド版 公開ガイド（24時間稼働＆スマホ対応）](./docs/04_guides/CLOUD_DEPLOY_GUIDE.md)** | Cloudflare Workers 無料枠で24時間自動監視＆スマホ店舗バーコード読取を公開する手順 |
| **[オプション追加＆勉強用ガイド](./docs/04_guides/CUSTOMIZE_PLUGIN_GUIDE.md)** | `_template` フォルダをコピーして、普段のAIと一緒に自分の機能を作って共有する手順 |

---

## 開発・保守用コマンド

```bash
# プロジェクト全体のフォルダ地図（docs/REPO_MAP.md）を自動更新
npm run map

# 地図鮮度・フォルダ整理・OS互換性・プラグイン規格・型・テスト・ビルドを一括検証
npm run verify

# Cloudflare Workers 無料クラウド版へビルド＆公開（詳細は無料クラウド版公開ガイド参照）
npm run cloud:deploy
```

## 設計・アーキテクチャ資料

- [`docs/REPO_MAP.md`](./docs/REPO_MAP.md) — **自動生成**プロジェクト地図（迷子になったらここを見る）
- [`docs/STATUS.md`](./docs/STATUS.md) — 開発ロードマップと現在地
- [`AGENTS.md`](./AGENTS.md) — AIエージェント・開発者向けの共通ルール
- [`docs/00_concept/CONCEPT.md`](./docs/00_concept/CONCEPT.md) — コンセプトと背景
- [`docs/01_architecture/MODULE_SPEC.md`](./docs/01_architecture/MODULE_SPEC.md) — プラグインB方式の標準規格
- [`docs/02_ui_ux/UI_UX_SPEC.md`](./docs/02_ui_ux/UI_UX_SPEC.md) — UI/UX設計仕様書

## ライセンス

[MIT License](./LICENSE) — 勉強用・個人利用・コミュニティ内でのカスタマイズ＆再配布を自由に行えます。
（※ご自身の `.env` ファイルやAPIキーは絶対にGitHub等へ公開しないようご注意ください）
