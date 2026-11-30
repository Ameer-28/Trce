'use client';

import * as React from 'react';
import Image from 'next/image';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import { AlertCircle, Camera, Upload } from 'lucide-react';
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  GARMENT_CATEGORIES,
  GARMENT_CONDITIONS,
  type CreateGarmentInput,
} from '@trce/shared';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export interface GarmentFormBasicStepProps {
  register: UseFormRegister<CreateGarmentInput>;
  errors: FieldErrors<CreateGarmentInput>;
  photoPreviewUrl: string | null;
  photoError: string | null;
  onPhotoChange: (file: File | null) => void;
}

/**
 * Langkah 1 Wizard: Pengisian data dasar pakaian dan unggah foto pakaian wajib.
 */
export function GarmentFormBasicStep({
  register,
  errors,
  photoPreviewUrl,
  photoError,
  onPhotoChange,
}: GarmentFormBasicStepProps) {
  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <div>
        <span className="block text-sm font-semibold text-[#061716] mb-1.5">
          Foto Pakaian <span className="text-red-700">*</span>
        </span>
        <label
          htmlFor="garment-photo"
          className={`group relative block rounded-2xl border-2 border-dashed transition-colors cursor-pointer overflow-hidden bg-white/75 ${
            photoError
              ? 'border-red-500 bg-red-50/40'
              : 'border-[#0F766E]/35 hover:border-[#0F766E]'
          }`}
        >
          {photoPreviewUrl ? (
            <div className="relative h-44 w-full overflow-hidden rounded-xl">
              <Image
                src={photoPreviewUrl}
                alt="Pratinjau foto pakaian"
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 500px"
                className="object-cover"
              />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl bg-[#061716]/85 text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider">
                <Camera className="w-3.5 h-3.5 text-[#FF7A4D]" aria-hidden="true" />
                Ganti Foto
              </span>
            </div>
          ) : (
            <div className="h-36 flex flex-col items-center justify-center p-4 text-center">
              <div className="h-10 w-10 rounded-xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center mb-2">
                <Upload className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-xs sm:text-sm font-bold text-[#061716]">
                Unggah Foto Pakaian (Wajib)
              </span>
              <span className="text-xs text-[#3D5451] mt-0.5">
                Format JPG, PNG, atau WebP · Otomatis dikompresi (maks 1280 px)
              </span>
            </div>
          )}

          <input
            id="garment-photo"
            data-testid="garment-photo-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-describedby={photoError ? 'photo-error' : undefined}
            className="sr-only"
            onChange={(e) => {
              const selectedFile = e.target.files?.[0] || null;
              onPhotoChange(selectedFile);
            }}
          />
        </label>
        {photoError && (
          <p
            id="photo-error"
            role="alert"
            className="text-xs text-red-700 mt-1.5 flex items-center gap-1"
          >
            <AlertCircle className="w-3.5 h-3.5 inline shrink-0" /> {photoError}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="name" className="block text-sm font-semibold text-[#061716] mb-1">
          Nama Pakaian <span className="text-red-700">*</span>
        </label>
        <Input
          id="name"
          placeholder="Contoh: Kemeja Flanel Kotak-Kotak"
          {...register('name')}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? 'name-error' : undefined}
        />
        {errors.name && (
          <p id="name-error" className="text-xs text-red-700 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 inline" /> {errors.name.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="category" className="block text-sm font-semibold text-[#061716] mb-1">
            Kategori Pakaian <span className="text-red-700">*</span>
          </label>
          <Select id="category" {...register('category')}>
            {GARMENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="size" className="block text-sm font-semibold text-[#061716] mb-1">
            Ukuran <span className="text-[#3D5451] font-normal">(opsional)</span>
          </label>
          <Input id="size" placeholder="Contoh: M, L, XL, 32" {...register('size')} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="color" className="block text-sm font-semibold text-[#061716] mb-1">
            Warna Dominan <span className="text-[#3D5451] font-normal">(opsional)</span>
          </label>
          <Input id="color" placeholder="Contoh: Biru Dongker, Putih" {...register('color')} />
        </div>

        <div>
          <label htmlFor="condition" className="block text-sm font-semibold text-[#061716] mb-1">
            Kondisi Pakaian <span className="text-red-700">*</span>
          </label>
          <Select id="condition" {...register('condition')}>
            {GARMENT_CONDITIONS.map((cond) => (
              <option key={cond} value={cond}>
                {CONDITION_LABELS[cond]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <label htmlFor="note" className="block text-sm font-semibold text-[#061716] mb-1">
          Catatan Tambahan{' '}
          <span className="text-[#3D5451] font-normal">(opsional, maks 300 kar.)</span>
        </label>
        <Textarea
          id="note"
          placeholder="Ceritakan riwayat atau instruksi perawatan pakaian ini..."
          rows={3}
          {...register('note')}
        />
      </div>
    </div>
  );
}
