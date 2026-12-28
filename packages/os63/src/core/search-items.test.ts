import { describe, expect, it } from 'vitest'
import { type SearchItem, searchItems } from './search-items'

const item = (group: string, title: string, keywords?: string): SearchItem => ({
  group,
  icon: null,
  id: `${group}-${title}`,
  keywords,
  onOpen: () => {},
  title,
})

const items = [
  item('Applications', 'Preview'),
  item('Applications', 'Notes'),
  item('System Settings', 'Desktop & Dock', 'size magnification taskbar'),
  item('Documents', 'Résumé.pdf'),
  item('Documents', 'Release notes.pdf'),
  item('Notes', '买菜', '牛奶 鸡蛋'),
]

const search = (query: string) =>
  searchItems(items, query).map(({ items: found, label }) => [
    label,
    ...found.map(({ title }) => title),
  ])

describe('searchItems', () => {
  it('finds nothing without words', () => {
    expect(search('  ')).toEqual([])
    expect(search('zzz')).toEqual([])
  })

  it('puts the best fit first, and the rest under their headings', () => {
    expect(search('notes')).toEqual([
      ['Top Hit', 'Notes'],
      ['Documents', 'Release notes.pdf'],
    ])
    expect(search('re')).toEqual([
      ['Top Hit', 'Résumé.pdf'],
      ['Applications', 'Preview'],
      ['Documents', 'Release notes.pdf'],
    ])
  })

  it('takes words in any case and order, with or without accents', () => {
    expect(search('RESUME')).toEqual([['Top Hit', 'Résumé.pdf']])
    expect(search('dock desk')).toEqual([['Top Hit', 'Desktop & Dock']])
    expect(search('desktop & d')).toEqual([['Top Hit', 'Desktop & Dock']])
  })

  it('looks in the other words too, from their start', () => {
    expect(search('magn')).toEqual([['Top Hit', 'Desktop & Dock']])
    expect(search('gnif')).toEqual([])
    expect(search('蛋')).toEqual([['Top Hit', '买菜']])
  })

  it('does not take one letter in the middle of a word', () => {
    expect(search('v')).toEqual([])
  })

  it('lists five of a kind', () => {
    const many = Array.from({ length: 9 }, (_, index) => item('Documents', `Page ${index}`))
    expect(searchItems(many, 'page').map(group => group.items.length)).toEqual([1, 5])
  })
})
