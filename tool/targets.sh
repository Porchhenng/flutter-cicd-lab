#!/bin/bash
# The targets are the options of the button in deliver.yml. No other file lists them.
#
#   tool/targets.sh          prints them, one on each line
#   tool/targets.sh add sit  adds one
set -euo pipefail
cd "$(dirname "$0")/.."

stop() {
  echo "$1" >&2
  exit 1
}

file=.github/workflows/deliver.yml
targets=$(sed -nE 's/^ *options: \[(.*)\]$/\1/p' "$file" | tr ',' '\n' | tr -d ' ')
[ -n "$targets" ] || stop "$file needs a line such as: options: [qa, uat]"

if [ $# = 0 ]; then
  echo "$targets"
  exit 0
fi

[ "$1" = add ] && [ $# = 2 ] || stop "Use: tool/targets.sh add NAME"
name="$2"
[[ "$name" =~ ^[a-z][a-z0-9]*(-[a-z0-9]+)*$ ]] && [ ${#name} -le 20 ] ||
  stop "Use up to 20 small letters, numbers and single dashes, such as sit or client-demo."
case "$name" in
  build | production | feature | hotfix) stop "The name $name has another meaning here. Choose another one." ;;
esac
if grep -qxF "$name" <<<"$targets"; then
  stop "There is a target $name already."
fi

# The new file is complete before it replaces the old text.
changed=$(sed -E "s/^( *options: \[.*)\]$/\1, $name]/" "$file")
printf '%s\n' "$changed" >"$file"
echo "Added $name"
