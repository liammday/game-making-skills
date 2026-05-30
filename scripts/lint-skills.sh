#!/usr/bin/env bash
# Validate every skills/*/SKILL.md against the structural contract.
set -uo pipefail
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$REPO_DIR/skills"
fail=0
shopt -s nullglob
dirs=("$SRC"/*/)
if [ ${#dirs[@]} -eq 0 ]; then echo "no skills found in $SRC"; exit 0; fi
for dir in "${dirs[@]}"; do
  name="$(basename "$dir")"
  f="$dir/SKILL.md"
  err() { echo "FAIL $name: $1"; fail=1; }
  [ -f "$f" ] || { err "missing SKILL.md"; continue; }
  # frontmatter must be the first line
  [ "$(head -n1 "$f")" = "---" ] || { err "no frontmatter"; continue; }
  fm="$(awk 'NR==1{next} /^---[[:space:]]*$/{exit} {print}' "$f")"
  fmname="$(printf '%s\n' "$fm" | sed -n 's/^name:[[:space:]]*//p' | head -n1)"
  desc="$(printf '%s\n' "$fm" | sed -n 's/^description:[[:space:]]*//p' | head -n1)"
  [ "$fmname" = "$name" ] || err "frontmatter name '$fmname' != dir '$name'"
  [ "${#desc}" -ge 60 ] || err "description too short (${#desc} chars, need >=60)"
  grep -q '^# ' "$f"              || err "no H1 heading"
  grep -q '^## When to use' "$f"  || err "no '## When to use' section"
  grep -q '^## See also' "$f"     || err "no '## See also' section"
  [ "$fail" -eq 0 ] && echo "PASS $name" || true
done
exit $fail
