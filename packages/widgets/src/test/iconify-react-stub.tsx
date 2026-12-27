import { createElement, type ComponentPropsWithoutRef, forwardRef } from 'react'

/**
 * Sync stub for @iconify/react in Vitest.
 * Real Iconify schedules async loads that setState after jsdom teardown.
 */
export const Icon = forwardRef<SVGSVGElement, ComponentPropsWithoutRef<'svg'> & { icon?: string }>(
  function IconifyStub({ icon, ...props }, ref) {
    return createElement('svg', {
      ...props,
      ref,
      'aria-hidden': props['aria-hidden'] ?? true,
      'data-icon': icon,
    })
  }
)

export default Icon
