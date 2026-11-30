'use client';

import * as React from 'react';
import type { UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { AlertCircle, CheckCircle2, Info, Plus, ScanLine, Trash2, Zap } from 'lucide-react';
import {
  FIBER_TYPES,
  FIBER_TYPE_LABELS,
  type CreateGarmentInput,
  type FiberItem,
} from '@trce/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { COMMON_CARE_PRESETS } from './garment-form-schema';

export interface GarmentFormMaterialStepProps {
  register: UseFormRegister<CreateGarmentInput>;
  setValue: UseFormSetValue<CreateGarmentInput>;
  watchedSource: string;
  watchedFibers: FiberItem[];
  fields: Array<{ id: string }>;
  append: (fiber: FiberItem) => void;
  remove: (index: number) => void;
  totalPercentage: number;
  labelScanText: string;
  setLabelScanText: (val: string) => void;
  scanFeedback: { success: boolean; message: string } | null;
  handleApplyParsedLabel: (text: string) => void;
}

export function GarmentFormMaterialStep({
  register,
  setValue,
  watchedSource,
  watchedFibers,
  fields,
  append,
  remove,
  totalPercentage,
  labelScanText,
  setLabelScanText,
  scanFeedback,
  handleApplyParsedLabel,
}: GarmentFormMaterialStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <label className="block text-sm font-semibold text-[#061716] mb-2">
          Asal Sumber Data Komposisi <span className="text-red-700">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label
            className={`flex flex-col p-3.5 rounded-2xl border cursor-pointer transition-all ${watchedSource === 'label' ? 'trce-glass-tan border-[#061716] text-[#061716] ring-1 ring-[#061716]' : 'trce-glass-subtle hover:border-[#0F766E]/50 text-[#3D5451]'}`}
          >
            <input
              type="radio"
              value="label"
              className="sr-only"
              {...register('composition_source', {
                onChange: () => {
                  if (watchedFibers.length === 0)
                    setValue('fibers', [{ fiber_type: 'cotton', percentage: 100 }]);
                },
              })}
            />
            <span className="font-bold text-sm text-[#061716]">Label Pakaian</span>
            <span className="text-xs text-[#3D5451] mt-1">
              Tertera pada label jahit fisik pakaian (Paling tepercaya).
            </span>
          </label>
          <label
            className={`flex flex-col p-3.5 rounded-2xl border cursor-pointer transition-all ${watchedSource === 'estimated' ? 'trce-glass-tan border-[#061716] text-[#061716] ring-1 ring-[#061716]' : 'trce-glass-subtle hover:border-[#0F766E]/50 text-[#3D5451]'}`}
          >
            <input
              type="radio"
              value="estimated"
              className="sr-only"
              {...register('composition_source', {
                onChange: () => {
                  if (watchedFibers.length === 0)
                    setValue('fibers', [{ fiber_type: 'cotton', percentage: 100 }]);
                },
              })}
            />
            <span className="font-bold text-sm text-[#061716]">Perkiraan Pengguna</span>
            <span className="text-xs text-[#3D5451] mt-1">
              Label pudar/lepas, diperkirakan berdasarkan rabaan bahan.
            </span>
          </label>
          <label
            className={`flex flex-col p-3.5 rounded-2xl border cursor-pointer transition-all ${watchedSource === 'unknown' ? 'trce-glass-tan border-[#061716] text-[#061716] ring-1 ring-[#061716]' : 'trce-glass-subtle hover:border-[#0F766E]/50 text-[#3D5451]'}`}
          >
            <input
              type="radio"
              value="unknown"
              className="sr-only"
              {...register('composition_source', {
                onChange: () => {
                  setValue('fibers', []);
                },
              })}
            />
            <span className="font-bold text-sm text-[#061716]">Tidak Tahu</span>
            <span className="text-xs text-[#3D5451] mt-1">
              Sama sekali tidak tahu. Akan disortir manual di titik kumpul.
            </span>
          </label>
        </div>
      </div>

      {watchedSource === 'unknown' ? (
        <div className="p-4 rounded-2xl trce-glass-subtle text-[#061716] text-sm flex gap-3 items-start">
          <Info className="w-5 h-5 text-[#3D5451] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-[#061716]">Komposisi Tidak Diisi</p>
            <p className="text-xs text-[#3D5451] mt-0.5">
              Pakaian akan ditandai dengan kelas serat &quot;Tidak Diketahui&quot;. Bila pakaian
              rusak, sistem akan mengarahkan pakaian ke rute sortir manual di titik kumpul.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl trce-glass-subtle space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#061716]">
                <ScanLine className="w-4 h-4 text-[#061716]" />
                <span>Deteksi Otomatis Komposisi Care Label</span>
              </div>
              <span className="text-[11px] text-[#3D5451] font-bold uppercase tracking-wider">
                Asisten Cerdas
              </span>
            </div>
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="Tempel teks label di sini (misal: 95% Katun, 5% Spandex)..."
                value={labelScanText}
                onChange={(e) => setLabelScanText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyParsedLabel(labelScanText);
                  }
                }}
                className="text-xs"
              />
              <Button
                type="button"
                size="sm"
                onClick={() => handleApplyParsedLabel(labelScanText)}
                disabled={!labelScanText.trim()}
                className="gap-1.5 rounded-xl text-xs font-bold uppercase tracking-wider shrink-0"
              >
                <Zap className="w-3.5 h-3.5 text-[#E3F3F0]" /> Deteksi
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {COMMON_CARE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setLabelScanText(preset);
                    handleApplyParsedLabel(preset);
                  }}
                  className="px-3 py-1 text-xs font-semibold rounded-full bg-white/75 border border-[#0F766E]/35 text-[#061716] hover:bg-[#061716] hover:text-white transition-colors cursor-pointer"
                >
                  + {preset}
                </button>
              ))}
            </div>
            {scanFeedback && (
              <div
                className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${scanFeedback.success ? 'trce-glass-tan text-[#061716]' : 'bg-amber-50/90 text-amber-950 border border-amber-300'}`}
              >
                {scanFeedback.success ? (
                  <CheckCircle2 className="w-4 h-4 text-[#061716] shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                )}
                <span>{scanFeedback.message}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#061716]">
              Rincian Jenis Serat <span className="text-red-700">*</span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={fields.length >= 6}
              onClick={() => {
                if (fields.length < 6) append({ fiber_type: 'polyester', percentage: 0 });
              }}
              className="gap-1 text-xs font-bold uppercase tracking-wider rounded-xl"
            >
              <Plus className="w-3.5 h-3.5 text-[#061716]" /> Tambah Serat
            </Button>
          </div>

          <div className="space-y-3">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="flex items-center gap-2 p-3 trce-glass-subtle rounded-2xl"
              >
                <div className="flex-1">
                  <label htmlFor={`fibers.${index}.fiber_type`} className="sr-only">
                    Jenis Serat #{index + 1}
                  </label>
                  <Select
                    id={`fibers.${index}.fiber_type`}
                    {...register(`fibers.${index}.fiber_type` as const)}
                  >
                    {FIBER_TYPES.map((fType) => (
                      <option key={fType} value={fType}>
                        {FIBER_TYPE_LABELS[fType]}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="w-28 flex items-center gap-1.5">
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    placeholder="%"
                    className="text-right"
                    {...register(`fibers.${index}.percentage` as const, { valueAsNumber: true })}
                  />
                  <span className="text-sm font-bold text-[#3D5451]">%</span>
                </div>
                {fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    aria-label={`Hapus serat ke-${index + 1}`}
                    className="p-2 text-[#3D5451] hover:text-red-700 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl trce-glass-subtle space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#061716] uppercase tracking-wider">
                Total Komposisi Serat:
              </span>
              <span
                className={`font-mono text-sm ${totalPercentage === 100 ? 'text-[#061716]' : totalPercentage > 100 ? 'text-red-700' : 'text-amber-800'}`}
              >
                {totalPercentage}% / 100%
              </span>
            </div>
            <div className="w-full bg-[#0F766E]/20 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${totalPercentage === 100 ? 'bg-[#061716]' : totalPercentage > 100 ? 'bg-red-700' : 'bg-amber-600'}`}
                style={{ width: `${Math.min(totalPercentage, 100)}%` }}
              />
            </div>
            {totalPercentage === 100 ? (
              <p className="text-xs text-[#061716] font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Total tepat 100%. Komposisi valid!
              </p>
            ) : totalPercentage < 100 ? (
              <p className="text-xs text-amber-800 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Kurang {100 - totalPercentage}% lagi untuk
                mencapai 100%.
              </p>
            ) : (
              <p className="text-xs text-red-800 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Total melebihi 100% sebesar{' '}
                {totalPercentage - 100}%.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
