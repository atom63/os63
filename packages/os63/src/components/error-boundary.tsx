import { Icons } from '@atom63/icons/icons'
import {
  Button,
  Empty,
  EmptyErrorDetail,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@atom63/ui-react'
import type { WidgetSize } from '@atom63/ui-react/widgets'
import { WidgetHostErrorFallback } from '@atom63/ui-react/widgets/runtime'
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryBaseProps {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, info: ErrorInfo) => void
}

/**
 * The widget level paints widget chrome while it reports, and widget chrome
 * declares a footprint — so `widgetSize` is required exactly there and
 * unavailable elsewhere, rather than optional everywhere and fabricated.
 */
type ErrorBoundaryProps = ErrorBoundaryBaseProps &
  ({ level: 'widget'; widgetSize: WidgetSize } | { level?: 'app' | 'page'; widgetSize?: never })

interface ErrorBoundaryState {
  error: Error | null
  hasError: boolean
}

const LEVEL_CONFIG = {
  widget: { title: 'Widget failed to load', action: 'Retry' },
  app: { title: 'Something went wrong', action: 'Reload App' },
  page: { title: 'Something went wrong', action: 'Reload Page' },
} as const

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info)
  }

  resetErrorBoundary = () => {
    this.setState({ hasError: false, error: null })
  }

  override render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    if (this.props.fallback) {
      return this.props.fallback
    }

    const level = this.props.level ?? 'app'
    const config = LEVEL_CONFIG[level]

    if (this.props.level === 'widget') {
      return (
        <WidgetHostErrorFallback
          message={this.state.error?.message}
          onRetry={this.resetErrorBoundary}
          size={this.props.widgetSize}
          title={config.title}
        />
      )
    }

    return (
      <Empty className="size-full border-0 p-4">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Icons.alertCircle className="text-destructive-text" />
          </EmptyMedia>
          <EmptyTitle>{config.title}</EmptyTitle>
        </EmptyHeader>
        {this.state.error && <EmptyErrorDetail error={this.state.error.message} />}
        <Button
          tone="neutral"
          variant="ghost"
          size="sm"
          onClick={level === 'page' ? () => globalThis.location.reload() : this.resetErrorBoundary}
        >
          <Icons.refreshCw />
          {config.action}
        </Button>
      </Empty>
    )
  }
}
