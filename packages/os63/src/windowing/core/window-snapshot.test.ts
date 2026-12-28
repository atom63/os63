import { afterEach, describe, expect, it } from 'vitest'
import { captureWindowSnapshot, dropWindowSnapshot, getWindowSnapshot } from './window-snapshot'

describe('the picture of a window', () => {
  afterEach(() => {
    document.body.replaceChildren()
    dropWindowSnapshot('w1')
  })

  it('shows what was typed, and takes no names or ids from the page', () => {
    document.body.innerHTML = `
      <div data-window-id="w1"><div data-slot="window">
        <label id="name">Name</label><textarea name="note"></textarea><iframe src="about:blank"></iframe>
        <svg><linearGradient id="fill"></linearGradient></svg>
      </div></div>`
    const textarea = document.querySelector('textarea')
    if (textarea) textarea.value = 'Milk'
    captureWindowSnapshot('w1')

    const copy = getWindowSnapshot('w1')?.element
    expect(copy?.querySelector('textarea')?.value).toBe('Milk')
    expect(copy?.querySelector('#name, [name], iframe')).toBeNull()
    expect(copy?.querySelector('#fill')).not.toBeNull()
    // The window itself stays as it was.
    expect(document.querySelector('#name, iframe')).not.toBeNull()
  })

  it('is gone once dropped', () => {
    document.body.innerHTML = '<div data-window-id="w1"><div data-slot="window"></div></div>'
    captureWindowSnapshot('w1')
    dropWindowSnapshot('w1')
    expect(getWindowSnapshot('w1')).toBeUndefined()
  })
})
