import { Card, CardContent } from '@/components/ui/card'

interface LoadingSkeletonProps {
  variant?: 'upload' | 'gallery' | 'default'
  count?: number
}

export function LoadingSkeleton({ variant = 'default', count = 4 }: LoadingSkeletonProps) {
  if (variant === 'gallery') {
    return (
      <div className="space-y-4">
        {/* Filter tabs skeleton */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex gap-1.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-8 w-16 bg-muted/70 animate-shimmer-bg rounded-md"
              />
            ))}
          </div>
          <div className="h-8 w-24 bg-muted/70 animate-shimmer-bg rounded-md" />
        </div>

        {/* Cards grid skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: count }).map((_, i) => (
            <Card key={i} className="overflow-hidden border-border/60" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="aspect-square bg-muted/60 animate-shimmer-bg" />
              <CardContent className="p-3">
                <div className="h-4 bg-muted/60 animate-shimmer-bg rounded w-3/4 mb-2" />
                <div className="flex items-center justify-between">
                  <div className="h-3 bg-muted/60 animate-shimmer-bg rounded w-16" />
                  <div className="h-3 bg-muted/60 animate-shimmer-bg rounded w-20" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (variant === 'upload') {
    return (
      <div className="space-y-4">
        {/* Drop zone skeleton */}
        <div className="h-48 sm:h-56 rounded-xl bg-muted/60 animate-shimmer-bg border-2 border-dashed border-border/30 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 rounded-full bg-muted/40">
              <div className="h-8 w-8 bg-muted/40 rounded" />
            </div>
            <div className="space-y-2">
              <div className="h-5 w-48 bg-muted/40 animate-shimmer-bg rounded mx-auto" />
              <div className="h-4 w-36 bg-muted/40 animate-shimmer-bg rounded mx-auto" />
            </div>
          </div>
        </div>

        {/* Controls skeleton */}
        <div className="h-12 rounded-lg bg-muted/50 animate-shimmer-bg" />

        {/* File items skeleton */}
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 animate-shimmer-bg border border-border/30"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="w-10 h-10 rounded-lg bg-muted/50 flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-4 w-40 bg-muted/50 rounded" />
                <div className="h-3 w-16 bg-muted/50 rounded" />
              </div>
              <div className="h-1.5 w-full bg-muted/50 rounded-full" />
              <div className="flex items-center justify-between">
                <div className="h-3 w-24 bg-muted/50 rounded" />
                <div className="h-3 w-16 bg-muted/50 rounded" />
              </div>
            </div>
            <div className="flex gap-0.5">
              <div className="h-8 w-8 rounded bg-muted/50" />
              <div className="h-8 w-8 rounded bg-muted/50" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Default: simple page skeleton
  return (
    <div className="space-y-6">
      {/* Heading skeleton */}
      <div className="space-y-2">
        <div className="h-6 w-48 bg-muted/70 animate-shimmer-bg rounded" />
        <div className="h-4 w-72 bg-muted/70 animate-shimmer-bg rounded" />
      </div>

      {/* Content blocks */}
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="space-y-3 rounded-xl border border-border/40 p-6"
          style={{ animationDelay: `${i * 100}ms` }}
        >
          <div className="h-5 w-32 bg-muted/60 animate-shimmer-bg rounded" />
          <div className="h-4 w-full bg-muted/60 animate-shimmer-bg rounded" />
          <div className="h-4 w-3/4 bg-muted/60 animate-shimmer-bg rounded" />
          <div className="h-4 w-1/2 bg-muted/60 animate-shimmer-bg rounded" />
        </div>
      ))}
    </div>
  )
}
