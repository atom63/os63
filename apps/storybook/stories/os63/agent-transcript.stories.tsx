import type { AgentMessage } from '@atom63/agent'
import { ChatMessageComponent } from '@atom63/agent-chat/react'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'OS63 Widgets/Agent Transcript',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta

type Story = StoryObj

function message(
  id: string,
  role: AgentMessage['role'],
  text: string,
  minute: number,
  extra: Partial<AgentMessage> = {}
): AgentMessage {
  return {
    createdAt: `2026-06-14T19:${String(minute).padStart(2, '0')}:00.000Z`,
    id,
    parts: [{ text, type: 'text' }],
    role,
    status: 'complete',
    ...extra,
  }
}

const transcript: AgentMessage[] = [
  message('q1', 'user', 'How did you build the OS63 window manager?', 0),
  message(
    'a1',
    'assistant',
    [
      '### Window manager',
      'OS63 keeps every window in one **store**, so focus, stacking and layout come from a single place.',
      '- Windows snap to a grid of `8px` steps',
      '- Focus follows the pointer, raising the window under it',
      '- A closed window remembers its last frame',
      '```ts\nconst win = openWindow({ app: "notes", size: "medium" })\n```',
      '> Motion runs on springs, so a drag hands its speed to the settle.',
      'Want me to show the resize handles next?',
    ].join('\n\n'),
    1
  ),
  message('q2', 'user', 'Yes, and how do they work on touch?', 2),
  message(
    'a2',
    'assistant',
    'Each edge has a **24px** hit area on touch and 8px with a pointer.\n\nThe corners resize both axes at once.',
    3
  ),
  message('q3', 'user', 'Can you compare it with the old version?', 4),
  message('a3', 'assistant', '', 5, {
    error: { code: 'timeout', message: 'The model took too long to answer.', retryable: true },
    status: 'error',
  }),
]

export const Transcript: Story = {
  render: () => (
    <div className="bg-background text-foreground min-h-screen w-full py-6">
      <div className="mx-auto flex max-w-120 flex-col gap-1">
        {transcript.map(item => (
          <ChatMessageComponent key={item.id} message={item} onRetry={() => undefined} />
        ))}
      </div>
    </div>
  ),
}
