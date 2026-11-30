'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Boxes,
  Filter,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Shirt,
  Tag,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiClient } from '@/lib/api-client';
import { useMe } from '@/lib/use-me';
import { canSwitchToCollector } from '@/lib/roles';
import { GarmentCard, type GarmentCardItem } from './garment-card';
import { GarmentQrModal } from './garment-qr-modal';
import type { GarmentDetailItem } from './garment-detail-modal';
import { GarmentEditModal } from './garment-edit-modal';
import { GarmentForm } from './garment-form';
import { CreateListingModal } from '@/features/listings/components/create-listing-modal';
import { CircularityDashboardCard } from './circularity-dashboard-card';
import { WardrobeGridSkeleton } from './wardrobe-skeletons';

export function WardrobeView() {
  const router = useRouter();
  const { user } = useMe();
  const [garments, setGarments] = React.useState<GarmentCardItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [statusFilter, setStatusFilter] = React.useState<string>('all');
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const fetchSeqRef = React.useRef(0);

  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedForQr, setSelectedForQr] = React.useState<GarmentCardItem | null>(null);
  const [selectedForEdit, setSelectedForEdit] = React.useState<GarmentDetailItem | null>(null);
  const [selectedForListing, setSelectedForListing] = React.useState<GarmentCardItem | null>(null);

  // Guard against out-of-order responses when changing status/search filters quickly
  const fetchGarments = React.useCallback(async () => {
    const requestSeq = ++fetchSeqRef.current;
    setIsLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      if (statusFilter !== 'all') {
        queryParams.set('status', statusFilter);
      }
      if (searchQuery.trim()) {
        queryParams.set('search', searchQuery.trim());
      }

      const res = await apiClient<{ data: GarmentCardItem[] }>(
        `/v1/garments?${queryParams.toString()}`,
      );
      if (requestSeq !== fetchSeqRef.current) return;
      setGarments(res.data || []);
    } catch {
      if (requestSeq !== fetchSeqRef.current) return;
      setError('Gagal memuat daftar pakaian. Silakan coba lagi.');
    } finally {
      if (requestSeq === fetchSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [statusFilter, searchQuery]);

  React.useEffect(() => {
    if (window.location.hash === '#listings') {
      router.replace('/wardrobe/listings');
    }
  }, [router]);

  React.useEffect(() => {
    fetchGarments();
  }, [fetchGarments]);

  // Open edit modal with full garment data
  const handleOpenEdit = async (item: GarmentCardItem) => {
    try {
      const res = await apiClient<{ data: GarmentDetailItem }>(`/v1/garments/${item.id}`);
      setSelectedForEdit(res.data);
    } catch {
      setSelectedForEdit({
        ...item,
        size: null,
        color: null,
        composition_source: 'label',
        note: null,
        created_at: new Date().toISOString(),
        fibers: [],
      });
    }
  };

  const handleDeleteGarment = async (id: string) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus pakaian ini dari lemari?')) return;
    try {
      await apiClient(`/v1/garments/${id}`, { method: 'DELETE' });
      setSelectedForEdit(null);
      fetchGarments();
    } catch (err: unknown) {
      alert((err as Error).message || 'Gagal menghapus pakaian.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Kartu Gamifikasi & Lencana Sirkularitas (T-206) */}
      <CircularityDashboardCard />

      {/* Action Bar & Filter (Glass Container) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 trce-glass p-4 sm:p-5 rounded-3xl">
        {/* Search */}
        <div className="relative flex-1 w-full lg:max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#3D5451]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari berdasarkan nama pakaian..."
            className="pl-10 pr-9"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#3D5451] hover:text-[#061716] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Desktop Action Buttons */}
        <div className="hidden md:flex flex-wrap items-center gap-2 shrink-0">
          <Link href="/wardrobe/drop-points">
            <Button
              type="button"
              variant="outline"
              className="gap-1.5 text-xs font-bold uppercase tracking-wider rounded-xl"
            >
              <MapPin className="w-3.5 h-3.5 text-[#061716]" />
              <span>Titik Kumpul</span>
            </Button>
          </Link>

          <Link href="/wardrobe/requests">
            <Button
              type="button"
              variant="outline"
              className="gap-1.5 text-xs font-bold uppercase tracking-wider rounded-xl"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#061716]" />
              <span>Permintaan Saya</span>
            </Button>
          </Link>

          {canSwitchToCollector(user?.role) && (
            <Link href="/collector">
              <Button
                type="button"
                variant="outline"
                className="gap-1.5 text-xs font-bold uppercase tracking-wider rounded-xl"
              >
                <Boxes className="w-3.5 h-3.5 text-[#061716]" />
                <span>Collector</span>
              </Button>
            </Link>
          )}

          <Button
            type="button"
            variant="default"
            onClick={() => setIsFormOpen(true)}
            className="gap-2 shrink-0 rounded-xl text-xs font-bold uppercase tracking-widest"
          >
            <Plus className="w-4 h-4 text-[#E3F3F0]" />
            <span>Buat Kartu Pakaian</span>
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#3D5451] flex items-center gap-1 mr-1 shrink-0">
          <Filter className="w-3.5 h-3.5" /> Status:
        </span>
        {[
          { id: 'all', label: 'Semua' },
          { id: 'active', label: 'Di Lemari' },
          { id: 'listed', label: 'Dipasang Tukar/Donasi' },
          { id: 'reserved', label: 'Dalam Proses' },
          { id: 'at_drop_point', label: 'Di Titik Kumpul' },
          { id: 'handed_over', label: 'Diterima Recycler' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-full whitespace-nowrap transition-all cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-[#061716] text-white shadow-xs'
                : 'trce-glass text-[#061716] hover:border-[#0F766E]/45'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Mobile Action Buttons directly below Filter Tabs: ONLY Listing Saya & Titik Kumpul */}
      <div
        data-testid="mobile-wardrobe-filter-actions"
        className="flex md:hidden items-center gap-2.5"
      >
        <Link href="/wardrobe/listings" className="flex-1">
          <Button
            type="button"
            variant="outline"
            className="w-full justify-center gap-1.5 text-xs font-bold uppercase tracking-wider rounded-2xl min-h-[44px]"
          >
            <Tag className="w-3.5 h-3.5 text-[#061716]" aria-hidden="true" />
            <span>Listing Saya</span>
          </Button>
        </Link>

        <Link href="/wardrobe/drop-points" className="flex-1">
          <Button
            type="button"
            variant="outline"
            className="w-full justify-center gap-1.5 text-xs font-bold uppercase tracking-wider rounded-2xl min-h-[44px]"
          >
            <MapPin className="w-3.5 h-3.5 text-[#061716]" aria-hidden="true" />
            <span>Titik Kumpul</span>
          </Button>
        </Link>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <WardrobeGridSkeleton count={6} />
      ) : error ? (
        <div className="p-8 rounded-3xl bg-red-50/90 border border-red-300 text-center">
          <AlertCircle className="w-6 h-6 text-red-700 mx-auto mb-2" />
          <p className="text-sm font-semibold text-red-900">{error}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchGarments}
            className="mt-4 rounded-xl"
          >
            Coba Lagi
          </Button>
        </div>
      ) : garments.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl trce-glass border-2 border-dashed border-[#0F766E]/40">
          <div className="h-14 w-14 rounded-2xl bg-[#061716] flex items-center justify-center text-[#FF7A4D] mb-4">
            <Shirt className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-black uppercase tracking-tight text-[#061716]">
            {searchQuery || statusFilter !== 'all'
              ? 'Tidak Ada Pakaian yang Cocok'
              : 'Belum Ada Pakaian di Lemari'}
          </h2>
          <p className="mt-2 text-sm text-[#3D5451] max-w-md">
            {searchQuery || statusFilter !== 'all'
              ? 'Coba sesuaikan kata kunci pencarian atau ubah filter status pakaian.'
              : 'Daftarkan pakaian pertama Anda untuk mencatat komposisi serat, menghasilkan kode QR hangtag, dan mendapatkan rute sirkular.'}
          </p>
          <div className="mt-6 flex gap-3">
            {searchQuery || statusFilter !== 'all' ? (
              <Button
                type="button"
                variant="outline"
                className="rounded-xl text-xs font-bold uppercase tracking-wider"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
              >
                Reset Filter
              </Button>
            ) : (
              <Button
                type="button"
                variant="default"
                onClick={() => setIsFormOpen(true)}
                className="gap-2 rounded-xl text-xs font-bold uppercase tracking-widest"
              >
                <Plus className="h-4 w-4 text-[#E3F3F0]" />
                <span>Buat Kartu Pakaian Pertama</span>
              </Button>
            )}
          </div>
        </div>
      ) : (
        /* Garment Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {garments.map((garment) => (
            <GarmentCard
              key={garment.id}
              garment={garment}
              onOpenQr={(item) => setSelectedForQr(item)}
              onEdit={handleOpenEdit}
              onOpenListing={(item) => setSelectedForListing(item)}
            />
          ))}
        </div>
      )}

      {/* Modal: Form Tambah Pakaian */}
      {isFormOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
        >
          <div className="w-full max-w-2xl my-8" onClick={(e) => e.stopPropagation()}>
            <GarmentForm
              onSuccess={() => {
                setIsFormOpen(false);
                fetchGarments();
              }}
              onCancel={() => setIsFormOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Modal: QR Code */}
      {selectedForQr && (
        <GarmentQrModal
          isOpen={!!selectedForQr}
          onClose={() => setSelectedForQr(null)}
          publicCode={selectedForQr.public_code}
          garmentName={selectedForQr.name}
          category={selectedForQr.category}
          fiberClass={selectedForQr.fiber_class}
        />
      )}

      {/* Modal: Edit Pakaian */}
      {selectedForEdit && (
        <GarmentEditModal
          isOpen={!!selectedForEdit}
          onClose={() => setSelectedForEdit(null)}
          garment={selectedForEdit}
          onDelete={handleDeleteGarment}
          onUpdated={() => void fetchGarments()}
        />
      )}

      {/* Modal: Pasang Tukar / Donasi */}
      {selectedForListing && (
        <CreateListingModal
          isOpen={!!selectedForListing}
          onClose={() => setSelectedForListing(null)}
          garmentId={selectedForListing.id}
          garmentName={selectedForListing.name}
          onSuccess={() => {
            setSelectedForListing(null);
            fetchGarments();
          }}
        />
      )}
    </div>
  );
}
