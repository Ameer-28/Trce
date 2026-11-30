'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Boxes,
  Building2,
  Calendar,
  CheckCircle2,
  Factory,
  FileSpreadsheet,
  Layers,
  Loader2,
  MapPin,
  Search,
} from 'lucide-react';
import { BATCH_STATUS_LABELS, ROUTE_LABELS, type BatchStatus, type RouteType } from '@trce/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { resolveRoleScopedHref } from '@/lib/roles';
import { fetchRecyclerManifests } from '../api';

export function RecyclerView() {
  const pathname = usePathname();
  const [search, setSearch] = React.useState('');
  const [selectedRoute, setSelectedRoute] = React.useState<string>('all');
  const [selectedStatus, setSelectedStatus] = React.useState<string>('all');

  const {
    data: batches = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['recycler-manifests', search, selectedRoute, selectedStatus],
    queryFn: () =>
      fetchRecyclerManifests({
        recipient: search.trim() || undefined,
        route: selectedRoute !== 'all' ? (selectedRoute as RouteType) : undefined,
        status: selectedStatus !== 'all' ? (selectedStatus as 'sealed' | 'handed_over') : undefined,
      }),
  });

  // Calculate statistics
  const handedOverCount = batches.filter((b) => b.status === 'handed_over').length;
  const sealedCount = batches.filter((b) => b.status === 'sealed').length;
  const pureCelluloseCount = batches.filter((b) => b.route === 'recycle_cellulose').length;

  return (
    <div className="space-y-8">
      {/* Hero Banner (Space Cadet Glass) */}
      <div className="trce-hero-bg text-white rounded-3xl p-6 sm:p-10 shadow-xl border border-[#0F766E]/30 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FF7A4D]/18 border border-[#FF7A4D]/40 text-[#FF7A4D] text-xs font-bold uppercase tracking-wider">
            <Factory className="w-3.5 h-3.5" />
            <span>Portal Mitra Daur Ulang Tekstil</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight leading-tight">
            Verifikasi Rantai Lacak & Kemurnian Bahan Baku Daur Ulang
          </h1>

          <p className="text-sm sm:text-base text-white/85 leading-relaxed">
            Transparansi penuh bagi industri daur ulang tekstil: inspeksi nomor batch, verifikasi
            komposisi serat murni, periksa riwayat serah-terima dari titik kumpul, dan ekspor
            manifest resmi.
          </p>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-white/15 relative z-10">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15">
            <div className="text-2xl font-extrabold text-white">{batches.length}</div>
            <div className="text-xs text-[#FF7A4D] font-medium mt-0.5">Total Batch Masuk</div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15">
            <div className="text-2xl font-extrabold text-[#FF7A4D]">{sealedCount}</div>
            <div className="text-xs text-white/80 font-medium mt-0.5">Siap Dikirim (Sealed)</div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15">
            <div className="text-2xl font-extrabold text-white">{handedOverCount}</div>
            <div className="text-xs text-[#FF7A4D] font-medium mt-0.5">Batch Diterima Mitra</div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15">
            <div className="text-2xl font-extrabold text-[#FF7A4D]">{pureCelluloseCount}</div>
            <div className="text-xs text-white/80 font-medium mt-0.5">Bale Serat Selulosa</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card className="p-4 sm:p-5 rounded-3xl space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search by recipient / batch */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#3D5451] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Cari nama mitra daur ulang (misal: PT Sinergi Daur Serat)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          {/* Route Filter */}
          <div className="sm:w-56">
            <Select
              value={selectedRoute}
              onChange={(e) => setSelectedRoute(e.target.value)}
              className="text-xs font-medium"
              aria-label="Filter Rute Daur Ulang"
            >
              <option value="all">Semua Rute Sirkular</option>
              <option value="recycle_cellulose">Daur Ulang Serat Selulosa</option>
              <option value="recycle_synthetic">Daur Ulang Serat Sintetis</option>
              <option value="downcycle_blend">Upcycle / Downcycle Campuran</option>
              <option value="manual_sort">Sortir Manual Komposisi</option>
            </Select>
          </div>

          {/* Status Filter */}
          <div className="sm:w-48">
            <Select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs font-medium"
              aria-label="Filter Status Batch"
            >
              <option value="all">Semua Status</option>
              <option value="handed_over">Diserahkan ke Recycler</option>
              <option value="sealed">Disegel di Titik Kumpul</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Manifest Batch List */}
      {isLoading ? (
        <div className="p-16 flex flex-col items-center justify-center text-center trce-glass rounded-3xl">
          <Loader2 className="w-8 h-8 text-[#061716] animate-spin mb-3" />
          <p className="text-sm text-[#3D5451]">
            Memuat data manifest masuk untuk mitra daur ulang...
          </p>
        </div>
      ) : isError ? (
        <Card className="p-8 text-center bg-red-50/90 border-red-200">
          <p className="text-sm font-semibold text-red-900 mb-3">
            Gagal memuat daftar manifest batch recycler.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
            Coba Lagi
          </Button>
        </Card>
      ) : batches.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-[#0F766E]/40 space-y-3">
          <div className="w-12 h-12 rounded-2xl trce-glass-subtle flex items-center justify-center mx-auto text-[#061716]">
            <Boxes className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[#061716]">
            Belum Ada Manifest Batch yang Sesuai
          </h3>
          <p className="text-xs text-[#3D5451] max-w-sm mx-auto">
            Tidak ditemukan batch yang disegel atau diserahkan dengan kriteria pencarian ini. Coba
            sesuaikan filter nama mitra atau rute sirkular.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {batches.map((batch) => {
            const routeMeta = ROUTE_LABELS[batch.route];
            const statusMeta = BATCH_STATUS_LABELS[batch.status as BatchStatus];

            return (
              <Card
                key={batch.id}
                className="overflow-hidden rounded-3xl hover:-translate-y-0.5 hover:border-[#0F766E]/35 transition-all flex flex-col justify-between"
              >
                <div className="p-5 space-y-4">
                  {/* Header badges */}
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#061716] trce-glass-subtle px-2.5 py-0.5 rounded-full">
                      BATCH-{batch.id.slice(0, 8).toUpperCase()}
                    </span>
                    <Badge
                      variant={batch.status === 'handed_over' ? 'success' : 'secondary'}
                      className="text-xs"
                    >
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      {statusMeta || batch.status}
                    </Badge>
                  </div>

                  {/* Route & Recipient */}
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3D5451] mb-1">
                      <Layers className="w-3.5 h-3.5 text-[#061716]" />
                      <span>{routeMeta?.title || batch.route}</span>
                    </div>

                    <h4 className="text-base font-bold text-[#061716] flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-[#3D5451] shrink-0" />
                      <span className="truncate">
                        {batch.recipient_name || 'Mitra Industri Recycler'}
                      </span>
                    </h4>
                  </div>

                  {/* Drop point & details */}
                  <div className="space-y-1.5 text-xs text-[#3D5451] pt-2 border-t border-[#0F766E]/20">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#3D5451] shrink-0" />
                      <span className="truncate">
                        Asal: <strong className="text-[#061716]">{batch.drop_point.name}</strong> (
                        {batch.drop_point.city})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Boxes className="w-3.5 h-3.5 text-[#3D5451] shrink-0" />
                      <span>
                        Total Bahan:{' '}
                        <strong className="text-[#061716]">{batch.total_items ?? 0} Pakaian</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#3D5451] shrink-0" />
                      <span>
                        {batch.handed_over_at
                          ? `Diserahkan: ${new Date(batch.handed_over_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`
                          : `Disegel: ${batch.sealed_at ? new Date(batch.sealed_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer action */}
                <div className="p-4 bg-white/40 border-t border-[#0F766E]/20">
                  <Link href={resolveRoleScopedHref({ pathname }, 'manifest', batch.id)}>
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      className="w-full gap-1.5 text-xs font-bold rounded-xl"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Buka Manifest & Uji Kemurnian</span>
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
