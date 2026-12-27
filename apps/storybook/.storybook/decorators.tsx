import { MDXContentProvider, mdxStyles } from '@atom63/mdx'
import type { Decorator } from '@storybook/react-vite'

/**
 * Wraps a block-level MDX story in a width-constrained container so it renders
 * at a realistic reading measure. Pass a custom `maxWidth` for wider blocks.
 */
export function mdxBlockDecorator(maxWidth = '48rem'): Decorator {
  return Story => (
    <div style={{ maxWidth }}>
      <Story />
    </div>
  )
}

/**
 * Wraps a prose MDX story in the MDX content provider and root prose styles so
 * typographic elements pick up the same context they get in a rendered article.
 */
export const mdxProseDecorator: Decorator = Story => (
  <MDXContentProvider>
    <div className={mdxStyles.root} style={{ maxWidth: '48rem' }}>
      <Story />
    </div>
  </MDXContentProvider>
)
