#!/usr/bin/env bash
# ゲームのファイル（itch.io に送るもの、IndexNow で「ゲームが変わった」とみなすもの）を1行ずつ出す。
#   bash tools/game-files.sh            リポジトリにあるファイル（git ls-files）のうち、ゲームのファイル
#   … | bash tools/game-files.sh --stdin   渡したパス（1行に1つ。消えたファイルも可）のうち、ゲームのファイル
# ゲームのファイルでないもの：ドキュメント（*.md）、.github/、tools/、tests/、proposals/、promo/、store/、sitemap.xml、
#   検索エンジン用のファイル（google*.html、IndexNow の鍵 [0-9a-f]{32}.txt）、.gitignore など。
# ゲームのファイルを新しく足すときや、新しいフォルダに置くときは、ここを直さなくてよい（下の一覧にないものは全部ゲームのファイル）。
set -euo pipefail
cd "$(dirname "$0")/.."
NOT_GAME='(^(\.github/|tools/|tests/|proposals/|promo/|store/|node_modules/|package(-lock)?\.json$|\.gitignore$|\.gitattributes$|\.nojekyll$|sitemap\.xml$|robots\.txt$|LICENSE|google[0-9a-f]+\.html$|[0-9a-f]{32}\.txt$))|\.md$'
if [ "${1:-}" = "--stdin" ]; then cat; else git ls-files; fi | grep -v '^$' | grep -Ev "$NOT_GAME" || true
