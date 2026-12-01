#!/bin/sh
# SessionStart: tell a session where it is in the flow. On main: what goes
# straight to main and what takes a lane. In a lane: its issue, handoff and tracker.
# Registered in this repo's settings only, so it is silent everywhere else.
# Must never break a session: every path exits 0.
BOARD="https://claude.ai/artifact/7D8kgccA7iy6f8ATWzLdqS"
GH_REPO="OlisDevSpot/tri-pros-website"

command -v jq >/dev/null 2>&1 || exit 0
command -v git >/dev/null 2>&1 || exit 0

input=$(cat)
cwd=$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)
[ -n "$cwd" ] || cwd=$PWD
sid=$(printf '%s' "$input" | jq -r '.session_id // "unknown"' 2>/dev/null)
[ -n "$sid" ] || sid=unknown

common=$(git -C "$cwd" rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || exit 0
main_checkout=$(dirname "$common")
branch=$(git -C "$cwd" branch --show-current 2>/dev/null)
[ -n "$branch" ] || exit 0

emit() {
  jq -n --arg ctx "$1" '{hookSpecificOutput:{hookEventName:"SessionStart",additionalContext:$ctx}}' 2>/dev/null
  exit 0
}

if [ "$branch" = "main" ]; then
  emit "This session is on \`main\`, which is prod. Docs, skills, hooks and scripts that do nothing dangerous go straight to \`main\`: commit by explicit path, push, then \`bash scripts/catch-up-worktrees.sh\`. App code, config, CI and any script that writes to a database take a lane (a worktree), never a branch in this checkout. The steps are in \`docs/agents/shipping.md\`."
fi

now=$(date -u +%Y-%m-%dT%H:%M:%SZ)
today=$(date +%Y-%m-%d)

# {type}/{issue}-{slug} (docs/agents/shipping.md, Open the lane). A dated slug (chore/2026-11-23-x) is not an issue number.
issue=$(printf '%s\n' "$branch" | sed -nE 's#^(feat|fix|refactor|chore)/([1-9][0-9]*)(-.*)?$#\2#p')
case "$branch" in */[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*) issue= ;; esac

if [ -n "$issue" ]; then
  head="This session works a lane: branch \`$branch\` (issue #$issue) in \`$cwd\`.
Before starting work, read the issue with its comments (\`gh issue view $issue -R $GH_REPO --comments\`): the comment that opens with \`## Handoff\` is where the last session left off. The issue's body links its tracker and spec. Every tracker lives on \`main\` in one copy: read it, and edit it, at \`$main_checkout\`, not in this worktree. The steps are in \`docs/agents/shipping.md\`; at session end, \`session-capture\` rewrites the handoff."
  find="1. Now: ArtifactData query collection \`lanes\` where issue == $issue (a number), not by branch. One match: that row is the lane. Several: use \`issue-$issue\` if it is among them, else the first, and tell the owner issue #$issue has more than one row.
   No match: ArtifactData get \`lanes\` doc \`issue-$issue\`. Only if that is missing too, create exactly that one row with one \`set\` (no if_version): {issue: $issue, branch: \"$branch\", name: <the issue's title>, stage: \"build\" unless the issue says it is at another stage (idea|spec|plan|build|review|preview|ready|shipped), move: \"agent\", order: 99, updated: \"$today\"}. A refused set means another session created it first: get it and use it. Create no other row."
else
  head="This session works branch \`$branch\` in \`$cwd\`. The branch name carries no issue number, so it is not a lane by the naming rule (\`docs/agents/shipping.md\`, Open the lane): ask the owner which issue this work belongs to before building on it. Every tracker lives on \`main\` in one copy, at \`$main_checkout\`."
  find="1. Now: ArtifactData query collection \`lanes\` where branch == \"$branch\". No match: tell the owner this branch has no lane row and ask before adding one."
fi

# The board rows below go once the board draws lanes from GitHub and git (issue #316).
emit "$head

Until the ship board draws lanes itself (issue #316), also keep this lane's row on it ($BOARD, through the ArtifactData tool):
$find
2. Stamp the row (update, pinned with if_version): session = {id: \"$sid\", started: \"$now\", lastSeen: \"$now\", cwd: \"$cwd\"}.
3. Whenever the stage, the next step or whose move it is (you|agent|parked) changes, update \`stage\`, \`next\`, \`move\`, \`updated\` (YYYY-MM-DD) and \`session.lastSeen\`. One write per real change, never per turn. Rows are shared state the owner reads: plain English, one line for \`next\`."
