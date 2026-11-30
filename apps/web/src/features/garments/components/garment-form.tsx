'use client';

import * as React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGarmentForm } from './use-garment-form';
import { GarmentFormBasicStep } from './garment-form-basic-step';
import { GarmentFormMaterialStep } from './garment-form-material-step';
import { GarmentFormConditionStep } from './garment-form-condition-step';
import type { GarmentFormProps } from './garment-form-schema';

export type { GarmentFormProps };

/**
 * GarmentForm: Komponen orkestrator form multi-langkah (wizard) untuk pendaftaran pakaian baru.
 * Terpecah menjadi useGarmentForm hook dan sub-komponen langkah: BasicStep, MaterialStep, ConditionStep.
 */
export function GarmentForm({ onSuccess, onCancel }: GarmentFormProps) {
  const {
    form,
    step,
    isSubmitting,
    register,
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
  } = useGarmentForm({ onSuccess });

  return (
    <div className="trce-glass rounded-3xl p-6 md:p-8 max-w-2xl mx-auto">
      {/* Stepper Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#061716]">
            Langkah {step} dari 3
          </span>
          <span className="text-xs font-semibold text-[#3D5451]">
            {step === 1 && 'Informasi Dasar'}
            {step === 2 && 'Bahan & Komposisi'}
            {step === 3 && 'Pratinjau & Simpan'}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-[#0F766E]/20 h-2 rounded-full overflow-hidden">
          <div
            className="bg-[#061716] h-full rounded-full transition-all duration-300 ease-out"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {step === 1 && (
          <GarmentFormBasicStep
            register={register}
            errors={errors}
            photoPreviewUrl={photoPreviewUrl}
            photoError={photoError}
            onPhotoChange={handlePhotoChange}
          />
        )}

        {step === 2 && (
          <GarmentFormMaterialStep
            register={register}
            setValue={setValue}
            watchedSource={watchedSource}
            watchedFibers={watchedFibers}
            fields={fields}
            append={append}
            remove={remove}
            totalPercentage={totalPercentage}
            labelScanText={labelScanText}
            setLabelScanText={setLabelScanText}
            scanFeedback={scanFeedback}
            handleApplyParsedLabel={handleApplyParsedLabel}
          />
        )}

        {step === 3 && (
          <GarmentFormConditionStep
            watchedName={watchedName}
            watchedCategory={watchedCategory}
            watchedCondition={watchedCondition}
            watchedSource={watchedSource}
            watchedFibers={watchedFibers}
            previewFiberClass={previewFiberClass}
            previewRecommendation={previewRecommendation}
            photoPreviewUrl={photoPreviewUrl}
          />
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-5 border-t border-[#0F766E]/20">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              onClick={handlePrevStep}
              disabled={isSubmitting}
              className="gap-1.5 rounded-xl text-xs font-bold uppercase tracking-wider"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
              disabled={isSubmitting}
              className="rounded-xl text-xs font-bold uppercase tracking-wider"
            >
              Batal
            </Button>
          )}

          {step < 3 ? (
            <Button
              key="btn-step-next"
              type="button"
              variant="default"
              onClick={handleNextStep}
              className="gap-1.5 rounded-xl text-xs font-bold uppercase tracking-widest"
            >
              Lanjutkan <ArrowRight className="w-4 h-4 text-[#E3F3F0]" />
            </Button>
          ) : (
            <Button
              key="btn-step-submit"
              type="submit"
              variant="default"
              disabled={isSubmitting}
              className="gap-1.5 px-6 rounded-xl text-xs font-bold uppercase tracking-widest"
            >
              {isSubmitting ? 'Menyimpan...' : 'Buat Kartu Pakaian'}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
