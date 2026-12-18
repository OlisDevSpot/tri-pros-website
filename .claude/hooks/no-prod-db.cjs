#!/usr/bin/env node
// Claude Code PreToolUse hook (Bash). Agents never touch the production database:
// the prod schema step and every prod script are Oliver's (docs/agents/shipping.md, PR).
// The deny list in settings.json cannot do this alone: its matcher strips a leading
// `VAR=value` before matching, so `DRIZZLE_TARGET=prod drizzle-kit push` slips past it.
//
// It reads each command segment, so a commit message or a grep that merely mentions
// these words passes; a segment that only looks like one (text after a `;` inside a
// quoted message) is blocked, and `git commit -F <file>` avoids that.
const input = JSON.parse(require('node:fs').readFileSync(0, 'utf8') || '{}')
const cmd = String(input.tool_input?.command ?? '')

const assignments = String.raw`(?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+)*`
const prodTarget = /(?:^|\s)(?:export\s+|env\s+)?DRIZZLE_TARGET=["']?prod\b/
const prodScript = new RegExp(String.raw`^${assignments}(?:pnpm|npm|yarn|bun)(?:\s+(?:run|-C\s+\S+|--filter\s+\S+))*\s+db:[\w-]+:prod\b`)

const hit = cmd
  .split(/&&|\|\||[;|&()\n`]|\$\(/)
  .map(s => s.trim())
  .find(s => prodScript.test(s) || (prodTarget.test(s) && !/^(?:git|grep|rg|echo|printf|cat|sed|awk|gh)\b/.test(s)))

if (hit) {
  process.stderr.write(
    `Blocked: "${hit.slice(0, 80)}" targets the production database. Agents never run prod schema or data scripts; `
    + 'the prod step is Oliver\'s (docs/agents/shipping.md, PR). Hand him the exact command instead.\n',
  )
  process.exit(2)
}
