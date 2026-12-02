#!/usr/bin/env bash
# Claude Code PreToolUse hook (Bash). A commit is judged by the paths it carries,
# in the checkout it commits to, so a docs commit never waits on tsc and a lane
# is never judged by the main checkout's code.
set -uo pipefail

input="$(cat)"

block() {
  node -e "process.stdout.write(JSON.stringify({decision:'block',reason:process.argv[1]}))" "$1"
  exit 0
}

# The hook sees the command's text before it runs, so the commit is found by
# reading that text the way a shell would. Output: "none", or "unknown <why>",
# or the checkout's top, then "docs" or "code", then the paths.
parsed="$(printf '%s' "$input" | node -e '
const { execFileSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const j = JSON.parse(fs.readFileSync(0, "utf8"))
const text = String(j.tool_input?.command ?? "")
const say = (...lines) => { process.stdout.write(lines.join("\n")); process.exit(0) }

// Split into simple commands, each a list of words, honouring quotes.
const commands = [[]]
let word = null
const endWord = () => { if (word !== null) { commands.at(-1).push(word); word = null } }
const endCommand = () => { endWord(); if (commands.at(-1).length) commands.push([]) }
for (let i = 0; i < text.length; i++) {
  const c = text[i]
  if (c === "\x27") {
    const end = text.indexOf("\x27", i + 1)
    word = (word ?? "") + text.slice(i + 1, end < 0 ? text.length : end)
    i = end < 0 ? text.length : end
  }
  else if (c === "\"") {
    word ??= ""
    for (i++; i < text.length && text[i] !== "\""; i++) {
      if (text[i] === "\\" && i + 1 < text.length) i++
      word += text[i]
    }
  }
  else if (c === "\\" && i + 1 < text.length) word = (word ?? "") + text[++i]
  else if (/[ \t]/.test(c)) endWord()
  else if (/[\n;|&()]/.test(c)) endCommand()
  else word = (word ?? "") + c
}
endCommand()

const home = process.env.HOME ?? ""
const expand = p => p.replace(/^~(?=\/|$)/, home).replace(/\$\{?HOME\}?/g, home)
const TAKES_VALUE = new Set(["-m", "-F", "-C", "-c", "-t", "--message", "--file", "--author", "--date", "--reuse-message", "--reedit-message", "--fixup", "--squash", "--template", "--cleanup", "--trailer"])
const INDEX_WRITERS = new Set(["mv", "rm", "restore", "reset", "apply", "stash", "checkout", "switch", "merge", "cherry-pick", "revert", "pull", "read-tree", "update-index"])

let base = String(j.cwd ?? ".")
let indexMoved = false
const added = []
for (const words of commands) {
  let w = words.slice()
  while (w.length && /^[A-Za-z_]\w*=/.test(w[0])) w.shift()
  if (w[0] === "cd" && w[1]) { base = path.resolve(base, expand(w[1])); continue }
  if (w[0] !== "git") continue
  let dir = base
  let k = 1
  for (; k < w.length && w[k].startsWith("-"); k++) {
    if (w[k] === "-C") dir = path.resolve(dir, expand(w[++k] ?? "."))
    else if (w[k] === "-c" || w[k] === "--git-dir" || w[k] === "--work-tree") k++
  }
  const sub = w[k]
  if (sub === "add") {
    const named = w.slice(k + 1).filter(a => a !== "--")
    if (!named.length || named.some(a => a.startsWith("-") || a === "." || /[*?\[]/.test(a))) indexMoved = true
    else added.push(...named.map(p => path.resolve(dir, p)))
    continue
  }
  if (sub !== "commit") { if (INDEX_WRITERS.has(sub)) indexMoved = true; continue }
  if (dir.includes("$") || dir.includes("`")) say("unknown the commit runs in a directory this gate cannot read from the command: use git -C with a plain path")

  let all = false
  let fromFile = false
  const spec = []
  const args = w.slice(k + 1)
  for (let a = 0; a < args.length; a++) {
    const arg = args[a]
    if (arg === "--") { spec.push(...args.slice(a + 1)); break }
    if (arg === "--all") all = true
    else if (arg.startsWith("--pathspec-from-file")) fromFile = true
    else if (arg.startsWith("--")) { if (TAKES_VALUE.has(arg)) a++ }
    else if (arg.startsWith("-") && arg.length > 1) {
      const letters = arg.slice(1)
      const valueAt = [...letters].findIndex(l => TAKES_VALUE.has("-" + l))
      if ((valueAt < 0 ? letters : letters.slice(0, valueAt)).includes("a")) all = true
      if (valueAt === letters.length - 1) a++
    }
    else spec.push(arg)
  }

  let top
  try { top = execFileSync("git", ["-C", dir, "rev-parse", "--show-toplevel"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() }
  catch { say("none") }
  const git = (...a) => execFileSync("git", ["-C", top, ...a], { encoding: "utf8" }).split("\n").filter(Boolean)
  let paths
  if (spec.length) paths = spec.map(p => path.relative(top, path.resolve(dir, p)))
  else paths = [...new Set([...git("diff", "--cached", "--name-only"), ...(all ? git("diff", "--name-only") : []), ...added.map(p => path.relative(top, p))])]

  // Code unless every path is known and is a .md file or under docs/. What an
  // earlier part of the same command stages is not staged yet: named `git add`
  // paths are counted, anything vaguer makes the commit code.
  const known = p => fs.existsSync(path.join(top, p)) || (() => { try { git("ls-files", "--error-unmatch", "--", p); return true } catch { return false } })()
  const docsOnly = paths.length > 0 && !fromFile && !(indexMoved && !spec.length)
    && paths.every(p => !p.startsWith("..") && known(p) && (p.endsWith(".md") || p.startsWith("docs/")))
  say(top, docsOnly ? "docs" : "code", ...paths.filter(p => !p.startsWith("..") && known(p)))
}
say("none")
' 2>/dev/null)" || exit 0

first="$(printf '%s\n' "$parsed" | sed -n 1p)"
case "$first" in
  none | "") exit 0 ;;
  unknown*) block "Pre-commit gate: ${first#unknown }." ;;
esac

top="$first"
kind="$(printf '%s\n' "$parsed" | sed -n 2p)"
paths=()
while IFS= read -r p; do [[ -n "$p" ]] && paths+=("$p"); done < <(printf '%s\n' "$parsed" | sed 1,2d)
cd "$top" || exit 0

if [[ -f scripts/check-flow-drift.mjs ]] && (( ${#paths[@]} )); then
  out="$(node scripts/check-flow-drift.mjs "${paths[@]}" 2>&1)"
  # Exit 1 is findings; any other failure is the check itself breaking, which must not hold a commit.
  if [[ $? -eq 1 ]]; then
    block "Pre-commit gate in $top: this commit's files name something that does not exist. Fix the name, or add it to the planned or retired list in scripts/check-flow-drift.mjs.
$(printf '%s' "$out" | tail -n 20)"
  fi
fi

# The SDLC board draws its Flow tab from shipping.md. A pathspec commit stages at commit time, so the file is
# compared with HEAD in the working tree as well as the index, not only when it is already staged.
shipping=docs/agents/shipping.md
shape=.claude/skills/ship-board/scripts/check-shipping.mjs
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
