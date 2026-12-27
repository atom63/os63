import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

/**
 * Build manifest structure
 */
interface BuildManifest {
  buildHash: string
  buildTime: number
  version: string
}

/**
 * Get git commit hash
 */
function getGitHash(): string {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim()
  } catch {
    return 'dev'
  }
}

/**
 * Get package version from package.json
 */
function getPackageVersion(): string {
  try {
    const packageJson = require('../package.json')
    return packageJson.version === '0.0.0' ? getGitHash() : packageJson.version
  } catch {
    return getGitHash()
  }
}

/**
 * Vite plugin to generate build manifest for update detection
 *
 * Generates:
 * 1. build-manifest.json - Served as static file for update checks
 * 2. Inline script in index.html - Embedded in page for current version
 *
 * The buildHash is generated from timestamp + random value to ensure uniqueness
 * Version uses git commit hash if package.json version is 0.0.0
 */
export function buildManifestPlugin(): Plugin {
  let manifest: BuildManifest

  return {
    name: 'build-manifest-plugin',

    // Generate manifest early in build process
    configResolved() {
      const buildTime = Date.now()
      const buildHash = createHash('sha256')
        .update(`${buildTime}-${Math.random()}`)
        .digest('hex')
        .substring(0, 12)

      manifest = {
        version: getPackageVersion(),
        buildTime,
        buildHash,
      }
    },

    // Inject manifest into index.html
    transformIndexHtml(html) {
      // Inject inline script with manifest data
      const manifestScript = `
    <script id="build-manifest" type="application/json">
${JSON.stringify(manifest, null, 2)}
    </script>`

      // Insert before closing </head> tag
      return html.replace('</head>', `${manifestScript}\n  </head>`)
    },

    // Generate static manifest.json file
    generateBundle() {
      // Create manifest.json as separate chunk
      this.emitFile({
        type: 'asset',
        fileName: 'build-manifest.json',
        source: JSON.stringify(manifest, null, 2),
      })
    },
  }
}
