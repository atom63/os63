#!/usr/bin/env node
// Vercel `ignoreCommand` for the app deployed from this repository.
//
//   node ../../scripts/vercel-ignore.mjs
//
// Vercel runs it from the app's root directory before installing anything, so
// it uses Node built-ins only. Its exit code is inverted: 1 builds, 0 skips.
//
// - A push to main builds only when the commit changes the app, a workspace package,
//   shared config, or the root install/build files.
// - Any other branch never builds: Vercel deploys production only. Preview
//   deployments are also off in each Vercel project's settings.
import { spawnSync } from 'node:child_process'

const ref = process.env.VERCEL_GIT_COMMIT_REF ?? ''

if (ref !== 'main') {
  process.exit(0)
}

const paths = [
  '.',
  '../../packages',
  '../../config',
  '../../package.json',
  '../../pnpm-lock.yaml',
  '../../pnpm-workspace.yaml',
  '../../turbo.json',
]

const diff = spawnSync('git', ['diff', '--quiet', 'HEAD^', 'HEAD', '--', ...paths], {
  stdio: 'inherit',
})

// git diff --quiet exits 1 when something changed (build), 0 when nothing did
// (skip). Anything else, such as a missing parent in a shallow clone, builds.
if (diff.error || (diff.status !== 0 && diff.status !== 1)) {
  console.error(diff.error?.message ?? `git diff exited with ${diff.status}; building to be safe`)
  process.exit(1)
}
process.exit(diff.status)
