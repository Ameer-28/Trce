'use client';

import * as React from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  classifyFiber,
  createGarmentSchema,
  parseCareLabelText,
  recommendRoute,
  FIBER_TYPE_LABELS,
  type CreateGarmentInput,
} from '@trce/shared';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { compressImage } from '@/lib/image-compressor';
import type { GarmentFormStep, GarmentFormProps } from './garment-form-schema';

const ALLOWED_PHOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function useGarmentForm({ onSuccess }: GarmentFormProps = {}) {
  const [step, setStep] = React.useState<GarmentFormStep>(1);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [labelScanText, setLabelScanText] = React.useState('');
  const [scanFeedback, setScanFeedback] = React.useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [photoFile, setPhotoFile] = React.useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = React.useState<string | null>(null);
  const [photoError, setPhotoError] = React.useState<string | null>(null);

  React.useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const form = useForm<CreateGarmentInput>({
    resolver: zodResolver(createGarmentSchema) as never,
    defaultValues: {
      name: '',
      category: 'top',
      size: '',
      color: '',
      condition: 'wearable',
      composition_source: 'label',
      fibers: [{ fiber_type: 'cotton', percentage: 100 }],
      note: '',
    },
    mode: 'onChange',
  });

  const {
    register,
    control,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = form;

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'fibers',
  });

  const watchedSource = watch('composition_source');
  const watchedFibers = watch('fibers') || [];
  const watchedCondition = watch('condition');
  const watchedName = watch('name');
  const watchedCategory = watch('category');

  const totalPercentage = watchedFibers.reduce(
    (acc, item) => acc + (Number(item.percentage) || 0),
    0,
  );

  const previewFiberClass = React.useMemo(() => {
    return classifyFiber(watchedSource, watchedFibers);
  }, [watchedSource, watchedFibers]);

  const previewRecommendation = React.useMemo(() => {
    return recommendRoute({
      condition: watchedCondition,
      fiber_class: previewFiberClass,
      composition_source: watchedSource,
      verified: watchedSource === 'label',
    });
  }, [watchedCondition, previewFiberClass, watchedSource]);

  const handlePhotoChange = (file: File | null) => {
    if (!file) {
      setPhotoFile(null);
      setPhotoPreviewUrl(null);
      setPhotoError('Foto pakaian wajib diunggah.');
      return;
    }

    if (!ALLOWED_PHOTO_MIME_TYPES.has(file.type)) {
      setPhotoError('Format foto harus JPG, PNG, atau WebP.');
      return;
    }

    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
    setPhotoError(null);
  };

  const handleApplyParsedLabel = (textToParse: string) => {
    if (!textToParse.trim()) return;
    const result = parseCareLabelText(textToParse);
    if (result.fibers.length > 0) {
      replace(result.fibers);
      const summaryStr = result.fibers
        .map((f) => `${FIBER_TYPE_LABELS[f.fiber_type] || f.fiber_type} ${f.percentage}%`)
        .join(', ');
      setScanFeedback({
        success: true,
        message: `Terdeteksi otomatis: ${summaryStr} (Total ${result.totalPercentage}%)`,
      });
      toast.success(`Komposisi berhasil terdeteksi: ${summaryStr}`);
    } else {
      setScanFeedback({
        success: false,
        message:
          'Tidak dapat mengenali jenis serat. Gunakan format seperti "100% Katun" atau "95% Cotton, 5% Spandex".',
      });
    }
  };

  const handleNextStep = async () => {
    if (step === 1) {
      const isStep1Valid = await trigger([
        'name',
        'category',
        'size',
        'color',
        'condition',
        'note',
      ]);
      if (!photoFile) {
        setPhotoError('Foto pakaian wajib diunggah.');
      }
      if (isStep1Valid && photoFile) {
        setStep(2);
      }
    } else if (step === 2) {
      if (watchedSource !== 'unknown') {
        if (watchedFibers.length === 0) {
          toast.error('Tambahkan minimal 1 jenis serat.');
          return;
        }
        if (totalPercentage !== 100) {
          toast.error(`Total persentase serat harus tepat 100% (saat ini ${totalPercentage}%).`);
          return;
        }
      }
      const isStep2Valid = await trigger(['composition_source', 'fibers']);
      if (isStep2Valid) {
        setStep(3);
      }
    }
  };

  const handlePrevStep = () => {
    if (step > 1) {
      setStep((prev) => (prev - 1) as 1 | 2);
    }
  };

  const onSubmit = async (data: CreateGarmentInput) => {
    if (!photoFile) {
      setPhotoError('Foto pakaian wajib diunggah.');
      setStep(1);
      return;
    }

    setIsSubmitting(true);
    try {
      const compressedBlob = await compressImage(photoFile, { maxDimension: 1280, quality: 0.85 });

      const response = await apiClient<{
        message: string;
        data: { id: string; public_code: string };
      }>('/v1/garments', {
        method: 'POST',
        body: JSON.stringify(data),
      });

      const formData = new FormData();
      formData.append('type', 'photo');
      formData.append('file', compressedBlob, photoFile.name || 'garment-photo.webp');

      try {
        await apiClient(`/v1/garments/${response.data.id}/photos`, {
          method: 'POST',
          body: formData,
        });
      } catch (uploadErr) {
        try {
          await apiClient(`/v1/garments/${response.data.id}`, { method: 'DELETE' });
        } catch {
          // Best-effort cleanup bila pengunggahan foto gagal
        }
        throw uploadErr;
      }

      toast.success('Kartu Pakaian berhasil dibuat!', {
        description: `Kode paspor & foto tersimpan: ${response.data.public_code}`,
      });

      onSuccess?.(response.data.id, response.data.public_code);
    } catch (err) {
      if (err instanceof ApiClientError) {
        toast.error('Gagal membuat Kartu Pakaian', {
          description: err.message,
        });
      } else if (err instanceof Error) {
        toast.error('Gagal memproses foto pakaian', {
          description: err.message,
        });
      } else {
        toast.error('Terjadi kesalahan yang tidak terduga.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    form,
    step,
    isSubmitting,
    register,
    control,
    errors,
    fields,
    append,
    remove,
    setValue,
    watchedSource,
    watchedFibers,
    watchedCondition,
    watchedName,
    watchedCategory,
    totalPercentage,
    previewFiberClass,
    previewRecommendation,
    labelScanText,
    setLabelScanText,
    scanFeedback,
    photoPreviewUrl,
    photoError,
    handlePhotoChange,
    handleApplyParsedLabel,
    handleNextStep,
    handlePrevStep,
    onSubmit,
  };
}
