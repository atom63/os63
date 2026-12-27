import { AppLogo } from '@atom63/brand'
import { ScrollArea } from '@atom63/ui-react'
import { cn } from '../../core/cn'

type BuildInfo = {
  buildHash?: string
  version?: string
}

function readBuildInfo(): BuildInfo {
  const manifestEl = globalThis.document?.getElementById('build-manifest')

  if (!manifestEl?.textContent) {
    return {}
  }

  try {
    const manifest = JSON.parse(manifestEl.textContent) as Partial<BuildInfo>

    return {
      buildHash: typeof manifest.buildHash === 'string' ? manifest.buildHash : undefined,
      version: typeof manifest.version === 'string' ? manifest.version : undefined,
    }
  } catch {
    return {}
  }
}

function getVersionDisplay(): string {
  const buildInfo = readBuildInfo()

  if (!buildInfo.version) {
    return 'Version 1.0.0'
  }

  if (!buildInfo.buildHash) {
    return `Version ${buildInfo.version}`
  }

  return `Version ${buildInfo.version} (${buildInfo.buildHash.slice(0, 7)})`
}

type SystemMetricProps = {
  label: string
  value: string
}

function SystemMetric({ label, value }: SystemMetricProps) {
  return (
    <div className="border-border/60 grid grid-cols-[7.5rem_1fr] items-baseline gap-4 border-t px-5 py-3 first:border-t-0">
      <dt className="text-muted-foreground truncate">{label}</dt>
      <dd className="text-foreground min-w-0 truncate font-medium">{value}</dd>
    </div>
  )
}

type AboutSystemAppProps = {
  className?: string
  productName?: string
  tagline?: string
}

export function AboutSystemApp({
  className,
  productName = 'OS63',
  tagline = 'A web-based desktop experience',
}: AboutSystemAppProps) {
  const versionDisplay = getVersionDisplay()

  return (
    <main className={cn('flex h-full flex-col overflow-hidden', className)}>
      <section className="grid flex-1 grid-cols-[9rem_1fr] overflow-hidden max-sm:grid-cols-1">
        <div className="border-border/60 bg-muted/20 flex flex-col items-center justify-center gap-3 border-e px-6 max-sm:border-e-0 max-sm:border-b max-sm:py-8">
          <AppLogo className="text-foreground" height={72} variant="symbol" />
          <div className="text-center">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">{productName}</h1>
            <p className="text-muted-foreground mt-1 font-mono text-xs">{versionDisplay}</p>
          </div>
        </div>

        <div className="flex min-h-0 flex-col">
          <div className="border-border/60 border-b px-5 py-5">
            <p className="text-muted-foreground text-sm">{tagline}</p>
            <p className="text-foreground mt-2 max-w-sm text-sm leading-relaxed">
              Built as a windowed interface for focused browsing, system-level controls, and
              desktop-native interaction patterns.
            </p>
          </div>

          <ScrollArea className="h-0 flex-1">
            <dl className="text-sm">
              <SystemMetric label="System" value={productName} />
              <SystemMetric label="Interface" value="Desktop window manager" />
              <SystemMetric label="Brand" value="ATOM63" />
              <SystemMetric label="Runtime" value="Vite + React" />
            </dl>
          </ScrollArea>

          <div className="border-border/60 bg-muted/20 text-muted-foreground border-t px-5 py-3 text-xs">
            Built with ATOM63
          </div>
        </div>
      </section>
    </main>
  )
}
