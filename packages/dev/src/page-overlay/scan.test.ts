import { afterEach, describe, expect, it, vi } from 'vitest'

import { clipAround, measureMarks, parseTracks, scanPage } from './scan'

function mount(html: string, rects: Record<string, [number, number, number, number]> = {}) {
  document.body.innerHTML = html
  for (const element of document.body.querySelectorAll('*')) {
    const rect = rects[element.id]
    if (rect) {
      element.getBoundingClientRect = () => new DOMRect(...rect)
    }
  }
}

const found = (options: { ignore?: string; layout?: boolean; structure?: boolean }) =>
  scanPage({ layout: false, structure: false, ...options }).map(
    ({ element, kind }) => `${kind}:${element.id}`
  )

afterEach(() => {
  document.body.replaceChildren()
})

describe('scanPage', () => {
  it('marks grids, and flex containers with something to lay out', () => {
    mount(`
      <div id="grid" style="display: grid"></div>
      <div id="row" style="display: flex"><i></i><i></i></div>
      <div id="one" style="display: flex"><i></i></div>
      <div id="named" class="flex-1 grid-area"></div>
    `)
    expect(found({ layout: true })).toEqual(['grid:grid', 'flex:row'])
  })

  it('marks page regions and sections, not the header of a section', () => {
    mount(`
      <header id="top"><nav id="nav"></nav></header>
      <main id="main"><section id="part"><header id="title"></header></section></main>
    `)
    expect(found({ structure: true })).toEqual([
      'page:top',
      'page:nav',
      'page:main',
      'section:part',
    ])
  })

  it('marks a centred box with a maximum width once per width', () => {
    const held = 'style="max-width: 600px"'
    mount(
      `<div id="page">
        <div id="outer" ${held}><div id="same" ${held}><p>text</p></div></div>
        <div id="aside" ${held}><p>text</p></div>
      </div>`,
      {
        aside: [0, 0, 600, 100],
        outer: [200, 0, 600, 100],
        page: [0, 0, 1000, 100],
        same: [200, 0, 600, 100],
      }
    )
    expect(found({ structure: true })).toEqual(['container:outer'])
  })

  it('leaves out the ignored panel and the debug layers', () => {
    mount(`
      <div data-panel><section id="panel"></section></div>
      <div class="a63-dev-layer"><section id="layer"></section></div>
    `)
    expect(found({ ignore: '[data-panel]', structure: true })).toEqual([])
  })
})

describe('parseTracks', () => {
  it('reads resolved columns, without line names, empty tracks or keywords', () => {
    expect(parseTracks('[start] 100px 0px [mid end] 200.5px')).toEqual([100, 200.5])
    expect(parseTracks('none')).toEqual([])
    expect(parseTracks('subgrid [a] [b]')).toEqual([])
  })
})

describe('measureMarks', () => {
  const columnsOf = (css: string) => {
    mount(
      `<div id="grid" style="display: grid; grid-template-columns: 100px 100px; column-gap: 20px; ${css}"></div>`,
      { grid: [10, 10, 340, 80] }
    )
    return measureMarks(scanPage({ layout: true, structure: false }))[0]
  }

  it('places the columns inside the padding, with the gap between them', () => {
    const grid = columnsOf('padding: 10px 20px')
    expect(grid?.label).toBe('2 columns')
    expect(grid?.columns).toEqual([
      { height: 60, left: 30, top: 20, width: 100 },
      { height: 60, left: 150, top: 20, width: 100 },
    ])
  })

  it.each([
    ['justify-content: center', [70, 190]],
    ['justify-content: end', [130, 250]],
    ['direction: rtl', [250, 130]],
  ])('follows %s', (css, lefts) => {
    expect(columnsOf(css)?.columns.map(column => column.left)).toEqual(lefts)
  })

  it('names a column of containers once, in the gutter when there is one', () => {
    const held = 'style="max-width: 600px"'
    const boxes = (left: number) => {
      mount(
        `<div id="page"><div id="a" ${held}><i></i></div><div id="b" ${held}><i></i></div></div>`,
        { a: [left, 0, 600, 50], b: [left, 50, 600, 50], page: [0, 0, left * 2 + 600, 100] }
      )
      return measureMarks(scanPage({ layout: false, structure: true }))
    }

    expect(boxes(200).map(mark => mark.label)).toEqual(['container 600', null])
    expect(boxes(200)[0]?.labelOutside).toBe(true)
    expect(boxes(20)[0]?.labelOutside).toBe(false)
  })

  it('leaves out what is off screen', () => {
    mount('<main id="main"></main>', { main: [0, 5000, 100, 100] })
    expect(measureMarks(scanPage({ layout: false, structure: true }))).toEqual([])
  })

  it('leaves out what a window on top hides, and keeps what still shows', () => {
    mount('<main id="main"></main><div id="window"></div>', { main: [0, 0, 100, 100] })
    const over = document.querySelector('#window')
    const marks = scanPage({ layout: false, structure: true })
    const hitTest = vi.fn<() => Element | null>(() => over)
    document.elementFromPoint = hitTest
    expect(measureMarks(marks)).toEqual([])

    hitTest.mockReturnValueOnce(over).mockReturnValue(document.querySelector('#main'))
    expect(measureMarks(marks)).toHaveLength(1)
    Reflect.deleteProperty(document, 'elementFromPoint')
  })
})

describe('clipAround', () => {
  it('cuts the panel out of the page once, though the settings inside it match too', () => {
    mount('<div id="panel"><div id="settings"></div></div>', {
      panel: [10, 20, 30, 40],
      settings: [15, 25, 10, 10],
    })
    expect(clipAround('#panel, #settings')).toMatch(/H0ZM10 20H40V60H10Z"\)$/)
    expect(clipAround('#closed')).toBeUndefined()
  })
})
