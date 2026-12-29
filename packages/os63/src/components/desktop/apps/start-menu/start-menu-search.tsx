import { Icons } from '@atom63/icons/icons'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@atom63/ui-react'
import type { RefObject } from 'react'
import { cn } from '../../../../core/cn'
import { ROUND } from '../../../../core/round'

interface StartMenuSearchProps {
  className?: string
  inputRef: RefObject<HTMLInputElement | null>
  onQueryChange: (query: string) => void
  onSubmit: () => void
  query: string
}

export function StartMenuSearch({
  className,
  inputRef,
  onQueryChange,
  onSubmit,
  query,
}: StartMenuSearchProps) {
  return (
    <InputGroup
      className={cn('bg-background/60 min-w-0', ROUND, className)}
      data-slot="os-app-center-search"
      shadow={false}
    >
      <InputGroupAddon>
        <Icons.search aria-hidden />
      </InputGroupAddon>
      <InputGroupInput
        aria-label="Search apps"
        onChange={event => onQueryChange(event.target.value)}
        onKeyDown={event => {
          // An input method uses Enter to confirm its candidate, not to submit.
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          onSubmit()
        }}
        placeholder="Search apps"
        ref={inputRef}
        type="search"
        value={query}
      />
    </InputGroup>
  )
}
