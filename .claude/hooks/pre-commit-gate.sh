#!/usr/bin/env bash
# Claude Code PreToolUse hook (Bash). A commit is judged by the files it carries,
# in the checkout it commits to, so a docs commit never waits on tsc and a lane
# is never judged by the main checkout's code.
#
# It reads the command's text with a few patterns, not a shell parser. Where it
# cannot tell, it errs towards running the code checks: text that merely quotes a
# commit command, or a message containing " -- ", can cost a tsc run. The one
# shape it misreads the other way is a pathspec with no "--" before it.
set -uo pipefail

input="$(cat)"
field() { printf '%s' "$input" | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));process.stdout.write(String(process.argv[1]==="cwd"?j.cwd??"":j.tool_input?.command??""))' "$1" 2>/dev/null; }
cmd="$(field command)"
dir="$(field cwd)"

block() {
  node -e "process.stdout.write(JSON.stringify({decision:'block',reason:process.argv[1]}))" "$1"
  exit 0
}

git_opts='([[:space:]]+-[cC][[:space:]]+[^[:space:]]+)*'
printf '%s' "$cmd" | grep -Eq "(^|[^[:alnum:]_-])git${git_opts}[[:space:]]+commit([[:space:]]|\$)" || exit 0

# The checkout: `git -C <dir>` if the command has one, else a leading `cd <dir>`, else where the tool runs.
named="$(printf '%s' "$cmd" | sed -nE "s/.*git[[:space:]]+-C[[:space:]]+(\"[^\"]+\"|'[^']+'|[^[:space:]]+).*/\1/p" | head -n 1)"
[[ -z "$named" ]] && named="$(printf '%s' "$cmd" | sed -nE "1s/^[[:space:]]*cd[[:space:]]+(\"[^\"]+\"|'[^']+'|[^[:space:];&|]+).*/\1/p")"
if [[ -n "$named" ]]; then
  named="${named%[\"\']}"; named="${named#[\"\']}"
  named="${named/#\~/$HOME}"; named="${named//\$\{HOME\}/$HOME}"; named="${named//\$HOME/$HOME}"
  case "$named" in *'$'* | *'`'*) block "Pre-commit gate: the commit runs in a directory this gate cannot read from the command. Use git -C with a plain path." ;; esac
  case "$named" in /*) dir="$named" ;; *) dir="$dir/$named" ;; esac
fi
top="$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null)" || exit 0
prefix="$(git -C "$dir" rev-parse --show-prefix 2>/dev/null)"

# The files: what is staged, plus whatever follows a "--". When the command also
# stages (add, mv, rm, commit -a), the index is not final yet, so every changed file counts.
paths="$(git -C "$top" diff --cached --name-only)"
if printf '%s' "$cmd" | grep -Eq "git${git_opts}[[:space:]]+(add|mv|rm)([[:space:]]|\$)|commit[[:space:]]+(-[[:alpha:]]*a[[:alpha:]]*|--all)([[:space:]]|\$)"; then
  paths+=$'\n'"$(git -C "$top" status --porcelain | cut -c4- | sed 's/.* -> //')"
fi
while IFS= read -r p; do
  [[ -n "$p" ]] && paths+=$'\n'"$prefix$p"
done < <(printf '%s' "$cmd" | grep -oE "[[:space:]]--[[:space:]]+[^;&|)]*" | sed -E 's/^[[:space:]]*--[[:space:]]+//' | tr -s ' \t' '\n\n' | tr -d "\"'")
paths="$(printf '%s\n' "$paths" | sed '/^$/d' | sort -u)"
[[ -z "$paths" ]] && exit 0

cd "$top" || exit 0
existing=()
kind=docs
while IFS= read -r p; do
  [[ -e "$p" ]] && existing+=("$p")
  case "$p" in *.md | docs/*) ;; *) kind=code ;; esac
done <<<"$paths"

if [[ -f scripts/check-flow-drift.mjs ]] && (( ${#existing[@]} )); then
  out="$(node scripts/check-flow-drift.mjs "${existing[@]}" 2>&1)"
  # Exit 1 is findings; any other failure is the check itself breaking, which must not hold a commit.
  if [[ $? -eq 1 ]]; then
    block "Pre-commit gate in $top: this commit's files name something that does not exist. Fix the name, or add it to the planned or retired list in scripts/check-flow-drift.mjs.
$(printf '%s' "$out" | tail -n 20)"
  fi
fi

# The SDLC board draws its Flow tab from shipping.md. A pathspec commit stages at commit time, so the file is
# compared with HEAD in the working tree as well as the index, not only when it is already staged.
shipping=docs/agents/shipping.md
shape=.claude/skills/sdlc-board/scripts/check-shipping.mjs
if [[ -f "$shape" && -f "$shipping" ]] && { ! git diff --quiet HEAD -- "$shipping" 2>/dev/null || ! git diff --cached --quiet HEAD -- "$shipping" 2>/dev/null; }; then
  out="$(node "$shape" "$shipping" 2>&1)"
  if [[ $? -eq 1 ]]; then
    block "Pre-commit gate in $top: the SDLC board's Flow tab cannot read $shipping as it stands.
$(printf '%s' "$out" | head -n 20)"
  fi
fi

[[ "$kind" == docs ]] && exit 0

if [[ ! -d "$top/node_modules" ]]; then
  block "Pre-commit gate: this commit carries code and $top has no node_modules, so tsc and lint cannot run. Run 'pnpm install --frozen-lockfile' there, then commit again."
fi

if ! out="$(pnpm tsc 2>&1 && pnpm lint 2>&1 && pnpm run --if-present theme:check 2>&1)"; then
  block "Pre-commit gate in $top: tsc, lint or theme:check failed. Fix the errors before committing.
$(printf '%s' "$out" | tail -n 20)"
fi
exit 0
