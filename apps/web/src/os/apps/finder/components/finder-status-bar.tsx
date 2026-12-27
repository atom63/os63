import { WindowStatusBar } from '@/os/components/window'

interface FinderStatusBarProps {
  currentPath: string
  itemCount: number
}

export function FinderStatusBar({ itemCount }: FinderStatusBarProps) {
  const getStatusText = () => {
    if (itemCount === 0) {
      return 'Empty folder'
    }
    return `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`
  }

  return <WindowStatusBar>{getStatusText()}</WindowStatusBar>
}
