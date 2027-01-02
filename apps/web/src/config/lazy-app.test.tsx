import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createLazyAppComponent, prefetchAppComponent } from './app-components'

// `about-system` is not lazy itself, so its id is free for an app of the test's own.
it('shows its stand-in until its file is here, and from then on opens without one', async () => {
  const App = createLazyAppComponent(
    'about-system',
    () => Promise.resolve({ default: () => <p>The app</p> }),
    () => <p>On its way</p>
  )
  const first = render(<App windowId="one" />)
  expect(screen.getByText('On its way')).toBeTruthy()
  expect(await screen.findByText('The app')).toBeTruthy()
  first.unmount()

  prefetchAppComponent('about-system')
  render(<App windowId="two" />)
  expect(screen.queryByText('On its way')).toBeNull()
  expect(screen.getByText('The app')).toBeTruthy()
})
