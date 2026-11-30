'use client';

import * as React from 'react';
import Link from 'next/link';
import { Shirt } from 'lucide-react';
import { ListingCard, type ListingCardItem } from '@/features/listings/components/listing-card';
import { ExchangeRequestModal } from '@/features/listings/components/exchange-request-modal';
import { ExploreTopControls } from '@/features/listings/components/explore-top-controls';
import { ExploreFilterDrawer } from '@/features/listings/components/explore-filter-drawer';
import { useExploreFilters } from '@/features/listings/hooks/use-explore-filters';
import { useSession } from '@/lib/use-session';
import { useMe } from '@/lib/use-me';

/**
 * Tampilan katalog Jelajah & Pencarian bergaya Adidas dengan tombol Filter & Urutkan
 * yang membuka laci filter dari sisi kiri pada tampilan desktop maupun mobile.
 */
export function ExploreView() {
  const {
    filters,
    facets,
    filteredListings,
    activeFilterCount,
    isLoading,
    error,
    reload,
    updateFilters,
    resetAll,
  } = useExploreFilters();

  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);
  const [selectedForRequest, setSelectedForRequest] = React.useState<ListingCardItem | null>(null);
  const { session } = useSession();
  const { user } = useMe();
  const isAuthenticated = Boolean(session && user);

  return (
    <div className="space-y-5">
      <ExploreTopControls
        filters={filters}
        activeFilterCount={activeFilterCount}
        onFiltersChange={updateFilters}
        onResetAll={resetAll}
        onOpenFilterDrawer={() => setIsDrawerOpen(true)}
      />

      {filters.q.trim() && (
        <p className="text-xs font-mono uppercase tracking-wider text-[#3D5451]">
          Menampilkan hasil untuk{' '}
          <strong className="text-[#061716] font-black">&ldquo;{filters.q.trim()}&rdquo;</strong>
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300/80 bg-red-50/90 backdrop-blur-md px-5 py-4 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm font-medium text-red-800">{error}</p>
          <button
            type="button"
            onClick={() => void reload()}
            className="rounded-xl px-4 min-h-[44px] bg-[#0F766E] text-white text-xs font-bold uppercase tracking-wider cursor-pointer hover:bg-[#0B5B55]"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-9">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="rounded-3xl trce-glass overflow-hidden animate-pulse">
              <div className="aspect-square w-full bg-[#0F766E]/20" />
              <div className="p-4 space-y-3">
                <div className="h-3 w-1/2 rounded-lg bg-[#0F766E]/20" />
                <div className="h-4 w-5/6 rounded-lg bg-[#0F766E]/20" />
                <div className="h-11 w-full rounded-xl bg-[#0F766E]/20 mt-4" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredListings.length === 0 ? (
        <div className="rounded-3xl trce-glass px-6 py-16 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-2xl trce-glass-subtle flex items-center justify-center">
            <Shirt className="w-6 h-6 text-[#061716]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-extrabold uppercase tracking-tight text-[#061716]">
              Belum Ada Pakaian Yang Cocok
            </h2>
            <p className="text-sm text-[#3D5451]">
              Coba ubah kata kunci pencarian di navbar atau atur ulang filter di panel filter.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={resetAll}
              className="rounded-xl px-5 min-h-[44px] bg-[#0F766E] hover:bg-[#0B5B55] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Hapus Semua Filter
            </button>
            {isAuthenticated && (
              <Link
                href="/wardrobe"
                className="inline-flex items-center rounded-xl px-5 min-h-[44px] trce-glass hover:border-[#0F766E]/45 text-[#061716] text-xs font-bold uppercase tracking-wider"
              >
                Buka Lemari Saya
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-9">
          {filteredListings.map((item) => (
            <ListingCard key={item.id} listing={item} onRequest={setSelectedForRequest} />
          ))}
        </div>
      )}

      <ExploreFilterDrawer
        isOpen={isDrawerOpen}
        filters={filters}
        facets={facets}
        totalFiltered={filteredListings.length}
        onClose={() => setIsDrawerOpen(false)}
        onChange={updateFilters}
        onResetAll={resetAll}
      />

      {selectedForRequest && (
        <ExchangeRequestModal
          isOpen={Boolean(selectedForRequest)}
          onClose={() => setSelectedForRequest(null)}
          listingId={selectedForRequest.id}
          garmentName={selectedForRequest.garment.name}
          listingType={selectedForRequest.type}
          ownerName={selectedForRequest.owner.display_name}
        />
      )}
    </div>
  );
}
