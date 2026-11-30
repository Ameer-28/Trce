export default function WardrobeLoading() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-[#0F766E]/20">
        <div className="space-y-2">
          <div className="h-9 w-56 bg-[#0F766E]/20 animate-pulse rounded-2xl" />
          <div className="h-4 w-80 max-w-full bg-[#0F766E]/20 animate-pulse rounded-xl" />
        </div>
        <div className="h-10 w-40 bg-[#0F766E]/20 animate-pulse rounded-xl" />
      </div>

      {/* Filter Skeleton */}
      <div className="h-16 trce-glass rounded-3xl p-3 animate-pulse" />

      {/* Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="trce-glass rounded-3xl p-5 space-y-4 animate-pulse">
            <div className="flex justify-between items-center">
              <div className="h-5 w-24 bg-[#0F766E]/20 rounded-full" />
              <div className="h-5 w-16 bg-[#0F766E]/20 rounded-full" />
            </div>
            <div className="space-y-2 pt-2">
              <div className="h-6 w-3/4 bg-[#0F766E]/20 rounded-xl" />
              <div className="h-4 w-1/2 bg-[#0F766E]/20 rounded-xl" />
            </div>
            <div className="h-16 trce-glass-subtle rounded-2xl" />
            <div className="h-9 w-full bg-[#0F766E]/20 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
