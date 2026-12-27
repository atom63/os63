import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getWidgetById, registerWidgets } from '../../../../widgets/registry'
import type { WidgetDefinition } from '../../../../widgets/types'
import { WidgetHostPreview } from './host-preview'

function HelloWidget() {
  return <div>hello widget body</div>
}

function makeWidget(id: string): WidgetDefinition {
  return {
    id,
    name: 'Hello',
    description: 'test',
    keywords: [],
    component: () => Promise.resolve(HelloWidget),
    defaultSize: 'small',
    supportedSizes: ['small'],
  }
}

afterEach(() => registerWidgets([]))

describe('WidgetHostPreview', () => {
  it('renders the lazily loaded widget body for a registered widget', async () => {
    const widget = makeWidget('hello-async')
    registerWidgets([widget])
    await act(async () => {
      render(
        <WidgetHostPreview
          size="small"
          widgetDef={getWidgetById('hello-async')}
          widgetId="hello-async"
        />
      )
    })
    expect(screen.getByText('hello widget body')).toBeInTheDocument()
  })

  it('shows the host loading shell before the widget resolves', () => {
    const widget = makeWidget('hello-sync')
    registerWidgets([widget])
    render(
      <WidgetHostPreview
        size="small"
        widgetDef={getWidgetById('hello-sync')}
        widgetId="hello-sync"
      />
    )
    expect(document.querySelector('[data-slot="widget-host-loading-shell"]')).toBeTruthy()
    expect(document.querySelector('[data-slot="widget-content-fallback"]')).toBeTruthy()
    expect(screen.queryByText('Hello')).not.toBeInTheDocument()
  })

  it('renders nothing when no widget definition is provided', () => {
    const { container } = render(
      <WidgetHostPreview size="large" widgetDef={undefined} widgetId="missing" />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('renders card-mode widgets when size is omitted', async () => {
    const widget = makeWidget('hello-card')
    registerWidgets([widget])
    await act(async () => {
      render(
        <WidgetHostPreview
          size="large"
          widgetDef={getWidgetById('hello-card')}
          widgetId="hello-card"
        />
      )
    })
    expect(screen.getByText('hello widget body')).toBeInTheDocument()
  })
})
