import { closeWindowCommand, CommonAppShell } from '@/os/apps/common'
import { useWindowKeydown, useWindowMenu } from '@atom63/os63/windowing/components'
import { platformCommands } from '@atom63/ui-react'
import { useCallback, useMemo, useState } from 'react'
import { type CalculatorKey, createCalculatorEngine } from './calculator-engine'

interface CalculatorAppProps {
  appId: string
  windowId: string
}

const KEY_ROWS: CalculatorKey[][] = [
  ['C', '±', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', '.', 'Backspace', '='],
]

function mapKeyboardKey(key: string): CalculatorKey | null {
  if (/^\d$/.test(key)) return key as CalculatorKey
  if (key === '.') return '.'
  if (key === '+') return '+'
  if (key === '-') return '−'
  if (key === '*') return '×'
  if (key === '/') return '÷'
  if (key === 'Enter' || key === '=') return '='
  if (key === 'Escape') return 'C'
  if (key === 'Backspace') return 'Backspace'
  if (key === '%') return '%'
  return null
}

function getKeyLabel(key: CalculatorKey) {
  return key === 'Backspace' ? '⌫' : key
}

export function CalculatorApp({ appId: _appId, windowId }: CalculatorAppProps) {
  const engine = useMemo(() => createCalculatorEngine(), [])
  const [state, setState] = useState(engine.getState())

  const press = useCallback(
    (key: CalculatorKey) => {
      engine.press(key)
      setState(engine.getState())
    },
    [engine]
  )

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Ctrl or Command with a digit or a sign is a shortcut, not a number.
      if (event.ctrlKey || event.metaKey) return
      const key = mapKeyboardKey(event.key)
      if (!key) {
        return
      }
      event.preventDefault()
      press(key)
    },
    [press]
  )

  useWindowKeydown(handleKeyDown)

  useWindowMenu(windowId, [
    { id: 'file', label: 'File', items: [closeWindowCommand(windowId)] },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        {
          id: 'copy',
          label: 'Copy',
          keys: platformCommands.copy,
          run: () => {
            navigator.clipboard.writeText(state.display).catch((error: unknown) => {
              // Clipboard access can be denied (permissions / insecure context).
              console.warn('[Calculator] Copy failed', error)
            })
          },
        },
        'separator',
        { id: 'clear', label: 'Clear', run: () => press('C') },
      ],
    },
  ])

  return (
    <CommonAppShell className="overflow-hidden" data-slot="calculator-app">
      <div className="flex h-full min-h-0 flex-col gap-4 p-4">
        <div
          aria-live="polite"
          className="border-border bg-muted/40 flex min-h-24 items-end justify-end rounded-lg border p-4 font-mono text-4xl tabular-nums"
          data-status={state.status}
          data-slot="calculator-display"
        >
          {state.display}
        </div>
        <div className="grid flex-1 grid-cols-4 grid-rows-5 gap-2" data-slot="calculator-keypad">
          {KEY_ROWS.flat().map(key => (
            <button
              className="border-border bg-secondary text-secondary-foreground hover:bg-accent focus-visible:outline-ring data-[intent=operator]:bg-primary data-[intent=operator]:text-primary-foreground inline-flex min-h-14 items-center justify-center rounded-lg border text-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-solid disabled:opacity-50"
              data-intent={['+', '−', '×', '÷', '='].includes(key) ? 'operator' : 'input'}
              key={key}
              onClick={() => press(key)}
              type="button"
            >
              {getKeyLabel(key)}
            </button>
          ))}
        </div>
      </div>
    </CommonAppShell>
  )
}
