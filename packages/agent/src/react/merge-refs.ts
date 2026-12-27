import type React from 'react'

/**
 * Fan one node out to several refs. Lets a component keep its own internal ref
 * while still forwarding the same node to a caller-supplied one.
 */
export function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === 'function') {
        ref(node)
      } else if (ref) {
        ref.current = node
      }
    }
  }
}
