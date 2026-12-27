import type { AgentRuntime } from '@atom63/agent'
import { useAgentChromeController, type AgentChromeLabels } from '@atom63/agent/react'
import {
  AgentChatCore,
  type AgentChatCoreProps,
  type AgentChatPresentationProps,
} from '@atom63/agent-chat/react'
import { Button, platformCommands } from '@atom63/ui-react'
import { Trash2 } from 'lucide-react'
import { useRef } from 'react'
import {
  ToolbarButtonGroup,
  useWindowManager,
  useWindowMenu,
  useWindowScroll,
  WindowDialog,
  WindowToolbar,
} from '../windowing/components/window'

export type AgentChatWindowAppProps = AgentChatCoreProps & {
  chromeLabels?: Partial<AgentChromeLabels>
  windowId: string
}

export function AgentChatWindowApp(props: AgentChatWindowAppProps) {
  const { chromeLabels, runtime, windowId, ...presentationProps } = props

  return (
    <AgentChatWindowView
      {...presentationProps}
      chromeLabels={chromeLabels}
      runtime={runtime}
      windowId={windowId}
    />
  )
}

function AgentChatWindowView({
  chromeLabels,
  runtime,
  windowId,
  ...presentationProps
}: AgentChatPresentationProps & {
  chromeLabels?: Partial<AgentChromeLabels>
  runtime: AgentRuntime
  windowId: string
}) {
  const chrome = useAgentChromeController({ labels: chromeLabels, runtime })
  const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
  const messagesContainerRef = useWindowScroll<HTMLDivElement>(windowId, isFocused)
  const rootRef = useRef<HTMLDivElement>(null)
  const closeWindow = useWindowManager(state => state.closeWindow)

  useWindowMenu(windowId, [
    {
      id: 'file',
      label: 'File',
      items: [
        {
          id: 'close',
          label: 'Close Window',
          keys: platformCommands.closeWindow,
          run: () => closeWindow(windowId),
        },
      ],
    },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        {
          id: 'clear',
          label: 'Clear Chat History…',
          disabled: !chrome.canClear,
          run: () => chrome.requestClear(),
        },
      ],
    },
  ])

  const userMessageLabel = chrome.userMessageCount === 1 ? 'message' : 'messages'
  const toolbarLabel = chrome.statusLabel
    ? `${chrome.userMessageCount} ${userMessageLabel} · ${chrome.statusLabel}`
    : `${chrome.userMessageCount} ${userMessageLabel}`

  return (
    <div className="relative flex h-full flex-col overflow-hidden" ref={rootRef}>
      {chrome.messageCount > 0 && (
        <WindowToolbar
          left={<span className="text-muted-foreground ms-2 text-sm">{toolbarLabel}</span>}
          right={
            <ToolbarButtonGroup size="sm">
              {chrome.showClear ? (
                <Button
                  disabled={!chrome.canClear}
                  onClick={() => {
                    chrome.requestClear()
                  }}
                  size="sm"
                  title={chrome.labels.clear}
                  type="button"
                  tone="muted"
                  variant="ghost"
                >
                  <Trash2 aria-hidden className="size-4" />
                  {chrome.labels.clear}
                </Button>
              ) : null}
            </ToolbarButtonGroup>
          }
        />
      )}

      <AgentChatCore
        {...presentationProps}
        runtime={runtime}
        scrollContainerRef={messagesContainerRef}
      />

      <WindowDialog
        cancelLabel={chrome.labels.cancel}
        confirmFocus={() =>
          rootRef.current?.querySelector<HTMLElement>('[data-slot="chat-composer"] textarea') ??
          null
        }
        confirmLabel={chrome.labels.clearConfirm}
        description={chrome.labels.clearDescription}
        onConfirm={() => {
          chrome.confirmClear()
        }}
        onOpenChange={open => {
          if (!open) {
            chrome.cancelClear()
          }
        }}
        open={chrome.clearConfirmationOpen}
        title={chrome.labels.clearTitle}
        variant="destructive"
      />
    </div>
  )
}
