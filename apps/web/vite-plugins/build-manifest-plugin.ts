import { execSync } from 'node:child_process'
import type { Plugin } from 'vite'
import packageJson from '../package.json' with { type: 'json' }

/**
 * Build manifest structure
 */
interface BuildManifest {
  buildHash: string
  buildTime: number
  version: string
}

/**
 * The commit this build was made from, so rebuilding one commit is not a new version.
 */
export function getBuildHash(env: Record<string, string | undefined> = process.env): string {
  const commit = env.VERCEL_GIT_COMMIT_SHA || env.GITHUB_SHA
  if (commit) return commit.slice(0, 12)
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim().slice(0, 12)
  } catch {
    return 'dev'
  }
}

/**
 * Vite plugin to generate build manifest for update detection
 *
 * Generates:
 * 1. build-manifest.json - Served as static file for update checks
 * 2. Inline script in index.html - Embedded in page for current version
 */
export function buildManifestPlugin(): Plugin {
  let manifest: BuildManifest

  return {
    name: 'build-manifest-plugin',

    // Generate manifest early in build process
    configResolved() {
      manifest = {
        version: packageJson.version,
        buildTime: Date.now(),
        buildHash: getBuildHash(),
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
