const LEGENDS = {
  outlines: [
    { label: 'Action', key: 'interactive' },
    { label: 'Text', key: 'text' },
    { label: 'Media', key: 'media' },
    { label: 'Box', key: 'layout' },
    { label: 'Unlabelled', key: 'warning' },
  ],
  spacing: [
    { label: 'Margin', key: 'margin' },
    { label: 'Border', key: 'border' },
    { label: 'Padding', key: 'padding' },
    { label: 'Content', key: 'content' },
    { label: 'Gap', key: 'gap' },
  ],
} as const

export type LegendName = keyof typeof LEGENDS

/**
 * What each colour of a tool stands for: every word is drawn the way the tool draws that thing on the
 * page, as an outline or a fill. Page structure and Layout grid name what they mark.
 */
export function Legend({ id, of }: { id: string; of: LegendName }) {
  return (
    <ul className="gap-tight pt-tight text-muted-foreground flex w-full flex-wrap text-xs" id={id}>
      {LEGENDS[of].map(({ key, label }) => (
        <li className="a63-dev-key px-1.5" data-key={key} key={key}>
          {label}
        </li>
      ))}
    </ul>
  )
}
