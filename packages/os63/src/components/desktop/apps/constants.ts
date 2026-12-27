import type { AppCategory } from '../../../windowing/core/types'

export const CATEGORY_LABELS = {
  content: 'Content',
  creative: 'Creative',
  game: 'Games',
  media: 'Media',
  system: 'System',
  tool: 'Tools',
  utility: 'Utilities',
} satisfies Record<AppCategory, string>
