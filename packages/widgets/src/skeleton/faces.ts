import { CLOCK_FACE_CLASS } from '../local-time/face'
import { STICKY_NOTE_FACE_CLASS } from '../sticky-note/face'
import { readLastWeatherTone } from '../weather/last-tone'
import type { WidgetId } from '../widget-catalog'

/**
 * The face a widget's skeleton wears, for the widgets whose loaded face is not
 * the plain card: the same class and data attributes the loaded widget puts on
 * its card. `tinted` draws the shapes in the face's own foreground, since grey
 * blocks read as holes on a coloured face.
 */
export interface SkeletonFace {
  attributes?: Record<`data-${string}`, string>
  className?: string
  tinted?: boolean
}

const SKELETON_FACES: Partial<Record<WidgetId, SkeletonFace>> = {
  'local-time': { className: CLOCK_FACE_CLASS, tinted: true },
  'sticky-note': { className: STICKY_NOTE_FACE_CLASS, tinted: true },
}

export function getWidgetSkeletonFace(widgetId: WidgetId): SkeletonFace | undefined {
  // Weather takes its colour from the day's weather, which is not known until the
  // data arrives: open on the last weather seen.
  if (widgetId === 'weather') {
    return {
      attributes: { 'data-weather-tone': readLastWeatherTone(), 'data-widget-kind': widgetId },
      tinted: true,
    }
  }
  return SKELETON_FACES[widgetId]
}
