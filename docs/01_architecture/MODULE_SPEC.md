# オプション（プラグイン）標準規格（MODULE_SPEC.md）

このアプリは **「プラグインB方式」** を採用します。
コアの3本柱（ミニKeepa / SP-API補完 / AI仕入れ参謀）も、将来コミュニティメンバーが追加するオリジナル機能も、**すべて同じ規格の「モジュール」として `src/modules/` 配下に配置**します。

---

## 1. 基本ルール（1機能 ＝ 1フォルダ）

新しいオプションを追加するときは、原則として **`src/modules/<module-id>/` の1フォルダだけ**を追加すれば動くようにします（コアのファイルを改造しなくてよい設計）。

```text
src/modules/
├─ _template/               # 新規オプション作成用のひな形（コピーして使う）
├─ mini-keepa/              # 標準モジュール：柱①
├─ sp-api-enricher/         # 標準モジュール：柱②
├─ ai-advisor/              # 標準モジュール：柱③
└─ <your-custom-option>/    # コミュニティメンバーが追加したオプション
```

### 命名ルール（`<module-id>`）
- 英小文字・数字・ハイフンのみ（kebab-case、例：`rakuten-point-calc`, `jan-barcode-helper`）
- フォルダ名と `module.json` の `id` は必ず一致させる

---

## 2. モジュールフォルダ内の必須ファイル

すべてのモジュール（`_template/` を含む）は、最低限以下の3ファイルを持ちます（`npm run harness:check` で自動検証されます）。

| ファイル | 役割 |
| :--- | :--- |
| `module.json` | モジュールの名札（ID・表示名・説明・バージョン・カテゴリ・初期ON/OFF・必要権限） |
| `index.ts` | モジュールの登録エントリ（コア側が自動検出して読み込む窓口） |
| `README.md` | このオプションの使い方・カスタマイズ方法（勉強用ガイド） |

機能が大きくなったら、同フォルダ内に `ui/`（画面部品）・`logic/`（計算や処理）・`demo.ts`（デモデータ）などを自由に分けて配置できます（他モジュールの内部ファイルを直接 import するのは禁止）。

---

## 3. `module.json` の仕様

```json
{
  "id": "sample-option",
  "name": "サンプルオプション",
  "version": "0.1.0",
  "description": "このオプションが何をするかを1〜2文で説明します。",
  "category": "optional",
  "defaultEnabled": true,
  "supportsDemoMode": true,
  "requiresSpApi": false,
  "navOrder": 100,
  "icon": "puzzle",
  "author": "community"
}
```

### フィールド定義
- `id` (string, 必須): フォルダ名と同一の kebab-case ID（`_template` のみ例外として `template-option` を許可）
- `name` (string, 必須): 画面メニューや設定画面に表示する日本語名
- `version` (string, 必須): セマンティックバージョン（例：`0.1.0`）
- `description` (string, 必須): オプション一覧画面に表示する短い説明
- `category` (`"core"` | `"optional"`, 必須): 標準3本柱は `"core"`、追加機能は `"optional"`
- `defaultEnabled` (boolean, 必須): 初期状態で有効にするか
- `supportsDemoMode` (boolean, 必須): デモモード対応の有無（原則 `true` 推奨）
- `requiresSpApi` (boolean, 必須): 実データ動作に大口SP-APIが必要か
- `navOrder` (number, 必須): メニューの表示順（小さいほど上）
- `icon` (string, 必須): UIアイコン識別子（Phase 1 のUI設計で標準一覧を確定）
- `author` (string, 任意): 作成者名やコミュニティハンドル

---

## 4. コミュニティメンバーがオプションを追加する手順（想定体験）

1. `src/modules/_template/` をコピーし、`src/modules/my-option/` のようにリネームする
2. 自分のAI（Cursor / Antigravity / Claude / ChatGPT等）に
   「`docs/01_architecture/MODULE_SPEC.md` と `src/modules/my-option/` を読んで、〇〇を計算するオプションを作って」と依頼する
3. `npm run harness:check` を実行して規格違反がないか確認する
4. アプリを起動すると、自動的にオプション管理画面＆メニューに表示され、スイッチでON/OFFできる！
5. 気に入ったらそのフォルダ1つをコミュニティ内で共有できる
