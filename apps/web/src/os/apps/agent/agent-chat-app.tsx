import { widgetRegistry } from '@/config/widget-registry'
import {
  OS63_AGENT_SUGGESTED_PROMPTS,
  OS63_AGENT_WELCOME,
  os63AgentRuntime,
} from '@/features/agent'
import type { AppProps } from '@/os/types'
import { AgentChatWindowApp } from '@atom63/os63/agent'
import { withWidgetViewport } from '@atom63/ui-react/widgets'

/**
 * Give every chat widget its own viewport.
 *
 * The desktop places tiles in a `WidgetViewport` itself, so `widgetRegistry`
 * entries are deliberately unwrapped — wrapping them there would nest two
 * viewports and scale the composition twice. Chat has no grid to hang the unit
 * on, so it wraps at its own boundary instead; without `--widget-u` a widget
 * renders its 256 design-px canvas at 1:1 and the shell clips the overflow.
 */
const chatWidgetRegistry = widgetRegistry.map(definition => ({
  ...definition,
  component: () => definition.component().then(withWidgetViewport),
}))

export function AgentChatApp({ windowId }: AppProps) {
  return (
    <div className="h-full" data-slot="agent-chat-app">
      <AgentChatWindowApp
        runtime={os63AgentRuntime}
        suggestedPrompts={OS63_AGENT_SUGGESTED_PROMPTS}
        welcomeMessage={OS63_AGENT_WELCOME}
        widgetRegistry={chatWidgetRegistry}
        windowId={windowId}
      />
    </div>
  )
}
