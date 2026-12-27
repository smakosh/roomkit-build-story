#!/bin/sh
# Draws every picture and bundles the figure, from a Roomkit checkout with its packages installed.
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd)
ROOMKIT=${ROOMKIT:-$HERE/../roomkit}
cd "$ROOMKIT"
for name in steps cover groups line; do
  OUT="$HERE/img" node --conditions=react-server --import tsx "$HERE/scripts/$name.ts"
done
node_modules/.bin/esbuild "$HERE/figures/form.ts" --bundle --minify --format=esm --target=es2022 \
  --alias:roomkit="$PWD/lib" --outfile="$HERE/figures/form.js"
