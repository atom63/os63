import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerWidgets } from '../../../../widgets/registry'
import { DesktopWidget } from './desktop-widget'

let testWidgetMounts = 0

function TestWidget() {
  const [mountId] = useState(() => ++testWidgetMounts)
  return <div>Loaded widget content {mountId}</div>
}

describe('DesktopWidget', () => {
  afterEach(() => {
    registerWidgets([])
    testWidgetMounts = 0
  })

  it('renders an accessible widget shell with labeled controls', async () => {
    const onClick = vi.fn()
    registerWidgets([
      {
        id: 'test-widget',
        name: 'Test Widget',
        description: 'Widget used by the runtime harness',
        keywords: ['test'],
        supportedSizes: ['small', 'medium'],
        defaultSize: 'small',
        component: async () => TestWidget,
      },
    ])

    render(
      <DesktopWidget
        isSelected={false}
        onClick={onClick}
        sizeVariant="small"
        widgetId="test-widget"
      />
    )

    const widget = screen.getByRole('button', { name: 'Test Widget widget' })
    expect(widget).toHaveAttribute('tabindex', '0')

    await userEvent.keyboard('{Tab}')
    expect(screen.getByLabelText('Drag Test Widget widget')).toBeInTheDocument()
    expect(screen.getByLabelText('Widget options')).toBeInTheDocument()

    await userEvent.keyboard('{Enter}')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/Loaded widget content/)).toBeInTheDocument()
  })

  it('announces missing widget definitions', () => {
    render(
      <DesktopWidget
        isSelected={false}
        onClick={() => undefined}
        sizeVariant="small"
        widgetId="missing-widget"
      />
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Widget not found: missing-widget')
  })

  it('keeps the mounted widget content stable through pickup and drop', async () => {
    registerWidgets([
      {
        id: 'test-widget',
        name: 'Test Widget',
        description: 'Widget used by the runtime harness',
        keywords: ['test'],
        supportedSizes: ['small', 'medium'],
        defaultSize: 'small',
        component: async () => TestWidget,
      },
    ])

    const { rerender } = render(
      <DesktopWidget
        isSelected={false}
        onClick={() => undefined}
        sizeVariant="small"
        widgetId="test-widget"
      />
    )

    expect(await screen.findByText('Loaded widget content 1')).toBeInTheDocument()

    rerender(
      <DesktopWidget
        isDragging
        isSelected={false}
        onClick={() => undefined}
        sizeVariant="small"
        widgetId="test-widget"
      />
    )

    expect(screen.getByText('Loaded widget content 1')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="os-desktop-widget-drag-active"]')).toBeTruthy()

    rerender(
      <DesktopWidget
        isSelected={false}
        onClick={() => undefined}
        sizeVariant="small"
        widgetId="test-widget"
      />
    )

    expect(screen.getByText('Loaded widget content 1')).toBeInTheDocument()
    expect(testWidgetMounts).toBe(1)
  })
})
