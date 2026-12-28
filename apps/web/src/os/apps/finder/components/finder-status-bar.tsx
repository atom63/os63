import { WindowStatusBar } from '@atom63/os63/windowing/components'

interface FinderStatusBarProps {
  isSearching: boolean
  itemCount: number
  selectedCount: number
}

const count = (items: number) => `${items} ${items === 1 ? 'item' : 'items'}`

export function FinderStatusBar({ isSearching, itemCount, selectedCount }: FinderStatusBarProps) {
  const text =
    selectedCount > 0
      ? `${selectedCount} of ${itemCount} selected`
      : `${count(itemCount)}${isSearching ? ' found' : ''}`
  return (
    <WindowStatusBar>
      <span role="status">{text}</span>
    </WindowStatusBar>
  )
}
