import { Component } from 'react'
import type React from 'react'

/**
 * Isolates one widget's load failure to that widget's frame.
 *
 * Without a boundary here a rejected chunk import escapes `use()` all the way
 * to the host's own boundary — the whole OS window or page — taking the entire
 * transcript with it for a failure in one decorative slot.
 */
export class WidgetErrorBoundary extends Component<
  { children: React.ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    // Drop the poisoned cache entry so a later attempt — a remount, or another
    // message rendering the same widget — can retry the import.
    this.props.onError()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
