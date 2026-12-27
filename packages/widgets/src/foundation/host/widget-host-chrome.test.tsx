import { render, screen } from '@testing-library/react'
import { WIDGET_CARD_SURFACE_CLASS } from '@atom63/ui-react/widgets/primitives'
import { describe, expect, it } from 'vitest'
import {
  WIDGET_HOST_OPTIONS_PLACEMENT_CLASS,
  WidgetHostDragHandle,
  WidgetHostDragPlaceholder,
  WidgetHostOptionsButton,
} from './widget-host-chrome'
import { WIDGET_HOST_DRAG_HANDLE_HIT_CLASS } from './widget-host-drag-handle-bar'
import {
  getWidgetHostCatalogDragHandleVisible,
  shouldShowWidgetHostDesktopDragHandle,
  shouldShowWidgetHostDesktopOptions,
} from './widget-host-utils'

describe('widget host utils', () => {
  it('gates desktop host chrome during drag states', () => {
    expect(shouldShowWidgetHostDesktopOptions({})).toBe(true)
    expect(shouldShowWidgetHostDesktopOptions({ isDragging: true })).toBe(false)
    expect(shouldShowWidgetHostDesktopOptions({ isOverlay: true })).toBe(false)
    expect(shouldShowWidgetHostDesktopDragHandle({ isOverlay: true })).toBe(false)
    expect(getWidgetHostCatalogDragHandleVisible(true)).toBe(false)
    expect(getWidgetHostCatalogDragHandleVisible(false)).toBeUndefined()
  })
})

describe('WidgetHostDragPlaceholder', () => {
  it('uses the catalog drag-shell slot', () => {
    render(<WidgetHostDragPlaceholder name="Weather" />)
    expect(document.querySelector('[data-slot="os-desktop-widget-drag-shell"]')).toBeTruthy()
  })

  it('aligns ghost handle geometry with the live handle', () => {
    render(<WidgetHostDragPlaceholder name="Weather" />)
    const shell = document.querySelector('[data-slot="os-desktop-widget-drag-shell"]')
    const bar = shell?.querySelector('[data-slot="widget-host-drag-handle-bar"]')
    expect(bar).toBeTruthy()
    expect(bar?.className).toContain(WIDGET_HOST_DRAG_HANDLE_HIT_CLASS.split(' ')[0])
  })

  it('uses the widget card surface for drag shells', () => {
    render(<WidgetHostDragPlaceholder name="Weather" />)
    const shell = document.querySelector('[data-slot="os-desktop-widget-drag-shell"]')
    expect(shell?.className).toContain(WIDGET_CARD_SURFACE_CLASS)
    expect(shell?.className).not.toContain('border-dashed')
  })
})

describe('WidgetHostDragHandle', () => {
  it('renders the shared drag handle bar', () => {
    render(<WidgetHostDragHandle aria-label="Drag widget" visible />)
    expect(screen.getByLabelText('Drag widget')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="widget-host-drag-handle"]')).toBeTruthy()
  })
})

describe('WidgetHostOptionsButton', () => {
  it('renders a size-5 options pill', () => {
    render(<WidgetHostOptionsButton aria-label="Widget options" visible />)
    const button = screen.getByLabelText('Widget options')
    expect(button.className).toContain('size-5')
    expect(button).toHaveClass('before:size-10')
    expect(button).not.toHaveClass('transition-all')
  })

  it('aligns with the widget card header row', () => {
    render(<WidgetHostOptionsButton aria-label="Widget options" visible />)
    const button = screen.getByLabelText('Widget options')
    for (const className of WIDGET_HOST_OPTIONS_PLACEMENT_CLASS.split(' ')) {
      expect(button.className).toContain(className)
    }
  })
})
