import { Icon as IconifyReact } from '@iconify/react'
import type { LucideIcon, LucideProps } from 'lucide-react'
import { type ComponentProps, forwardRef } from 'react'

export type AppIcon = LucideIcon
export type LucideIconType = AppIcon

export type IconName = keyof typeof iconMap

const createIconifyIcon = (iconName: string): AppIcon => {
  const IconifyIcon = forwardRef<SVGSVGElement, LucideProps>(
    (
      {
        absoluteStrokeWidth: _absoluteStrokeWidth,
        className,
        color,
        height,
        size,
        strokeWidth: _strokeWidth,
        style,
        width,
        ...props
      },
      ref
    ) => {
      const look = { className, style }
      return (
        <IconifyReact
          {...(props as ComponentProps<typeof IconifyReact>)}
          {...look}
          color={color}
          // An icon is drawn once its shape has come. Until then it takes the same room.
          fallback={
            <svg
              {...look}
              aria-hidden
              height={height ?? size ?? '1em'}
              viewBox="0 0 24 24"
              width={width ?? size ?? '1em'}
            />
          }
          height={height ?? size}
          icon={iconName}
          ref={ref}
          width={width ?? size}
        />
      )
    }
  )

  IconifyIcon.displayName = `IconifyIcon(${iconName})`
  return IconifyIcon
}

// ---------------------------------------------------------------------------
// Source helpers — 3 core libraries + specialty
// ---------------------------------------------------------------------------
// 1. Material Symbols Rounded (primary UI)
const materialSymbol = (name: string) => createIconifyIcon(`material-symbols:${name}`)
const materialSymbolOutline = (name: string) =>
  createIconifyIcon(`material-symbols:${name}-outline`)

// 2. Phosphor Duotone (app icons + decorative duotone)
const phosphor = (name: string) => createIconifyIcon(`ph:${name}`)

// 3. Brand marks (simple-icons for monochrome, logos for full-color)
const simpleIcon = (name: string) => createIconifyIcon(`simple-icons:${name}`)
const brandLogo = (name: string) => createIconifyIcon(`logos:${name}`)

// Specialty: meteocons (animated weather), line-md (animated decorative)
const meteocon = (name: string) => createIconifyIcon(`meteocons:${name}`)

const iconMap = {
  // ---------------------------------------------------------------------------
  // Core UI — Material Symbols Rounded
  // ---------------------------------------------------------------------------
  close: materialSymbol('close'),
  check: materialSymbol('check'),
  add: materialSymbol('add'),
  minus: materialSymbol('remove'),
  plus: materialSymbol('add'),
  search: materialSymbol('search'),
  searchOff: materialSymbol('search-off'),
  searchX: materialSymbol('search-off'),
  /** The agent: a pointer that is not yours. */
  agentPointer: materialSymbol('arrow-selector-tool'),
  settings: materialSymbol('settings'),
  settings2: materialSymbol('tune'),
  slidersHorizontal: materialSymbol('tune'),
  controlCenter: materialSymbol('page-info'),
  home: materialSymbol('home'),
  edit: materialSymbol('edit'),
  trash: materialSymbol('delete'),
  trash2: materialSymbol('delete'),
  download: materialSymbol('download'),
  upload: materialSymbol('upload'),
  copy: materialSymbol('content-copy'),
  paste: materialSymbol('content-paste'),
  save: materialSymbol('save'),
  refresh: materialSymbol('refresh'),
  refreshCw: materialSymbol('refresh'),
  refreshCcw: materialSymbol('refresh'),
  reset: materialSymbol('restart-alt'),
  undo: materialSymbol('undo'),
  restore: materialSymbol('restore-from-trash'),
  redo: materialSymbol('redo'),
  link: materialSymbol('link'),
  print: materialSymbol('print'),
  share: materialSymbol('share'),

  // Navigation arrows
  chevronLeft: materialSymbol('chevron-left'),
  chevronRight: materialSymbol('chevron-right'),
  chevronUp: materialSymbol('expand-less'),
  chevronDown: materialSymbol('expand-more'),
  chevronDownLets: materialSymbol('keyboard-arrow-down'),
  chevronFirst: materialSymbol('first-page'),
  chevronLast: materialSymbol('last-page'),
  chevronsUpDown: materialSymbol('unfold-more'),
  chevronsUp: materialSymbol('keyboard-double-arrow-up'),
  chevronsDown: materialSymbol('keyboard-double-arrow-down'),
  arrowLeft: materialSymbol('arrow-back'),
  arrowRight: materialSymbol('arrow-forward'),
  /** Filled ▶ triangle (`material-symbols:arrow-right`) — outline trees / minimal rows. */
  arrowRightFill: materialSymbol('arrow-right'),
  arrowUp: materialSymbol('arrow-upward'),
  arrowDown: materialSymbol('arrow-downward'),
  arrowUpRight: materialSymbol('north-east'),
  /** Location-style link indicator (`near_me`) — external / outbound row affordance. */
  nearMe: materialSymbol('near-me'),
  arrowRightLeft: materialSymbol('swap-horiz'),
  arrowUpDown: materialSymbol('swap-vert'),
  arrowLeftAlt: materialSymbol('arrow-back'),
  arrowRightAlt: materialSymbol('arrow-forward'),
  arrowLeftLinear: materialSymbol('arrow-back'),
  arrowRightLinear: materialSymbol('arrow-forward'),
  externalLink: materialSymbol('open-in-new'),
  externalLinkAlt: materialSymbol('north-east'),
  /** Solid • (`fiber_manual_record`) — tree section markers. */
  fiberManualRecord: materialSymbol('fiber-manual-record'),
  /** Hollow ○ outline — preferred for quiet tree section markers. */
  fiberManualRecordOutline: materialSymbolOutline('fiber-manual-record'),

  // Layout & view
  hamburger: materialSymbol('menu'),
  sidebar: materialSymbol('left-panel-open'),
  dashboard: materialSymbol('dashboard'),
  layoutGrid: materialSymbol('grid-view'),
  grid2X2: materialSymbol('grid-view'),
  layoutList: materialSymbol('view-list'),
  grid: materialSymbol('grid-4x4'),
  /** Guide / grid-lines toggle (`border_vertical`). */
  borderVertical: materialSymbol('border-vertical'),
  list: materialSymbol('list'),
  columns3: materialSymbol('view-column'),
  rows: materialSymbol('table-rows'),
  layout: materialSymbol('grid-view'),
  listFilter: materialSymbol('filter-list'),
  filter: materialSymbol('filter-alt'),
  ellipsis: materialSymbol('more-horiz'),
  more: materialSymbol('more-horiz'),
  moreHorizontal: materialSymbol('more-horiz'),
  moreVertical: materialSymbol('more-vert'),
  layers: materialSymbol('layers'),

  // Window controls
  minimize: materialSymbol('minimize'),
  maximize: materialSymbol('open-in-full'),
  appWindow: materialSymbol('web-asset'),
  fullscreenSquare: materialSymbol('fullscreen'),
  maximizeSquare: materialSymbol('fullscreen'),
  windowClose: materialSymbol('close'),
  windowMinimize: materialSymbol('remove'),
  windowRestore: materialSymbol('collapse-content'),
  windowMaximize: materialSymbol('expand-content'),

  // Zoom
  zoomIn: materialSymbol('zoom-in'),
  zoomOut: materialSymbol('zoom-out'),

  // Theme
  sun: materialSymbol('light-mode'),
  /** A disc, half filled: the switch between light and dark. */
  appearance: materialSymbol('contrast'),
  moon: materialSymbol('dark-mode'),
  wbSunny: materialSymbol('wb-sunny'),
  sunny: materialSymbol('sunny'),

  // User & auth
  user: materialSymbol('person'),
  users: materialSymbol('group'),
  logOut: materialSymbol('logout'),
  lock: materialSymbol('lock'),
  shield: materialSymbol('shield'),
  keyRound: materialSymbol('key'),

  // Communication
  mail: materialSymbol('mail'),
  send: materialSymbol('send'),
  messageSquare: materialSymbol('chat-bubble'),
  messageSquareText: materialSymbol('chat-bubble'),
  messageSquarePlus: materialSymbol('add-comment'),
  messages: materialSymbol('forum'),
  bell: materialSymbol('notifications'),
  inbox: materialSymbol('inbox'),

  // Status & feedback
  info: materialSymbol('info'),
  helpCircle: materialSymbol('help'),
  circle: materialSymbol('circle'),
  circleHelp: materialSymbol('help'),
  alertCircle: materialSymbol('error'),
  circleAlert: materialSymbol('warning'),
  alertTriangle: materialSymbol('warning'),
  checkCircle: materialSymbol('check-circle'),
  circleX: materialSymbol('cancel'),
  checkSquare: materialSymbol('check-box'),
  square: materialSymbol('check-box-outline-blank'),
  /** Selected radio (`radio_button_checked`). */
  radioButtonChecked: materialSymbol('radio-button-checked'),
  /** Indeterminate / partial radio (`radio_button_partial`). */
  radioButtonPartial: materialSymbol('radio-button-partial'),
  /** Empty / unchecked radio (`radio_button_unchecked`). */
  radioButtonEmpty: materialSymbol('radio-button-unchecked'),
  /** Density: sparse list lines (`view_headline`). */
  viewHeadline: materialSymbol('view-headline'),
  /** Density: structured stream blocks (`view_stream`). */
  viewStream: materialSymbol('view-stream'),
  /** Density: visual / image mode (`imagesmode`). */
  imagesMode: materialSymbol('imagesmode'),
  thumbsUp: materialSymbol('thumb-up'),
  thumbsDown: materialSymbol('thumb-down'),
  flag: materialSymbol('flag'),

  // Media & audio
  play: materialSymbol('play-arrow'),
  playCircle: materialSymbol('play-circle'),
  pause: materialSymbol('pause'),
  stop: materialSymbol('stop'),
  skipNext: materialSymbol('skip-next'),
  skipPrevious: materialSymbol('skip-previous'),
  repeat: materialSymbol('repeat'),
  shuffle: materialSymbol('shuffle'),
  musicNote: materialSymbol('music-note'),
  musicOne: materialSymbol('music-note'),
  album: materialSymbol('album'),
  audioFile: materialSymbol('audio-file'),
  mic: materialSymbol('mic'),
  volumeOff: materialSymbol('volume-off'),
  speaker: materialSymbol('speaker'),
  equalizer: materialSymbol('equalizer'),
  waveform: materialSymbol('graphic-eq'),
  queueMusic: materialSymbol('queue-music'),
  playlist: materialSymbol('playlist-play'),
  radio: materialSymbol('radio'),
  podcast: materialSymbol('podcasts'),

  // Content & files
  folder: materialSymbol('folder'),
  folderOpen: materialSymbol('folder-open'),
  folderPlus: materialSymbol('create-new-folder'),
  folderShared: materialSymbol('folder-shared'),
  file: materialSymbol('description'),
  fileText: materialSymbol('description'),
  fileSearch: materialSymbol('find-in-page'),
  fileImage: materialSymbol('photo-library'),
  fileVideo: materialSymbol('video-library'),
  fileAudio: materialSymbol('audio-file'),
  fileCode: materialSymbol('code-blocks'),
  fileArchive: materialSymbol('folder-zip'),
  fileSpreadsheet: materialSymbol('table-chart'),
  filePresent: materialSymbol('file-present'),
  fileCopy: materialSymbol('file-copy'),
  image: materialSymbol('image'),
  photo: materialSymbol('photo'),
  movie: materialSymbol('movie'),
  videocam: materialSymbol('videocam'),
  code: materialSymbol('code'),
  book: materialSymbol('book'),
  bookOpen: materialSymbol('menu-book'),
  bookOpenText: materialSymbol('auto-stories'),
  bookmark: materialSymbol('bookmark'),
  tag: materialSymbol('label'),
  paperclip: materialSymbol('attach-file'),
  import: materialSymbol('move-to-inbox'),
  export: materialSymbol('output'),
  globe: materialSymbol('language'),
  rename: materialSymbol('drive-file-rename-outline'),
  selectAll: materialSymbol('select-all'),
  sort: materialSymbol('sort'),
  createFolder: materialSymbol('create-new-folder'),

  // Text formatting
  type: materialSymbol('text-format'),
  bold: materialSymbol('format-bold'),
  italic: materialSymbol('format-italic'),
  underline: materialSymbol('format-underlined'),

  // Data & visualization
  barChart3: materialSymbol('bar-chart'),
  lineChart: materialSymbol('show-chart'),
  activitySquare: materialSymbol('monitoring'),
  database: materialSymbol('database'),
  variable: materialSymbol('data-object'),

  // Time
  calendar: materialSymbol('calendar-today'),
  clock: materialSymbol('schedule'),
  timer: materialSymbol('timer'),

  // Misc UI
  eye: materialSymbol('visibility'),
  heart: materialSymbol('favorite'),
  sparkles: materialSymbol('auto-awesome'),
  zap: materialSymbol('bolt'),
  target: materialSymbol('target'),
  compass: materialSymbol('explore'),
  palette: materialSymbol('palette'),
  scanner: materialSymbol('document-scanner'),
  scanLine: materialSymbol('document-scanner'),

  // Domain
  building2: materialSymbol('apartment'),
  briefcase: materialSymbol('business-center'),
  billing: materialSymbol('credit-card'),
  store: materialSymbol('store'),
  package: materialSymbol('inventory-2'),
  packageSearch: materialSymbol('inventory-2'),
  laptop: materialSymbol('laptop-mac'),
  monitor: materialSymbol('desktop-windows'),
  headphones: materialSymbol('headphones'),
  languages: materialSymbol('translate'),
  puzzle: materialSymbol('extension'),

  // Dev & science
  atom: materialSymbol('science'),
  flask: materialSymbol('science'),
  atSign: materialSymbol('alternate-email'),
  bot: materialSymbol('smart-toy'),
  brain: materialSymbol('psychology'),
  circuitBoard: materialSymbol('developer-board'),
  cloudCog: materialSymbol('cloud-sync'),
  draftingCompass: materialSymbol('architecture'),
  gitBranch: materialSymbol('account-tree'),
  wrench: materialSymbol('build'),
  codesandbox: materialSymbol('deployed-code'),

  // System tray & hardware
  wifi: materialSymbol('network-wifi'),
  wifiFull: materialSymbol('wifi-rounded'),
  wifiOff: materialSymbol('wifi-off'),
  bluetooth: materialSymbol('bluetooth'),
  bluetoothDisabled: materialSymbol('bluetooth-disabled'),
  battery: materialSymbol('battery-android-frame-4'),
  batteryFull: materialSymbol('battery-android-frame-full'),
  batteryLow: materialSymbol('battery-android-frame-1'),
  batteryCharging: materialSymbol('battery-android-frame-bolt'),
  power: materialSymbol('power-settings-new'),
  brightness: materialSymbol('brightness-6'),
  nightlight: materialSymbol('nightlight'),
  airplaneMode: materialSymbol('flight'),
  location: materialSymbol('location-on'),
  locationOff: materialSymbol('location-off'),
  storage: materialSymbol('storage'),
  memory: materialSymbol('memory'),
  usb: materialSymbol('usb'),
  cast: materialSymbol('cast'),
  screenShare: materialSymbol('screen-share'),
  timeline: materialSymbol('timeline'),
  hideImage: materialSymbol('hide-image'),
  doNotDisturb: materialSymbol('do-not-disturb-on'),
  notifications: materialSymbol('notifications'),
  notificationsOff: materialSymbol('notifications-off'),

  // Loading states
  spinner: materialSymbol('progress-activity'),
  loader2: materialSymbol('progress-activity'),
  threeDotsLoading: createIconifyIcon('eos-icons:three-dots-loading'),

  // Slides toolbar
  coPresent: materialSymbol('co-present'),
  downloadMinimal: materialSymbol('download'),
  arrowRightBold: materialSymbol('arrow-forward'),
  heartBold: materialSymbol('favorite'),
  playBold: materialSymbol('play-arrow'),
  phoneBold: materialSymbol('phone-iphone'),
  starBold: materialSymbol('star'),
  flame: materialSymbol('local-fire-department'),
  animation: materialSymbol('animation'),

  // Outline variants
  arrowLeftOutline: materialSymbol('arrow-back'),
  sidebarOutline: materialSymbolOutline('left-panel-open'),
  refreshOutline: materialSymbol('refresh'),
  layoutGridOutline: materialSymbolOutline('grid-view'),
  gridOutline: materialSymbolOutline('grid-on'),
  slidersHorizontalOutline: materialSymbol('tune'),
  coPresentOutline: materialSymbolOutline('co-present'),
  fullscreenSquareOutline: materialSymbol('fullscreen'),
  bookOpenOutline: materialSymbolOutline('menu-book'),
  linkOutline: materialSymbol('link'),
  printOutline: materialSymbolOutline('print'),
  lockOutline: materialSymbolOutline('lock'),
  chevronLeftOutline: materialSymbol('chevron-left'),
  chevronRightOutline: materialSymbol('chevron-right'),

  // ---------------------------------------------------------------------------
  // File type icons — mapped from VfsFileType for Finder and file displays
  // ---------------------------------------------------------------------------
  fileTypeFolder: materialSymbol('folder'),
  fileTypeImage: materialSymbol('image'),
  fileTypeVideo: materialSymbol('movie'),
  fileTypeAudio: materialSymbol('audio-file'),
  fileTypePdf: materialSymbol('picture-as-pdf'),
  fileTypeDocument: materialSymbol('description'),
  fileTypeMarkdown: materialSymbol('article'),
  fileTypeCode: materialSymbol('code'),
  fileTypeArchive: materialSymbol('folder-zip'),
  fileTypePresentation: materialSymbol('slideshow'),
  fileTypeUnknown: materialSymbol('draft'),

  // ---------------------------------------------------------------------------
  // App icons — Phosphor Duotone
  // ---------------------------------------------------------------------------
  appAgentChat: phosphor('chat-circle-dots-duotone'),
  appCalculator: phosphor('calculator-duotone'),
  appCenter: phosphor('app-window-duotone'),
  appDashboard: phosphor('compass-duotone'),
  appDocument: phosphor('file-duotone'),
  appFinder: phosphor('folder-open-duotone'),
  appGallery: phosphor('image-square-duotone'),
  appInfo: phosphor('info-duotone'),
  appLibrary: phosphor('books-duotone'),
  appMusic: phosphor('music-notes-duotone'),
  appNotes: phosphor('note-pencil-duotone'),
  appPaint: phosphor('palette-duotone'),
  appResume: phosphor('identification-card-duotone'),
  appSettings: phosphor('gear-six-duotone'),
  appSlides: phosphor('presentation-chart-duotone'),
  appSoundboard: phosphor('waveform-duotone'),
  appStartMenu: phosphor('squares-four-duotone'),
  appTimeline: phosphor('clock-duotone'),
  appWidgets: phosphor('grid-four-duotone'),
  appTaskview: phosphor('browsers-duotone'),

  // Decorative duotone — Phosphor
  sunDuotone: phosphor('sun-duotone'),
  moonDuotone: phosphor('moon-duotone'),
  settingsDuotone: phosphor('gear-six-duotone'),
  widgetDuotone: phosphor('grid-four-duotone'),
  blogAll: phosphor('stack-duotone'),
  blogWritings: phosphor('pen-nib-duotone'),
  blogDesign: phosphor('palette-duotone'),
  libraryPalette: phosphor('palette-duotone'),
  libraryWidget: phosphor('grid-four-duotone'),

  // ---------------------------------------------------------------------------
  // Animated — line-md (decorative, no alternative)
  // ---------------------------------------------------------------------------
  githubLoop: createIconifyIcon('line-md:github-loop'),
  coffeeLoop: createIconifyIcon('line-md:coffee-half-empty-twotone-loop'),

  // ---------------------------------------------------------------------------
  // Brand & social — simple-icons (monochrome) + logos (full-color)
  // ---------------------------------------------------------------------------
  discord: simpleIcon('discord'),
  gitHub: simpleIcon('github'),
  github: simpleIcon('github'),
  google: simpleIcon('google'),
  apple: simpleIcon('apple'),
  paypal: simpleIcon('paypal'),
  behance: simpleIcon('behance'),
  instagram: simpleIcon('instagram'),
  youtube: simpleIcon('youtube'),
  linkedin: simpleIcon('linkedin'),
  twitter: createIconifyIcon('fa7-brands:x-twitter'),
  xiaohongshu: simpleIcon('xiaohongshu'),
  opensea: simpleIcon('opensea'),
  windows: brandLogo('microsoft-windows-icon'),
  microsoft: brandLogo('microsoft-icon'),

  // Content categories
  award: materialSymbol('emoji-events'),
  exhibition: materialSymbol('brush'),
  interview: materialSymbol('mic'),
  onlineFeature: materialSymbol('verified'),
  publication: materialSymbol('menu-book'),
  mentorship: materialSymbol('handshake'),
  /** Alias for ADPList / mentor profile links */
  adplist: materialSymbol('handshake'),
  jury: materialSymbol('account-box'),
  membership: materialSymbol('loyalty'),
  pressRelease: materialSymbol('newspaper'),
  workInMedia: materialSymbol('tv'),

  // Tech stack logos — full-color brand marks
  logoReact: brandLogo('react'),
  logoNextjs: brandLogo('nextjs-icon'),
  logoTypescript: brandLogo('typescript-icon'),
  logoTailwind: brandLogo('tailwindcss-icon'),
  logoShadcn: simpleIcon('shadcnui'),
  logoCss: brandLogo('css-3'),
  logoFigma: brandLogo('figma'),
  logoGit: brandLogo('git-icon'),
  logoMotion: createIconifyIcon('bxl:motion-js'),
  logoRive: simpleIcon('rive'),
  logoCinema4d: simpleIcon('cinema4d'),
  logoHoudini: createIconifyIcon('file-icons:houdini'),
  logoApple: brandLogo('apple'),

  // ---------------------------------------------------------------------------
  // Weather — meteocons (animated specialty)
  // ---------------------------------------------------------------------------
  weatherClearDay: meteocon('clear-day-fill'),
  weatherClearNight: meteocon('clear-night-fill'),
  weatherPartlyCloudyDay: meteocon('partly-cloudy-day-fill'),
  weatherPartlyCloudyNight: meteocon('partly-cloudy-night-fill'),
  weatherCloudy: meteocon('cloudy-fill'),
  weatherFog: meteocon('fog-fill'),
  weatherDrizzle: meteocon('drizzle-fill'),
  weatherRain: meteocon('rain-fill'),
  weatherSnow: meteocon('snow-fill'),
  weatherThunder: meteocon('thunderstorms-fill'),
} as const

export const Icons = iconMap

// ---------------------------------------------------------------------------
// File type → IconName resolver
// Maps VfsFileType strings to their registry icon name.
// Usage: Icons[fileTypeIcons[item.type]] instead of MaterialIcon + getFileTypeIcon()
// ---------------------------------------------------------------------------
export const fileTypeIcons = {
  folder: 'fileTypeFolder',
  image: 'fileTypeImage',
  video: 'fileTypeVideo',
  audio: 'fileTypeAudio',
  pdf: 'fileTypePdf',
  document: 'fileTypeDocument',
  markdown: 'fileTypeMarkdown',
  code: 'fileTypeCode',
  archive: 'fileTypeArchive',
  presentation: 'fileTypePresentation',
  unknown: 'fileTypeUnknown',
} as const satisfies Record<string, IconName>
