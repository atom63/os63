export interface NotificationFeedItem {
  body: string
  href?: string
  id: string
  meta?: string
  title: string
}

export interface NotificationFeedState {
  error?: string | null
  isLoading?: boolean
  items: NotificationFeedItem[]
  refetch?: () => void
}
