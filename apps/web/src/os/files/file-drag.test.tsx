import { createVfsFolder, getVfsItemById, resetVfs } from '@/services/vfs'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { startFileDrag, useFileDrop } from './file-drag'

function Target({ children, folderId }: { children?: React.ReactNode; folderId: string }) {
  const { dropProps, isDropTarget } = useFileDrop(folderId)
  return (
    <div {...dropProps} data-target={isDropTarget} data-testid={folderId}>
      {children}
    </div>
  )
}

let container: HTMLDivElement
let root: Root

function find(id: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(`[data-testid="${id}"]`)
  if (!element) throw new Error(`No ${id}`)
  return element
}

const isTarget = (id: string) => find(id).dataset.target === 'true'

beforeEach(() => {
  localStorage.clear()
  resetVfs()
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

it('only the folder that takes the files is marked, and nothing is after the drop', () => {
  const file = createVfsFolder('desktop')?.id ?? ''
  const inner = createVfsFolder('documents')?.id ?? ''
  act(() =>
    root.render(
      <>
        <div data-testid="file" onDragStart={event => startFileDrag(event, [file])} />
        <Target folderId="documents">
          <Target folderId={inner} />
        </Target>
      </>
    )
  )
  const data = new Map<string, string>()
  const dataTransfer = {
    setData: (type: string, value: string) => data.set(type, value),
    get types() {
      return [...data.keys()]
    },
  }
  const drag = (type: string, id: string) => {
    const event = new Event(type, { bubbles: true, cancelable: true })
    act(() => {
      find(id).dispatchEvent(Object.assign(event, { dataTransfer }))
    })
  }
  drag('dragstart', 'file')
  drag('dragover', 'documents')
  expect(isTarget('documents')).toBe(true)
  drag('dragover', inner)
  expect([isTarget('documents'), isTarget(inner)]).toEqual([false, true])
  drag('drop', inner)
  expect([isTarget('documents'), isTarget(inner)]).toEqual([false, false])
  expect(getVfsItemById(inner)?.children?.map(({ id }) => id)).toEqual([file])
})
