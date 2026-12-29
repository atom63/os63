import { AppLogo } from '@atom63/brand'
import { Button, DestinationLink } from '@atom63/ui-react'
import type { ReactNode } from 'react'
import { useOs63 } from '../../provider'
import { WindowChrome } from '../../windowing/components/window/window-chrome'

interface BuildInfo {
  buildHash?: unknown
  version?: unknown
}

function readBuildInfo(): BuildInfo {
  try {
    return JSON.parse(document.getElementById('build-manifest')?.textContent ?? '{}') as BuildInfo
  } catch {
    return {}
  }
}

function Fact({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="gap-item grid grid-cols-2">
      <dt className="text-end">{label}</dt>
      <dd className="text-muted-foreground min-w-0 truncate text-start">{children}</dd>
    </div>
  )
}

interface AboutSystemAppProps {
  /** Opens the page with the rest. */
  onMoreInfo?: () => void
}

/** The small window under "About This System": what this is, which version, and what it is made with. */
export function AboutSystemApp({ onMoreInfo }: AboutSystemAppProps) {
  const isMac = useOs63().themeBehavior.launcher.variant === 'dock'
  const { buildHash, version } = readBuildInfo()

  return (
    <main className="gap-section p-inset flex h-full flex-col items-center justify-center text-center">
      <WindowChrome isTitleHidden={isMac} title="About This System" />
      <AppLogo height={96} variant="symbol" />
      <div>
        <h1 className="text-2xl font-bold">OS63</h1>
        <p className="text-muted-foreground text-xs">A desktop in the browser</p>
      </div>
      <dl className="w-full text-xs">
        <Fact label="Version">{typeof version === 'string' ? version : 'Development'}</Fact>
        {typeof buildHash === 'string' && <Fact label="Build">{buildHash.slice(0, 7)}</Fact>}
        <Fact label="Made with">
          <DestinationLink href="https://system.atom63.io" kind="external" variant="inline">
            Atom63
          </DestinationLink>
        </Fact>
      </dl>
      {onMoreInfo && (
        <Button onClick={onMoreInfo} size="sm" variant="secondary">
          More Info…
        </Button>
      )}
      <p className="text-muted-foreground text-xs">© {new Date().getFullYear()} ATOM63</p>
    </main>
  )
}
