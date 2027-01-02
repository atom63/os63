import { afterEach, expect, it } from 'vitest'
import { findControl, needsApproval, readControls } from './controls'

const read = (html: string) => {
  document.body.innerHTML = html
  return readControls([document.body])
}

afterEach(() => {
  document.body.innerHTML = ''
})

it('reads controls the way a screen reader does', () => {
  const controls = read(`
    <div role="radiogroup" aria-label="Mode">
      <button aria-pressed="true"><svg aria-hidden="true"><title>dark mode preview</title></svg><b>Dark</b></button>
    </div>
    <button><span>Notes</span><span>3</span></button>
    <button aria-label="Format" disabled></button>
    <label>Name <input value="Kyoto"></label>
    <div contenteditable="true">Two nights</div>
  `)
  expect(controls.map(({ element: _element, ...control }) => control)).toEqual([
    { group: 'Mode', isOn: true, kind: 'button', name: 'Dark' },
    { kind: 'button', name: 'Notes 3' },
    { isDisabled: true, kind: 'button', name: 'Format' },
    { kind: 'field', name: 'Name', value: 'Kyoto' },
    { kind: 'editor', name: 'Text' },
  ])
})

it('never sees its own panel, hidden parts or passwords', () => {
  expect(
    read(`
      <div data-agent-hidden><button>Allow</button></div>
      <div aria-hidden="true"><button>Hidden</button></div>
      <div inert><button>Inert</button></div>
      <input aria-label="Password" type="password">
    `)
  ).toEqual([])
})

it('tells controls of one name apart, and finds one by a start only it has', () => {
  const controls = read('<button>Open</button><button>Open</button><button>Close tab</button>')
  expect(controls.map(({ name }) => name)).toEqual(['Open', 'Open (2)', 'Close tab'])
  expect(findControl(controls, 'close')?.name).toBe('Close tab')
  expect(findControl(controls, 'open')?.name).toBe('Open')
  expect(findControl(controls, 'o', 'elsewhere')).toBeNull()
})

it('leaves it to the person to throw something away', () => {
  const controls = read(`
    <button>Delete note</button><button>Reset</button><button data-agent-confirm>Send</button>
    <button>Recently Deleted</button><button>New note</button>
  `)
  expect(controls.filter(needsApproval).map(({ name }) => name)).toEqual([
    'Delete note',
    'Reset',
    'Send',
  ])
})

it('names a menu item without its keys, and finds a control whose group was told wrong', () => {
  const controls = read(`
    <div role="menu"><div role="menuitem">Move to Trash<span data-slot="dropdown-menu-shortcut">Ctrl Backspace</span></div></div>
    <div role="group" aria-label="Appearance"><button>Dark</button></div>
  `)
  expect(controls[0]?.name).toBe('Move to Trash')
  expect(findControl(controls, 'Dark', 'Mode')?.name).toBe('Dark')
})
