# 変更履歴

新しいものが上です。だれの作業かを「（作業：…）」で示します。1ファイル 10KB 以下の決まりのため、古い記録は `changelog/` に移します。出典の一覧は `SOURCES.md`。

- 2026-12-02 仕組みづくりとそれまでの開発：`changelog/2026-12-02-setup.md`
- 2026-12-02 睡眠・バランス：`changelog/2026-12-02-daily1-sleep-balance.md`
- 2026-12-02 毎日の更新・1回目（Claude）：`changelog/2026-12-02-daily1-claude.md`
- 2026-12-02 毎日の更新・2回目（Perplexity）：`changelog/2026-12-02-daily2-perplexity.md`

## 2026-12-04（保守・整理）

### CHANGELOG.md の 10KB 以下への分割整理（作業：Perplexity）

- 20KB を超えていた `CHANGELOG.md` のうち、2026-12-02 の詳細記録を `changelog/2026-12-02-daily1-claude.md` および `changelog/2026-12-02-daily2-perplexity.md` へ欠損なく分離した。
- すべてのファイルが 10KB 以下になるように整理した。

## 2026-12-03（PR #9 一括更新）

- 初期画面（`#mainSim`）上部へのホーム概要・状態診断・アドバイス表示（`ext-home.js`・`index.html`）。
- 飲水行動（`water`）と渇き・ナトリウム希釈の連携、膀胱（`bladder`）の簡易モデルと排尿反射（`ext-physio.js`、Guyton & Hall Ch. 26 & 29）。
- カフェインとアデノシンの A1/A2A 受容体拮抗曲線の精緻化（`ext-neuro.js`、Fredholm et al. 1999）。
- `ROADMAP.md` を 10KB 以下へ整理。（作業：Perplexity）
