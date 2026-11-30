export default function ExploreLoading() {
  return (
    <div className="min-h-screen trce-page-bg text-[#061716] pb-20">
      <div className="h-[104px] trce-glass-header" aria-hidden="true" />

      <main className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12 pt-6 lg:pt-8 space-y-6 animate-pulse">
        <div className="space-y-3 pb-1">
          <div className="h-5 w-60 bg-[#0F766E]/20 rounded-full" />
          <div className="h-10 w-80 max-w-full bg-[#0F766E]/20 rounded-2xl" />
          <div className="h-4 w-full max-w-lg bg-[#0F766E]/20 rounded-xl" />
        </div>

        <div className="flex items-center justify-end pt-1">
          <div className="h-11 w-44 bg-[#0F766E]/20 rounded-xl" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="trce-glass rounded-3xl overflow-hidden">
              <div className="aspect-square w-full bg-[#0F766E]/15" />
              <div className="p-4 space-y-3">
                <div className="h-3 w-1/2 bg-[#0F766E]/20 rounded-full" />
                <div className="h-4 w-5/6 bg-[#0F766E]/20 rounded-xl" />
                <div className="h-11 w-full bg-[#0F766E]/20 rounded-xl mt-4" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
