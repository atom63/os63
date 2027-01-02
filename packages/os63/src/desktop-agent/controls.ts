/** What a person sees in a window and can use, read from the page the way a screen reader does. */

export type AgentControlKind =
  'button' | 'checkbox' | 'choice' | 'editor' | 'field' | 'item' | 'link' | 'select' | 'switch'

export interface AgentControl {
  element: HTMLElement
  /** The heading or group it belongs to. */
  group?: string
  isDisabled?: boolean
  /** Whether it is the chosen one, or on. */
  isOn?: boolean
  kind: AgentControlKind
  /** Unique among the controls read together: a second one of the same name ends in "(2)". */
  name: string
  value?: string
}

const CONTROL_SELECTOR = [
  'a[href]',
  'button',
  'input',
  'textarea',
  '[contenteditable="true"]',
  ...['button', 'checkbox', 'combobox', 'menuitem', 'option', 'radio', 'switch', 'tab'].map(
    role => `[role="${role}"]`
  ),
].join(',')

const ROLE_KINDS: Partial<Record<string, AgentControlKind>> = {
  button: 'button',
  checkbox: 'checkbox',
  combobox: 'select',
  link: 'link',
  menuitem: 'item',
  option: 'item',
  radio: 'choice',
  switch: 'switch',
  tab: 'choice',
}

/** What is not for the agent: its own panel, and what a screen reader skips too. */
const OUT_OF_REACH = '[data-agent-hidden], [aria-hidden="true"], [inert]'

/** Names of controls that throw something away. The person answers for these, whoever plans the steps. */
const DESTRUCTIVE =
  /^(clear|delete|discard|empty|erase|remove|replace|reset|uninstall|move to (the )?(trash|recycle bin))\b/i

const clean = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim()

/** A drawing, and the keys of a menu item, which say nothing about what it does. */
const UNREAD = '[aria-hidden="true"], [data-slot$="menu-shortcut"]'

/** The text a screen reader reads out: each piece on its own, without drawings that are hidden from it. */
function readText(element: Element): string {
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const parts: string[] = []
  while (walker.nextNode()) {
    const { parentElement, textContent } = walker.currentNode
    if (!parentElement?.closest(UNREAD)) parts.push(textContent ?? '')
  }
  return clean(parts.join(' '))
}

const textOfIds = (element: Element, ids: string | null) =>
  clean(
    (ids ?? '')
      .split(/\s+/)
      .map(id => (id ? element.ownerDocument.getElementById(id)?.textContent : ''))
      .join(' ')
  )

function getName(element: HTMLElement): string {
  const labels = 'labels' in element ? (element as HTMLInputElement).labels : null
  return (
    textOfIds(element, element.getAttribute('aria-labelledby')) ||
    clean(element.getAttribute('aria-label')) ||
    clean(labels?.[0]?.textContent) ||
    readText(element) ||
    clean(element.getAttribute('placeholder')) ||
    clean(element.getAttribute('title')) ||
    clean(element.querySelector('img[alt]')?.getAttribute('alt'))
  )
}

function getKind(element: HTMLElement): AgentControlKind | null {
  const byRole = ROLE_KINDS[element.getAttribute('role') ?? '']
  if (byRole) return byRole
  if (element.isContentEditable || element.getAttribute('contenteditable') === 'true')
    return 'editor'
  if (element instanceof HTMLAnchorElement) return 'link'
  if (element instanceof HTMLTextAreaElement) return 'field'
  if (element instanceof HTMLInputElement) {
    if (element.type === 'hidden' || element.type === 'password' || element.type === 'file')
      return null
    if (element.type === 'radio') return 'choice'
    if (element.type === 'checkbox') return 'checkbox'
    return 'field'
  }
  return 'button'
}

function getState(element: HTMLElement): boolean | undefined {
  if (element instanceof HTMLInputElement && /^(checkbox|radio)$/.test(element.type)) {
    return element.checked
  }
  for (const name of ['aria-checked', 'aria-selected', 'aria-pressed', 'aria-current']) {
    const value = element.getAttribute(name)
    if (value !== null) return value !== 'false'
  }
  return undefined
}

const isShown = (element: HTMLElement) =>
  !element.closest(OUT_OF_REACH) &&
  (typeof element.checkVisibility !== 'function' ||
    element.checkVisibility({ opacityProperty: true, visibilityProperty: true }))

/** The controls under some elements, in the order they are on the page. */
export function readControls(roots: readonly Element[]): AgentControl[] {
  const names = new Map<string, number>()
  return roots
    .flatMap(root => [...root.querySelectorAll<HTMLElement>(CONTROL_SELECTOR)])
    .flatMap((element): AgentControl[] => {
      const kind = getKind(element)
      if (!kind || !isShown(element)) return []
      const ownName = kind === 'editor' ? getName(element).slice(0, 40) && 'Text' : getName(element)
      const plainName = (ownName || (kind === 'editor' ? 'Text' : '')).slice(0, 80)
      if (!plainName) return []
      const count = (names.get(plainName) ?? 0) + 1
      names.set(plainName, count)
      const group = element.parentElement?.closest<HTMLElement>(
        '[role="radiogroup"], [role="group"], [role="listbox"], [role="toolbar"], nav, fieldset'
      )
      const groupName = group
        ? textOfIds(group, group.getAttribute('aria-labelledby')) ||
          clean(group.getAttribute('aria-label'))
        : ''
      const isOn = getState(element)
      const isDisabled = element.matches(':disabled, [aria-disabled="true"]')
      const value =
        element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
          ? kind === 'field'
            ? element.value
            : undefined
          : kind === 'select'
            ? clean(element.textContent)
            : undefined
      return [
        {
          element,
          kind,
          name: count > 1 ? `${plainName} (${count})` : plainName,
          ...(groupName && { group: groupName }),
          ...(isDisabled && { isDisabled }),
          ...(isOn !== undefined && { isOn }),
          ...(value !== undefined && { value }),
        },
      ]
    })
}

const fold = (text: string) => clean(text).toLowerCase()

/**
 * A control by the name it was read with, or by the start of it when only one begins so. A group that has
 * no such control counts for nothing: the name alone may still say which one.
 */
export function findControl(
  controls: readonly AgentControl[],
  name: string,
  group?: string
): AgentControl | null {
  return (group ? findNamed(controls, name, group) : null) ?? findNamed(controls, name)
}

function findNamed(
  controls: readonly AgentControl[],
  name: string,
  group?: string
): AgentControl | null {
  const wanted = fold(name)
  const candidates = group
    ? controls.filter(control => fold(control.group ?? '') === fold(group))
    : controls
  const exact = candidates.find(control => fold(control.name) === wanted)
  if (exact) return exact
  const starting = candidates.filter(control => fold(control.name).startsWith(wanted))
  return wanted && starting.length === 1 ? (starting[0] ?? null) : null
}

/** Whether only the person may say yes to it. */
export const needsApproval = ({ element, name }: Pick<AgentControl, 'element' | 'name'>) =>
  element.closest('[data-agent-confirm]') !== null || DESTRUCTIVE.test(name)
