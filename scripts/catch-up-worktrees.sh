#!/usr/bin/env bash
# Merges origin/main into every branch checked out under .worktrees/ after a
# docs push, and reports each worktree it skipped or could not merge.
#
# Usage: bash scripts/catch-up-worktrees.sh   (from any checkout of the repo)
# Exit 1 when any worktree refused or conflicted, so the caller reports it.
set -uo pipefail

MAIN_ROOT="$(cd "$(git rev-parse --path-format=absolute --git-common-dir)/.." && pwd)"
git -C "$MAIN_ROOT" fetch -q origin main || { echo "fetch failed"; exit 2; }

merged=() current=() skipped=() refused=()

# Porcelain lists nested epic-folder worktrees (.worktrees/e<N>-<slug>/<plan>) too.
while IFS= read -r line; do
  case "$line" in
    "worktree "*) wt="${line#worktree }"; branch=""; locked="" ;;
    "branch "*) branch="${line#branch refs/heads/}" ;;
    "locked"*) locked="${line#locked}"; locked="${locked# }"; locked="${locked:-no reason given}" ;;
    "") ;;
    *) continue ;;
  esac
  [ -n "$line" ] || [ -z "$wt" ] && continue
  cur="$wt"; wt=""
  [[ "$cur" == "$MAIN_ROOT/.worktrees/"* ]] || continue
  name="${cur#"$MAIN_ROOT/.worktrees/"}"

  if [ -z "$branch" ]; then skipped+=("$name: detached HEAD"); continue; fi
  if [ -n "$locked" ]; then skipped+=("$name: locked, $locked"); continue; fi
  gd="$(git -C "$cur" rev-parse --absolute-git-dir)"
  if [ -f "$gd/MERGE_HEAD" ]; then skipped+=("$name: mid-merge"); continue; fi
  if [ -d "$gd/rebase-merge" ] || [ -d "$gd/rebase-apply" ]; then skipped+=("$name: mid-rebase"); continue; fi
  if git -C "$cur" merge-base --is-ancestor origin/main HEAD; then current+=("$name"); continue; fi

  if out="$(git -C "$cur" merge --no-edit origin/main 2>&1)"; then
    merged+=("$name ($branch)")
    continue
  fi
  if [ -f "$gd/MERGE_HEAD" ]; then
    files="$(git -C "$cur" diff --name-only --diff-filter=U | tr '\n' ' ')"
    git -C "$cur" merge --abort
    refused+=("$name: conflict, aborted: $files")
  else
    # Git refused before starting: uncommitted or untracked files in the way.
    files="$(printf '%s\n' "$out" | grep -E '^\s' | sed 's/^\s*//' | head -8 | tr '\n' ' ')"
    refused+=("$name: local files in the way (never stashed): $files")
  fi
done < <(git -C "$MAIN_ROOT" worktree list --porcelain; echo)

report() { local title="$1"; shift; [ $# -eq 0 ] && return; echo "$title ($#):"; printf '  %s\n' "$@"; }
report "Merged" "${merged[@]}"
report "Already current" "${current[@]}"
report "Skipped" "${skipped[@]}"
report "Refused, tell Oliver" "${refused[@]}"
[ ${#refused[@]} -eq 0 ]
