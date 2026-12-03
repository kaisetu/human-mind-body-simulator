# 2026-12-02（毎日の更新・1回目）アーカイブ

## 「データについて」タブ（数値の出典と簡略化した点の一覧。作業：Claude）

- 新 `ext-about.js`（タブ `about`）。睡眠・暮らしのバランス・脳と意識・学習と恐怖・整理中の5区分、27項目を、「確認済み」「一部のみ確認」「考え方のみ」「ゲーム用」「整理中」の札つきで表示する（SOURCES.md を短くした内容）。TODO の「モデルの出典の画面」を終えた。
- 確認：`tools/check.js`（スマホ・PC）・`tests/playwright-smoke.cjs`（タブ10個）合格。

## 報酬予測誤差による学習と、恐怖条件づけ・消去（簡略化したモデル。出典つき。作業：Claude）

- 新 `ext-learn.js`（`lr`）。行動の結果 r と期待 V の差 δ=r−V で、「行動×時間帯（朝・昼・夕・夜×平日／休日）」ごとの期待を更新する（Rescorla & Wagner 1972；Schultz ほか 1997）。
- 恐怖条件づけ（LeDoux 2000）と消去（Quirk & Mueller 2008）を実装。記憶・習慣タブに画面を追加。
- 確認：`tools/check.js`（スマホ・PC）・`tests/playwright-smoke.cjs` 合格、10KB 超えなし。

## 睡眠・バランスの記録

- 詳細は `changelog/2026-12-02-daily1-sleep-balance.md` を参照。

## 脳領域の役割と結びつき・意識の4指標（簡略化したモデル。出典つき。作業：Claude）

- 新 `ext-regions.js`（モデル）・`ext-regions-ui.js`（画面）。前部帯状回を脳活動マップに追加（Botvinick ほか 2001）。
- 前頭前野が扁桃体を調節（Ochsner & Gross 2005）、睡眠不足で反応性が最大 1.8 倍まで上昇（Yoo ほか 2007）、感情記憶の定着（McGaugh 2004）。
- 脳活動マップに脳シミュ（SNN）の発火率を3割混ぜた。
- 意識の4指標（覚醒・注意・自己モデル・報告可能性）を意識タブに追加（Laureys 2005；Bayne ほか 2016；Dehaene & Changeux 2011）。
- 脳・神経タブに「脳領域の役割と結びつき」を追加（LeDoux 2000；Diekelmann & Born 2010；Saper ほか 2005；Schultz ほか 1997）。
- 作業記憶の容量を約4項目（Cowan 2001）に統一、`extPanels(タブ名)` を追加。

## ほかの AI の変更の確認（コミットから要約）

- 注意と作業記憶（`ext-attention.js`、#4、作業：ChatGPT）
- `ext-snn.js` の分割（`ext-snn-core.js` と `ext-snn.js`、#5、作業：ChatGPT）
- 確認：`tools/check.js`・`tests/playwright-smoke.cjs` 合格、10KB 超えなし。（作業：Claude）
