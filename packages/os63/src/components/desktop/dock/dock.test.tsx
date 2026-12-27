import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../provider'
import { type AppDefinition, useWindowManager } from '../../../windowing'
import { Dock } from './dock'

const apps: AppDefinition[] = ['Finder', 'Notes'].map(name => ({
  component: () => null,
  description: `${name} app`,
  icon: 'appWindow',
  id: name.toLowerCase(),
  isPinned: true,
  name,
}))

describe('Dock', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
      matches: false,
      removeEventListener() {},
    }))
    useWindowManager.setState({ apps: new Map(), windows: new Map() })
    for (const app of apps) useWindowManager.getState().registerApp(app)
    render(
      <Os63Provider apps={apps}>
        <Dock />
      </Os63Provider>
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  // The icon is a picture, and its menu once wrapped it in a second, nameless button.
  it('gives each app one button, named after the app', () => {
    const names = screen.getAllByRole('button').map(button => button.getAttribute('aria-label'))
    expect(names).toEqual(['Task View', 'Finder', 'Notes'])
  })

  it('opens the app menu from the button', async () => {
    await userEvent.pointer({
      keys: '[MouseRight]',
      target: screen.getByRole('button', { name: 'Notes' }),
    })
    expect(await screen.findByRole('button', { name: 'Remove from Dock' })).toBeInTheDocument()
  })
})
