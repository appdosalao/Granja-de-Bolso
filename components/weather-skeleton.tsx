import { Skeleton } from "@/components/ui/skeleton"

export function WeatherSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <Skeleton className="h-12 w-48 rounded-xl" />
      
      {/* Search Card Skeleton */}
      <Skeleton className="h-24 w-full rounded-xl" />

      {/* Main Weather Card Skeleton */}
      <Skeleton className="h-64 w-full rounded-xl" />

      {/* Tabs Skeleton */}
      <Skeleton className="h-12 w-full rounded-xl" />
      
      {/* Detailed Info Skeleton */}
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}
