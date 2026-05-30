#!/usr/bin/env bash
# Symlink each repo skill into ~/.claude/skills so edits are live.
# Usage: bash scripts/link-skills.sh [--unlink] [--force]
set -euo pipefail
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$REPO_DIR/skills"
DEST="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
MODE="link"; FORCE=0
for arg in "$@"; do
  case "$arg" in
    --unlink) MODE="unlink" ;;
    --force)  FORCE=1 ;;
    *) echo "unknown arg: $arg" >&2; exit 2 ;;
  esac
done
mkdir -p "$DEST"
shopt -s nullglob
for dir in "$SRC"/*/; do
  name="$(basename "$dir")"
  target="$DEST/$name"
  if [ "$MODE" = "unlink" ]; then
    if [ -L "$target" ] && [ "$(readlink "$target")" = "${dir%/}" ]; then
      rm "$target"; echo "unlinked $name"
    fi
    continue
  fi
  if [ -e "$target" ] && [ ! -L "$target" ]; then
    echo "SKIP $name: a real directory exists at $target (use --force to replace)";
    [ "$FORCE" -eq 1 ] && { rm -rf "$target"; ln -s "${dir%/}" "$target"; echo "forced-linked $name"; }
    continue
  fi
  ln -sfn "${dir%/}" "$target"
  echo "linked $name -> ${dir%/}"
done

# Record the toolkit location so skills can resolve $TOOLKIT/templates and
# $TOOLKIT/references from any working directory (a game's own repo).
POINTER="${XDG_CONFIG_HOME:-$HOME/.config}/game-making-skills/home"
if [ "$MODE" = "unlink" ]; then
  rm -f "$POINTER"; echo "removed toolkit pointer ($POINTER)"
else
  mkdir -p "$(dirname "$POINTER")"
  printf '%s\n' "$REPO_DIR" > "$POINTER"
  echo "recorded toolkit home -> $REPO_DIR  ($POINTER)"
fi
