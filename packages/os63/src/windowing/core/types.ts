/**
 * Core types for the OS framework
 */

import type { AppMenu } from '@atom63/ui-react/desktop'
import type { IconName } from '@atom63/icons/icons'
import type React from 'react'

// Window state types
export type WindowState = 'normal' | 'minimized' | 'maximized' | 'snapped'

// Window position and size
export interface Position {
  x: number
  y: number
}

export interface Size {
  height: number
  width: number
}

interface Bounds extends Position, Size {}

export interface LaunchOriginRect extends Bounds {
  source?: 'app-center' | 'command' | 'desktop' | 'dock' | 'system' | 'taskbar'
}

export interface LaunchAppOptions {
  /** The person asked for one more window. Otherwise one that is already open comes to the front. */
  isNewWindow?: boolean
  launchOrigin?: LaunchOriginRect
}

export type SerializableLaunchProps = Record<string, unknown>

interface AppSessionConfig {
  getLaunchProps?: (props: Record<string, unknown>) => SerializableLaunchProps | null
  restore?: boolean
}

type AppMountPolicy = 'unmount-minimized' | 'preserve-minimized'

export interface AppPreviewMetadata {
  icon?: IconName | React.ReactNode
  subtitle?: string
  thumbnail?: string
  title: string
}

interface AppPreviewConfig {
  getIcon?: (props: Record<string, unknown>) => IconName | React.ReactNode | undefined
  getSubtitle?: (props: Record<string, unknown>) => string | undefined
  getThumbnail?: (props: Record<string, unknown>) => string | undefined
  getTitle?: (props: Record<string, unknown>) => string | undefined
}

export interface RecentAppEntry {
  appId: string
  icon: IconName | React.ReactNode
  lastOpenedAt: Date
  name: string
}

export type RecentDocumentKind = 'document' | 'image' | 'markdown'

export interface RecentDocumentEntry {
  appId: string
  id: string
  kind: RecentDocumentKind
  lastOpenedAt: Date
  title: string
  url: string
}

// Window configuration
export interface WindowConfig {
  appId: string
  content?: React.ReactNode
  id?: string // Auto-generated if not provided
  isClosable?: boolean
  isDraggable?: boolean
  isMaximizable?: boolean
  isMinimizable?: boolean
  isResizable?: boolean
  launchOrigin?: LaunchOriginRect
  maxSize?: Size
  menus?: WindowMenus // App-specific menu bar
  metadata?: Record<string, unknown>
  minSize?: Size
  mountPolicy?: AppMountPolicy
  position?: Position | 'center' | 'cascade'
  size?: Size
  state?: WindowState
  title: string
}

// Window instance (with defaults applied)
export interface Window {
  appId: string
  content?: React.ReactNode
  id: string
  isClosable: boolean
  isDraggable: boolean
  isMaximizable: boolean
  isMinimizable: boolean
  isResizable: boolean
  launchOrigin?: LaunchOriginRect
  maxSize: Size
  menus: WindowMenus
  metadata: Record<string, unknown>
  minSize: Size
  mountPolicy: AppMountPolicy
  position: Position
  size: Size
  state: WindowState
  title: string
  zIndex: number
}

// App definition types
export type AppCategory = 'system' | 'content' | 'tool' | 'creative' | 'media' | 'game' | 'utility'

export interface AppDefinition {
  author?: string
  category?: AppCategory
  // Apps can have custom props beyond AppProps
  component: React.ComponentType<any>
  defaultPosition?: 'center' | 'cascade' | Position

  // Window defaults
  defaultSize?: Size
  description: string
  icon: IconName | React.ReactNode
  id: string

  /**
   * What a window opened with these props shows, such as a folder's path. Opening the same thing again
   * brings that window back. An app that goes elsewhere in its window tells `setShownDocument`.
   */
  getDocumentId?: (props: Record<string, unknown>) => string | undefined

  // Dock behavior
  isClosable?: boolean
  isDraggable?: boolean
  /** Opened by the system or by another app: the launcher and Spotlight don't list it. */
  isHelper?: boolean
  /**
   * Whether the window can enter maximized OR snapped geometry. Default `true`.
   * Gates the maximize button, double-click/keyboard maximize, and drag-to-edge
   * maximize/snap (edge-tiling lives behind maximize, matching macOS zoom).
   *
   * Fixed-size utility windows (e.g. Calculator, About This System) set BOTH
   * `isMaximizable: false` AND `isResizable: false` — keep them paired so the
   * window can't be resized via a handle or reshaped via snap/maximize.
   */
  isMaximizable?: boolean
  isMinimizable?: boolean
  isPinned?: boolean // Show in dock even when not running (macOS-style)
  /**
   * Whether a new window opens where the app's last one was, at its size. Default `true`. An app whose
   * windows take the shape of their file says `false`; its windows still come back with the session.
   */
  isPlaceRemembered?: boolean
  /** Whether resize handles are shown and `resizeWindow` is honored. Default `true`. See `isMaximizable` for the fixed-size-utility convention. */
  isResizable?: boolean
  isSingleton?: boolean // Only one instance allowed
  maxSize?: Size
  minSize?: Size
  name: string

  // App capabilities
  permissions?: string[]
  prefetch?: () => void
  mountPolicy?: AppMountPolicy
  preview?: AppPreviewConfig
  session?: AppSessionConfig

  // Metadata
  version?: string
}

export interface AppProps {
  appId: string
  windowId: string
}

/** The commands of a window, which its menus, shortcuts and Spotlight all read. */
export type WindowMenus = AppMenu[]
