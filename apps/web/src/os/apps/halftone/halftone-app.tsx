import { Icons } from '@/lib/icons'
import { AppEmptyState, CommonAppShell } from '@/os/apps/common'
import type { AppProps } from '@atom63/os63/windowing/types'

export function HalftoneApp(_props: AppProps) {
  return (
    <CommonAppShell data-slot="halftone-app">
      <AppEmptyState
        className="p-5 sm:p-8"
        description="Image import, dot controls, previews, and exports are coming soon."
        icon={<Icons.appGallery aria-hidden className="size-8" />}
        title="Halftone Studio is queued up"
      />
    </CommonAppShell>
  )
}
