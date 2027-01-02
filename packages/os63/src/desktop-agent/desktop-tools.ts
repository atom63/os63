import { useWindowManager, type Window } from '../windowing'
import {
  type AgentControl,
  type AgentControlKind,
  findControl,
  needsApproval,
  readControls,
} from './controls'
import type { AgentGate } from './gate'
import type { AgentHands, AgentTool, AgentToolArgs, ScreenPoint } from './types'

interface DesktopToolsOptions {
  /** Asks the person. False when they say no. */
  approve: (question: string) => Promise<boolean>
  gate: AgentGate
  hands: AgentHands
}

const PLACES = ['left', 'right', 'full', 'center'] as const
type Place = (typeof PLACES)[number]

const WINDOW_BUTTONS = { close: 'Close', minimize: 'Minimize', zoom: 'Zoom' } as const
type WindowAction = keyof typeof WINDOW_BUTTONS

/** Kinds that are already what the person wants when they are on. */
const CHOOSABLE: ReadonlySet<AgentControlKind> = new Set(['choice', 'checkbox', 'switch'])
/** How long a window takes to settle after it moved. */
const SETTLE_MS = 420
const MAX_TEXT = 1500

const wm = () => useWindowManager.getState()

const readString = (args: AgentToolArgs, key: string): string => {
  const value = args[key]
  if (typeof value !== 'string' || !value.trim()) throw new Error(`"${key}" is missing`)
  return value
}

const readOption = <Value extends string>(
  args: AgentToolArgs,
  key: string,
  options: readonly Value[]
): Value => {
  const value = options.find(option => option === args[key])
  if (!value) throw new Error(`"${key}" has to be one of: ${options.join(', ')}`)
  return value
}

const getWindowElement = (id: string | null | undefined) =>
  id ? document.querySelector<HTMLElement>(`[data-window-id="${CSS.escape(id)}"]`) : null

/** The windows on the desktop, the front one first. */
const listWindows = () =>
  [...wm().windows.values()].sort(
    (a, b) =>
      Number(a.state === 'minimized') - Number(b.state === 'minimized') || b.zIndex - a.zIndex
  )

const findApp = (name: string) => {
  const wanted = name.trim().toLowerCase()
  const app = [...wm().apps.values()].find(
    ({ id, name: title }) => id === wanted || title.toLowerCase() === wanted
  )
  if (!app) throw new Error(`There is no app called "${name}"`)
  return app
}

function findWindow(appName: string): Window {
  const app = findApp(appName)
  const window = listWindows().find(({ appId }) => appId === app.id)
  if (!window) throw new Error(`${app.name} has no window open`)
  return window
}

/** Menus, lists and dialogs open outside the windows, and are in front of them. */
const getPopups = () =>
  [
    ...document.querySelectorAll<HTMLElement>(
      '[role="listbox"], [role="menu"], [role="dialog"], [role="alertdialog"]'
    ),
  ].filter(
    element => !element.closest('[data-window-id], [data-agent-hidden], [data-slot="desktop-root"]')
  )

const readFrontControls = (): AgentControl[] => {
  const front = getWindowElement(wm().focusedWindowId)
  return readControls([...getPopups(), ...(front ? [front] : [])])
}

const interactive = 'button, a, input, textarea, [role="button"], [contenteditable="true"]'

/** A spot on the title bar that moves the window instead of pressing one of its tools. */
function findGrip(bar: Element): ScreenPoint {
  const { height, left, top, width } = bar.getBoundingClientRect()
  const y = top + Math.min(height / 2, 18)
  for (const part of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.82, 0.18]) {
    const x = left + width * part
    const hit = document.elementFromPoint?.(x, y)
    if (hit && bar.contains(hit) && !hit.closest(interactive)) return { x, y }
  }
  return { x: left + width / 2, y }
}

/** What is selected in the window in front, such as a note or a file. */
const readChosen = () =>
  readFrontControls()
    .filter(({ isOn, kind }) => kind === 'item' && isOn)
    .map(({ name }) => name.slice(0, 40))
    .join(', ')

const describeControl = ({ element: _element, ...control }: AgentControl) => control

/** What the agent can do on any OS63 desktop, with the same controls a person has. */
export function createDesktopTools({ approve, gate, hands }: DesktopToolsOptions): AgentTool[] {
  const press = async (control: AgentControl) => {
    if (control.isDisabled) throw new Error(`"${control.name}" cannot be used now`)
    let isStillThat: (() => void) | undefined
    if (needsApproval(control)) {
      await hands.point(control.element)
      const where = wm().windows.get(wm().focusedWindowId ?? '')
      const app = where && wm().apps.get(where.appId)?.name
      const chosen = readChosen()
      const question = `${control.name}${app ? ` in ${app}` : ''}?`
      // The yes is for this one. The person may choose another before or after it.
      const asked = `${wm().focusedWindowId} ${chosen}`
      const isAllowed = await approve(chosen ? `${question} “${chosen}” is selected.` : question)
      isStillThat = () => {
        if (`${wm().focusedWindowId} ${readChosen()}` !== asked) {
          throw new Error('Something else is selected now, so ask again')
        }
      }
      if (!isAllowed) {
        throw new Error('The person said no')
      }
    }
    await hands.click(control.element, isStillThat)
  }

  const waitForControl = async (args: AgentToolArgs) => {
    const name = readString(args, 'control')
    const group = typeof args.group === 'string' ? args.group : undefined
    const control = await gate.until(() => findControl(readFrontControls(), name, group))
    if (control) return control
    const names = readFrontControls().map(entry => entry.name)
    throw new Error(`There is no control called "${name}". There are: ${names.join(', ')}`)
  }

  /** Brings a window to the front the way a person does, by its app in the Dock or on the taskbar. */
  const openApp = async (name: string) => {
    const app = findApp(name)
    const isInFront = () => {
      const { focusedWindowId, windows } = wm()
      return windows.get(focusedWindowId ?? '')?.appId === app.id
    }
    if (!isInFront()) {
      const launcher = await gate.until(() =>
        document.querySelector(
          `[data-slot="os-launcher-item"][data-launch-origin-app-id="${CSS.escape(app.id)}"]`
        )
      )
      if (!launcher) throw new Error(`${app.name} is not in the Dock or on the taskbar`)
      await hands.click(launcher)
      if (!(await gate.until(() => isInFront() || null)))
        throw new Error(`${app.name} did not open`)
    }
    await gate.until(() => getWindowElement(wm().focusedWindowId)?.querySelector(interactive))
    await gate.wait(SETTLE_MS)
  }

  const appParameter = { description: 'The name of an app, as look lists it', type: 'string' }

  return [
    {
      description:
        'Reads the desktop: its apps, its windows from front to back, and the controls and text of the window in front. Call it before acting and again whenever something changed.',
      name: 'look',
      parameters: { additionalProperties: false, properties: {}, type: 'object' },
      run: async () => {
        await gate.pass()
        const { apps, focusedWindowId, windows } = wm()
        const element = getWindowElement(focusedWindowId)
        return {
          apps: [...apps.values()].filter(app => !app.isHelper).map(app => app.name),
          controls: readFrontControls().map(describeControl),
          front: windows.get(focusedWindowId ?? '')?.title ?? 'the desktop',
          text: (element?.innerText ?? '').replace(/\s+/g, ' ').slice(0, MAX_TEXT),
          windows: listWindows().map(window => ({
            app: apps.get(window.appId)?.name ?? window.appId,
            state: window.state,
            title: window.title,
          })),
        }
      },
    },
    {
      description: 'Opens an app, or brings its window to the front.',
      describe: args => `Opening ${String(args.app)}`,
      name: 'open_app',
      parameters: {
        additionalProperties: false,
        properties: { app: appParameter },
        required: ['app'],
        type: 'object',
      },
      run: async args => {
        await openApp(readString(args, 'app'))
        return 'It is in front'
      },
    },
    {
      description:
        'Moves the window of an app by its title bar: to the left or right half of the screen, to all of it, or to the middle.',
      describe: args =>
        args.place === 'full'
          ? `Filling the screen with ${String(args.app)}`
          : `Moving ${String(args.app)} to the ${String(args.place)}`,
      name: 'move_window',
      parameters: {
        additionalProperties: false,
        properties: { app: appParameter, place: { enum: PLACES, type: 'string' } },
        required: ['app', 'place'],
        type: 'object',
      },
      run: async args => {
        const place: Place = readOption(args, 'place', PLACES)
        const app = readString(args, 'app')
        const { id, isDraggable } = findWindow(app)
        if (!isDraggable) throw new Error(`The window of ${app} cannot be moved`)
        const move = async (): Promise<boolean> => {
          await openApp(app)
          const frame = getWindowElement(id)
          const bar = frame?.querySelector('[data-slot="window-title-bar"]')
          const stage = document.querySelector('[data-slot="desktop-window-stage"]')
          if (!frame || !bar || !stage) throw new Error('The window is not on the desktop')
          const from = findGrip(bar)
          const area = stage.getBoundingClientRect()
          const middle = { x: area.left + area.width / 2, y: area.top + area.height / 2 }
          return hands.drag(bar, from, () => {
            if (place === 'left') return { x: area.left + 2, y: middle.y }
            if (place === 'right') return { x: area.right - 2, y: middle.y }
            if (place === 'full') return { x: middle.x, y: area.top + 2 }
            // Its size may change once it leaves the edge it was on.
            const { height } = frame.getBoundingClientRect()
            return { x: middle.x, y: Math.max(area.top + 48, middle.y - height / 2 + 18) }
          })
        }
        // The person may come in while it is on its way. It then starts over from where the window is.
        while (!(await move()));
        await gate.wait(SETTLE_MS)
        return `It is ${wm().windows.get(id)?.state ?? 'closed'}`
      },
    },
    {
      description: 'Uses a button of a window: close, minimize or zoom.',
      describe: args => {
        const verbs: Record<string, string> = { close: 'Closing', minimize: 'Minimizing' }
        return `${verbs[String(args.action)] ?? 'Zooming'} ${String(args.app)}`
      },
      name: 'window_button',
      parameters: {
        additionalProperties: false,
        properties: {
          action: { enum: Object.keys(WINDOW_BUTTONS), type: 'string' },
          app: appParameter,
        },
        required: ['app', 'action'],
        type: 'object',
      },
      run: async args => {
        const app = readString(args, 'app')
        const actions = Object.keys(WINDOW_BUTTONS) as WindowAction[]
        const action = readOption(args, 'action', actions)
        const { id } = findWindow(app)
        await openApp(app)
        const buttons = getWindowElement(id)?.querySelectorAll('[data-slot="window-control"]') ?? []
        // Windows says Maximize and Restore where a Mac says Zoom.
        const name = action === 'zoom' ? /^(zoom|maximize|restore)/i : new RegExp(`^${action}`, 'i')
        const button = [...buttons].find(entry => name.test(entry.getAttribute('aria-label') ?? ''))
        if (!button) throw new Error(`The window of ${app} has no ${WINDOW_BUTTONS[action]} button`)
        await hands.click(button)
        await gate.wait(SETTLE_MS)
        return 'Done'
      },
    },
    {
      description:
        'Presses a control of the window in front, or chooses it when it is one of several. Give its name exactly as look reads it, and its group when names repeat.',
      describe: args => `Choosing ${String(args.control)}`,
      name: 'press',
      parameters: {
        additionalProperties: false,
        properties: {
          control: { type: 'string' },
          group: { type: 'string' },
          twice: { description: 'A double click, which opens a file', type: 'boolean' },
        },
        required: ['control'],
        type: 'object',
      },
      run: async args => {
        const control = await waitForControl(args)
        if (control.isOn && CHOOSABLE.has(control.kind) && control.kind === 'choice') {
          return 'It was chosen already'
        }
        await press(control)
        if (args.twice === true) {
          await hands.click(control.element)
          const { height, left, top, width } = control.element.getBoundingClientRect()
          control.element.dispatchEvent(
            new MouseEvent('dblclick', {
              bubbles: true,
              cancelable: true,
              clientX: left + width / 2,
              clientY: top + height / 2,
              detail: 2,
            })
          )
        }
        await gate.wait(260)
        return 'Done'
      },
    },
    {
      description:
        'Sets a control of the window in front: a value of a select, the text of a field, or "on" and "off" for a switch.',
      describe: args => `Setting ${String(args.control)} to ${String(args.value)}`,
      name: 'set',
      parameters: {
        additionalProperties: false,
        properties: {
          control: { type: 'string' },
          group: { type: 'string' },
          value: { type: 'string' },
        },
        required: ['control', 'value'],
        type: 'object',
      },
      run: async args => {
        const control = await waitForControl(args)
        const value = readString(args, 'value')
        if (control.kind === 'switch' || control.kind === 'checkbox') {
          if (value !== 'on' && value !== 'off') throw new Error('The value has to be on or off')
          if (Boolean(control.isOn) !== (value === 'on')) await press(control)
        } else if (control.kind === 'select') {
          if (control.value === value) return 'It was set already'
          await press(control)
          const option = await gate.until(() => {
            const options = readControls(getPopups()).filter(({ kind }) => kind === 'item')
            return findControl(options, value)
          })
          if (!option) throw new Error(`"${control.name}" has no option "${value}"`)
          await gate.wait(200)
          await hands.click(option.element)
        } else if (control.kind === 'field') {
          const field = control.element as HTMLInputElement
          await press(control)
          field.select()
          await hands.type(value, field)
        } else {
          throw new Error(`"${control.name}" is a ${control.kind}, which has no value to set`)
        }
        await gate.wait(260)
        return 'Done'
      },
    },
    {
      description:
        'Writes at the end of the text in the window in front, such as a note. A line break starts a new line. The first line of a new note is its title.',
      describe: () => 'Writing',
      name: 'write',
      parameters: {
        additionalProperties: false,
        properties: { text: { type: 'string' } },
        required: ['text'],
        type: 'object',
      },
      run: async args => {
        const text = readString(args, 'text')
        const editor = await gate.until(() =>
          readFrontControls().find(({ kind }) => kind === 'editor')
        )
        if (!editor) throw new Error('There is nowhere to write in this window')
        await hands.click(editor.element)
        const selection = document.getSelection()
        selection?.selectAllChildren(editor.element)
        selection?.collapseToEnd()
        await hands.type(text, editor.element)
        await gate.wait(260)
        return 'It is written'
      },
    },
  ]
}
