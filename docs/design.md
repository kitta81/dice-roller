# サイコロツール 設計書

この文書は、サイコロツールの設計・構成の「正」である。機能の振る舞いについては [spec.md](spec.md)、開発のルールと手順については [AGENTS.md](../AGENTS.md) を参照。

## 1. 全体構成

- シングルページアプリケーション（SPA）。ビルド成果物は静的ファイルのみで、GitHub Pages（`/dice-roller/`）から配信される。バックエンドはない
- React + TypeScript + Mantine。独自CSSは持たない
- PWA 対応（vite-plugin-pwa、自動更新）
- バージョン管理と CHANGELOG 生成は release-please（既定の `GITHUB_TOKEN` 方式、PEM・シークレットなし）、デプロイは GitHub Actions から gh-pages ブランチへ自動

## 2. ファイル配置

- `src/main.tsx` / `src/App.tsx`: エントリポイントと画面全体（設定・直近の結果・履歴の状態を持つ）
- `src/domain/types.ts`: 型定義（設定 `DiceSettings`、面数の選択肢、面数プリセット、個数上限、初期値）
- `src/domain/logic.ts`: 純粋関数（設定解析 `parseCount` / `parseFaces`、出目生成 `rollDice`、集計 `summarize`、表示整形、コピー用テキスト整形 `formatResultText`、履歴の合計の平均 `historyTotalAverage`、履歴の最大合計 `historyMaxTotal`、履歴の最小合計 `historyMinTotal`、履歴で合計が偶数だった回数 `historyEvenTotalCount`、ぞろ目判定 `isAllSame`、履歴CSV整形 `formatHistoryCsv`）。乱数源は引数で受け取り、テストでは決定的な値を渡す
- `src/domain/storage.ts`: localStorage への設定の保存・読み込み
- `src/components/ResultCard.tsx`: 結果の表示部品（ラベルと値の行。`copyable` のとき全行コピーボタン付き）
- テストは対象モジュールの隣に同居させる

## 3. 保存

- キーは `dice-roller-settings`、形式は `{ version: 1, settings }`（`SCHEMA_VERSION = 1`）
- 読み込み時は壊れたデータ・未知バージョンを初期値として扱う（spec.md「保存仕様」）
- 保存に失敗してもサイコロ自体は続けられるよう、例外は握りつぶす
- 出目と履歴は保存しない

## 4. テンプレートとしての利用

- このリポジトリは todo-app テンプレート由来の系譜（bill-splitter を土台）で生成したアプリであり、テンプレート自体ではない。新しいアプリは todo-app から生成すること
- テンプレート利用ガイドは [template.md](template.md) を参照

## 5. TypeScript のサイドバイサイド構成

- パッケージ名 `typescript` の実体は互換パッケージ `@typescript/typescript6`（typescript-eslint が使う）、TS 7 本体は `@typescript/native` alias で `tsc` を提供する（dependabot.yml のコメント参照）
