import { Textarea } from '@atom63/ui-react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ComponentProps, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerWidgets } from '../../../../widgets/registry'
import { WidgetEditingContext } from '../../widgets'
import { DesktopWidget } from './desktop-widget'

let testWidgetMounts = 0

function TestWidget() {
  const [mountId] = useState(() => ++testWidgetMounts)
  return (
    <div>
      Loaded widget content {mountId}
      <Textarea aria-label="Text" />
    </div>
  )
}

const noop = () => {}
const tile = (props: Partial<ComponentProps<typeof DesktopWidget>> = {}) => (
  <DesktopWidget
    onPress={noop}
    onRemove={noop}
    onResize={noop}
    sizeVariant="small"
    widgetId="test-widget"
    {...props}
  />
)

describe('DesktopWidget', () => {
  beforeEach(() => {
    registerWidgets([
      {
        component: () => Promise.resolve(TestWidget),
        defaultSize: 'small',
        description: 'Widget used by the runtime harness',
        id: 'test-widget',
        keywords: ['test'],
        name: 'Test Widget',
        supportedSizes: ['small', 'medium'],
      },
    ])
  })
  afterEach(() => {
    registerWidgets([])
    testWidgetMounts = 0
  })

  it('is a named group the keyboard reaches, with no controls over the widget', async () => {
    // The widget itself loads lazily.
    await act(async () => render(tile()))
    await screen.findByText(/Loaded widget content/)
    await userEvent.tab()
    expect(screen.getByRole('group', { name: 'Test Widget widget' })).toHaveFocus()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('sizes and removes itself from its context menu', async () => {
    const onRemove = vi.fn()
    const onResize = vi.fn()
    render(tile({ onRemove, onResize }))

    fireEvent.contextMenu(screen.getByRole('group', { name: 'Test Widget widget' }))
    expect(await screen.findByRole('menuitemradio', { name: 'Small' })).toBeChecked()
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Medium' }))
    expect(onResize).toHaveBeenCalledWith('medium')

    fireEvent.contextMenu(screen.getByRole('group', { name: 'Test Widget widget' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove Widget' }))
    expect(onRemove).toHaveBeenCalledOnce()
  })

  it('has a button that removes it while the widgets are edited', async () => {
    const onRemove = vi.fn()
    render(
      <WidgetEditingContext value={{ isEditing: true, start: noop, stop: noop }}>
        {tile({ onRemove })}
      </WidgetEditingContext>
    )
    await userEvent.click(screen.getByRole('button', { name: 'Remove Test Widget' }))
    expect(onRemove).toHaveBeenCalledOnce()
  })

  it('drags from anywhere, but not from a field that has the keyboard', async () => {
    const onPointerDown = vi.fn()
    render(tile({ dragListeners: { onPointerDown } }))
    const field = await screen.findByLabelText('Text')

    fireEvent.pointerDown(field)
    expect(onPointerDown).toHaveBeenCalledOnce()

    field.focus()
    fireEvent.pointerDown(field)
    expect(onPointerDown).toHaveBeenCalledOnce()
  })

  it('takes the keyboard from its field when a drag starts, so the next press drags too', async () => {
    const { rerender } = render(tile())
    const field = await screen.findByLabelText('Text')
    field.focus()
    rerender(tile({ isDragging: true }))
    expect(field).not.toHaveFocus()
  })

  it('says how the keyboard moves it', () => {
    render(
      tile({
        dragAttributes: { 'aria-describedby': 'how-to-move', 'aria-roledescription': 'draggable' },
      })
    )
    const group = screen.getByRole('group', { name: 'Test Widget widget' })
    expect(group).toHaveAttribute('aria-describedby', 'how-to-move')
    expect(group).toHaveAttribute('aria-roledescription', 'draggable')
  })

  it('announces missing widget definitions', () => {
    render(tile({ widgetId: 'missing-widget' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Widget not found: missing-widget')
  })

  it('keeps the mounted widget content stable through pickup and drop', async () => {
    const { rerender } = render(tile())
    expect(await screen.findByText('Loaded widget content 1')).toBeInTheDocument()
    rerender(tile({ isDragging: true }))
    expect(screen.getByText('Loaded widget content 1')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="os-desktop-widget"][data-dragging]')).toBeTruthy()
    rerender(tile())
    expect(screen.getByText('Loaded widget content 1')).toBeInTheDocument()
    expect(testWidgetMounts).toBe(1)
  })
})
