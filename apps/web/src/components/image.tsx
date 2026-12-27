import { cn } from '@/lib/utils'
import { Skeleton } from '@atom63/ui-react'
import { useState } from 'react'

type AspectRatio =
  'auto' | '1/1' | '4/3' | '3/4' | '16/9' | '9/16' | '2/3' | '3/2' | '5/4' | '21/9' | '9/21'

export interface ImageProps extends React.HTMLAttributes<HTMLDivElement> {
  alt?: string
  aspectRatio?: AspectRatio
  className?: string
  containerClassName?: string
  errorText?: string
  fallbackText?: string
  imageClassName?: string
  onLoad?: () => void
  showSkeleton?: boolean
  skeletonClassName?: string
  src?: string
  // Compat props (ignored in simplified version)
  decoding?: string
  fetchPriority?: string
  forceNoLazy?: boolean
  lazy?: boolean
  priority?: boolean
  rootMargin?: string
}

const ASPECT_CLASSES: Record<AspectRatio, string> = {
  auto: '',
  '1/1': 'aspect-square',
  '4/3': 'aspect-[4/3]',
  '3/4': 'aspect-[3/4]',
  '16/9': 'aspect-video',
  '9/16': 'aspect-[9/16]',
  '2/3': 'aspect-[2/3]',
  '3/2': 'aspect-[3/2]',
  '5/4': 'aspect-[5/4]',
  '21/9': 'aspect-[21/9]',
  '9/21': 'aspect-[9/21]',
}

export function Image({
  src,
  alt,
  className,
  imageClassName,
  aspectRatio = '16/9',
  fallbackText = 'No image provided',
  errorText = 'Failed to load image',
  showSkeleton = true,
  skeletonClassName,
  containerClassName,
  onLoad: onLoadProp,
  // Compat props — ignored
  decoding: _decoding,
  fetchPriority: _fetchPriority,
  forceNoLazy: _forceNoLazy,
  lazy: _lazy,
  priority: _priority,
  rootMargin: _rootMargin,
  ...props
}: ImageProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  const aspectClass = ASPECT_CLASSES[aspectRatio] || 'aspect-video'

  if (!src) {
    return (
      <div
        className={cn(
          'bg-muted flex items-center justify-center p-8',
          aspectClass,
          containerClassName,
          className
        )}
        {...props}
      >
        <span className="text-muted-foreground text-sm">{fallbackText}</span>
      </div>
    )
  }

  if (hasError) {
    return (
      <div
        className={cn(
          'bg-muted flex items-center justify-center p-8',
          aspectClass,
          containerClassName,
          className
        )}
        {...props}
      >
        <span className="text-muted-foreground text-sm">{errorText}</span>
      </div>
    )
  }

  return (
    <div
      className={cn('relative overflow-hidden', aspectClass, className, containerClassName)}
      {...props}
    >
      {isLoading && showSkeleton && (
        <Skeleton
          // The Skeleton fill is already the neutral, theme-invariant
          // --a63-surface-muted token, so the image placeholder doesn't
          // tint/shift per theme. Consumers can still override via skeletonClassName.
          className={cn('absolute inset-0 h-full w-full', skeletonClassName)}
        />
      )}
      <img
        alt={alt || 'Image'}
        className={cn(
          aspectRatio === 'auto' ? 'h-auto w-full' : 'absolute inset-0 h-full w-full object-cover',
          imageClassName
        )}
        onError={() => {
          setHasError(true)
          setIsLoading(false)
        }}
        onLoad={() => {
          setIsLoading(false)
          onLoadProp?.()
        }}
        src={src}
      />
    </div>
  )
}
