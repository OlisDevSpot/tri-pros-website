#!/usr/bin/env node
// No dependencies: the commit gate runs this from a checkout that may have no node_modules.
//
//   node scripts/check-flow-drift.mjs            offline: skills, repo paths, pnpm commands, links
//   node scripts/check-flow-drift.mjs --online   also labels, issue fields, Status values, issue numbers (gh)
//   node scripts/check-flow-drift.mjs --summary  counts by kind only
//   node scripts/check-flow-drift.mjs <file>...  only findings in these files

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import process from 'node:process'

const GH_REPO = 'OlisDevSpot/tri-pros-website'
const PROJECT_NUMBER = 3

// A name the docs need before it is built. Missing passes. The entry fails once
// the name exists, and when no doc names it any more, so the list cannot go stale
// and a missing thing cannot be hidden by deleting its mention.
const PLANNED = [
  { kind: 'skill', name: '/ship-lane', issue: 374 },
  { kind: 'skill', name: '/finish-merge', issue: 374 },
  { kind: 'skill', name: '/add-lane', issue: 378 },
  { kind: 'skill', name: '/sync-lane', issue: 321 },
  { kind: 'label', name: 'wayfinder:map', issue: 377 },
]

// A name the docs mention only to say it is gone. Missing passes. One that
// still exists is reported; with `issue` it is a notice (that issue removes it)
// and does not fail the run.
const RETIRED = [
  { kind: 'skill', name: '/pre-ship' },
  { kind: 'command', name: 'pnpm dispatch' },
  { kind: 'command', name: 'pnpm hotfix', issue: 378 },
  { kind: 'path', name: 'scripts/dispatch.sh' },
  { kind: 'path', name: 'scripts/hotfix.sh', issue: 378 },
  { kind: 'path', name: 'docs/workflow.md' },
  { kind: 'label', name: 'epic', issue: 377 },
  { kind: 'label', name: 'P0' },
  { kind: 'label', name: 'P1' },
  { kind: 'label', name: 'P2' },
  { kind: 'label', name: 'P3' },
  { kind: 'label', name: 'claude' },
  { kind: 'field', name: 'Effort', issue: 377 },
  { kind: 'field', name: 'Start date', issue: 377 },
  { kind: 'field', name: 'Target date', issue: 377 },
]

// Slash commands the CLI ships with; they have no file to find.
const BUILT_IN = new Set(`agents clear code-review compact config context cost doctor fast help hooks init
  loop mcp memory model permissions plugin resume review rewind schedule security-review ship simplify
  status steward ultrareview workflows`.split(/\s+/))

const PNPM_OWN = new Set(`add approve-builds audit create dlx exec i install link list ls outdated remove run store tsx up update why`.split(/\s+/))
// One-segment paths that are routes or folders, not slash commands.
const NOT_SKILLS = new Set(['/tmp', '/dashboard', '/api'])
const PATH_ROOTS = ['scripts/', 'docs/', '.claude/', 'src/', '.github/', 'memory/']
const LABEL_FAMILIES = /^(?:area|wayfinder|type|feature):[a-z0-9-]+$/
const LABEL_STATES = /^(?:needs-[a-z-]+|ready-for-(?:agent|human)|wontfix)$/

const args = process.argv.slice(2)
const online = args.includes('--online')
const summary = args.includes('--summary')
const only = args.filter(a => !a.startsWith('--')).map(a => resolve(a))

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim()
const root = git('rev-parse', '--show-toplevel')
// Memory is keyed by the main checkout's path, whichever worktree runs this.
const mainCheckout = dirname(git('rev-parse', '--path-format=absolute', '--git-common-dir'))
const memoryDir = join(homedir(), '.claude', 'projects', mainCheckout.replaceAll('/', '-'), 'memory')
const home = join(homedir(), '.claude')

const ls = dir => (existsSync(dir) ? readdirSync(dir) : [])
const isDir = p => existsSync(p) && statSync(p).isDirectory()
const stem = f => f.replace(/\.md$/, '')

function findSkillDirs(dir, depth = 0) {
  if (depth > 4 || !isDir(dir))
    return []
  const out = []
  for (const name of ls(dir)) {
    const p = join(dir, name)
    if (!isDir(p))
      continue
    if (existsSync(join(p, 'SKILL.md')))
      out.push(name)
    else out.push(...findSkillDirs(p, depth + 1))
  }
  return out
}

// name -> where it comes from. Plugin skills answer to both `/name` and `plugin:name`.
const skills = new Map()
// Every installed plugin, enabled or not: a name from a disabled one resolves to nothing.
const installedPlugins = new Set(ls(join(home, 'plugins', 'cache')).flatMap(market => ls(join(home, 'plugins', 'cache', market))))
const addSkill = (name, from) => skills.has(name) || skills.set(name, from)
for (const base of [join(root, '.claude'), home]) {
  for (const name of ls(join(base, 'skills'))) addSkill(stem(name), relative(homedir(), join(base, 'skills')))
  for (const name of ls(join(base, 'commands'))) addSkill(stem(name), relative(homedir(), join(base, 'commands')))
}
try {
  const enabled = JSON.parse(readFileSync(join(home, 'settings.json'), 'utf8')).enabledPlugins ?? {}
  for (const [id, on] of Object.entries(enabled)) {
    if (!on)
      continue
    const [plugin, market] = id.split('@')
    const versions = join(home, 'plugins', 'cache', market, plugin)
    for (const version of ls(versions)) {
      for (const name of findSkillDirs(join(versions, version, 'skills'))) {
        addSkill(name, plugin)
        addSkill(`${plugin}:${name}`, plugin)
      }
      for (const name of ls(join(versions, version, 'commands'))) {
        addSkill(stem(name), plugin)
        addSkill(`${plugin}:${stem(name)}`, plugin)
      }
    }
  }
}
catch {}

const pkgScripts = new Set(Object.keys(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts ?? {}))

// A sub-project with its own package.json (the video studio) names its files from its own root.
const subProjects = ls(root).filter(d => !d.startsWith('.') && d !== 'node_modules' && existsSync(join(root, d, 'package.json')))

const exists = {
  skill: name => BUILT_IN.has(name.slice(1)) || skills.has(name.replace(/^\//, '')),
  command: name => pkgScripts.has(name.replace(/^pnpm /, '')),
  // A skill also names files inside its own folder.
  path: (name, from) => [root, from, ...subProjects.map(d => join(root, d))].some(base => base && existsSync(join(base, name))),
}

let gh = null
if (online) {
  const api = (...a) => execFileSync('gh', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const [owner, repo] = GH_REPO.split('/')
  const fields = JSON.parse(api('api', 'graphql', '-f', `query={repository(owner:"${owner}",name:"${repo}"){issueFields(first:50){nodes{... on IssueFieldSingleSelect{name} ... on IssueFieldNumber{name} ... on IssueFieldDate{name} ... on IssueFieldText{name}}}}}`))
  const status = JSON.parse(api('project', 'field-list', String(PROJECT_NUMBER), '--owner', owner, '--format', 'json'))
  gh = {
    labels: new Set(api('label', 'list', '-R', GH_REPO, '--limit', '300', '--json', 'name', '-q', '.[].name').split('\n')),
    fields: new Set(fields.data.repository.issueFields.nodes.map(n => n.name).filter(Boolean)),
    statuses: new Set(status.fields.find(f => f.name === 'Status')?.options.map(o => o.name) ?? []),
    numbers: new Set(api('api', '--paginate', `repos/${GH_REPO}/issues?state=all&per_page=100`, '-q', '.[].number').split('\n').map(Number)),
  }
  exists.label = name => gh.labels.has(name)
  exists.field = name => gh.fields.has(name)
}

const files = [
  'CLAUDE.md',
  'GLOSSARY.md',
  '.github/pull_request_template.md',
  'docs/plans/2026-11-29-dev-cycle-epic.md',
  ...ls(join(root, 'docs/agents')).filter(f => f.endsWith('.md')).map(f => `docs/agents/${f}`),
  ...ls(join(root, 'docs/adr')).filter(f => f.startsWith('0007')).map(f => `docs/adr/${f}`),
  ...ls(join(root, '.claude/skills')).map(d => `.claude/skills/${d}/SKILL.md`),
].map(f => join(root, f)).filter(existsSync)
const memoryIndex = join(memoryDir, 'MEMORY.md')
if (existsSync(memoryIndex))
  files.push(memoryIndex)

const findings = []
const notices = []
const seenPlanned = new Set()

function judge(file, line, kind, name, from) {
  const key = e => e.kind === kind && e.name === name
  const planned = PLANNED.find(key)
  const retired = RETIRED.find(key)
  const there = exists[kind]?.(name, from)
  const at = { file, line, kind, name }
  if (planned) {
    seenPlanned.add(planned)
    if (there)
      findings.push({ ...at, why: `now exists: remove it from the planned list (issue #${planned.issue})` })
    return
  }
  if (retired) {
    if (!there)
      return
    const entry = { ...at, why: retired.issue ? `named as retired, still exists until issue #${retired.issue}` : 'named as retired, still exists' }
    ;(retired.issue ? notices : findings).push(entry)
    return
  }
  if (!there)
    findings.push({ ...at, why: 'does not exist' })
}

// A placeholder (`<N>`, `*`, `{type}`, `$var`, `…`) names a shape, not a thing.
const isShape = s => /[<>*{}$…|]|\.\.\./.test(s)
const trimPath = s => s.replace(/#.*$/, '').replace(/[.,;:)]+$/, '').replace(/(:\d+(-\d+)?)+$/, '')

function scan(file) {
  const rel = file.startsWith(root) ? relative(root, file) : file.replace(homedir(), '~')
  const dir = dirname(file)
  const inMemory = file === memoryIndex
  let fenced = false
  readFileSync(file, 'utf8').split('\n').forEach((raw, i) => {
    const n = i + 1
    if (/^\s*```/.test(raw)) {
      fenced = !fenced
      return
    }
    // Struck-through text is an overridden ruling kept for the record.
    const text = raw.replace(/~~.*?~~/g, '')
    const spans = fenced ? [text] : [...text.matchAll(/`([^`]+)`/g)].map(m => m[1])

    for (const span of spans) {
      const skill = !fenced && span.match(/^(\/[a-z][a-z0-9-]*(?::[a-z0-9-]+)?)(?=$|\s)/)
      if (skill && !NOT_SKILLS.has(skill[1]))
        judge(rel, n, 'skill', skill[1])
      const plugin = span.match(/^([a-z][a-z0-9-]*):([a-z][a-z0-9-]*)$/)
      if (plugin && installedPlugins.has(plugin[1]))
        judge(rel, n, 'skill', `/${span}`)

      for (const m of span.matchAll(/\bpnpm\s+((?:(?:run|--[a-z-]+)\s+)*)([a-z][a-z0-9:-]*)/g)) {
        if (PNPM_OWN.has(m[2]) && !m[1].includes('run'))
          continue
        if (!isShape(m[2]))
          judge(rel, n, 'command', `pnpm ${m[2]}`)
      }

      for (const token of span.split(/\s+/)) {
        if (!PATH_ROOTS.some(p => token.startsWith(p)) || isShape(token))
          continue
        judge(rel, n, 'path', trimPath(token), dir)
      }

      if (!gh || fenced || isShape(span))
        continue
      if (LABEL_FAMILIES.test(span) || LABEL_STATES.test(span) || (/\blabels?\b/i.test(text) && RETIRED.some(e => e.kind === 'label' && e.name === span)))
        judge(rel, n, 'label', span)
      // Read as a field only where the sentence calls it one: "the `Priority` field", "field `Effort`".
      const calledField = text.includes(`\`${span}\` field`) || text.includes(`field \`${span}\``) || text.includes(`fields \`${span}\``)
      if (/^[A-Z][a-z]+(?: [A-Za-z][a-z]+)?$/.test(span) && calledField)
        judge(rel, n, 'field', span)
      if (/\bStatus\b/.test(text) && /^(?:In [A-Z][a-z]+|Done|Ready|Backlog|Todo)$/.test(span) && !gh.statuses.has(span))
        findings.push({ file: rel, line: n, kind: 'status', name: span, why: 'not a Project 3 Status value' })
    }
    if (fenced)
      return

    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1].replace(/#.*$/, '')
      if (!target || /^[a-z]+:/.test(target) || isShape(target))
        continue
      const abs = target.startsWith('/') ? join(root, target) : resolve(dir, target)
      if (!existsSync(abs))
        findings.push({ file: rel, line: n, kind: inMemory ? 'memory' : 'link', name: target, why: 'does not exist' })
    }

    if (gh) {
      for (const m of text.matchAll(/(?<![\w/&])#(\d{1,4})\b/g)) {
        if (!gh.numbers.has(Number(m[1])))
          findings.push({ file: rel, line: n, kind: 'issue', name: `#${m[1]}`, why: 'no such issue or PR' })
      }
    }
  })
}

files.forEach(scan)

for (const entry of PLANNED) {
  if (!exists[entry.kind] || seenPlanned.has(entry))
    continue
  const why = exists[entry.kind](entry.name)
    ? `now exists: remove it from the planned list (issue #${entry.issue})`
    : 'on the planned list but named in no doc: restore the mention or remove the entry'
  findings.push({ file: 'scripts/check-flow-drift.mjs', line: 0, kind: entry.kind, name: entry.name, why })
}

const wanted = f => !only.length || only.includes(resolve(root, f.file.replace(/^~/, homedir())))
const shown = findings.filter(wanted)
const shownNotices = notices.filter(wanted)
function count(list) {
  return Object.entries(list.reduce((acc, f) => ({ ...acc, [f.kind]: (acc[f.kind] ?? 0) + 1 }), {}))
    .map(([kind, total]) => `${total} ${kind}`)
    .join(', ') || 'none'
}

if (!summary) {
  for (const f of shown) console.log(`${f.file}:${f.line}  ${f.kind}  ${f.name}  ${f.why}`)
  for (const f of shownNotices) console.log(`notice  ${f.file}:${f.line}  ${f.kind}  ${f.name}  ${f.why}`)
}
console.log(`flow drift (${online ? 'online' : 'offline'}, ${files.length} files): ${shown.length} findings (${count(shown)}); ${shownNotices.length} notices`)
process.exit(shown.length ? 1 : 0)
