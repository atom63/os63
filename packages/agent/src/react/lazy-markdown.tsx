import type { Components } from 'react-markdown'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

// This file is lazy-loaded to defer react-markdown (157KB) + remark-gfm
// until a completed (non-streaming) chat message needs rendering
export function LazyMarkdownRenderer({
  children,
  components,
}: {
  children: string
  components: Components
}) {
  return (
    <ReactMarkdown components={components} remarkPlugins={[remarkGfm]}>
      {children}
    </ReactMarkdown>
  )
}
