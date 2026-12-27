import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { WidgetErrorBoundary } from './widget-error-boundary'

function Boom(): React.ReactElement {
  throw new Error('Failed to fetch dynamically imported module')
}

describe('WidgetErrorBoundary', () => {
  it('renders nothing and reports the failure instead of rethrowing', () => {
    // React logs the caught error; the boundary is the thing under test.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onError = vi.fn()

    const { container } = render(
      <div data-testid="host">
        <WidgetErrorBoundary onError={onError}>
          <Boom />
        </WidgetErrorBoundary>
      </div>
    )

    expect(screen.getByTestId('host')).toBeInTheDocument()
    expect(container.querySelector('[data-testid="host"]')?.innerHTML).toBe('')
    expect(onError).toHaveBeenCalledTimes(1)

    consoleError.mockRestore()
  })
})
