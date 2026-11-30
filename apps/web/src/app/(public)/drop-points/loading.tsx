export default function DropPointsLoading() {
  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="space-y-2">
        <div className="h-8 w-64 bg-[#0F766E]/20 animate-pulse rounded-2xl" />
        <div className="h-4 w-96 bg-[#0F766E]/20 animate-pulse rounded-xl" />
      </div>

      {/* Filter skeleton */}
      <div className="h-16 trce-glass rounded-3xl p-4 animate-pulse" />

      {/* Map area skeleton */}
      <div className="h-[450px] w-full trce-glass rounded-3xl animate-pulse" />
    </div>
  );
}
