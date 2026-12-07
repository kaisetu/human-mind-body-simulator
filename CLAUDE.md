# CLAUDE.md（Claude の作業メモ）

毎日の自動更新は、スケジュールタスク「Human Mind-Body Simulator の改良（毎日）」（10:47、日本時間）の指示に従う。ここは枠を節約するための地図とこつ。ほかの AI の決まりは AGENTS.md（全ファイル 10KB 以下）。

## 開発のしかた

- ほかの AI（muse・ChatGPT・Perplexity）は `ai/名前-…` のブランチとプルリクエストで出し、自分ではマージしない（muse の決まりは `MUSE.md`）。2026-12-08 から、プルリクエストの統合（確かめてマージし、index.html のその AI の区画で読み込む）は Claude の毎日の更新の担当。Claude は毎日の更新で、前回からの変更の確認、プルリクエストの統合、提案の取り込み、出典の記録、自分で考えた改良を行う。目標は「人体と意識の完全な再現をめざし、脳の再現を試みることで意識の再現にいたる」こと。
- 作業の前に必ず `git fetch` で最新の main を取り込み、push の直前にもう一度取り込んで rebase する。ぶつかったら、ほかの AI の変更を残して自分の変更を合わせる。
- コミットの作者が `kaisetu` のものは Perplexity・ChatGPT・muse（ブランチ `ai/名前-…` でわかる）、`Claude` のものは Claude。毎日の更新の件名は「毎日の更新：」で始める。Perplexity も同じ件名を使うので、前回の毎日の更新は `git log --author=Claude` で探し、そのあとの作者が Claude でないコミットを確認する。
- ほかの AI が `index.html` を書きかえると、共有カード・構造化データ・`ext-share.js`・`ext-check.js` の script タグ・Claude additions の区画が消えることがある。`node tools/check.js` の `mechanisms`（`sections`・`claudeScripts` も）に false があれば戻す（AGENTS.md の4・8）。
- 統合しない開いているプルリクエストと、PR のない `ai/*` ブランチが扱っている箇所には手を付けない。肉体フィギュアの2案（PR #38・#39）は kaisetu さんが選ぶまでマージしない。
- `ROADMAP.md` は Perplexity の計画（次にやること・出典・わかっている問題）。Claude が項目に取り組んだら「終わったこと」に移す。

## 公開先と CI

- GitHub Pages（https://kaisetu.github.io/human-mind-body-simulator/）：main に push すると `deploy.yml` がリポジトリ全体を公開する。
- itch.io：ゲームのファイル（`tools/game-files.sh`）が変わると `itch.yml` がアップロード（Secret `BUTLER_API_KEY` が未登録のあいだは何もしない。`store/itch-io.md`）。
- CI：`quality.yml`（一番上の `*.js` の文法、`index.html` が読み込むファイルの有無）、`playwright.yml`（全ファイル 10KB 以下〈`store/` の画像は除く〉、`tests/playwright-smoke.cjs`、`tools/check.js`）。

## 宣伝（くわしくは promo/README.md）

- 自動：共有カード（`store/og-1200x630.jpg`、`index.html` の head）、ヘッダーの「シェア」（`ext-share.js`）、IndexNow（`indexnow.yml`、毎日 13:37）、SNS 投稿（`promo/next-post.txt` が main で変わると `announce.yml` が Secret のあるサービスに投稿）。
- 毎日の更新ですること：遊ぶ人に見える変更があった日だけ `promo/next-post.txt` を書きかえる（promo/README.md の7）。ゲームのファイルが変わった日は `sitemap.xml` の lastmod をその日に。
- 画面の見た目が大きく変わったら `node tools/store-images.js` で共有カードと itch.io 用の画像を作り直し、必ず開いて見てからコミットする。
- itch.io のページ（https://kaisetu.itch.io/human-mind-body-simulator）が公開されたら、`ext-share.js` の `SHARE_ITCH`、構造化データの `sameAs`、README.md にその URL を入れる。
- できないこと：itch.io のページの文章・タグ、リポジトリの About（どちらも API・プロキシで不可）、Reddit・Hacker News への投稿（本人が出す決まり）。

## ファイルの決まり

- ゲームは一番上の `index.html`・`*.js`・`*.css`。新しいファイルは `index.html` から `<script src>`・`<link>` で読み込む（Claude のものは「Claude additions」区画。`fetch`・外部サイトの読み込みは使わない）。
- 1ファイル 10KB 以下。超えそうなら、関数ごとに別のファイルへ分け、`tools/check.js` で前後を比べる。
- 新しい仕組みは `extReg({name, defaults, init, step, onAction, onTalk, onRemember, onSleep, onWake, render})` の拡張として足す（`S[name]` に入り、`defaults()` は古いセーブにも補われる）。新しいタブは `EXT_TABS` と `#tab_…`。
- 保存のキー `hmbs_v3` の名前と形は変えない（古いセーブは `tests/playwright-smoke.cjs` も確かめる）。

## 確認と節約のこつ

- `node tools/check.js`：スマホ縦画面で、全部のタブ・手動の行動・会話・速さ・自律モード7日・セーブとロード・シェア・リセットを操作し、エラーと状態の NaN を調べる（`ok: true` なら合格）。`--size=1280x800`・`--days=30`・`--seed=1`・`--shots=フォルダ`・`--url=` が使える。
- `node tests/playwright-smoke.cjs`（ChatGPT の CI と同じ。先に `python3 -m http.server 4173 --bind 127.0.0.1` を動かす）。
- バランスを変えたときは `node tools/check.js --seed=1 --days=30` の `auto`（気分・健康・ストレス・お金・倒れた回数など）を変更前（`git archive` で取り出す）と複数シードの平均で比べる。
- 10KB の確認：`find . -type f -size +10240c -not -path './.git/*' -not -path './store/*.png' -not -path './store/*.jpg' -not -path './store/*.webp'` が何も出さないこと。
- 調べものは、まず WebSearch で一次資料を探し、読むページを絞る（StatPearls が読めないときは PMC の論文ページ）。
- 改良を1〜3個終えるごとに確かめ、最新を取り込んでからコミットして push する（途中で枠が尽きても残る）。1回に合わせて5件以上が目標。push の確認と提案の取り込みを先にこなす。
- 新しいコンテンツ（出典つき）2件以上と設計の見直しは毎回行う。

## コードの地図

- grep の目印は `CODEMAP.md`（10KB の決まりのため分けた）。2026-12-08 の大刷新で、開いてすぐの上の欄（`ext-hero.js`）・目標とチャレンジ（`ext-quest.js`）・発見図鑑（`ext-discover*.js`）・因果の内訳（`ext-causal.js`）を足した。

## 記録

- CHANGELOG.md に日付と変更点（10KB 以下。古い記録は `changelog/` に移す）。数値の出典は SOURCES.md（10KB 近い。続きは `sources/`）にも書く。ほかの AI の変更は、コミットから要約して「（作業：Perplexity）」などを付ける。提案の判断（取り込んだ案、見送った案と理由）も書く。TODO.md は終わった項目を消し、次の候補を足す。
