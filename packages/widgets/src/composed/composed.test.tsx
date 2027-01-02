import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ComposedWidgetView } from './composed-view'
import { type ComposedSpec, getDaysUntil, parseComposedSpec } from './spec'

const spec: ComposedSpec = {
  blocks: [
    { date: '2027-01-16', kind: 'countdown', label: 'Kyoto' },
    { items: [{ isDone: false, text: 'Rent bikes' }], kind: 'checklist' },
    { kind: 'progress', label: 'Saved', value: 40 },
  ],
  title: 'Trip',
}

it('reads a description, and the one it saved', () => {
  const read = parseComposedSpec({
    blocks: [{ items: ['Rent bikes'], kind: 'checklist', onClick: 'alert(1)' }],
    script: 'alert(1)',
    title: ' Trip ',
  })
  expect(read).toEqual({
    blocks: [{ items: [{ isDone: false, text: 'Rent bikes' }], kind: 'checklist' }],
    title: 'Trip',
  })
  expect(parseComposedSpec(JSON.parse(JSON.stringify(spec)))).toEqual(spec)
})

it.each([
  [null, 'The widget has to be an object'],
  [{ blocks: [], title: 'Trip' }, 'blocks has to have 1 to 3 entries'],
  [{ blocks: [{ kind: 'html' }], title: 'Trip' }, 'blocks[0].kind has to be one of'],
  [
    { blocks: [{ date: '2027-02-31', kind: 'countdown', label: 'Kyoto' }], title: 'Trip' },
    'blocks[0].date has to be a day',
  ],
  [
    { blocks: [{ kind: 'progress', label: 'Saved', value: 140 }], title: 'Trip' },
    'blocks[0].value has to be a number from 0 to 100',
  ],
  [{ blocks: spec.blocks, title: 'x'.repeat(25) }, 'title is longer than 24 characters'],
])('says what is wrong with %j', (value, message) => {
  expect(() => parseComposedSpec(value)).toThrow(message)
})

it('counts calendar days, not hours', () => {
  expect(getDaysUntil('2027-01-16', new Date(2027, 0, 15, 23, 59))).toBe(1)
  expect(getDaysUntil('2027-01-16', new Date(2027, 0, 16, 0, 1))).toBe(0)
  expect(getDaysUntil('2027-01-16', new Date(2027, 0, 18, 12))).toBe(-2)
})

it('shows its first part in the small size and all of them in the others', () => {
  const onToggle = vi.fn()
  const small = render(<ComposedWidgetView onToggle={onToggle} size="small" spec={spec} />)
  expect(screen.getByText('Trip')).toBeTruthy()
  expect(screen.queryByText('Rent bikes')).toBeNull()
  small.unmount()

  for (const size of ['medium', 'large'] as const) {
    const { unmount } = render(<ComposedWidgetView onToggle={onToggle} size={size} spec={spec} />)
    expect(screen.getByRole('progressbar', { name: 'Saved' })).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Rent bikes' }))
    expect(onToggle).toHaveBeenLastCalledWith({ isDone: false, text: 'Rent bikes' })
    unmount()
  }
})

it('keeps a place for the parts that are still to be drawn, out of reach', () => {
  const view = (drawnCount: number) => (
    <ComposedWidgetView drawnCount={drawnCount} onToggle={vi.fn()} size="medium" spec={spec} />
  )
  const { container, rerender } = render(view(1))
  const parts = () =>
    [...container.querySelectorAll('[data-composed-part]')].map(part =>
      part.getAttribute('data-composed-part')
    )
  expect(parts()).toEqual(['drawn', 'pending', 'pending'])
  expect(screen.queryByText('Rent bikes')).toBeNull()
  expect(screen.queryByRole('checkbox')).toBeNull()
  rerender(view(3))
  expect(parts()).toEqual(['drawn', 'drawn', 'drawn'])
  expect(screen.getByRole('checkbox', { name: 'Rent bikes' })).toBeTruthy()
})
