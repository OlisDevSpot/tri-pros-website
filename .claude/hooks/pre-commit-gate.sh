#!/usr/bin/env bash
# Claude Code PreToolUse hook (Bash). Judges a `git commit` by the paths it
# carries, in the checkout it commits to: a lane is judged by its own code, and
# a docs commit never waits on tsc or needs node_modules.
# The rule this enforces is the Verify list in docs/agents/shipping.md.
set -uo pipefail

input="$(cat)"

block() {
  node -e "process.stdout.write(JSON.stringify({decision:'block',reason:process.argv[1]}))" "$1"
  exit 0
}

# Prints the commit's directory on line 1, then one path per line.
# Line 2 is "?" when the paths cannot be known before the command runs.
parsed="$(printf '%s' "$input" | node -e '
const j = JSON.parse(require("fs").readFileSync(0, "utf8"))
const cmd = String(j.tool_input?.command ?? "")
const m = cmd.match(/(?:^|&&|;|\|\|)\s*git(?:\s+-C\s+(?:\x27([^\x27]*)\x27|"([^"]*)"|(\S+)))?\s+commit\b([\s\S]*)$/)
if (!m) process.exit(1)
const path = require("path")
// A `cd <dir> &&` earlier in the command moves where the commit runs.
let base = String(j.cwd ?? ".")
for (const c of cmd.slice(0, m.index + 1).matchAll(/(?:^|&&|;)\s*cd\s+(?:\x27([^\x27]*)\x27|"([^"]*)"|(\S+))/g)) base = path.resolve(base, c[1] ?? c[2] ?? c[3])
const dir = path.resolve(base, m[1] ?? m[2] ?? m[3] ?? ".")
const rest = m[4]
const out = [dir]
// Files staged by an earlier part of the same command are not staged yet.
if (/\bgit\b[^&;|]*\badd\b/.test(cmd.slice(0, m.index + 1))) out.push("?")
const spec = rest.lastIndexOf(" -- ")
if (spec >= 0) out.push("pathspec", ...rest.slice(spec + 4).trim().split(/\s+/).filter(Boolean).map(p => p.replace(/^["\x27]|["\x27]$/g, "")))
else out.push(/(^|\s)(-[a-zA-Z]*a[a-zA-Z]*|--all)(\s|$)/.test(rest.replace(/(["\x27])[\s\S]*?\1/g, "")) ? "all" : "index")
process.stdout.write(out.join("\n"))
' 2>/dev/null)" || exit 0

dir="$(printf '%s\n' "$parsed" | sed -n 1p)"
mode="$(printf '%s\n' "$parsed" | sed -n 2p)"
top="$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$top" || exit 0

paths=()
case "$mode" in
  pathspec) while IFS= read -r p; do [[ -n "$p" ]] && paths+=("$p"); done < <(printf '%s\n' "$parsed" | sed 1,2d) ;;
  index) while IFS= read -r p; do paths+=("$p"); done < <(git diff --cached --name-only) ;;
  all) while IFS= read -r p; do paths+=("$p"); done < <({ git diff --cached --name-only; git diff --name-only; } | sort -u) ;;
esac

# Docs-only: every path is a .md file or sits under docs/. A path git does not
# know (a mis-read message, a glob) and an empty list both count as code.
kind=docs
rels=()
(( ${#paths[@]} )) || kind=code
for p in ${paths[@]+"${paths[@]}"}; do
  rel="$p"
  [[ "$mode" == pathspec ]] && rel="$(realpath -m --relative-to="$top" -- "$dir/$p" 2>/dev/null || printf '%s' "$p")"
  rels+=("$rel")
  if [[ ! -e "$top/$rel" ]] && ! git ls-files --error-unmatch -- "$rel" >/dev/null 2>&1; then kind=code; continue; fi
  case "$rel" in *.md | docs/*) ;; *) kind=code ;; esac
done

if [[ -f scripts/check-flow-drift.mjs ]] && (( ${#rels[@]} )); then
  if ! out="$(node scripts/check-flow-drift.mjs "${rels[@]}" 2>&1)"; then
    block "Pre-commit gate in $top: this commit's files name something that does not exist. Fix the name, or add it to the planned or retired list in scripts/check-flow-drift.mjs.
$(printf '%s' "$out" | tail -n 20)"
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
