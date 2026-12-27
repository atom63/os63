import { LOCKUP, SYMBOL_SMALL_SVG, SYMBOL_SVG, WORDMARK_SVG } from './primitives.generated'
import type { SvgData } from './primitives.generated'

function aspect({ viewBox }: SvgData) {
  const [, , width, height] = viewBox.split(' ').map(Number)
  return width / height
}

function clsx(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(' ')
}

// The drawings touch their view box, which a browser clips to whole pixels at a fractional size.
const UNCLIPPED = 'overflow-visible'

/** Below this height in px the symbol is the small-size drawing. */
const STANDARD_SYMBOL_MIN = 32

function LogoSymbol({ size }: { size: number }) {
  const { path } = size < STANDARD_SYMBOL_MIN ? SYMBOL_SMALL_SVG : SYMBOL_SVG
  return <path d={path} fill="currentColor" fillRule="evenodd" />
}

function LogoWordmark() {
  return <path d={WORDMARK_SVG.path} fill="currentColor" fillRule="evenodd" />
}

function SymbolSvg({ className, size }: { className?: string; size: number }) {
  return (
    <svg
      className={clsx(UNCLIPPED, className)}
      fill="none"
      height={size}
      viewBox={SYMBOL_SVG.viewBox}
      width={size * aspect(SYMBOL_SVG)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>ATOM63</title>
      <LogoSymbol size={size} />
    </svg>
  )
}

function WordmarkSvg({ className, height }: { className?: string; height: number }) {
  return (
    <svg
      className={clsx(UNCLIPPED, className)}
      fill="none"
      height={height}
      viewBox={WORDMARK_SVG.viewBox}
      width={height * aspect(WORDMARK_SVG)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>ATOM63</title>
      <LogoWordmark />
    </svg>
  )
}

interface AppLogoProps {
  className?: string
  colored?: boolean
  /** The symbol's height in px; the wordmark and gap scale from it. */
  height?: number
  variant?: 'horizontal' | 'symbol' | 'vertical' | 'wordmark'
}

export function AppLogo({
  variant = 'horizontal',
  height = 32,
  colored = false,
  className,
}: AppLogoProps) {
  const symbolClass = colored ? 'text-(--a63-text-accent)' : undefined

  switch (variant) {
    case 'horizontal':
      return (
        <div
          className={clsx('inline-flex items-center', className)}
          style={{ gap: height * LOCKUP.horizontal.gap }}
        >
          <SymbolSvg className={symbolClass} size={height} />
          <WordmarkSvg height={height * LOCKUP.horizontal.wordmarkHeight} />
        </div>
      )

    case 'vertical':
      return (
        <div
          className={clsx('inline-flex flex-col items-center', className)}
          style={{ gap: height * LOCKUP.vertical.gap }}
        >
          <SymbolSvg className={symbolClass} size={height} />
          <WordmarkSvg height={height * LOCKUP.vertical.wordmarkHeight} />
        </div>
      )

    case 'symbol':
      return <SymbolSvg className={clsx(symbolClass, className)} size={height} />

    case 'wordmark':
      return <WordmarkSvg className={className} height={height} />

    default:
      return null
  }
}
