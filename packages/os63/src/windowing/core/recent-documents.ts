import type { IconName } from '@atom63/icons/icons'
import type { RecentDocumentEntry } from './types'

export function getRecentDocumentIcon(document: RecentDocumentEntry): IconName {
  switch (document.kind) {
    case 'image':
      return 'appGallery'
    case 'markdown':
      return 'appDocument'
    default:
      return 'appDocument'
  }
}

export function getRecentDocumentLaunchProps(
  document: RecentDocumentEntry
): Record<string, unknown> {
  switch (document.kind) {
    case 'image':
      return {
        images: [document.url],
        initialIndex: 0,
        title: document.title,
      }
    case 'markdown':
      return {
        markdownUrl: document.url,
        title: document.title,
      }
    default:
      return {
        src: document.url,
        title: document.title,
      }
  }
}
