import { readVfsTextFile } from '@/services/vfs'
import { Prose } from '@atom63/ui-react'
import { lazy, Suspense, useEffect, useState } from 'react'

const Markdown = lazy(() => import('react-markdown'))

const SAVED_FILE = 'vfs://'

/** The text of a file, `null` while it is on its way and `'failed'` when it cannot be read. */
type TextRead = { text: string } | 'failed' | null

async function fetchText(url: string, signal: AbortSignal): Promise<string> {
  const response = await fetch(url, { signal })
  // For an address with no file the site answers with its own page.
  const isPage = response.headers.get('content-type')?.includes('text/html')
  if (!response.ok || isPage) throw new Error(`No text file at ${url}`)
  return response.text()
}

function readSavedText(url: string): TextRead {
  const text = readVfsTextFile(url.slice(SAVED_FILE.length))
  return text === null ? 'failed' : { text }
}

/** Reads a file people saved, or one that comes with the system. */
export function useFileText(url: string): TextRead {
  const isSaved = url.startsWith(SAVED_FILE)
  const [fetched, setFetched] = useState<{ read: TextRead; url: string } | null>(null)

  useEffect(() => {
    if (isSaved) return
    const controller = new AbortController()
    fetchText(url, controller.signal).then(
      text => setFetched({ read: { text }, url }),
      () => {
        if (!controller.signal.aborted) setFetched({ read: 'failed', url })
      }
    )
    return () => controller.abort()
  }, [isSaved, url])

  if (isSaved) return readSavedText(url)
  return fetched?.url === url ? fetched.read : null
}

/** Markdown as a page to read, not as its source. */
export function MarkdownText({ text }: { text: string }) {
  return (
    <Prose render={<article />} size="sm">
      <Suspense>
        <Markdown
          components={{
            // The desktop stays open behind a link.
            a: ({ children, href }) => (
              <a href={href} rel="noopener noreferrer" target="_blank">
                {children}
              </a>
            ),
          }}
        >
          {text}
        </Markdown>
      </Suspense>
    </Prose>
  )
}
