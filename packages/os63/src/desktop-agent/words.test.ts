import { expect, it } from 'vitest'
import { findWords } from './words'

const show = (html: string) => {
  const editor = document.body.appendChild(document.createElement('div'))
  editor.innerHTML = html
  return editor
}

it('finds words in one line, through what is set in bold, and each time they are there', () => {
  const editor = show('<p>Oat <b>mi</b>lk</p><ul><li><p>milk, milk</p></li></ul><p>mi</p><p>lk</p>')
  const found = findWords(editor, 'milk')
  expect(found.map(String)).toEqual(['milk', 'milk', 'milk'])
  expect(found[0]?.startContainer.textContent).toBe('mi')
  expect(found[2]?.startOffset).toBe(6)
  expect(findWords(editor, 'milk\nlk')).toEqual([])
})

it('takes every run of spaces as one, as they are read', () => {
  expect(findWords(show('<p>oat \u00a0milk (1.5)</p>'), 'oat milk (1.5)')).toHaveLength(1)
  expect(findWords(show('<p>1x5</p>'), '1.5')).toEqual([])
})

it('finds words in a text with no lines of its own', () => {
  expect(findWords(show('only text'), 'text').map(String)).toEqual(['text'])
})
