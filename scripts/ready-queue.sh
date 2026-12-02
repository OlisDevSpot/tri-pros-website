#!/usr/bin/env bash
# Prints the ready queue in pick order: open, labelled ready-for-agent, not an
# Epic, no open blocker, no assignee; by the Priority field (P0 first, none
# last), then oldest first. Each line carries the issue type: Docs is worked on
# main, anything else takes a lane.
#
# Usage: bash scripts/ready-queue.sh [--json]
# gh has no issue-field support, so this is one GraphQL query.
set -euo pipefail

read -r -d '' QUERY <<'GQL' || true
query($owner: String!, $name: String!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    issues(first: 100, after: $cursor, states: OPEN, labels: ["ready-for-agent"]) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number title createdAt
        issueType { name }
        assignees(first: 1) { totalCount }
        parent { number }
        blockedBy(first: 50) { nodes { number state } }
        issueFieldValues(first: 20) {
          nodes {
            ... on IssueFieldSingleSelectValue { name field { ... on IssueFieldSingleSelect { name } } }
          }
        }
      }
    }
  }
}
GQL

read -r -d '' FILTER <<'JQ' || true
[ .[].data.repository.issues.nodes[]
  | select(.issueType.name != "Epic")
  | select(.assignees.totalCount == 0)
  | select([.blockedBy.nodes[] | select(.state == "OPEN")] | length == 0)
  | { number, title, createdAt,
      type: (.issueType.name // null),
      priority: ([.issueFieldValues.nodes[] | select(.field.name == "Priority") | .name][0] // null),
      epic: (.parent.number // null) }
] | sort_by([(.priority // "P9"), .createdAt])
JQ

repo="$(gh repo view --json owner,name --jq '.owner.login + " " + .name')"
queue="$(gh api graphql --paginate --slurp -f query="$QUERY" -f owner="${repo% *}" -f name="${repo#* }" | jq "$FILTER")"

if [ "${1:-}" = "--json" ]; then
  echo "$queue"
else
  echo "$queue" | jq -r '.[] | "\(.priority // "--")  #\(.number)  [\(.type // "untyped")]  \(.title)\(if .epic then "  (epic #\(.epic))" else "" end)"'
  echo "$(echo "$queue" | jq length) ready"
fi
