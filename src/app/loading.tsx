import { LoadingSkeleton } from '@/components/loading-skeleton'

export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Skeleton Header */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted/70 animate-shimmer-bg" />
              <div className="space-y-1.5">
                <div className="h-4 w-24 bg-muted/70 animate-shimmer-bg rounded" />
                <div className="h-3 w-32 bg-muted/70 animate-shimmer-bg rounded" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg bg-muted/70 animate-shimmer-bg" />
              <div className="h-9 w-9 rounded-lg bg-muted/70 animate-shimmer-bg" />
            </div>
          </div>
          <div className="mt-3">
            <div className="h-10 w-full bg-muted/70 animate-shimmer-bg rounded-lg" />
          </div>
        </div>
      </header>

      {/* Skeleton Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        <LoadingSkeleton />
      </main>
    </div>
  )
}
