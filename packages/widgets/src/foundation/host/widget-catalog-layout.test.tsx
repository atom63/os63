import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WidgetCatalogGrid, WidgetCatalogTile } from './widget-catalog-layout'
import { WidgetHostOptionsButton } from './widget-host-chrome'

describe('WidgetCatalogGrid', () => {
  it('renders the shared two-column catalog grid', () => {
    render(
      <WidgetCatalogGrid>
        <div>tile</div>
      </WidgetCatalogGrid>
    )
    const grid = document.querySelector('[data-slot="os-widget-catalog"]')
    expect(grid).toBeTruthy()
    expect(grid?.className).toContain('grid-cols-2')
    expect(grid?.className).toContain('grid-flow-dense')
  })
})

describe('WidgetCatalogTile', () => {
  it('renders preview content with catalog geometry and drag handle', () => {
    render(
      <WidgetCatalogTile
        columnSpan={2}
        gridColumnHeight={2}
        gridColumnWidth={4}
        widgetId="weather"
        widgetName="Weather"
      >
        <div>preview</div>
      </WidgetCatalogTile>
    )

    expect(screen.getByText('preview')).toBeInTheDocument()
    expect(screen.getByTestId('catalog-entry-weather')).toHaveAttribute('data-widget-id', 'weather')
    expect(screen.getByTestId('catalog-entry-weather')).toHaveClass('isolate', 'overflow-visible')
    expect(screen.getByTestId('catalog-entry-weather')).not.toHaveClass('overflow-hidden')
    expect(screen.getByRole('button', { name: /reorder weather widget/i })).toBeInTheDocument()
  })

  it('dims the tile while dragging and hides the drag handle', () => {
    render(
      <WidgetCatalogTile
        columnSpan={1}
        gridColumnHeight={2}
        gridColumnWidth={2}
        isDragging
        widgetId="clock"
        widgetName="Clock"
      >
        <div>preview</div>
      </WidgetCatalogTile>
    )

    expect(screen.queryByText('preview')).not.toBeInTheDocument()
    expect(screen.getByText('Clock')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="os-desktop-widget-drag-shell"]')).toBeTruthy()
    expect(screen.getByRole('button', { name: /reorder clock widget/i }).className).toContain(
      'opacity-0'
    )
  })

  it('renders an options slot', () => {
    render(
      <WidgetCatalogTile
        columnSpan={1}
        gridColumnHeight={2}
        gridColumnWidth={2}
        options={<WidgetHostOptionsButton aria-label="Clock widget options" visible />}
        widgetId="clock"
        widgetName="Clock"
      >
        <div>preview</div>
      </WidgetCatalogTile>
    )

    expect(screen.getByRole('button', { name: /clock widget options/i })).toBeInTheDocument()
  })
})
