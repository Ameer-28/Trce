'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  FIBER_CLASS_LABELS,
  FIBER_TYPE_LABELS,
  GARMENT_STATUS_LABELS,
  ROUTE_LABELS,
  ROUTE_REASON_TEXTS,
  type FiberClass,
  type FiberType,
  type GarmentCategory,
  type GarmentCondition,
  type GarmentStatus,
  type RouteRecommendation,
} from '@trce/shared';
import {
  Calendar,
  Camera,
  CheckCircle,
  Compass,
  ExternalLink,
  Layers,
  Loader2,
  QrCode,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { compressImage } from '@/lib/image-compressor';
import { apiClient } from '@/lib/api-client';

export interface GarmentDetailItem {
  id: string;
  public_code: string;
  name: string;
  category: GarmentCategory;
  size: string | null;
  color: string | null;
  condition: GarmentCondition;
  composition_source: string;
  fiber_class: FiberClass;
  status: GarmentStatus;
  note: string | null;
  photo_url?: string | null;
  label_photo_url?: string | null;
  created_at: string;
  verified_at: string | null;
  fibers: Array<{
    fiber_type: string;
    percentage: number;
  }>;
  recommendation?: RouteRecommendation;
}

interface GarmentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  garment: GarmentDetailItem | null;
  onOpenQr: (garment: GarmentDetailItem) => void;
  onDelete?: (id: string) => Promise<void> | void;
  onPhotoUpdated?: () => void;
}

export function GarmentDetailModal({
  isOpen,
  onClose,
  garment,
  onOpenQr,
  onDelete,
  onPhotoUpdated,
}: GarmentDetailModalProps) {
  const pathname = usePathname();
  const [photoUrl, setPhotoUrl] = React.useState<string | null>(garment?.photo_url || null);
  const [labelPhotoUrl, setLabelPhotoUrl] = React.useState<string | null>(
    garment?.label_photo_url || null,
  );
  const [uploadingType, setUploadingType] = React.useState<'photo' | 'label_photo' | null>(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setPhotoUrl(garment?.photo_url || null);
    setLabelPhotoUrl(garment?.label_photo_url || null);
    setUploadError(null);
  }, [garment]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !garment) return null;

  const isEditable = garment.status === 'active' || garment.status === 'listed';

  const handleUpload = async (type: 'photo' | 'label_photo', file: File) => {
    if (!garment) return;
    setUploadingType(type);
    setUploadError(null);
    try {
      const compressedBlob = await compressImage(file, { maxDimension: 1280, quality: 0.85 });
      const formData = new FormData();
      formData.append('type', type);
      formData.append('file', compressedBlob, file.name);

      const res = await apiClient<{ data: { signed_url: string } }>(
        `/v1/garments/${garment.id}/photos`,
        {
          method: 'POST',
          body: formData,
        },
      );

      if (type === 'photo') {
        setPhotoUrl(res.data.signed_url);
        onPhotoUpdated?.();
      } else {
        setLabelPhotoUrl(res.data.signed_url);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah foto.');
    } finally {
      setUploadingType(null);
    }
  };

  const fiberInfo = FIBER_CLASS_LABELS[garment.fiber_class];
  const routeInfo = garment.recommendation ? ROUTE_LABELS[garment.recommendation.route] : null;
  const reasonText = garment.recommendation
    ? ROUTE_REASON_TEXTS[garment.recommendation.reason_id]
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="garment-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        className="w-full max-w-lg rounded-3xl trce-glass p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-[#0F766E]/20">
          <div>
            <span className="inline-block text-xs font-mono font-bold tracking-wider text-[#FF7A4D] bg-[#061716] px-3 py-0.5 rounded-full mb-1.5">
              {garment.public_code}
            </span>
            <h2 id="garment-detail-title" className="text-xl font-black text-[#061716]">
              {garment.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela modal"
            className="rounded-xl p-1.5 text-[#3D5451] hover:text-[#061716] hover:bg-[#0F766E]/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-4 space-y-5">
          {/* Tag Attributes */}
          <div className="flex flex-wrap gap-2 items-center">
            <Badge variant="secondary">
              <Tag className="w-3 h-3" />
              {CATEGORY_LABELS[garment.category] || garment.category}
            </Badge>
            {garment.size && <Badge variant="outline">Ukuran: {garment.size}</Badge>}
            {garment.color && <Badge variant="outline">Warna: {garment.color}</Badge>}
            <Badge variant="outline">
              Kondisi: {CONDITION_LABELS[garment.condition] || garment.condition}
            </Badge>
            <Badge variant={garment.status === 'active' ? 'success' : 'info'}>
              <CheckCircle className="w-3 h-3" />
              {GARMENT_STATUS_LABELS[garment.status] || garment.status}
            </Badge>
          </div>

          {/* Rekomendasi Rute */}
          {routeInfo && (
            <div className="p-4 rounded-2xl trce-glass-tan space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#061716] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#061716]" />
                  Rute Rekomendasi Akhir Masa Pakai
                </span>
                <span className="text-xs font-bold text-[#061716] uppercase">
                  Keyakinan: {garment.recommendation?.confidence}
                </span>
              </div>
              <h4 className="text-base font-black text-[#061716]">{routeInfo.title}</h4>
              <p className="text-xs text-[#3D5451] leading-relaxed">
                {reasonText || routeInfo.description}
              </p>
            </div>
          )}

          {/* Rincian Komposisi Bahan */}
          <div className="p-4 rounded-2xl trce-glass-subtle space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#061716] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#061716]" />
                Komposisi & Kelas Serat
              </span>
              <span className="text-xs text-[#3D5451] capitalize">
                Sumber: {garment.composition_source}
              </span>
            </div>

            <div>
              <p className="text-sm font-bold text-[#061716]">
                {fiberInfo?.title || garment.fiber_class}
              </p>
              <p className="text-xs text-[#3D5451] mt-0.5">{fiberInfo?.description}</p>
            </div>

            {/* Visual Bar Serat */}
            {garment.fibers && garment.fibers.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[#0F766E]/20">
                {garment.fibers.map((f, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-[#3D5451]">
                        {FIBER_TYPE_LABELS[f.fiber_type as FiberType] || f.fiber_type}
                      </span>
                      <span className="text-[#061716] font-mono font-bold">{f.percentage}%</span>
                    </div>
                    <div className="w-full bg-[#0F766E]/20 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-[#061716] h-full rounded-full"
                        style={{ width: `${f.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dokumentasi Foto & Label */}
          <div className="p-4 rounded-2xl trce-glass-subtle space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#061716] flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-[#061716]" />
                Dokumentasi Foto Pakaian & Label
              </span>
              <span className="text-xs text-[#3D5451]">Otomatis dikompresi & bebas EXIF</span>
            </div>

            {uploadError && (
              <p className="text-xs text-red-700 bg-red-50/90 p-2 rounded-xl border border-red-200">
                {uploadError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Foto Fisik */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#3D5451]">Foto Pakaian</span>
                {photoUrl ? (
                  <div className="relative group rounded-2xl overflow-hidden border border-[#0F766E]/25 bg-white">
                    <img
                      src={photoUrl}
                      alt={`Foto pakaian ${garment.name}`}
                      className="w-full h-32 object-cover"
                    />
                    {isEditable && (
                      <label className="absolute inset-0 bg-[#061716]/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-medium cursor-pointer transition-opacity">
                        <Upload className="w-4 h-4 mr-1" /> Ganti
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={uploadingType !== null}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUpload('photo', f);
                          }}
                        />
                      </label>
                    )}
                  </div>
                ) : isEditable ? (
                  <label className="border-2 border-dashed border-[#0F766E]/35 hover:border-[#0F766E] rounded-2xl h-32 flex flex-col items-center justify-center p-3 text-center cursor-pointer bg-white/70 transition-colors">
                    {uploadingType === 'photo' ? (
                      <Loader2 className="w-5 h-5 text-[#061716] animate-spin" />
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-[#3D5451] mb-1" />
                        <span className="text-xs font-semibold text-[#061716]">
                          Unggah Foto Pakaian
                        </span>
                        <span className="text-xs text-[#3D5451] mt-0.5">
                          JPG, PNG, WebP (≤ 3 MB)
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={uploadingType !== null}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUpload('photo', f);
                      }}
                    />
                  </label>
                ) : (
                  <div className="h-32 rounded-2xl trce-glass-subtle flex items-center justify-center text-xs text-[#3D5451]">
                    Belum ada foto
                  </div>
                )}
              </div>

              {/* Foto Label */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#3D5451]">Foto Label Komposisi</span>
                {labelPhotoUrl ? (
                  <div className="relative group rounded-2xl overflow-hidden border border-[#0F766E]/25 bg-white">
                    <img
                      src={labelPhotoUrl}
                      alt={`Foto label ${garment.name}`}
                      className="w-full h-32 object-cover"
                    />
                    {isEditable && (
                      <label className="absolute inset-0 bg-[#061716]/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-medium cursor-pointer transition-opacity">
                        <Upload className="w-4 h-4 mr-1" /> Ganti
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={uploadingType !== null}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUpload('label_photo', f);
                          }}
                        />
                      </label>
                    )}
                  </div>
                ) : isEditable ? (
                  <label className="border-2 border-dashed border-[#0F766E]/35 hover:border-[#0F766E] rounded-2xl h-32 flex flex-col items-center justify-center p-3 text-center cursor-pointer bg-white/70 transition-colors">
                    {uploadingType === 'label_photo' ? (
                      <Loader2 className="w-5 h-5 text-[#061716] animate-spin" />
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-[#3D5451] mb-1" />
                        <span className="text-xs font-semibold text-[#061716]">
                          Unggah Foto Label
                        </span>
                        <span className="text-xs text-[#3D5451] mt-0.5">
                          JPG, PNG, WebP (≤ 3 MB)
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={uploadingType !== null}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUpload('label_photo', f);
                      }}
                    />
                  </label>
                ) : (
                  <div className="h-32 rounded-2xl trce-glass-subtle flex items-center justify-center text-xs text-[#3D5451]">
                    Belum ada foto
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Catatan Pemilik */}
          {garment.note && (
            <div className="text-xs text-[#3D5451] trce-glass-subtle p-3.5 rounded-2xl">
              <span className="font-semibold text-[#061716] block mb-0.5">Catatan:</span>
              <p>{garment.note}</p>
            </div>
          )}

          <div className="flex items-center gap-1 text-xs text-[#3D5451]">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              Dibuat pada{' '}
              {new Date(garment.created_at).toLocaleDateString('id-ID', { dateStyle: 'long' })}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-[#0F766E]/20 flex flex-wrap items-center gap-2">
          <Link href={`/wardrobe/${garment.id}/end-of-life`} className="flex-1">
            <Button type="button" variant="default" size="sm" className="gap-1.5 w-full rounded-xl">
              <Compass className="w-4 h-4 text-[#E3F3F0]" />
              Akhiri Masa Pakai / Drop-Off
            </Button>
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenQr(garment)}
            className="gap-1.5 flex-1 rounded-xl"
          >
            <QrCode className="w-4 h-4" />
            Buka Kartu QR
          </Button>

          <Link
            href={`/wardrobe/g/${garment.public_code}`}
            target={pathname?.startsWith('/wardrobe') ? undefined : '_blank'}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-medium border border-[#0F766E]/35 bg-white/75 px-3 py-1.5 text-[#061716] hover:bg-white transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Paspor Publik
          </Link>

          {onDelete && garment.status === 'active' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onDelete(garment.id)}
              className="text-red-700 hover:text-red-800 hover:bg-red-50 border-red-200 gap-1.5 rounded-xl"
            >
              <Trash2 className="w-4 h-4 text-red-600" />
              <span>Hapus</span>
            </Button>
          )}

          <Button type="button" variant="ghost" size="sm" onClick={onClose} className="rounded-xl">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
