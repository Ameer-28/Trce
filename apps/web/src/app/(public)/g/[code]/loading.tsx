export default function PublicGarmentLoading() {
  return (
    <div className="min-h-screen trce-page-bg text-[#061716] pb-20">
      <div className="h-[104px] trce-glass-header" aria-hidden="true" />

      <main className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12 pt-6 lg:pt-8 space-y-10 animate-pulse">
        <div className="h-10 border-b border-[#0F766E]/20 pb-4 flex items-center justify-between">
          <div className="h-5 w-36 bg-[#0F766E]/20 rounded-full" />
          <div className="h-4 w-52 bg-[#0F766E]/20 rounded-full" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-3">
            <div className="flex sm:flex-col gap-2.5 sm:w-20">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#0F766E]/20 rounded-2xl" />
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#0F766E]/20 rounded-2xl" />
            </div>
            <div className="flex-1 aspect-square trce-glass rounded-3xl" />
          </div>

          <div className="lg:col-span-5 space-y-5 trce-glass rounded-3xl p-6">
            <div className="flex justify-between">
              <div className="h-4 w-36 bg-[#0F766E]/20 rounded-full" />
              <div className="h-6 w-32 bg-[#0F766E]/20 rounded-full" />
            </div>
            <div className="h-9 w-4/5 bg-[#0F766E]/20 rounded-2xl" />
            <div className="h-6 w-1/2 bg-[#0F766E]/20 rounded-xl" />
            <div className="h-14 w-full bg-[#0F766E]/20 rounded-2xl" />
            <div className="grid grid-cols-2 gap-2 pt-2">
              <div className="h-16 bg-[#0F766E]/20 rounded-2xl" />
              <div className="h-16 bg-[#0F766E]/20 rounded-2xl" />
              <div className="h-16 bg-[#0F766E]/20 rounded-2xl" />
              <div className="h-16 bg-[#0F766E]/20 rounded-2xl" />
            </div>
            <div className="h-12 w-full bg-[#0F766E]/20 rounded-xl" />
          </div>
        </div>
      </main>
    </div>
  );
}
