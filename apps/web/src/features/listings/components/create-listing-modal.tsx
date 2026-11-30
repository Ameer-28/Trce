'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AlertCircle, ArrowRight, RefreshCw, X } from 'lucide-react';
import { createListingSchema, type CreateListingInput } from '@trce/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { apiClient, ApiClientError } from '@/lib/api-client';

interface CreateListingModalProps {
  isOpen: boolean;
  onClose: () => void;
  garmentId: string;
  garmentName: string;
  defaultCity?: string | null;
  onSuccess: () => void;
}

export function CreateListingModal({
  isOpen,
  onClose,
  garmentId,
  garmentName,
  defaultCity,
  onSuccess,
}: CreateListingModalProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<CreateListingInput>({
    resolver: zodResolver(createListingSchema) as never,
    defaultValues: {
      garment_id: garmentId,
      type: 'swap',
      city: defaultCity || '',
      description: '',
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const watchedType = watch('type');

  React.useEffect(() => {
    setValue('garment_id', garmentId);
    if (defaultCity) {
      setValue('city', defaultCity);
    }
  }, [garmentId, defaultCity, setValue]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const onSubmit = async (data: CreateListingInput) => {
    setIsSubmitting(true);
    try {
      await apiClient('/v1/listings', {
        method: 'POST',
        body: JSON.stringify(data),
      });

      toast.success('Pakaian berhasil dipasang!', {
        description: `Pakaian "${garmentName}" kini tampil di laman jelajah tukar/donasi.`,
      });

      onSuccess();
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        toast.error('Gagal memasang pakaian', {
          description: err.message,
        });
      } else {
        toast.error('Terjadi kesalahan yang tidak terduga.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-listing-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        className="w-full max-w-lg rounded-3xl trce-glass p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#0F766E]/20">
          <div className="flex items-center gap-2 text-[#061716]">
            <RefreshCw className="w-5 h-5" />
            <h2 id="create-listing-title" className="text-lg font-bold text-[#061716]">
              Pasang Tukar / Donasi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela modal"
            className="rounded-xl p-1.5 text-[#3D5451] hover:text-[#061716] hover:bg-white/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-4">
          <div className="p-3 trce-glass-subtle rounded-2xl text-xs">
            <span className="text-[#3D5451]">Pakaian yang dipasang:</span>
            <p className="font-semibold text-[#061716] text-sm">{garmentName}</p>
          </div>

          {/* Tipe Listing (Tukar / Donasi) */}
          <div>
            <label className="block text-sm font-semibold text-[#061716] mb-2">
              Tipe Pertukaran <span className="text-red-700">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'swap', label: 'Tukar (Swap)', desc: 'Tukar dengan pakaian lain' },
                  { id: 'donate', label: 'Donasi', desc: 'Bebas diambil tanpa syarat' },
                ] as const
              ).map((option) => (
                <label
                  key={option.id}
                  className={`flex flex-col p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    watchedType === option.id
                      ? 'border-[#061716] bg-[#061716]/10 text-[#061716] ring-2 ring-[#061716]/20'
                      : 'border-[#0F766E]/25 bg-white/45 hover:bg-white/75 text-[#3D5451]'
                  }`}
                >
                  <input type="radio" value={option.id} className="sr-only" {...register('type')} />
                  <span className="font-semibold text-sm text-[#061716]">{option.label}</span>
                  <span className="text-xs text-[#3D5451] mt-0.5">{option.desc}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Kota */}
          <div>
            <label htmlFor="city" className="block text-sm font-semibold text-[#061716] mb-1">
              Kota Lokasi Pakaian <span className="text-red-700">*</span>
            </label>
            <Input
              id="city"
              placeholder="Contoh: Bandung, Jakarta Selatan"
              {...register('city')}
              aria-invalid={!!errors.city}
              aria-describedby={errors.city ? 'city-error' : undefined}
            />
            {errors.city && (
              <p id="city-error" className="text-xs text-red-700 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 inline" /> {errors.city.message}
              </p>
            )}
          </div>

          {/* Deskripsi */}
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-semibold text-[#061716] mb-1"
            >
              Catatan / Keinginan Pertukaran{' '}
              <span className="text-[#3D5451] font-normal">(opsional, maks 300 kar.)</span>
            </label>
            <Textarea
              id="description"
              rows={3}
              placeholder={
                watchedType === 'swap'
                  ? 'Contoh: Ingin ditukar dengan jaket denim ukuran L atau celana kargo.'
                  : 'Contoh: Silakan diambil bagi yang membutuhkan, kondisi sangat bersih.'
              }
              {...register('description')}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#0F766E]/20">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" variant="default" disabled={isSubmitting} className="gap-1.5">
              {isSubmitting ? 'Memproses...' : 'Pasang Sekarang'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
