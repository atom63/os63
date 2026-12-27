import { widgetRegistry } from '@/config/widget-registry'
import { describe, expect, it } from 'vitest'
import { getSystemPrompt } from './get-system-prompt'

describe('getSystemPrompt', () => {
  it('offers exactly the widgets the chat can draw', () => {
    const offered = [...getSystemPrompt().matchAll(/\[WIDGET:([a-z-]+)\]/g)].map(match => match[1])
    expect(offered).toEqual(widgetRegistry.map(widget => widget.id))
  })
})
