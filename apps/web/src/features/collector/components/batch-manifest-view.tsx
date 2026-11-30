'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BATCH_STATUS_LABELS,
  CATEGORY_LABELS,
  CONDITION_LABELS,
  FIBER_CLASS_LABELS,
  ROUTE_LABELS,
} from '@trce/shared';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  MapPin,
  Printer,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { BackLink } from '@/components/common/back-link';
import { resolveRoleScopedHref } from '@/lib/roles';
import { downloadBatchCsv, fetchBatchDetail, handoverBatch, sealBatch } from '../api';

interface BatchManifestViewProps {
  batchId: string;
}

export function BatchManifestView({ batchId }: BatchManifestViewProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [isHandoverModalOpen, setIsHandoverModalOpen] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [isDownloadingCsv, setIsDownloadingCsv] = useState(false);

  const {
    data: batch,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['batch-detail', batchId],
    queryFn: () => fetchBatchDetail(batchId),
  });

  const sealMutation = useMutation({
    mutationFn: () => sealBatch(batchId),
    onSuccess: () => {
      toast.success('Batch berhasil disegel dan siap diserahkan ke mitra pendaur ulang.');
      queryClient.invalidateQueries({ queryKey: ['batch-detail', batchId] });
      queryClient.invalidateQueries({ queryKey: ['collector-batches'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal menyegel batch.');
    },
  });

  const handoverMutation = useMutation({
    mutationFn: (recipient: string) => handoverBatch(batchId, recipient),
    onSuccess: (updatedBatch) => {
      toast.success(
        `Batch resmi diserahkan ke ${updatedBatch.recipient_name}. Seluruh pakaian kini berstatus handed_over.`,
      );
      setIsHandoverModalOpen(false);
      setRecipientName('');
      queryClient.invalidateQueries({ queryKey: ['batch-detail', batchId] });
      queryClient.invalidateQueries({ queryKey: ['collector-batches'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal menyerahkan batch.');
    },
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCsv = async () => {
    try {
      setIsDownloadingCsv(true);
      await downloadBatchCsv(batchId);
      toast.success('File CSV manifest berhasil diunduh.');
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Gagal mengunduh CSV manifest.');
    } finally {
      setIsDownloadingCsv(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-[#3D5451] gap-3 trce-glass rounded-3xl">
        <Loader2 className="w-8 h-8 animate-spin text-[#061716]" />
        <p className="text-xs font-bold uppercase tracking-wider">
          Memuat dokumen manifest batch...
        </p>
      </div>
    );
  }

  if (isError || !batch) {
    return (
      <div className="max-w-xl mx-auto p-6 trce-glass rounded-3xl text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-red-700 mx-auto" />
        <h3 className="text-lg font-black uppercase tracking-tight text-[#061716]">
          Gagal Memuat Manifest Batch
        </h3>
        <p className="text-sm text-[#3D5451]">
          {(error as Error)?.message || 'Batch tidak ditemukan atau Anda tidak memiliki hak akses.'}
        </p>
        <div className="pt-2">
          <Link href="/collector">
            <Button variant="outline" size="sm" className="rounded-xl">
              Kembali ke Dasbor Collector
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const routeMeta = ROUTE_LABELS[batch.route];
  const statusLabel = (BATCH_STATUS_LABELS as Record<string, string>)[batch.status] || batch.status;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top action bar (hidden on print) */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 border-b border-[#0F766E]/20 pb-4">
        <BackLink className="mb-0" />

        <div className="flex flex-wrap items-center gap-2">
          {/* Unduh CSV Button (T-102 · FR-034) */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadCsv}
            disabled={isDownloadingCsv}
            className="gap-2 text-xs font-bold uppercase tracking-wider rounded-xl"
          >
            {isDownloadingCsv ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 text-[#061716]" />
            )}
            <span>Unduh CSV</span>
          </Button>

          {/* Segel Batch Button (T-101 · FR-035) */}
          {batch.status === 'open' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => sealMutation.mutate()}
              disabled={sealMutation.isPending || batch.items.length === 0}
              className="gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 border-amber-400 bg-amber-50/70 hover:bg-amber-100 rounded-xl"
            >
              {sealMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-amber-800" />
              )}
              <span>Segel Batch</span>
            </Button>
          )}

          {/* Serahkan ke Recycler Button (T-101 · FR-035) */}
          {batch.status === 'sealed' && (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => setIsHandoverModalOpen(true)}
              className="gap-1.5 text-xs font-bold uppercase tracking-wider bg-amber-700 hover:bg-amber-800 text-white rounded-xl"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Serahkan ke Recycler</span>
            </Button>
          )}

          {/* Portal Recycler Inbound Link (T-204) */}
          {(batch.status === 'sealed' || batch.status === 'handed_over') && (
            <Link href={resolveRoleScopedHref({ pathname }, 'manifest', batch.id)}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs font-bold uppercase tracking-wider rounded-xl"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Lihat di Portal Recycler</span>
              </Button>
            </Link>
          )}

          {/* Cetak Manifest */}
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handlePrint}
            className="gap-2 text-xs font-bold uppercase tracking-widest bg-[#0F766E] hover:bg-[#0B5B55] text-white rounded-xl"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Dokumen Manifest</span>
          </Button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* HANDOVER MODAL (T-101 · FR-035) */}
      {/* ========================================================================= */}
      {isHandoverModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-md">
          <div className="trce-glass rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#0F766E]/20">
              <div className="flex items-center gap-2 text-[#061716] font-black uppercase tracking-tight">
                <Truck className="w-5 h-5 text-[#061716]" />
                <span>Serahkan Batch ke Mitra Recycler</span>
              </div>
              <button
                type="button"
                onClick={() => setIsHandoverModalOpen(false)}
                aria-label="Tutup modal serah terima"
                className="text-[#3D5451] hover:text-[#061716] hover:bg-white/60 p-1.5 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#3D5451] leading-relaxed">
              Penyelesaian serah-terima akan mengubah status batch menjadi{' '}
              <strong className="text-[#061716]">handed_over</strong> dan mencatat riwayat
              serah-terima pada seluruh {batch.items.length} pakaian di dalam batch ini.
            </p>

            <div className="space-y-1.5">
              <label
                htmlFor="recipient-name"
                className="text-[11px] font-bold uppercase tracking-wider text-[#061716] block"
              >
                Nama Mitra Pendaur Ulang / Fasilitas Pengolahan{' '}
                <span className="text-red-700">*</span>
              </label>
              <input
                id="recipient-name"
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Contoh: PT Daur Resik Nusantara"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[#0F766E]/30 bg-white/80 text-[#061716] focus:outline-hidden focus:border-[#0F766E]"
              />
              <p className="text-xs text-[#3D5451]">
                Nama perusahaan atau fasilitas yang resmi menandatangani penerimaan fraksi tekstil
                ini.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsHandoverModalOpen(false)}
                disabled={handoverMutation.isPending}
                className="rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => {
                  if (recipientName.trim().length < 2) {
                    toast.error('Masukkan nama mitra minimal 2 karakter.');
                    return;
                  }
                  handoverMutation.mutate(recipientName.trim());
                }}
                disabled={handoverMutation.isPending || recipientName.trim().length < 2}
                className="bg-[#0F766E] hover:bg-[#0B5B55] text-white font-bold uppercase tracking-wider text-xs rounded-xl"
              >
                {handoverMutation.isPending ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Memproses...</span>
                  </span>
                ) : (
                  <span>Konfirmasi Serah-Terima</span>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRINTABLE MANIFEST SHEET */}
      {/* ========================================================================= */}
      <Card className="p-8 sm:p-10 rounded-3xl trce-glass text-[#061716] print:bg-white print:shadow-none print:border-none print:p-0 print:text-black space-y-8">
        {/* Document Header */}
        <div className="border-b-2 border-[#061716] print:border-stone-950 pb-5 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#061716] text-white font-black text-base flex items-center justify-center print:bg-black">
                T
              </div>
              <span className="font-black text-lg tracking-wider text-[#061716] uppercase print:text-black">
                Trce — Platform Sirkular Tekstil
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#061716] uppercase tracking-tight pt-1 print:text-black">
              MANIFEST SERAH-TERIMA BATCH TEKSTIL
            </h1>
            <p className="text-xs text-[#3D5451] print:text-stone-700">
              Dokumen resmi ketertelusuran komposisi serat dan rantai pasok daur ulang (SDG 12)
            </p>
          </div>

          <div className="text-right sm:self-end">
            <span className="text-[11px] uppercase font-bold text-[#3D5451] block tracking-wider print:text-stone-700">
              ID Batch Unik:
            </span>
            <span className="font-mono text-sm font-bold text-[#061716] select-all block print:text-black">
              {batch.id}
            </span>
            <div className="mt-1.5">
              <Badge
                variant="outline"
                className="rounded-full border-[#061716]/40 text-[#061716] text-xs font-bold uppercase tracking-wider print:border-black print:text-black"
              >
                Status: {statusLabel}
              </Badge>
            </div>
          </div>
        </div>

        {/* Manifest Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs trce-glass-subtle p-4 rounded-2xl print:bg-white print:border print:border-stone-300">
          <div className="space-y-2">
            <div>
              <span className="text-[#3D5451] block text-[11px] font-bold uppercase tracking-wider">
                Titik Kumpul Pengelola:
              </span>
              <p className="font-black text-[#061716] text-sm mt-0.5">{batch.drop_point.name}</p>
              <p className="text-[#3D5451] mt-0.5 flex items-start gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#3D5451] shrink-0 mt-0.5" />
                <span>
                  {batch.drop_point.address}, {batch.drop_point.city}
                </span>
              </p>
            </div>
            {batch.drop_point.contact && (
              <p className="text-[#3D5451]">Kontak: {batch.drop_point.contact}</p>
            )}
          </div>

          <div className="space-y-2 sm:border-l sm:border-[#0F766E]/25 sm:pl-4">
            <div>
              <span className="text-[#3D5451] block text-[11px] font-bold uppercase tracking-wider">
                Rute Pemilahan Akhir:
              </span>
              <p className="font-black text-[#061716] text-sm mt-0.5">
                {routeMeta?.title || batch.route}
              </p>
              <p className="text-xs text-[#3D5451] mt-0.5">{routeMeta?.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#3D5451] pt-1">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  Mulai:{' '}
                  {new Date(batch.created_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                </span>
              </span>
              {batch.sealed_at && (
                <span className="flex items-center gap-1 text-amber-900 font-semibold">
                  <Lock className="w-3 h-3 text-amber-800" />
                  <span>
                    Disegel:{' '}
                    {new Date(batch.sealed_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                  </span>
                </span>
              )}
              {batch.recipient_name && (
                <span className="flex items-center gap-1 text-[#061716] font-bold">
                  <Truck className="w-3.5 h-3.5 text-[#061716]" />
                  <span>Mitra: {batch.recipient_name}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Item Table */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-black uppercase tracking-tight text-sm sm:text-base text-[#061716] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#061716]" />
              <span>Daftar Pakaian Terpilah dalam Batch ({batch.items.length} Item)</span>
            </h3>
            <span className="text-xs text-[#3D5451]">
              Total kuantitas:{' '}
              <strong className="text-[#061716]">{batch.items.length} potong pakaian</strong>
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#0F766E]/25 print:border-stone-400 print:rounded-none">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#061716] text-white font-bold uppercase tracking-wider border-b border-[#061716] print:bg-stone-200 print:text-black">
                  <th className="p-3 text-center w-10">No</th>
                  <th className="p-3">Kode Publik</th>
                  <th className="p-3">Nama & Kategori</th>
                  <th className="p-3">Kondisi</th>
                  <th className="p-3">Komposisi Serat Terverifikasi</th>
                  <th className="p-3">Kelas Serat</th>
                  <th className="p-3 text-center">Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0F766E]/20 print:divide-stone-300">
                {batch.items.map((item, index) => {
                  const g = item.garment;
                  const fiberSummary =
                    g.fibers.length > 0
                      ? g.fibers.map((f) => `${f.percentage}% ${f.fiber_type}`).join(', ')
                      : 'Komposisi tidak diketahui';

                  return (
                    <tr key={item.garment_id} className="hover:bg-white/50">
                      <td className="p-3 text-center text-[#3D5451] font-semibold">{index + 1}</td>
                      <td className="p-3 font-mono font-bold text-[#061716] select-all">
                        {g.public_code}
                      </td>
                      <td className="p-3">
                        <span className="font-bold text-[#061716] block">{g.name}</span>
                        <span className="text-xs text-[#3D5451]">
                          {CATEGORY_LABELS[g.category as keyof typeof CATEGORY_LABELS] ||
                            g.category}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs trce-glass-subtle font-semibold text-[#061716]">
                          {CONDITION_LABELS[g.condition as keyof typeof CONDITION_LABELS] ||
                            g.condition}
                        </span>
                      </td>
                      <td className="p-3 font-medium text-[#061716] max-w-[200px]">
                        {fiberSummary}
                      </td>
                      <td className="p-3 font-bold text-[#061716]">
                        {FIBER_CLASS_LABELS[g.fiber_class as keyof typeof FIBER_CLASS_LABELS]
                          ?.title || g.fiber_class}
                      </td>
                      <td className="p-3 text-center">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#061716] bg-[#E3F3F0] px-2.5 py-0.5 rounded-full border border-[#0F766E]/35">
                          <CheckCircle2 className="w-3 h-3" />
                          Lolos
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Verification Guarantee & Note */}
        <div className="p-4 trce-glass-tan rounded-2xl text-xs text-[#061716] space-y-1 print:bg-white print:border print:border-stone-300">
          <p className="font-bold text-[#061716] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
            <ShieldCheck className="w-4 h-4 text-[#061716]" />
            <span>Jaminan Integritas Rantai Pasok Trce:</span>
          </p>
          <p className="leading-relaxed text-xs text-[#3D5451]">
            Seluruh item pakaian dalam batch ini telah diverifikasi label fisik dan komposisinya
            oleh petugas titik kumpul saat proses serah-terima. Pakaian yang belum terverifikasi
            atau tidak diketahui komposisinya tidak diperbolehkan masuk ke dalam fraksi daur ulang
            serat murni demi mencegah kontaminasi batch polimer.
          </p>
        </div>

        {/* Signatures section (Crucial for printed manifest) */}
        <div className="pt-8 border-t border-[#0F766E]/25 grid grid-cols-2 gap-8 text-xs text-[#061716] print:border-stone-300 print:text-black">
          <div className="space-y-14">
            <div>
              <p className="font-bold text-[#061716] print:text-black">
                Diserahkan Oleh (Petugas Titik Kumpul):
              </p>
              <p className="text-xs text-[#3D5451] print:text-stone-700">{batch.drop_point.name}</p>
            </div>
            <div className="space-y-1">
              <div className="w-48 border-b border-[#061716] print:border-black" />
              <p className="font-semibold text-[#061716] print:text-black">
                Nama Petugas: ___________________
              </p>
              <p className="text-[#3D5451] text-xs print:text-stone-700">
                Tanggal: ____ / ____ / 2026
              </p>
            </div>
          </div>

          <div className="space-y-14">
            <div>
              <p className="font-bold text-[#061716] print:text-black">
                Diterima Oleh (Mitra / Fasilitas Recycler):
              </p>
              <p className="text-xs text-[#3D5451] print:text-stone-700">
                Penerima Tujuan Rute: {routeMeta?.title || batch.route}
              </p>
            </div>
            <div className="space-y-1">
              <div className="w-48 border-b border-[#061716] print:border-black" />
              <p className="font-semibold text-[#061716] print:text-black">
                Nama Penerima: ___________________
              </p>
              <p className="text-[#3D5451] text-xs print:text-stone-700">
                Tanggal: ____ / ____ / 2026
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
