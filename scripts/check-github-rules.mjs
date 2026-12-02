#!/usr/bin/env node
// No dependencies, like check-flow-drift.mjs. Reads GitHub through gh and writes nothing.
//
//   node scripts/check-github-rules.mjs   the picture of open issues, then every issue that breaks a rule
//
// Exit code 1 when a breach is listed.

import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const OWNER = 'OlisDevSpot'
const REPO = 'tri-pros-website'
const PROJECT_NUMBER = 3

const STATE_LABELS = ['needs-triage', 'needs-info', 'ready-for-agent', 'ready-for-human']
// Labels the rules have retired. A deleted label cannot be on an issue, so a hit
// means one came back or was never deleted.
const RETIRED_LABELS = new Set(['epic', 'P0', 'P1', 'P2', 'P3', 'claude'])
const RETIRED_FAMILIES = /^wayfinder:/

const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })

// gh --paginate follows a cursor only when the variable is named $endCursor;
// under any other name it requests the first page until it is killed.
const ISSUES_QUERY = `
query($owner: String!, $name: String!, $endCursor: String) {
  repository(owner: $owner, name: $name) {
    issues(first: 50, after: $endCursor, states: OPEN, orderBy: {field: CREATED_AT, direction: ASC}) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number title
        issueType { name }
        labels(first: 30) { nodes { name } }
        assignees(first: 5) { nodes { login } }
        subIssues(first: 1) { totalCount }
        projectItems(first: 5) { nodes { project { number } fieldValueByName(name: "Status") { ... on ProjectV2ItemFieldSingleSelectValue { name } } } }
        issueFieldValues(first: 10) { nodes { ... on IssueFieldSingleSelectValue { name field { ... on IssueFieldSingleSelect { name } } } } }
      }
    }
  }
}`

const SETUP_QUERY = `
query($owner: String!, $name: String!, $project: Int!) {
  repository(owner: $owner, name: $name) {
    labels(first: 100, orderBy: {field: NAME, direction: ASC}) { nodes { name open: issues(states: OPEN) { totalCount } closed: issues(states: CLOSED) { totalCount } } }
    issueTypes(first: 20) { nodes { name isEnabled } }
    issueFields(first: 20) { nodes { ... on IssueFieldSingleSelect { name options { name } } ... on IssueFieldNumber { name } ... on IssueFieldDate { name } ... on IssueFieldText { name } } }
  }
  user(login: $owner) { projectV2(number: $project) { workflows(first: 20) { nodes { name enabled } } field(name: "Status") { ... on ProjectV2SingleSelectField { options { name } } } } }
}`

const pages = JSON.parse(gh('api', 'graphql', '--paginate', '--slurp', '-f', `query=${ISSUES_QUERY}`, '-f', `owner=${OWNER}`, '-f', `name=${REPO}`))
const setup = JSON.parse(gh('api', 'graphql', '-f', `query=${SETUP_QUERY}`, '-f', `owner=${OWNER}`, '-f', `name=${REPO}`, '-F', `project=${PROJECT_NUMBER}`)).data

const issues = pages.flatMap(p => p.data.repository.issues.nodes).map((i) => {
  const labels = i.labels.nodes.map(l => l.name)
  return {
    number: i.number,
    title: i.title,
    type: i.issueType?.name ?? null,
    labels,
    states: labels.filter(l => STATE_LABELS.includes(l)),
    assignees: i.assignees.nodes.map(a => a.login),
    subIssues: i.subIssues.totalCount,
    status: i.projectItems.nodes.find(p => p.project.number === PROJECT_NUMBER)?.fieldValueByName?.name ?? null,
    priority: i.issueFieldValues.nodes.find(v => v.field?.name === 'Priority')?.name ?? null,
  }
})

const out = []
const say = (line = '') => out.push(line)
function heading(text) {
  say()
  say(`## ${text}`)
}
const name = i => `#${i.number}  ${i.title}`

function tally(title, keyOf, order = []) {
  heading(title)
  const counts = new Map()
  for (const i of issues) {
    const k = keyOf(i)
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  const keys = [...new Set([...order.filter(k => counts.has(k)), ...[...counts.keys()].sort()])]
  for (const k of keys)
    say(`${String(counts.get(k)).padStart(4)}  ${k}`)
}

say(`# GitHub against the rules: ${OWNER}/${REPO}, ${new Date().toISOString()}`)
say(`${issues.length} open issues`)

tally('Open issues by type', i => i.type ?? '(no type)')
tally('Open issues by state label', i => (i.states.length === 0 ? '(none)' : i.states.length > 1 ? '(more than one)' : i.states[0]), STATE_LABELS)
tally('Open issues by Project 3 Status', i => i.status ?? '(none)', ['In Progress', 'In Review', 'Done'])

heading('In flight (a Project 3 Status is set)')
for (const i of issues.filter(i => i.status))
  say(`${i.status.padEnd(12)} ${name(i)}`)

heading('The ready queue (scripts/ready-queue.sh)')
try {
  say(execFileSync('bash', [join(dirname(fileURLToPath(import.meta.url)), 'ready-queue.sh')], { encoding: 'utf8' }).trimEnd())
}
catch (e) {
  say(`ready-queue.sh failed: ${String(e.message).split('\n')[0]}`)
}

heading('Epics with no sub-issues')
const bare = issues.filter(i => i.type === 'Epic' && i.subIssues === 0)
for (const i of bare)
  say(name(i))
say(`${bare.length} of ${issues.filter(i => i.type === 'Epic').length} open epics`)

heading('Labels (open / closed issues)')
for (const l of setup.repository.labels.nodes)
  say(`${String(l.open.totalCount).padStart(4)} /${String(l.closed.totalCount).padStart(4)}  ${l.name}`)

heading('Issue types')
for (const t of setup.repository.issueTypes.nodes)
  say(`${t.name}${t.isEnabled ? '' : ' (disabled)'}`)

heading('Issue fields')
for (const f of setup.repository.issueFields.nodes)
  say(f.options ? `${f.name}: ${f.options.map(o => o.name).join(', ')}` : f.name)

heading('Project 3 workflows')
for (const w of setup.user.projectV2.workflows.nodes)
  say(`${w.enabled ? 'on ' : 'off'}  ${w.name}`)
say(`Status options: ${setup.user.projectV2.field.options.map(o => o.name).join(', ')}`)

const retiredOn = i => i.labels.filter(l => RETIRED_LABELS.has(l) || RETIRED_FAMILIES.test(l))
const RULES = [
  { rule: 'An open issue has a type', breaks: i => i.type === null },
  {
    rule: 'An issue that is not an epic carries exactly one state label (a Feature Request may carry none)',
    breaks: i => i.type !== 'Epic' && i.states.length !== 1 && !(i.type === 'Feature Request' && i.states.length === 0),
    detail: i => (i.states.length ? `has ${i.states.join(', ')}` : 'has none'),
  },
  {
    rule: 'An epic has no Status and no assignee',
    breaks: i => i.type === 'Epic' && (i.status !== null || i.assignees.length > 0),
    detail: i => [i.status && `Status ${i.status}`, i.assignees.length && `assigned to ${i.assignees.join(', ')}`].filter(Boolean).join(', '),
  },
  { rule: 'An open issue is never Done: Done means closed and on prod', breaks: i => i.status === 'Done' },
  { rule: 'An issue with a Status has an assignee', breaks: i => i.status !== null && i.assignees.length === 0, detail: i => `Status ${i.status}` },
  {
    rule: 'An issue in flight is not needs-triage or needs-info',
    breaks: i => i.status !== null && i.states.some(s => s === 'needs-triage' || s === 'needs-info'),
    detail: i => `Status ${i.status}, labelled ${i.states.join(', ')}`,
  },
  { rule: 'A ready-for-agent issue has a Priority', breaks: i => i.states.includes('ready-for-agent') && i.priority === null },
  { rule: 'No issue carries a retired label', breaks: i => retiredOn(i).length > 0, detail: i => retiredOn(i).join(', ') },
]

heading('Breaches')
let breaches = 0
for (const { rule, breaks, detail } of RULES) {
  const hits = issues.filter(breaks)
  breaches += hits.length
  say()
  say(`${rule}: ${hits.length}`)
  for (const i of hits)
    say(`  ${name(i)}${detail ? `  [${detail(i)}]` : ''}`)
}
say()
say(`${breaches} breaches`)

process.stdout.write(`${out.join('\n')}\n`)
process.exit(breaches ? 1 : 0)
