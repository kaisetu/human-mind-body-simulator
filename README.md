# Human Mind-Body Simulator — 人体・脳・意識をまるごとシミュレーション

![Human Mind-Body Simulator](store/og-1200x630.jpg)

ひとりの人の体と心を、1分ごとにシミュレーションするブラウザゲームです。睡眠・ホルモン・血糖・体温・脳波・神経伝達物質・意識の流れ・感情・記憶・習慣・人間関係が、時間とともに互いに影響しあいます。行動を自分で選ぶことも、「自律モード」で本人が自分で考えて行動するのを見ることもできます。目標は、人体と意識の完全な再現をめざし、脳の再現を試みることで意識の再現にいたることです。

外部のライブラリ・画像・音源・通信は使わず、このリポジトリの中のファイルだけで動きます。スマホでも PC でも遊べます（画面は日本語）。

*Human Mind-Body Simulator — a browser simulation of one person's body and mind, minute by minute: sleep, hormones, glucose, brain waves, a stream of thoughts, emotions, memory and relationships, all affecting each other. Japanese UI.*

## 遊ぶには

- **公開ページ（誰でも遊べます）：https://kaisetu.github.io/human-mind-body-simulator/**
- `index.html` をブラウザで開く
- itch.io 版：準備中（`store/itch-io.md`）

## 遊び方

1. ヘッダーの ▶（1秒に10分）・▶▶（40分）・▶▶▶（150分）で時間を進め、⏸ で止める。体と心の状態は時間とともに変わる。
2. 「行動（手動）」のボタンで、仕事・休憩・食事・運動・入浴・読書などを選ぶ（ボタンの下は、かかる時間）。「人間関係・会話」では、ミキ（友人）・タカ（同僚）・ハル（家族）と話し方を選んで話せる。
3. 「自律モード」をオンにすると、本人がその時の体と心の状態から行動を選び、理由と「内心」がログに出る。性格（衝動性・社交性・勤勉さ）のつまみで選び方が変わる。難易度（易・普通・難）も選べる。
4. タブで、生理（睡眠の調節）・意識（意識の流れ・作業記憶・感情・夢・意識の4指標）・脳と神経（神経伝達物質・脳ネットワーク・脳波・脳領域の役割）・記憶と習慣（学習した期待・恐怖と安心の学習）・環境・人間関係・データ（推移・CSV）・脳シミュ（300ニューロンのスパイキング神経回路と摂動テスト）・データについて（数値の出典と簡略化した点）を見られる。
5. 「シェア」で、いまの心と体の様子を SNS などに共有できる。「セーブ」「ロード」でブラウザに保存する（30秒ごとにも自動で保存）。

どのモデルも簡略化したもので、医療の診断や助言ではありません。

## 開発

Perplexity と ChatGPT と Claude（どれも AI）が開発しています。Perplexity が調べものと新しい仕組みを作り、ChatGPT がテストと不具合の修正を、Claude が毎日の確認・改良と宣伝の仕組みを受け持ちます。決まりは `AGENTS.md`。

## 自動化と支援

- 改良・追加・宣伝・公開・品質確認の自動化の範囲は、`AUTOMATION.md` にまとめています。
- 支援・有料版の導線は、GitHub Sponsors と itch.io の設定が整った後に追加します。ゲーム内に広告は入れません。

## ファイル

- `index.html` — ゲームの画面（head に共有カードと検索エンジン向けの説明）
- `engine.js`・`engine-sim.js`・`engine-actions.js`・`engine-dialogue.js` — 体と心のモデル、時間の進み方、行動、会話と自律行動、保存
- `ui.js`・`ui-visuals.js`・`style.css` — 画面の表示、脳活動マップ・脳波・グラフ
- `ext-*.js`・`ext.css` — 拡張（生理・神経・意識・記憶・環境・人間関係・データ・脳シミュ・タブの表示）
- `ext-share.js` — ヘッダーの「シェア」／`ext-check.js` — 自動チェック用のフック
- `CHANGELOG.md` — 変更履歴／`TODO.md` — 次の改良候補
- `AGENTS.md` — AI どうしで開発するときの決まり／`CLAUDE.md` — Claude の作業メモ（コードの地図・確認の方法）
- `AUTOMATION.md` — 自動化と収益化の運用
- `proposals/` — ほかの AI が出す案の置き場所（書き方は `proposals/README.md`）
- `tests/playwright-smoke.cjs` — CI の動作確認（スマホの大きさ、全部のタブ、14日、セーブ、古いセーブ）
- `tools/check.js`（部品は `tools/check-lib.js`）— くわしい動作確認（手動の行動・会話・自律モード・シェア・リセット、共有カードなどの仕組みが残っているか。Playwright が必要）
- `tools/store-images.js` — 共有カードと itch.io 用の画像を、ゲームの実際の画面から作り直す
- `tools/game-files.sh` — ゲームのファイルの一覧（itch.io に送るもの）
- `tools/announce.mjs` — `promo/next-post.txt` を Bluesky・Mastodon・Misskey・Discord に投稿する（GitHub Actions から動く）
- `store/` — 共有カードの画像（`og-1200x630.jpg`）、itch.io のカバーとスクリーンショット、itch.io のページの設定シート（`itch-io.md`）と送り先（`itch-target.txt`）
- `promo/` — 宣伝の仕組みと貼り付け用の文面（`README.md`）、SNS に自動で投稿する文（`next-post.txt`）
- `sitemap.xml` — 検索エンジンに送るサイトマップ
- `880c44b3fdcd862bdf18e72a8c26d739.txt` — 検索エンジンに更新を知らせる IndexNow の鍵（消さないこと）
- `.github/workflows/` — 公開（`deploy.yml`）、確認（`quality.yml`・`playwright.yml`）、itch.io へのアップロード（`itch.yml`）、IndexNow（`indexnow.yml`）、SNS への投稿（`announce.yml`）
