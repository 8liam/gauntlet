#!/bin/sh
set -eu
cd "$(dirname "$0")"
for run in 1 2 3; do
  node run.cjs "$1" "$run"
  if node -e 'process.exit(require(process.argv[1]).usageLimit ? 0 : 1)' "./runs/$1-$run.metadata.json"; then
    break
  fi
done
