import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createVfsTextFile } from '@/services/vfs'
import { MarkdownText, useFileText } from './text-file'

function File({ url }: { url: string }) {
  const read = useFileText(url)
  if (read === 'failed') return <p>failed</p>
  return read && <MarkdownText text={read.text} />
}

const answer = (body: string, type: string) =>
  vi.stubGlobal('fetch', () =>
    Promise.resolve(new Response(body, { headers: { 'content-type': type } }))
  )

describe('a Markdown file', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('reads as a page', async () => {
    answer('# Hello\n\n[Site](https://example.com)', 'text/markdown')
    render(<File url="/hello.md" />)
    expect(await screen.findByRole('heading', { name: 'Hello' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Site' }).getAttribute('target')).toBe('_blank')
  })

  // A saved file has no address to fetch, so the old viewer could not open one.
  it('reads one that was saved here', async () => {
    const { url = '' } = createVfsTextFile({
      content: '# Saved',
      folderPath: '/Documents',
      name: 'saved.md',
      type: 'markdown',
    })
    render(<File url={url} />)
    expect(await screen.findByRole('heading', { name: 'Saved' })).toBeTruthy()
  })

  // The site answers an address it does not know with its own page.
  it('does not take the page of the site for the file', async () => {
    answer('<!doctype html>', 'text/html')
    render(<File url="/missing.md" />)
    expect(await screen.findByText('failed')).toBeTruthy()
  })
})
