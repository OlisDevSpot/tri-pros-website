import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, normalize, relative } from 'node:path'
import process from 'node:process'
import { test } from 'node:test'
import { changedSince, decide, needsBuild, SKIP_PREVIEW_MARK } from './lib/vercel-ignore-build.mjs'

const REPO = process.cwd()
const ENTRY = 'scripts/vercel-ignore-build.mjs'
const SHA = 'a'.repeat(40)

const pr = {
  env: 'preview',
  pullRequestId: '73',
  previousSha: SHA,
  commitMessage: 'feat: a page',
  changedFiles: ['src/app/page.tsx'],
}

const prod = {
  env: 'production',
  pullRequestId: '',
  previousSha: SHA,
  commitMessage: 'docs: x',
}

const siteSources = [
  ...readdirSync('src', { recursive: true, encoding: 'utf8' }).map(file => join('src', file)),
  'next.config.ts',
  'postcss.config.mjs',
].filter(file => /\.(?:ts|tsx|mjs|js|css)$/.test(file))

test('vercel.json runs the script as the Ignored Build Step', () => {
  assert.equal(JSON.parse(readFileSync('vercel.json', 'utf8')).ignoreCommand, `node ${ENTRY}`)
})

test('the shipping steps name the skip mark the script reads', () => {
  assert.ok(readFileSync('docs/agents/shipping.md', 'utf8').includes(SKIP_PREVIEW_MARK))
})

// The never-build list is only safe while nothing the site is built from reads those paths.
test('nothing the site is built from imports a file that never builds', () => {
  const specifier = /(?:from|import|@import|@source|source\()\s*(?:\(\s*)?['"](\.{1,2}\/[^'"]*)['"]/g
  for (const file of siteSources) {
    for (const [, path] of readFileSync(file, 'utf8').matchAll(specifier)) {
      const target = relative('.', normalize(join(dirname(file), path)))
      assert.ok(needsBuild(target) || target === '.', `${file} reads ${target}, which never builds`)
    }
  }
})

test('nothing the site is built from reads a file that never builds off the disk', () => {
  const literal = /['"`]((?:docs|scripts|\.claude|\.github)\/[^'"`]*)['"`]/g
  for (const file of siteSources) {
    for (const line of readFileSync(file, 'utf8').split('\n').filter(text => text.includes('process.cwd()'))) {
      for (const [, path] of line.matchAll(literal)) {
        assert.ok(needsBuild(path), `${file} reads ${path} from the disk, which never builds`)
      }
    }
  }
})

test('what the site is built from always builds', () => {
  for (const file of [
    'src/app/page.tsx',
    'public/company/logo/logo-light-right.png',
    'package.json',
    'pnpm-lock.yaml',
    'next.config.ts',
    'postcss.config.mjs',
    'tsconfig.json',
    'vercel.json',
    '.env.ci',
    'src/notes.md',
    'drizzle.config.ts',
    'scripts/meta/meta.lock.json',
  ]) {
    assert.equal(needsBuild(file), true, file)
  }
})

test('docs, agent files, CI and scripts never build on their own', () => {
  for (const file of [
    'docs/plans/roadmap.md',
    'CLAUDE.md',
    'GLOSSARY.md',
    '.claude/skills/ship-lane/SKILL.md',
    '.claude/settings.json',
    '.github/workflows/pr-checks.yml',
    '.vscode/settings.json',
    'scripts/verify-is-long-sow.ts',
    'scripts/lib/vercel-ignore-build.mjs',
    'orca.yaml',
    '.worktreeinclude',
  ]) {
    assert.equal(needsBuild(file), false, file)
  }
})

test('a docs-only push to main does not rebuild the live site', () => {
  assert.equal(decide({ ...prod, changedFiles: ['docs/a.md', 'CLAUDE.md'] }).build, false)
})

test('production builds when any built file changed, whatever else did', () => {
  assert.equal(decide({ ...prod, changedFiles: ['docs/a.md', 'src/app/page.tsx'] }).build, true)
})

test('the skip mark and a missing pull request never stop production', () => {
  assert.equal(decide({ ...prod, commitMessage: `x ${SKIP_PREVIEW_MARK}`, changedFiles: ['src/a.ts'] }).build, true)
})

// A lane's first push always comes before its pull request, and opening one deploys nothing.
test('a branch\'s first push builds its preview before any pull request, for site changes only', () => {
  for (const previousSha of ['', undefined]) {
    assert.equal(decide({ ...pr, pullRequestId: '', previousSha }).build, true)
    assert.equal(decide({ ...pr, pullRequestId: undefined, previousSha }).build, true)
    assert.equal(decide({ ...pr, pullRequestId: '', previousSha, changedFiles: ['docs/a.md', 'scripts/b.ts'] }).build, false)
  }
})

test('a later push with no pull request yet gets no preview', () => {
  assert.equal(decide({ ...pr, pullRequestId: '' }).build, false)
  assert.equal(decide({ ...pr, pullRequestId: undefined }).build, false)
})

test('the skip mark stops a preview from the subject line only', () => {
  assert.equal(decide({ ...pr, commitMessage: `wip ${SKIP_PREVIEW_MARK}` }).build, false)
  assert.equal(decide({ ...pr, commitMessage: `wip ${SKIP_PREVIEW_MARK}\n\nbody` }).build, false)
  assert.equal(decide({ ...pr, commitMessage: `feat: a page\n\nthe body explains ${SKIP_PREVIEW_MARK}` }).build, true)
})

test('a pull request preview builds for site changes and skips docs-only pushes', () => {
  assert.equal(decide(pr).build, true)
  assert.equal(decide({ ...pr, changedFiles: ['docs/plans/x.md', 'scripts/a.ts'] }).build, false)
})

test('when git cannot say what changed, it builds', () => {
  assert.equal(decide({ ...pr, changedFiles: null }).build, true)
  assert.equal(decide({ ...prod, changedFiles: null }).build, true)
})

test('a redeploy of the same commit builds', () => {
  assert.equal(decide({ ...prod, changedFiles: [] }).build, true)
})

test('an environment it does not know builds', () => {
  assert.equal(decide({ ...pr, env: undefined }).build, true)
  assert.equal(decide({ ...pr, env: 'development' }).build, true)
})

function repo(): { dir: string, commit: (file: string) => string } {
  const dir = mkdtempSync(join(tmpdir(), 'ignore-build-'))
  const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
  git('init', '--quiet', '-b', 'main')
  git('config', 'user.email', 'test@example.com')
  git('config', 'user.name', 'test')
  const commit = (file: string) => {
    mkdirSync(join(dir, dirname(file)), { recursive: true })
    writeFileSync(join(dir, file), String(Math.random()))
    git('add', '-A')
    git('commit', '--quiet', '-m', file)
    return git('rev-parse', 'HEAD')
  }
  return { dir, commit }
}

function inside<T>(dir: string, run: () => T): T {
  process.chdir(dir)
  try {
    return run()
  }
  finally {
    process.chdir(REPO)
  }
}

test('lists the files changed since the last build', () => {
  const { dir, commit } = repo()
  try {
    const base = commit('src/a.ts')
    commit('docs/b.md')
    const head = commit('CLAUDE.md')
    assert.deepEqual(inside(dir, () => changedSince(base, head))?.sort(), ['CLAUDE.md', 'docs/b.md'])
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a last build git cannot reach gives null, so the push builds', () => {
  const { dir, commit } = repo()
  try {
    const head = commit('docs/a.md')
    assert.equal(inside(dir, () => changedSince('0123456789abcdef0123456789abcdef01234567', head)), null)
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a first build with no main to compare with gives null, so the push builds', () => {
  const { dir, commit } = repo()
  try {
    const head = commit('docs/a.md')
    assert.equal(inside(dir, () => changedSince(undefined, head)), null)
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('an option-shaped commit is refused, so the push builds', () => {
  assert.equal(changedSince('--output=/tmp/x', 'HEAD'), null)
  assert.equal(changedSince(undefined, '--help'), null)
})

// Plain node, as on Vercel, where the step runs before anything is installed.
function runEntry(entry: string, cwd: string, env: Record<string, string>): number | null {
  return spawnSync('node', [entry], {
    cwd,
    env: { ...process.env, VERCEL_GIT_PULL_REQUEST_ID: '', VERCEL_GIT_COMMIT_MESSAGE: '', ...env },
  }).status
}

test('the command exits 0 to skip and 1 to build', () => {
  const { dir, commit } = repo()
  try {
    const base = commit('src/a.ts')
    const docs = commit('docs/b.md')
    const entry = join(REPO, ENTRY)
    assert.equal(runEntry(entry, dir, { VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: base, VERCEL_GIT_COMMIT_SHA: docs }), 0)
    const code = commit('src/c.ts')
    assert.equal(runEntry(entry, dir, { VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: base, VERCEL_GIT_COMMIT_SHA: code }), 1)
    assert.equal(runEntry(entry, dir, { VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: 'not-a-sha', VERCEL_GIT_COMMIT_SHA: code }), 1)
    assert.equal(runEntry(entry, dir, { VERCEL_ENV: 'preview', VERCEL_GIT_PREVIOUS_SHA: base, VERCEL_GIT_COMMIT_SHA: code }), 0)
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('run through a symlinked folder, the command still decides', () => {
  const { dir, commit } = repo()
  const linked = mkdtempSync(join(tmpdir(), 'ignore-build-link-'))
  try {
    const base = commit('src/a.ts')
    const docs = commit('docs/b.md')
    symlinkSync(join(REPO, 'scripts'), join(linked, 'scripts'))
    assert.equal(runEntry(join(linked, ENTRY), dir, { VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: base, VERCEL_GIT_COMMIT_SHA: docs }), 0)
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
    rmSync(linked, { recursive: true, force: true })
  }
})

test('a command that cannot load its rule builds', () => {
  const { dir, commit } = repo()
  try {
    const base = commit('src/a.ts')
    const docs = commit('docs/b.md')
    mkdirSync(join(dir, 'scripts'))
    copyFileSync(join(REPO, ENTRY), join(dir, ENTRY))
    assert.equal(runEntry(join(dir, ENTRY), dir, { VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: base, VERCEL_GIT_COMMIT_SHA: docs }), 1)
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
