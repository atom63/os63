import { TOKEN_TYPES } from './catalog.generated'

const VAR_START = /var\(\s*(--[\w-]+)\s*(,)?/g
const PSEUDO_ELEMENT =
  /::?(before|after|placeholder|selection|marker|backdrop|-webkit-[\w-]+|-moz-[\w-]+)(\([^)]*\))?/g

/**
 * The tokens a piece of CSS takes its values from. A fallback counts only where the property before it
 * has no value.
 */
export function readVars(css: string, hasValue: (property: string) => boolean): string[] {
  const names: string[] = []
  VAR_START.lastIndex = 0
  const pattern = new RegExp(VAR_START)
  for (let match = pattern.exec(css); match; match = pattern.exec(css)) {
    const [, name, comma] = match
    if (!name) continue
    names.push(name)
    if (!comma || !hasValue(name)) continue
    let depth = 1
    let end = pattern.lastIndex
    for (; end < css.length && depth > 0; end++) {
      if (css[end] === '(') depth++
      else if (css[end] === ')') depth--
    }
    pattern.lastIndex = end
  }
  return names
}

function matchesNow(element: Element, selector: string): boolean {
  try {
    return element.matches(selector.replaceAll(PSEUDO_ELEMENT, '') || '*')
  } catch {
    return false
  }
}

/** The elements the component draws: its root and its own parts, not what stands inside them. */
function getOwnElements(root: Element, name: string): Element[] {
  const parts = root.querySelectorAll(`[class*="a63-${name}-"]`)
  const isOwn = (element: Element) => element.closest(`.a63-${name}`) === root
  return [root, ...Array.from(parts).filter(part => isOwn(part) || !root.matches(`.a63-${name}`))]
}

const TYPE_ORDER = ['color', 'radius', 'spacing', 'shadow', 'blur']

/** The public tokens the component's own styles use for this very element, as it stands there now. */
export function readTokens(root: Element, name: string): string[] {
  // A SearchField is drawn as an InputGroup, for one: the same element carries both names.
  const names = Array.from(root.classList).flatMap(
    item => /^a63-([A-Z][A-Za-z]*)$/.exec(item)?.[1] ?? []
  )
  if (!names.includes(name)) names.push(name)
  const elements = names.flatMap(item => getOwnElements(root, item))
  const values = getComputedStyle(root)
  const hasValue = (property: string) => values.getPropertyValue(property).trim() !== ''
  const found = new Set<string>()

  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) {
        const { cssText, selectorText } = rule
        if (
          !names.some(item => selectorText.includes(`a63-${item}`)) ||
          !cssText.includes('--a63-')
        )
          continue
        if (!elements.some(element => matchesNow(element, selectorText))) continue
        for (const token of readVars(cssText, hasValue)) if (token in TOKEN_TYPES) found.add(token)
      } else if ('cssRules' in rule) {
        if (rule instanceof CSSMediaRule && !window.matchMedia(rule.conditionText).matches) continue
        visit(rule.cssRules as CSSRuleList)
      }
    }
  }
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules)
    } catch {
      // A sheet from another site keeps its rules to itself.
    }
  }
  const order = (token: string) => TYPE_ORDER.indexOf(TOKEN_TYPES[token] ?? '')
  return [...found].sort((a, b) => order(a) - order(b) || a.localeCompare(b))
}
