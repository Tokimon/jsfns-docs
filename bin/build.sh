#!/usr/bin/env bash
set -euo pipefail

SPECS=()
for arg in "$@"; do
  if [[ ! "$arg" =~ ^(core|web)@.+$ ]]; then
    echo "Invalid spec \"$arg\". Expected: core@<version> or web@<version>" >&2
    exit 1
  fi
  SPECS+=("@jsfns/$arg")
done

if [ ${#SPECS[@]} -gt 0 ]; then
  bun add --dev "${SPECS[@]}"
else
  bun update --no-cache --latest @jsfns/core @jsfns/web
fi

bun x svelte-kit sync
bun run build-data
bun x vite build

git checkout HEAD -- package.json bun.lock
bun install
