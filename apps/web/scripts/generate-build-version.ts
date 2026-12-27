import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const pkgPath = resolve(import.meta.dirname, '../package.json')
const outPath = resolve(import.meta.dirname, '../public/version.json')

const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'))

const commitSha =
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.GITHUB_SHA ||
  execSync('git rev-parse HEAD', { encoding: 'utf-8' }).trim()

const buildNumber = commitSha.slice(0, 7)

const versionInfo = {
  version: pkg.version || '0.1.0',
  buildNumber,
  commitSha,
  buildTime: new Date().toISOString(),
  desktopVersion: pkg.desktopVersion || null,
}

writeFileSync(outPath, JSON.stringify(versionInfo, null, 2) + '\n')

console.log(`[generate-build-version] Wrote version.json: v${versionInfo.version} (${buildNumber})`)
