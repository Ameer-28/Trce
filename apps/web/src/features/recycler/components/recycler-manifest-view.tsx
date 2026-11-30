'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Factory,
  FileCheck,
  Loader2,
  MapPin,
  Phone,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  BATCH_STATUS_LABELS,
  CATEGORY_LABELS,
  CONDITION_LABELS,
  FIBER_CLASS_LABELS,
  FIBER_TYPE_LABELS,
  ROUTE_LABELS,
  type BatchStatus,
  type FiberClass,
  type FiberType,
} from '@trce/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { resolveRoleScopedHref } from '@/lib/roles';
import { fetchRecyclerManifestDetail, getRecyclerManifestCsvUrl } from '../api';

interface RecyclerManifestViewProps {
  batchId: string;
}

export function RecyclerManifestView({ batchId }: RecyclerManifestViewProps) {
  const pathname = usePathname();
  const recyclerListHref = resolveRoleScopedHref({ pathname }, 'recycler');
  const {
    data: manifest,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['recycler-manifest-detail', batchId],
    queryFn: () => fetchRecyclerManifestDetail(batchId),
  });

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="p-20 flex flex-col items-center justify-center text-center trce-glass rounded-3xl">
        <Loader2 className="w-8 h-8 text-[#061716] animate-spin mb-3" />
        <p className="text-sm text-[#3D5451]">Memuat rincian manifest inbound recycler...</p>
      </div>
    );
  }

  if (isError || !manifest) {
    return (
      <Card className="p-8 text-center bg-red-50/90 border-red-200 max-w-lg mx-auto">
        <p className="text-sm font-semibold text-red-900 mb-2">
          Manifest batch tidak ditemukan atau belum disegel/diserahkan.
        </p>
        <p className="text-xs text-red-700 mb-4">
          Hanya batch yang sudah disegel di titik kumpul atau diserahkan ke mitra daur ulang yang
          dapat diakses di portal ini.
        </p>
        <div className="flex justify-center gap-3">
          <Link href={recyclerListHref}>
            <Button type="button" variant="outline" size="sm">
              Kembali ke Daftar
            </Button>
          </Link>
          <Button type="button" variant="default" size="sm" onClick={() => refetch()}>
            Coba Lagi
          </Button>
        </div>
      </Card>
    );
  }

  const routeMeta = ROUTE_LABELS[manifest.route];
  const statusMeta = BATCH_STATUS_LABELS[manifest.status as BatchStatus];
  const csvUrl = getRecyclerManifestCsvUrl(manifest.id);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Navigation & Header (Hidden on Print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href={recyclerListHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D5451] hover:text-[#061716] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Portal Recycler</span>
        </Link>

        <div className="flex items-center gap-2">
          <a href={csvUrl} download target="_blank" rel="noopener noreferrer">
            <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs">
              <Download className="w-3.5 h-3.5 text-[#061716]" />
              <span>Unduh CSV (ERP)</span>
            </Button>
          </a>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handlePrint}
            className="gap-1.5 text-xs"
          >
            <Printer className="w-3.5 h-3.5 text-[#E3F3F0]" />
            <span>Cetak Dokumen</span>
          </Button>
        </div>
      </div>

      {/* Official Manifest Document Header */}
      <Card className="p-6 md:p-8 rounded-3xl space-y-6 print:border-none print:p-0 print:shadow-none">
        {/* Document Banner */}
        <div className="border-b border-[#0F766E]/20 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#061716] trce-glass-tan px-3 py-0.5 rounded-full">
                MANIFEST-{manifest.id.slice(0, 8).toUpperCase()}
              </span>
              <Badge
                variant={manifest.status === 'handed_over' ? 'success' : 'secondary'}
                className="text-xs"
              >
                <CheckCircle2 className="w-3 h-3 mr-1" />
                {statusMeta || manifest.status}
              </Badge>
            </div>
            <h1 className="text-2xl font-black uppercase text-[#061716]">
              Manifest & Surat Jalan Bahan Baku Tekstil
            </h1>
            <p className="text-xs text-[#3D5451]">
              Dokumen verifikasi serah-terima serat sirkular dari titik kumpul ke industri daur
              ulang.
            </p>
          </div>

          <div className="text-left md:text-right space-y-1 shrink-0">
            <div className="text-xs text-[#3D5451]">Mitra Industri Penerima:</div>
            <div className="text-base font-bold text-[#061716] flex items-center md:justify-end gap-1.5">
              <Factory className="w-4 h-4 text-[#061716]" />
              <span>{manifest.recipient_name || 'Mitra Daur Ulang Tekstil'}</span>
            </div>
            <div className="text-xs text-[#3D5451]">
              Rute Sirkular:{' '}
              <strong className="text-[#061716]">{routeMeta?.title || manifest.route}</strong>
            </div>
          </div>
        </div>

        {/* Quality Audit & Fiber Purity Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Fiber Quality Metric */}
          <div className="p-5 rounded-2xl trce-glass-dark text-white space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#FF7A4D] uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#E3F3F0]" />
                <span>Hasil Audit Kemurnian Serat</span>
              </span>
              <Badge variant="default" className="text-xs bg-[#FF7A4D] text-[#061716]">
                {manifest.aggregate.purity_percentage}% Serat Murni
              </Badge>
            </div>

            <div className="text-3xl font-extrabold text-white">
              {manifest.aggregate.purity_percentage}%
              <span className="text-xs font-medium text-[#FF7A4D] ml-2">
                sesuai spesifikasi rute
              </span>
            </div>

            <div className="space-y-1 pt-2 border-t border-white/15 text-xs">
              <div className="font-semibold text-[#FF7A4D] mb-1">Rincian Komposisi Agregat:</div>
              <div className="flex flex-wrap gap-1.5">
                {manifest.aggregate.fibers_breakdown.map((f, i) => (
                  <span
                    key={i}
                    className="bg-white/10 text-white font-mono text-xs px-2.5 py-0.5 rounded-full border border-white/15 font-semibold"
                  >
                    {FIBER_TYPE_LABELS[f.fiber_type as FiberType] || f.fiber_type}: {f.percentage}%
                  </span>
                ))}
              </div>
            </div>

            {manifest.aggregate.all_verified && (
              <div className="flex items-center gap-1.5 text-xs text-[#FF7A4D] font-medium pt-1">
                <ShieldCheck className="w-4 h-4 text-[#FF7A4D] shrink-0" />
                <span>100% item telah diverifikasi fisik label di titik kumpul.</span>
              </div>
            )}
          </div>

          {/* Origin Logistics Details */}
          <div className="p-5 rounded-2xl trce-glass-subtle space-y-3">
            <span className="text-xs font-bold text-[#3D5451] uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#061716]" />
              <span>Titik Kumpul Pengirim</span>
            </span>

            <div className="text-lg font-bold text-[#061716]">{manifest.drop_point.name}</div>

            <div className="space-y-1 text-xs text-[#3D5451]">
              <div>
                Alamat: {manifest.drop_point.address || '-'}, {manifest.drop_point.city}
              </div>
              {manifest.drop_point.contact && (
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#3D5451]" />
                  <span>Kontak: {manifest.drop_point.contact}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 pt-1 text-[#3D5451]">
                <Calendar className="w-3.5 h-3.5 text-[#3D5451]" />
                <span>
                  {manifest.handed_over_at
                    ? `Waktu Serah-Terima: ${new Date(manifest.handed_over_at).toLocaleString('id-ID')}`
                    : `Waktu Disegel: ${manifest.sealed_at ? new Date(manifest.sealed_at).toLocaleString('id-ID') : '-'}`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Garment Lineage Table */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#061716] flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-[#061716]" />
              <span>Daftar Pakaian Terpilah ({manifest.items.length} Item)</span>
            </h3>
            <span className="text-xs text-[#3D5451]">
              Setiap pakaian terikat paspor digital terverifikasi.
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#0F766E]/25 bg-white/60">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#061716]/5 text-[#061716] uppercase font-bold text-xs tracking-wider border-b border-[#0F766E]/20">
                <tr>
                  <th className="py-2.5 px-3">Kode Paspor</th>
                  <th className="py-2.5 px-3">Nama Pakaian</th>
                  <th className="py-2.5 px-3">Kategori</th>
                  <th className="py-2.5 px-3">Kondisi</th>
                  <th className="py-2.5 px-3">Komposisi Serat</th>
                  <th className="py-2.5 px-3">Status Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0F766E]/15">
                {manifest.items.map((item) => {
                  const fiberClassLabel =
                    FIBER_CLASS_LABELS[item.fiber_class as FiberClass]?.title || item.fiber_class;
                  const compositionStr =
                    item.fibers && item.fibers.length > 0
                      ? item.fibers
                          .map(
                            (f) =>
                              `${f.percentage}% ${FIBER_TYPE_LABELS[f.fiber_type] || f.fiber_type}`,
                          )
                          .join(', ')
                      : 'Tidak Diketahui';

                  return (
                    <tr key={item.garment_id} className="hover:bg-[#E3F3F0]/55 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#061716] whitespace-nowrap">
                        <Link
                          href={resolveRoleScopedHref({ pathname }, 'garment', item.public_code)}
                          className="hover:underline inline-flex items-center gap-1"
                        >
                          <span>{item.public_code}</span>
                          <ExternalLink className="w-3 h-3 text-[#3D5451]" />
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#061716] whitespace-nowrap">
                        {item.name}
                      </td>
                      <td className="py-2.5 px-3 text-[#3D5451] whitespace-nowrap">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </td>
                      <td className="py-2.5 px-3 text-[#3D5451] whitespace-nowrap">
                        {CONDITION_LABELS[item.condition] || item.condition}
                      </td>
                      <td className="py-2.5 px-3 text-[#061716]">
                        <div className="font-medium">{compositionStr}</div>
                        <div className="text-xs text-[#3D5451]">{fiberClassLabel}</div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {item.verified_at ? (
                          <Badge variant="success" className="text-xs">
                            Terverifikasi
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Belum Diverifikasi
                          </Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signature Box for Print / Official Document */}
        <div className="hidden print:grid grid-cols-2 gap-12 pt-16 border-t border-stone-300 text-center text-xs">
          <div>
            <p className="font-semibold text-stone-800">Diserahkan Oleh (Titik Kumpul):</p>
            <div className="h-20" />
            <p className="font-bold underline text-stone-900">{manifest.drop_point.name}</p>
            <p className="text-stone-500">Tanggal: .............................</p>
          </div>
          <div>
            <p className="font-semibold text-stone-800">
              Diterima Oleh (Mitra Industri / Recycler):
            </p>
            <div className="h-20" />
            <p className="font-bold underline text-stone-900">
              {manifest.recipient_name || 'Petugas Pabrik Recycler'}
            </p>
            <p className="text-stone-500">Tanggal: .............................</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
