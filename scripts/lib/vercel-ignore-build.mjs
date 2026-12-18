import { execFileSync } from 'node:child_process'

// Every build is billed in CPU minutes, so a push whose site would come out the same is skipped,
// and any doubt builds.

// The Meta insights sync reads this folder's lock file from the deployed function at run time.
const BUILDS_ANYWAY = [/^scripts\/meta\//]

// Files the site's output never depends on. A check script holds the site's imports to this.
const NO_BUILD = [
  /^docs\//,
  /^\.claude\//,
  /^\.github\//,
  /^\.vscode\//,
  /^scripts\//,
  /^[^/]+\.md$/,
  /^orca\.yaml$/,
  /^\.worktreeinclude$/,
]

export const SKIP_PREVIEW_MARK = '[skip preview]'

/**
 * @typedef {object} Push
 * @property {string | undefined} env VERCEL_ENV.
 * @property {string | undefined} pullRequestId Empty while the branch has no pull request.
 * @property {string | undefined} previousSha Vercel leaves it empty until the branch has a successful deployment.
 * @property {string | undefined} commitMessage The pushed head commit's message.
 * @property {string[] | null} changedFiles null when git could not say what changed.
 */

/**
 * @param {string} file
 * @returns {boolean} whether a change to this file can change the site
 */
export function needsBuild(file) {
  return BUILDS_ANYWAY.some(pattern => pattern.test(file)) || !NO_BUILD.some(pattern => pattern.test(file))
}

/**
 * @param {Push} push
 * @returns {{ build: boolean, reason: string }} the verdict and why
 */
export function decide(push) {
  if (push.env !== 'production' && push.env !== 'preview') {
    return { build: true, reason: `not a Git deployment we judge (VERCEL_ENV=${push.env ?? 'unset'})` }
  }
  if (push.env === 'preview') {
    // A preview is for Oliver's review of a pull request. A branch's first push always comes before its
    // pull request, and opening one deploys nothing, so that push builds; later pushes wait for the PR.
    if (!push.pullRequestId && push.previousSha) {
      return { build: false, reason: 'no pull request yet, and this branch already has a preview' }
    }
    // The subject line only: a message that describes the mark in its body is not asking for it.
    if (push.commitMessage?.split('\n', 1)[0].includes(SKIP_PREVIEW_MARK)) {
      return { build: false, reason: `the commit's subject line says ${SKIP_PREVIEW_MARK}` }
    }
  }
  if (push.changedFiles === null) {
    return { build: true, reason: 'git could not list what changed since the last build' }
  }
  // Nothing changed means a redeploy of what is already built, which is asked for on purpose
  // (new environment variables, for one).
  if (push.changedFiles.length === 0) {
    return { build: true, reason: 'nothing changed since the last build: a redeploy' }
  }
  const building = push.changedFiles.filter(needsBuild)
  if (building.length === 0) {
    return { build: false, reason: `only files the site never uses changed (${push.changedFiles.length})` }
  }
  return { build: true, reason: `${building.length} changed file(s) the site is built from, first ${building[0]}` }
}

/**
 * @param {string[]} args
 * @returns {string} git's output
 */
function git(args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

/**
 * @param {string} sha
 * @returns {boolean} whether the clone holds this commit
 */
function has(sha) {
  try {
    git(['cat-file', '-e', `${sha}^{commit}`])
    return true
  }
  catch {
    return false
  }
}

// The values come from Vercel's environment, and a value shaped like an option would reach git as one.
const COMMIT = /^[0-9a-f]{40}$/

/**
 * Vercel clones ten commits deep, so the base may need fetching.
 * @param {string | undefined} base the last commit Vercel built for this branch, if any
 * @param {string} head
 * @returns {string[] | null} the changed files, or null when git cannot say
 */
export function changedSince(base, head) {
  if ((base && !COMMIT.test(base)) || (head !== 'HEAD' && !COMMIT.test(head))) {
    return null
  }
  try {
    let from = base
    if (!from) {
      // A branch's first build: compare with where it left main.
      git(['fetch', '--quiet', '--depth=200', 'origin', 'main'])
      from = git(['merge-base', 'FETCH_HEAD', head]).trim()
    }
    else if (!has(from)) {
      git(['fetch', '--quiet', '--depth=200', 'origin', from])
    }
    return git(['diff', '--name-only', '--no-renames', from, head]).split('\n').filter(Boolean)
  }
  catch (error) {
    // The build log is the only place this can be read.
    console.error(`git could not compare ${base || 'main'} with ${head}: ${String(error?.stderr || error).trim().split('\n')[0]}`)
    return null
  }
}
