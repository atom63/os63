import type { AgentMessageRole } from '@atom63/agent'
import { cn } from '../utils'

interface MessageBubbleProps {
  children: React.ReactNode
  className?: string
  role: AgentMessageRole
}

export function MessageBubble({ role, children, className }: MessageBubbleProps) {
  const isUser = role === 'user'
  // System messages use assistant styling (though they're rarely displayed)
  const isAssistant = role === 'assistant' || role === 'system'

  return (
    <div
      className={cn(
        'border-border/50 min-h-8 w-fit rounded-2xl border px-4 py-2',
        isUser && 'bg-primary text-primary-foreground',
        isAssistant && 'bg-popover text-foreground',
        className
      )}
    >
      {children}
    </div>
  )
}
