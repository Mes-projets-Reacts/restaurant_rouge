import { LoadingSkeleton } from '@/components/loading-skeleton'

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-3">
        <div className="h-4 w-40 animate-pulse rounded bg-gray-200" />
        <div className="h-9 w-64 animate-pulse rounded bg-gray-200" />
      </div>
      <LoadingSkeleton />
    </div>
  )
}
