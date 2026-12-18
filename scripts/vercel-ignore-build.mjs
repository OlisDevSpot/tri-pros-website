import process from 'node:process'
import { changedSince, decide } from './lib/vercel-ignore-build.mjs'

// Vercel's Ignored Build Step: exit 0 skips the build, any other code builds. Whatever stops this file
// before the verdict must therefore leave 1. It runs before the install, on Node alone.
process.exitCode = 1

const { env } = process
const verdict = decide({
  env: env.VERCEL_ENV,
  pullRequestId: env.VERCEL_GIT_PULL_REQUEST_ID,
  previousSha: env.VERCEL_GIT_PREVIOUS_SHA,
  commitMessage: env.VERCEL_GIT_COMMIT_MESSAGE,
  changedFiles: changedSince(env.VERCEL_GIT_PREVIOUS_SHA, env.VERCEL_GIT_COMMIT_SHA || 'HEAD'),
})
console.log(`${verdict.build ? 'Building' : 'Skipping the build'}: ${verdict.reason}.`)
process.exitCode = verdict.build ? 1 : 0
