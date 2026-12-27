export * from './fixtures'
export {
  WIDGET_HOST_CONTROLS_VISIBILITY_CLASS,
  WIDGET_HOST_OPTIONS_PLACEMENT_CLASS,
  WIDGET_HOST_OPTIONS_VISIBILITY_CLASS,
  WidgetCatalogEmpty,
  WidgetCatalogGrid,
  WidgetCatalogTile,
  WidgetHostDragHandle,
  WidgetHostDragPlaceholder,
  WidgetHostNotFound,
  WidgetHostOptionsButton,
} from './foundation/host'
export { LocalTimeContent, LocalTimeView, LocalTimeWidgetView } from './local-time'
export type { LocalTimeData, LocalTimeWidgetViewProps } from './local-time'
export { LocationContent, LocationView, ZonedClock } from './location'
export type { LocationData, LocationPlace, ZonedClockProps } from './location'
export { StickyNoteContent, StickyNoteView } from './sticky-note'
export type { StickyNoteData } from './sticky-note'
export {
  WeatherContent,
  WeatherView,
  getWeatherDayName,
  getWeatherGradient,
  getWeatherInfo,
  getWeatherTone,
  normalizeOpenMeteoWeather,
  resolveCurrentWeatherCode,
  toWeatherUnit,
} from './weather'
export type {
  OpenMeteoWeatherResponse,
  WeatherCurrent,
  WeatherData,
  WeatherForecastDay,
  WeatherIconDescriptor,
  WeatherTone,
  WeatherUnit,
} from './weather'
export { widgetCatalog } from './widget-catalog'
export type { WidgetCatalogEntry, WidgetId } from './widget-catalog'
export {
  getWidgetSkeletonFace,
  getWidgetSkeletonShapes,
  skeletonShapes,
  WidgetSkeleton,
} from './skeleton'
export type { SkeletonFace, SkeletonShape } from './skeleton'
