import { Card, Kbd, KbdGroup, Label, Switch } from '@atom63/ui-react'
import { AppearanceSection } from '@atom63/ui-react/theme'
import { useCallback, useId, type ReactNode } from 'react'

import { Legend, type LegendName } from './legend'
import { DEBUG_TOOLS, setDebugTool, useDebugTool, type DebugTool } from './use-debug-tool'
import { breakpointAt, useViewportWidth, ViewportMeter } from './viewport-meter'

/** The page, and the dialog or window that holds it: the tools are for what is around them. */
export const DEBUG_PANEL_SELECTOR =
  '[data-a63-debug-settings], [role="dialog"]:has([data-a63-debug-settings])'

export type DebugSettingsProps = {
  /** Whether the element outlines are on. The app owns this state. */
  outlines: boolean
  onOutlinesChange: (on: boolean) => void
}

type DebugSwitchProps = {
  checked: boolean
  /** What the tool draws, in one line. A tool with a colour legend shows that instead. */
  description?: string
  label: string
  legend?: LegendName
  onCheckedChange: (on: boolean) => void
  shortcutKey?: string
}

const ROW = 'px-3 py-2'

const isApple = () => /mac|iphone|ipad/i.test(window.navigator.userAgent)

function DebugSwitch({
  checked,
  description,
  label,
  legend,
  onCheckedChange,
  shortcutKey,
}: DebugSwitchProps) {
  const id = useId()
  const descriptionId = useId()

  return (
    <div className={`${ROW} gap-x-group flex flex-wrap items-center`}>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="gap-x-item flex flex-wrap items-center">
          <Label htmlFor={id}>{label}</Label>
          {shortcutKey ? (
            <KbdGroup aria-hidden="true">
              <Kbd size="sm">{isApple() ? '⌘' : 'Ctrl'}</Kbd>
              <Kbd size="sm">⇧</Kbd>
              <Kbd size="sm">{shortcutKey}</Kbd>
            </KbdGroup>
          ) : null}
        </div>
        {description ? (
          <p className="text-muted-foreground text-xs" id={descriptionId}>
            {description}
          </p>
        ) : null}
      </div>
      <Switch
        aria-describedby={descriptionId}
        checked={checked}
        id={id}
        onCheckedChange={onCheckedChange}
        size="sm"
      />
      {legend ? <Legend id={descriptionId} of={legend} /> : null}
    </div>
  )
}

type ToolSwitchProps = Omit<DebugSwitchProps, 'checked' | 'onCheckedChange'> & { tool: DebugTool }

function ToolSwitch({ tool, ...props }: ToolSwitchProps) {
  const on = useDebugTool(tool)
  return <DebugSwitch {...props} checked={on} onCheckedChange={next => setDebugTool(tool, next)} />
}

type DebugGroupProps = { children: ReactNode; title: string; value?: string }

function DebugGroup({ children, title, value }: DebugGroupProps) {
  return (
    <AppearanceSection title={title} value={value}>
      <Card className="divide-border flex flex-col gap-0 divide-y" nested padding="none">
        {children}
      </Card>
    </AppearanceSection>
  )
}

function ViewportGroup() {
  const width = useViewportWidth()
  return (
    <DebugGroup title="Viewport" value={`${width}px · ${breakpointAt(width)}`}>
      <div className={ROW}>
        <ViewportMeter width={width} />
      </div>
    </DebugGroup>
  )
}

/**
 * The page of debug switches for an app's preferences panel: what is drawn over the whole page,
 * then what follows the pointer, then the window's width. The panel around it supplies the
 * padding and a reset action (`useDebugReset`).
 */
export function DebugSettings({ onOutlinesChange, outlines }: DebugSettingsProps) {
  return (
    <div className="a63-debug-settings gap-group flex flex-col text-sm" data-a63-debug-settings="">
      <DebugGroup title="Outlines and grid">
        <DebugSwitch
          checked={outlines}
          label="Debug outlines"
          legend="outlines"
          onCheckedChange={onOutlinesChange}
          shortcutKey="D"
        />
        <ToolSwitch
          description="Page regions, containers and sections"
          label="Page structure"
          tool="structure"
        />
        <ToolSwitch
          description="Grid columns and flex containers"
          label="Layout grid"
          tool="layout"
        />
      </DebugGroup>
      <DebugGroup title="On hover">
        <ToolSwitch
          description="Name, size, layout, type and radius"
          label="Element info"
          tool="info"
        />
        <ToolSwitch label="Spacing" legend="spacing" shortcutKey="X" tool="spacing" />
      </DebugGroup>
      <ViewportGroup />
    </div>
  )
}

/** Turns every debug tool off, for the panel's own reset button. */
export function useDebugReset({ onOutlinesChange, outlines }: DebugSettingsProps) {
  const layout = useDebugTool('layout')
  const structure = useDebugTool('structure')
  const spacing = useDebugTool('spacing')
  const info = useDebugTool('info')

  const reset = useCallback(() => {
    onOutlinesChange(false)
    for (const tool of DEBUG_TOOLS) {
      setDebugTool(tool, false)
    }
  }, [onOutlinesChange])

  return { canReset: outlines || layout || structure || spacing || info, reset }
}
