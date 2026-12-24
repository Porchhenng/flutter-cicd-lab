#!/bin/bash
# Delivers after a pull. Git runs this after every merge on this computer, but it does nothing until you turn it on:
#   git config deliver.afterPull true
set -euo pipefail

[ "$(git config --type=bool deliver.afterPull || true)" = true ] || exit 0
# Git gives a hook its own settings, and they confuse the Flutter tools.
unset $(git rev-parse --local-env-vars)

branch=$(git branch --show-current)
node tool/version.mjs target "$branch" >/dev/null 2>&1 || exit 0
# A merge that you make on this computer is not on GitHub yet, so it is not a pull.
[ "$(git rev-parse HEAD)" = "$(git rev-parse '@{upstream}' 2>/dev/null)" ] || exit 0

./deliver
