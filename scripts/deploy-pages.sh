#!/usr/bin/env bash
# Builds the public demo and publishes it to the gh-pages branch (served by GitHub Pages).
# Usage: npm run deploy:pages
set -euo pipefail
REPO_NAME=$(basename -s .git "$(git config --get remote.origin.url)")
OUT=$(mktemp -d)
BASE_PATH="/$REPO_NAME/" npm run build
cp dist/index.html dist/404.html   # single-page app: deep links fall back to the app
touch dist/.nojekyll
cp -R dist/. "$OUT"
cd "$OUT"
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C "$OLDPWD" config user.name)" -c user.email="$(git -C "$OLDPWD" config user.email)" commit -q -m "Deploy public demo"
git push -f "$(git -C "$OLDPWD" config --get remote.origin.url)" gh-pages
