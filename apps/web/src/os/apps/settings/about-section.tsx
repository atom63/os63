import { DestinationLink, Separator } from '@atom63/ui-react'
import { SettingsItem } from './settings-item'

export function AboutSection() {
  const currentYear = new Date().getFullYear()

  // Get build manifest for version info
  const getBuildInfo = () => {
    try {
      const manifestEl = document.getElementById('build-manifest')
      if (!manifestEl?.textContent) {
        return {}
      }
      const manifest = JSON.parse(manifestEl.textContent)
      return {
        version: manifest.version,
        buildHash: manifest.buildHash,
      }
    } catch {
      return {}
    }
  }

  const buildInfo = getBuildInfo()
  const versionDisplay =
    buildInfo.version && buildInfo.buildHash
      ? `v${buildInfo.version} (${buildInfo.buildHash.slice(0, 7)})`
      : buildInfo.version
        ? `v${buildInfo.version}`
        : 'v5.0.0' // Fallback

  return (
    <div className="space-y-5">
      <SettingsItem title="Version">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-sm">OS63</span>
          <span className="text-foreground text-sm font-semibold">{versionDisplay}</span>
        </div>
      </SettingsItem>

      <SettingsItem title="Credits">
        <div className="space-y-4">
          <p className="text-muted-foreground text-sm">
            Designed and developed by <span className="text-foreground font-semibold">ATOM63</span>
          </p>
          <Separator />
          <p className="text-muted-foreground text-sm">
            Inspired by{' '}
            <DestinationLink href="https://ryo.lu/" kind="external" variant="inline">
              Ryo Lu
            </DestinationLink>
          </p>
          <Separator />
          <p className="text-muted-foreground text-sm">
            © {currentYear} ATOM63. All rights reserved.
          </p>
        </div>
      </SettingsItem>
    </div>
  )
}
