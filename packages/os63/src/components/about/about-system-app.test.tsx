import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../provider'
import { AboutSystemApp } from './about-system-app'

afterEach(() => document.getElementById('build-manifest')?.remove())

it('says which version this is and what it is made with', async () => {
  const manifest = document.createElement('script')
  manifest.id = 'build-manifest'
  manifest.type = 'application/json'
  manifest.textContent = JSON.stringify({ buildHash: '1234567890', version: '1.2.3' })
  document.body.append(manifest)
  const onMoreInfo = vi.fn()
  render(
    <Os63Provider apps={[]}>
      <AboutSystemApp onMoreInfo={onMoreInfo} />
    </Os63Provider>
  )
  expect(screen.getByText('1.2.3')).toBeTruthy()
  expect(screen.getByText('1234567')).toBeTruthy()
  expect(screen.getByRole('link', { name: /Atom63/ }).getAttribute('href')).toBe(
    'https://system.atom63.io'
  )
  await userEvent.click(screen.getByRole('button', { name: 'More Info…' }))
  expect(onMoreInfo).toHaveBeenCalledOnce()
})
