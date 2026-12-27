import { TaskbarWeatherWidgetTrigger } from './weather-trigger'

interface TaskbarWidgetsEntryProps {
  isOpen: boolean
  onToggle: () => void
}

export function TaskbarWidgetsEntry({ isOpen, onToggle }: TaskbarWidgetsEntryProps) {
  return <TaskbarWeatherWidgetTrigger isOpen={isOpen} onClick={onToggle} />
}
