import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// A lockfile is only reproducible if every entry resolves to the public npm
// registry. Machines behind a corporate mirror (an Azure Artifacts feed, a
// Nexus/Artifactory proxy) resolve through that mirror instead, and pnpm writes
// the mirror's URL into `pnpm-lock.yaml`. Worse, such mirrors often publish only
// a legacy SHA-1 `shasum` and drop npm's `integrity`, so regenerating the
// lockfile silently DOWNGRADES every hash from sha512 to sha1.
//
// CI rejects that lockfile at install time, but only after a push. This check is
// the same gate a second earlier: it runs pre-push and in CI, costs milliseconds,
// and points at the machine-level cause rather than 1900 lines of symptoms.
//
// Installing THROUGH a mirror is fine — pnpm verifies each download against the
// sha512 already in the lockfile. Only WRITING the lockfile is unsafe.

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lockfilePath = path.join(workspaceRoot, 'pnpm-lock.yaml')
const allowedTarballHost = 'registry.npmjs.org'

const lockfile = await readFile(lockfilePath, 'utf8')
const lines = lockfile.split('\n')

const foreignTarballs = []
const weakIntegrities = []

for (const [index, line] of lines.entries()) {
  const lineNumber = index + 1

  const tarball = /\btarball:\s*(\S+?)\s*[},]/.exec(line)
  if (tarball) {
    let host
    try {
      host = new URL(tarball[1]).host
    } catch {
      host = tarball[1]
    }
    if (host !== allowedTarballHost) foreignTarballs.push({ host, lineNumber })
  }

  if (/\bintegrity:\s*sha1-/.test(line)) weakIntegrities.push(lineNumber)
}

if (foreignTarballs.length === 0 && weakIntegrities.length === 0) {
  console.log('Lockfile registry check passed: all entries resolve to the public npm registry.')
  process.exit(0)
}

console.error('\nLockfile registry check failed')
console.error('------------------------------')

if (foreignTarballs.length > 0) {
  const hosts = [...new Set(foreignTarballs.map(entry => entry.host))].sort()
  console.error(
    `- ${foreignTarballs.length} entr${foreignTarballs.length === 1 ? 'y' : 'ies'} resolve to a non-public registry.`
  )
  for (const host of hosts) console.error(`    ${host}`)
  console.error(`    first at pnpm-lock.yaml:${foreignTarballs[0].lineNumber}`)
}

if (weakIntegrities.length > 0) {
  console.error(
    `- ${weakIntegrities.length} entr${weakIntegrities.length === 1 ? 'y' : 'ies'} use a SHA-1 integrity hash instead of npm's SHA-512.`
  )
  console.error(`    first at pnpm-lock.yaml:${weakIntegrities[0]}`)
}

console.error(
  '\nThis lockfile was regenerated on a machine that installs through a registry\n' +
    'mirror. The npm-published hashes are not recoverable from that network, so the\n' +
    'file cannot be repaired by rewriting URLs.\n\n' +
    'Restore it and regenerate where registry.npmjs.org is reachable directly:\n' +
    '    git checkout origin/main -- pnpm-lock.yaml\n'
)
process.exit(1)
