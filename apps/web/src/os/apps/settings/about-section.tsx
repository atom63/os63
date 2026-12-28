import { AppLogo } from '@atom63/brand'
import { DestinationLink } from '@atom63/ui-react'
import { SettingsGroup, SettingsRow } from './settings-group'

function getVersion(): string {
  try {
    const manifest = JSON.parse(
      document.getElementById('build-manifest')?.textContent ?? '{}'
    ) as Record<string, unknown>
    const { buildHash, version } = manifest
    if (typeof version !== 'string') return 'Development'
    return typeof buildHash === 'string' ? `${version} (${buildHash.slice(0, 7)})` : version
  } catch {
    return 'Development'
  }
}

const Link = ({ children, href }: { children: string; href: string }) => (
  <DestinationLink href={href} kind="external" variant="inline">
    {children}
  </DestinationLink>
)

export function AboutSection() {
  return (
    <>
      <div className="gap-item flex flex-col items-center py-4">
        <AppLogo height={72} variant="symbol" />
        <h3 className="text-foreground text-2xl font-semibold">OS63</h3>
      </div>
      <SettingsGroup>
        <SettingsRow label="Version">{getVersion()}</SettingsRow>
        <SettingsRow label="Made with">
          <Link href="https://system.atom63.io">Atom63 design system</Link>
        </SettingsRow>
        <SettingsRow label="Source code">
          <Link href="https://github.com/atom63/os63">atom63/os63</Link>
        </SettingsRow>
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow label="Designed and developed by">ATOM63</SettingsRow>
        <SettingsRow label="Inspired by">
          <Link href="https://ryo.lu/">Ryo Lu</Link>
        </SettingsRow>
      </SettingsGroup>
      <p className="text-muted-foreground px-3 text-center text-xs">
        © {new Date().getFullYear()} ATOM63. All rights reserved.
      </p>
    </>
  )
}
