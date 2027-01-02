import { readVfsTextFile } from '@/services/vfs'
import { LoadingRegion, Prose, Skeleton } from '@atom63/ui-react'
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

/** A title and its paragraphs, while the text is on its way. */
function TextSkeleton() {
  return (
    <LoadingRegion
      fallback={
        <>
          <h1 aria-hidden>
            <Skeleton className="w-3/5" shape="line" />
          </h1>
          {[3, 4, 2].map((lines, paragraph) => (
            <p aria-hidden key={paragraph}>
              {Array.from({ length: lines }, (_, line) => (
                <Skeleton
                  className={line === lines - 1 ? 'w-2/5' : 'w-full'}
                  key={line}
                  shape="line"
                />
              ))}
            </p>
          ))}
          <span className="sr-only">Loading</span>
        </>
      }
      loading
      render={<Prose size="sm" />}
    />
  )
}

/** Markdown as a page to read, not as its source. Null while it is on its way. */
export function MarkdownText({ text }: { text: string | null }) {
  if (text === null) return <TextSkeleton />
  return (
    <Suspense fallback={<TextSkeleton />}>
      <Prose render={<article />} size="sm">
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
      </Prose>
    </Suspense>
  )
}
