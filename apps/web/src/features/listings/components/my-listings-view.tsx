'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, Loader2, RefreshCw, Shirt, Tag } from 'lucide-react';
import { toast } from 'sonner';
import type { ListingStatus } from '@trce/shared';

import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api-client';
import { MyListingCard, type MyListingItem } from './my-listing-card';

type StatusFilter = 'all' | ListingStatus;

const FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'open', label: 'Terbuka' },
  { value: 'reserved', label: 'Direservasi' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
];

export function MyListingsView() {
  const [listings, setListings] = React.useState<MyListingItem[]>([]);
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all');
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [busyKey, setBusyKey] = React.useState<string | null>(null);

  const fetchMyListings = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient<{ data: MyListingItem[] }>('/v1/listings/my');
      setListings(res.data || []);
    } catch {
      setError('Gagal memuat daftar listing Anda. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchMyListings();
  }, [fetchMyListings]);

  const handleRespond = async (requestId: string, action: 'accept' | 'decline') => {
    setBusyKey(`${action}:${requestId}`);
    try {
      await apiClient<{ message: string }>(`/v1/exchange-requests/${requestId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      toast.success(
        action === 'accept'
          ? 'Permintaan diterima. Listing kini direservasi.'
          : 'Permintaan telah ditolak.',
      );
      await fetchMyListings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memproses permintaan.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCancelListing = async (listingId: string) => {
    setBusyKey(`cancel:${listingId}`);
    try {
      await apiClient<{ message: string }>(`/v1/listings/${listingId}`, {
        method: 'DELETE',
      });
      toast.success('Listing berhasil dibatalkan.');
      await fetchMyListings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal membatalkan listing.');
    } finally {
      setBusyKey(null);
    }
  };

  const counts = React.useMemo(() => {
    const summary: Record<StatusFilter, number> = {
      all: listings.length,
      open: 0,
      reserved: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const item of listings) {
      summary[item.status] = (summary[item.status] ?? 0) + 1;
    }
    return summary;
  }, [listings]);

  const filteredListings = React.useMemo(() => {
    if (statusFilter === 'all') return listings;
    return listings.filter((item) => item.status === statusFilter);
  }, [listings, statusFilter]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[#3D5451]">
        <Loader2 className="w-8 h-8 animate-spin text-[#0F766E] mb-3" />
        <p className="text-sm font-medium">Memuat daftar listing Anda...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center p-10 text-center bg-red-50/70 rounded-3xl border border-red-200"
      >
        <AlertCircle className="w-8 h-8 text-red-700 mb-3" aria-hidden="true" />
        <p className="text-sm font-semibold text-red-900">{error}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void fetchMyListings()}
          className="mt-4 gap-2 rounded-full"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>Coba Lagi</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status listing">
        {FILTER_OPTIONS.map((opt) => {
          const isSelected = statusFilter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              aria-pressed={isSelected}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                isSelected
                  ? 'bg-[#061716] text-white'
                  : 'trce-glass-subtle text-[#061716] hover:border-[#0F766E]/40'
              }`}
            >
              {opt.label} ({counts[opt.value]})
            </button>
          );
        })}
      </div>

      {listings.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center trce-glass rounded-3xl">
          <div className="w-16 h-16 rounded-full trce-glass-subtle flex items-center justify-center text-[#0F766E] mb-4">
            <Tag className="w-8 h-8" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-black text-[#061716] tracking-tight">
            Belum Ada Listing Pakaian
          </h2>
          <p className="mt-2 text-sm text-[#3D5451] max-w-md">
            Anda belum memasang pakaian dari lemari untuk ditukar atau didonasikan. Buka lemari
            untuk memasang listing pertama Anda.
          </p>
          <div className="mt-6">
            <Link href="/wardrobe">
              <Button className="gap-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] text-white text-xs font-bold uppercase tracking-widest">
                <Shirt className="w-4 h-4" aria-hidden="true" />
                <span>Buka Lemari Pakaian</span>
              </Button>
            </Link>
          </div>
        </div>
      ) : filteredListings.length === 0 ? (
        <div className="rounded-3xl trce-glass p-10 text-center text-sm text-[#3D5451]">
          Tidak ada listing dengan status yang dipilih.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredListings.map((item) => (
            <MyListingCard
              key={item.id}
              listing={item}
              busyKey={busyKey}
              onRespond={(reqId, action) => void handleRespond(reqId, action)}
              onCancelListing={(listingId) => void handleCancelListing(listingId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
