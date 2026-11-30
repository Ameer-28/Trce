'use client';

import * as React from 'react';
import { toast } from 'sonner';
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  GARMENT_CATEGORIES,
  GARMENT_CONDITIONS,
  type GarmentCategory,
  type GarmentCondition,
} from '@trce/shared';
import { Loader2, Save, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { compressImage } from '@/lib/image-compressor';
import { GarmentEditPhotos } from './garment-edit-photos';
import type { GarmentDetailItem } from './garment-detail-modal';

interface GarmentEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  garment: GarmentDetailItem | null;
  onUpdated: () => void;
  onDelete?: (id: string) => Promise<void> | void;
}

/**
 * Modal edit pakaian di lemari: memperbarui nama, kategori, ukuran, warna,
 * kondisi fisik, catatan identitas, serta foto pakaian dan foto label.
 */
export function GarmentEditModal({
  isOpen,
  onClose,
  garment,
  onUpdated,
  onDelete,
}: GarmentEditModalProps) {
  const [name, setName] = React.useState('');
  const [category, setCategory] = React.useState<GarmentCategory>('top');
  const [size, setSize] = React.useState('');
  const [color, setColor] = React.useState('');
  const [condition, setCondition] = React.useState<GarmentCondition>('wearable');
  const [note, setNote] = React.useState('');
  const [photoUrl, setPhotoUrl] = React.useState<string | null>(null);
  const [labelPhotoUrl, setLabelPhotoUrl] = React.useState<string | null>(null);
  const [uploadingType, setUploadingType] = React.useState<'photo' | 'label_photo' | null>(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    if (!garment) return;
    setName(garment.name);
    setCategory(garment.category);
    setSize(garment.size || '');
    setColor(garment.color || '');
    setCondition(garment.condition);
    setNote(garment.note || '');
    setPhotoUrl(garment.photo_url || null);
    setLabelPhotoUrl(garment.label_photo_url || null);
    setUploadError(null);
    setSaveError(null);
  }, [garment]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !garment) return null;

  const isEditable = garment.status === 'active' || garment.status === 'listed';

  const handlePhotoUpload = async (type: 'photo' | 'label_photo', file: File) => {
    setUploadingType(type);
    setUploadError(null);
    try {
      const compressedBlob = await compressImage(file, { maxDimension: 1280, quality: 0.85 });
      const formData = new FormData();
      formData.append('type', type);
      formData.append('file', compressedBlob, file.name);
      const res = await apiClient<{ data: { signed_url: string } }>(
        `/v1/garments/${garment.id}/photos`,
        { method: 'POST', body: formData },
      );
      if (type === 'photo') setPhotoUrl(res.data.signed_url);
      else setLabelPhotoUrl(res.data.signed_url);
      toast.success(
        type === 'photo' ? 'Foto pakaian berhasil diperbarui.' : 'Foto label berhasil diperbarui.',
      );
      onUpdated();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah foto.');
    } finally {
      setUploadingType(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditable) return;
    setSaveError(null);
    if (name.trim().length < 2) {
      setSaveError('Nama pakaian minimal 2 karakter.');
      return;
    }

    setIsSaving(true);
    try {
      await apiClient(`/v1/garments/${garment.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          category,
          size: size.trim() || null,
          color: color.trim() || null,
          condition,
          note: note.trim() || null,
        }),
      });
      toast.success('Perubahan data pakaian berhasil disimpan.');
      onUpdated();
      onClose();
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : 'Gagal menyimpan perubahan pakaian.';
      setSaveError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="garment-edit-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        className="w-full max-w-lg rounded-3xl trce-glass p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-4 border-b border-[#0F766E]/20">
          <div>
            <span className="inline-block text-xs font-mono font-bold tracking-wider text-[#FF7A4D] bg-[#061716] px-3 py-0.5 rounded-full mb-1.5">
              {garment.public_code}
            </span>
            <h2 id="garment-edit-title" className="text-xl font-black text-[#061716]">
              Edit Pakaian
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

        <form onSubmit={(e) => void handleSave(e)} className="py-4 space-y-4">
          <GarmentEditPhotos
            garmentName={garment.name}
            photoUrl={photoUrl}
            labelPhotoUrl={labelPhotoUrl}
            isEditable={isEditable}
            uploadingType={uploadingType}
            uploadError={uploadError}
            onUpload={(type, file) => void handlePhotoUpload(type, file)}
          />

          {!isEditable && (
            <p className="text-xs text-[#3D5451] trce-glass-tan rounded-2xl p-3">
              Pakaian berstatus saat ini tidak dapat diubah atributnya karena sudah dalam proses
              serah-terima atau berada di titik kumpul.
            </p>
          )}

          {saveError && (
            <p
              role="alert"
              className="text-xs text-red-700 bg-red-50/90 p-2.5 rounded-xl border border-red-200"
            >
              {saveError}
            </p>
          )}

          <div>
            <label htmlFor="edit-name" className="block text-xs font-bold text-[#061716] mb-1">
              Nama Pakaian
            </label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!isEditable || isSaving}
              maxLength={80}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-category"
                className="block text-xs font-bold text-[#061716] mb-1"
              >
                Kategori
              </label>
              <Select
                id="edit-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as GarmentCategory)}
                disabled={!isEditable || isSaving}
              >
                {GARMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label
                htmlFor="edit-condition"
                className="block text-xs font-bold text-[#061716] mb-1"
              >
                Kondisi Fisik
              </label>
              <Select
                id="edit-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as GarmentCondition)}
                disabled={!isEditable || isSaving}
              >
                {GARMENT_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {CONDITION_LABELS[cond]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-size" className="block text-xs font-bold text-[#061716] mb-1">
                Ukuran
              </label>
              <Input
                id="edit-size"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                disabled={!isEditable || isSaving}
                placeholder="Contoh: M, L, XL, 32"
                maxLength={10}
              />
            </div>

            <div>
              <label htmlFor="edit-color" className="block text-xs font-bold text-[#061716] mb-1">
                Warna Dominan
              </label>
              <Input
                id="edit-color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                disabled={!isEditable || isSaving}
                placeholder="Contoh: Hitam, Biru Dongker"
                maxLength={30}
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-note" className="block text-xs font-bold text-[#061716] mb-1">
              Catatan Pakaian
            </label>
            <Textarea
              id="edit-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={!isEditable || isSaving}
              rows={3}
              maxLength={300}
              placeholder="Catatan kondisi atau cerita pakaian..."
            />
          </div>

          <div className="pt-3 border-t border-[#0F766E]/20 flex flex-wrap items-center justify-between gap-2">
            {onDelete && garment.status === 'active' ? (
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
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2 ml-auto">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="rounded-xl"
              >
                Batal
              </Button>
              {isEditable && (
                <Button
                  type="submit"
                  variant="default"
                  size="sm"
                  disabled={isSaving}
                  className="gap-1.5 rounded-xl text-xs font-bold uppercase tracking-wider px-5"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      Simpan Perubahan
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
