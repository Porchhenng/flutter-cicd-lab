#!/bin/bash
# Prints the next build number: one more than the highest number in a version tag on GitHub.
# Both ./deliver and deliver.yml use it, so they never choose the same name.
set -euo pipefail

highest=$(git ls-remote --tags origin |
  sed -nE 's#^.*refs/tags/((qa|pre-release|uat|dev)/v[0-9]+\.[0-9]+\.[0-9]+-|v[0-9]+\.[0-9]+\.[0-9]+-build\.)([0-9]+)$#\3#p' |
  sort -n | tail -1)
echo $((${highest:-0} + 1))
