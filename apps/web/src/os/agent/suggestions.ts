import type { AgentSuggestion, AgentTaskContext } from '@atom63/os63'
import type { OsSystemId } from '@atom63/os63/windowing'

const inDays = (days: number) => {
  const day = new Date()
  day.setDate(day.getDate() + days)
  return day.toLocaleDateString('en-CA')
}

/** Whether a control of the window in front is the chosen one. */
async function isChosen({ call }: AgentTaskContext, control: string): Promise<boolean> {
  const { controls } = (await call('look')) as { controls: { isOn?: boolean; name: string }[] }
  return controls.some(({ isOn, name }) => name === control && isOn === true)
}

const planTrip: AgentSuggestion = {
  id: 'trip',
  run: async ({ call }) => {
    await call('open_app', { app: 'Notes' })
    await call('press', { control: 'New note' }, 'Starting a note')
    await call('write', {
      text: 'Kyoto\nTwo nights near the river.\nRent bikes, see the moss garden early.',
    })
    await call('make_widget', {
      blocks: [
        { date: inDays(14), kind: 'countdown', label: 'Kyoto' },
        { items: ['Book the train', 'Rent bikes', 'Pack light'], kind: 'checklist' },
      ],
      size: 'medium',
      title: 'Kyoto',
    })
    return 'There is a note for the trip, and a widget that counts the days.'
  },
  title: 'Plan a trip to Kyoto',
}

const writeAboutPicture: AgentSuggestion = {
  id: 'writing',
  run: async ({ system, call }) => {
    await call('open_app', { app: system === 'windows' ? 'File Explorer' : 'Finder' })
    await call('press', { control: 'Pictures' }, 'Looking for a picture')
    await call('press', { control: 'Daybreak Light.webp', twice: true }, 'Opening Daybreak')
    await call('move_window', { app: 'Preview', place: 'right' })
    await call('open_app', { app: 'Notes' })
    await call('move_window', { app: 'Notes', place: 'left' })
    await call('press', { control: 'New note' }, 'Starting a note')
    await call('write', {
      text: 'Daybreak\nBlue arches open out from a low orange sun.\nThe light is warm at the bottom, and each arch is a deeper blue than the last.\nIt would sit well behind a title: the top is almost empty.',
    })
    return 'Your note about Daybreak is on the left, with the picture beside it.'
  },
  title: 'Write about a picture',
}

const tryLook: AgentSuggestion = {
  id: 'look',
  run: async context => {
    const { system, call } = context
    const page = system === 'windows' ? 'Personalization' : 'Appearance'
    await call('open_app', { app: 'Settings' })
    await call('press', { control: page }, `Opening ${page}`)
    const mode = (await isChosen(context, 'Dark')) ? 'Light' : 'Dark'
    await call('press', { control: mode })
    await call('press', { control: 'Orange' })
    await call('press', { control: 'Graphite' })
    await call('window_button', { action: 'close', app: 'Settings' })
    return `It is ${mode.toLowerCase()} now, with an orange accent and graphite icons.`
  },
  title: 'Try another look',
}

const switchSystem = (system: OsSystemId): AgentSuggestion => {
  const other = system === 'windows' ? 'macOS' : 'Windows'
  return {
    id: 'system',
    run: async ({ call }) => {
      await call('open_app', { app: 'Settings' })
      await call('press', { control: 'Atom63' }, 'Opening Atom63')
      await call('press', { control: other }, `Switching to ${other}`)
      return `This is the same desktop the ${other} way.`
    },
    title: `Show me this as ${other}`,
  }
}

/** Tasks anyone can watch. Their steps are written out, and go through the same tools a model uses. */
export const getAgentSuggestions = (system: OsSystemId): readonly AgentSuggestion[] => [
  planTrip,
  writeAboutPicture,
  tryLook,
  switchSystem(system),
]
