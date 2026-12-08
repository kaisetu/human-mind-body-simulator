# CODEMAP.md（コードの地図・grep の目印）

CLAUDE.md から分けたもの（CLAUDE.md が 10KB に近いため）。ファイルを足したり役割を変えたりしたら、ここを直す。


- `index.html`：head の `<!-- 共有カードと検索エンジン向けの説明`、`<header>`（`#clock`・`#emo`・速さ `#sp0`〜`#sp3`・`#autoBtn`・難易度・セーブ・ロード・リセット・`#busy`）、`#tabs`、`#mainSim`（`#colA` 身体・ホルモン・脳と精神・性格、`#colC` 行動・人間関係・脳活動マップ・推移、`#colR` ログ・診断・目標・実績・日次サマリー・記憶・睡眠記録）、`#tab_…`、script タグ
- `engine.js`：`function newState`、時間 `hour`・`dayNo`・`fmt`、`circ`、`alertness`、`emotion`、睡眠の二過程モデル `slL`・`slH`・`sleepStage`・`startSleep`・`wake`（質の式）、`stFloor`、`collapse`、実績 `const ACHS`、`dailySummary`
- `engine-sim.js`：`function step`（`sleepStep`・`awakeStep`・`common`）、出来事 `const EVENTS`・`maybeEvent`、`advance`、`npcAvail`
- `engine-actions.js`：行動 `const ACT`（n 名前・dur 分・ok 条件・do 効果・sc 自律モードの点数と理由）、`MANUAL_ORDER`
- `engine-dialogue.js`：`ACT_JP`、`doAction`、会話 `REPLY`・`talk`・`autoTalk`、自律 `autoDecide`、`monologue`、`diagList`、保存 `save`・`load`・`reset`
- `ui.js`：`render`、`renderActions`、ボタンの処理 `ui…`。`ui-visuals.js`：脳活動マップ `regionLevels`・`drawBrain`、`drawEEG`、`drawChart`、`loop`（250ms ごと）、`init`
- `ext-core.js`：`extReg`、`EXT_TABS`、`uiTab`、`extInstall`、`extPanels(タブ名)`（各拡張の `panel(タブ名)` を画面の下に足す）
- 拡張（`S.名前`）：`ext-actions.js`（ax 行動・出来事・実績）、`ext-physio.js`（ph 体温・血圧・血糖・水分・腎臓・痛みなど）、`ext-neuro.js`（nm 神経伝達物質・脳ネットワーク・脳波）、`ext-conscious.js`（cs 意識の流れ・感情・夢）、`ext-memory.js`（mm 記憶・スキル・習慣）、`ext-world.js`（wd 暦・天気・日照）、`ext-social.js`（so メッセージ・相手の視点）、`ext-data.js`（dt 推移・CSV）、`ext-ui.js`（ui2 タブの表示）、`ext-snn-core.js`（SNN 本体）・`ext-snn.js`（sn 画面・摂動テスト）、`ext-attention.js`（attention 注意・作業記憶）、`ext-sleep.js`（sl 睡眠の調節の画面・乱れ）、`ext-econ.js`（ec 生活費・仕事の選び方）、`ext-adapt.js`（ad 快楽順応）、`ext-regions.js`（rg 脳領域・意識の4指標）・`ext-regions-ui.js`（画面）、`ext-learn.js`（lr 予測誤差・恐怖条件づけ・消去）、`ext-about.js`（ab データについて）・`ext-about2〜4.js`（12-07 からの出典。`sources/` と SOURCES.md にも）、`ext-resp.js`（resp 呼吸）、`ext-access.js`（ac 注意の瞬き）、`ext-pvt.js`（pv 警戒テスト・居眠り・睡眠の不足 `pvDebt`）、`ext-sickness.js`（sx 炎症→病気の行動・睡眠が短いと風邪）、`ext-intero.js`（ic 内受容・心拍課題）、`ext-mask.js`（mk マスキング）。muse：`ext-glymph.js`（gl 脳の老廃物排出）。Perplexity：`ext-snn100k.js`（10万ニューロン）、`ext-home.js`（体タブの概要。未読み込み、PR #9・#32）
- `ext-share.js`：シェア（`SHARE_PAGE`・`SHARE_ITCH`・`SHARE_TAG`・`shareText`・`uiShare`）。`ext-check.js`：フック `window.__hmbs`（`state`・`run(日数)`・`bad`・`share`・`saveSize`）
- 2026-12-08 の大刷新（Claude。見た目は `hero.css`）：`ext-hero.js`（hz 開いてすぐの上の欄 `#hero`。`#bodyFig` と `#brain` のパネルを `hzMove` で移す・`hzChips`・`hzWhy`・`hzCta`）、`ext-causal.js`（cz 因果の内訳 `czRows`・`czTop`。engine-sim.js の式と同じ係数なので、式を変えたら直す。睡眠不足→食欲 `czSleepLoss`）、`ext-quest.js`（qs 今日の目標 `QS_POOL`・チャレンジ `QS_CH`）・`ext-quest-ui.js`（「目標・図鑑」タブ `#tab_goal`・`qsMiniHTML`）、`ext-discover-data.js`（発見図鑑の項目 `DC_LIST`。id は変えない）・`ext-discover.js`（`dcFound`・`dcPanelHTML`）、`ext-meta.js`（リセットしても残る記録 `META`。キー `hmbs_meta_v1`）、`ext-about5.js`（出典）。`tools/check-lib.js` の `claudeScripts` がこれらの有無も確かめる
