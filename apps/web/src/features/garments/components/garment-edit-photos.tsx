'use client';

import * as React from 'react';
import { Camera, Loader2, Upload } from 'lucide-react';

interface GarmentPhotoSlotProps {
  label: string;
  imageUrl: string | null;
  altText: string;
  emptyActionLabel: string;
  isEditable: boolean;
  isUploading: boolean;
  disabled: boolean;
  testId: string;
  onSelectFile: (file: File) => void;
}

function GarmentPhotoSlot({
  label,
  imageUrl,
  altText,
  emptyActionLabel,
  isEditable,
  isUploading,
  disabled,
  testId,
  onSelectFile,
}: GarmentPhotoSlotProps) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium text-[#3D5451]">{label}</span>
      {imageUrl ? (
        <div className="relative group rounded-2xl overflow-hidden border border-[#0F766E]/25 bg-white">
          <img src={imageUrl} alt={altText} className="w-full h-32 object-cover" />
          {isEditable && (
            <label className="absolute inset-0 bg-[#061716]/60 opacity-0 group-hover:opacity-100 focus-within:opacity-100 flex items-center justify-center text-white text-xs font-semibold cursor-pointer transition-opacity">
              {isUploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-1" /> Ganti Foto
                </>
              )}
              <input
                data-testid={testId}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={disabled}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onSelectFile(f);
                }}
              />
            </label>
          )}
        </div>
      ) : isEditable ? (
        <label className="border-2 border-dashed border-[#0F766E]/35 hover:border-[#0F766E] rounded-2xl h-32 flex flex-col items-center justify-center p-3 text-center cursor-pointer bg-white/70 transition-colors">
          {isUploading ? (
            <Loader2 className="w-5 h-5 text-[#061716] animate-spin" />
          ) : (
            <>
              <Upload className="w-5 h-5 text-[#3D5451] mb-1" />
              <span className="text-xs font-semibold text-[#061716]">{emptyActionLabel}</span>
              <span className="text-xs text-[#3D5451] mt-0.5">JPG, PNG, WebP (≤ 3 MB)</span>
            </>
          )}
          <input
            data-testid={testId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={disabled}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onSelectFile(f);
            }}
          />
        </label>
      ) : (
        <div className="h-32 rounded-2xl trce-glass-subtle flex items-center justify-center text-xs text-[#3D5451]">
          Belum ada foto
        </div>
      )}
    </div>
  );
}

interface GarmentEditPhotosProps {
  garmentName: string;
  photoUrl: string | null;
  labelPhotoUrl: string | null;
  isEditable: boolean;
  uploadingType: 'photo' | 'label_photo' | null;
  uploadError: string | null;
  onUpload: (type: 'photo' | 'label_photo', file: File) => void;
}

export function GarmentEditPhotos({
  garmentName,
  photoUrl,
  labelPhotoUrl,
  isEditable,
  uploadingType,
  uploadError,
  onUpload,
}: GarmentEditPhotosProps) {
  return (
    <div className="p-4 rounded-2xl trce-glass-subtle space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#061716] flex items-center gap-1.5">
          <Camera className="w-3.5 h-3.5 text-[#061716]" />
          Foto Pakaian &amp; Label Komposisi
        </span>
        <span className="text-[11px] text-[#3D5451]">Bebas EXIF otomatis</span>
      </div>

      {uploadError && (
        <p className="text-xs text-red-700 bg-red-50/90 p-2 rounded-xl border border-red-200">
          {uploadError}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <GarmentPhotoSlot
          label="Foto Pakaian"
          imageUrl={photoUrl}
          altText={`Foto pakaian ${garmentName}`}
          emptyActionLabel="Unggah Foto Pakaian"
          isEditable={isEditable}
          isUploading={uploadingType === 'photo'}
          disabled={uploadingType !== null}
          testId="edit-garment-photo-input"
          onSelectFile={(file) => onUpload('photo', file)}
        />
        <GarmentPhotoSlot
          label="Foto Label Komposisi"
          imageUrl={labelPhotoUrl}
          altText={`Foto label ${garmentName}`}
          emptyActionLabel="Unggah Foto Label"
          isEditable={isEditable}
          isUploading={uploadingType === 'label_photo'}
          disabled={uploadingType !== null}
          testId="edit-garment-label-photo-input"
          onSelectFile={(file) => onUpload('label_photo', file)}
        />
      </div>
    </div>
  );
}
