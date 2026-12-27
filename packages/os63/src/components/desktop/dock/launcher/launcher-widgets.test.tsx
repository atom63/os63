import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Os63Provider } from '../../../../provider'
import { LauncherWidgetsButton } from './launcher-widgets'

function renderLauncherButton(variant: 'dock', widgetCount?: number) {
  return render(
    <Os63Provider apps={[]}>
      <LauncherWidgetsButton launcherVariant={variant} widgetCount={widgetCount} />
    </Os63Provider>
  )
}

describe('LauncherWidgetsButton', () => {
  it('renders as a dock launcher item with the widgets label', () => {
    renderLauncherButton('dock')
    expect(screen.getByRole('button', { name: 'Open widgets' })).toHaveAttribute(
      'data-slot',
      'os-launcher-item'
    )
  })

  it('does not show a count badge in the dock variant', () => {
    renderLauncherButton('dock')
    expect(screen.queryByText('3')).not.toBeInTheDocument()
  })
})
