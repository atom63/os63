import { Os63Provider } from '@atom63/os63'
import type { Position, Size, WindowState } from '@atom63/os63/windowing'
import {
  useFocusedWindowId,
  useVisibleWindows,
  useWindowManager,
  WindowFrame,
  WindowFrameContainer,
  WindowsContainer,
} from '@atom63/os63/windowing'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useMemo, useState } from 'react'
import {
  CANVAS_SIZE,
  createStoryWindow,
  DEFAULT_WINDOW_POSITION,
  DEFAULT_WINDOW_SIZE,
  getSnappedGeometry,
  StoryCanvas,
  type WindowFrameProps,
} from './shared'

const meta = {
  title: 'OS63 Windowing/Interactive/Frame',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

function InteractiveFrameDemo() {
  const [position, setPosition] = useState<Position>(DEFAULT_WINDOW_POSITION)
  const [size, setSize] = useState<Size>(DEFAULT_WINDOW_SIZE)
  const [state, setState] = useState<WindowState>('normal')

  const win = useMemo(() => createStoryWindow({ position, size, state }), [position, size, state])

  const handleMaximize = () => {
    if (state === 'maximized' || state === 'snapped') {
      setState('normal')
      setPosition(DEFAULT_WINDOW_POSITION)
      setSize(DEFAULT_WINDOW_SIZE)
      return
    }

    setState('maximized')
    setPosition({ x: 0, y: 0 })
    setSize(CANVAS_SIZE)
  }

  const handleSnap: WindowFrameProps['onSnap'] = direction => {
    const geometry = getSnappedGeometry(direction)
    setState('snapped')
    setPosition(geometry.position)
    setSize(geometry.size)
  }

  return (
    <Os63Provider apps={[]}>
      <StoryCanvas>
        <WindowsContainer>
          <WindowFrame
            isFocused
            onClose={() => {}}
            onFocus={() => {}}
            onMaximize={handleMaximize}
            onMinimize={() => setState('minimized')}
            onMove={nextPosition => {
              setState('normal')
              setPosition(nextPosition)
            }}
            onResize={setSize}
            onSnap={handleSnap}
            overviewIndex={0}
            overviewLayout={null}
            overviewTotal={1}
            window={win}
          />
        </WindowsContainer>
      </StoryCanvas>
    </Os63Provider>
  )
}

function StoreConnectedFrameDemo() {
  const openWindow = useWindowManager(state => state.openWindow)
  const closeAllWindows = useWindowManager(state => state.closeAllWindows)
  const windows = useVisibleWindows()
  const focusedWindowId = useFocusedWindowId()

  useEffect(() => {
    closeAllWindows()
    openWindow({
      appId: 'storybook-os63-windowing',
      title: 'WindowFrameContainer',
      position: DEFAULT_WINDOW_POSITION,
      size: DEFAULT_WINDOW_SIZE,
      content: (
        <div className="text-muted-foreground flex h-full items-center justify-center p-6 text-sm">
          Store-connected frame rendered by WindowFrameContainer.
        </div>
      ),
    })

    return () => {
      closeAllWindows()
    }
  }, [closeAllWindows, openWindow])

  return (
    <Os63Provider apps={[]}>
      <StoryCanvas>
        <WindowsContainer>
          {windows.map(({ id }) => (
            <WindowFrameContainer
              focusedWindowId={focusedWindowId}
              key={id}
              overviewIndex={0}
              overviewLayout={null}
              overviewTotal={windows.length}
              windowId={id}
            />
          ))}
        </WindowsContainer>
      </StoryCanvas>
    </Os63Provider>
  )
}

export const Interactive: Story = {
  render: () => <InteractiveFrameDemo />,
}

export const StoreConnectedContainer: Story = {
  render: () => <StoreConnectedFrameDemo />,
}
