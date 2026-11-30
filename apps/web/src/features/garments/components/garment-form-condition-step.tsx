'use client';

import * as React from 'react';
import Image from 'next/image';
import { Layers, Sparkles } from 'lucide-react';
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  FIBER_CLASS_LABELS,
  FIBER_TYPE_LABELS,
  ROUTE_LABELS,
  type FiberClass,
  type FiberItem,
  type FiberType,
  type GarmentCategory,
  type GarmentCondition,
  type RouteRecommendation,
} from '@trce/shared';
import { Badge } from '@/components/ui/badge';

export interface GarmentFormConditionStepProps {
  watchedName: string;
  watchedCategory: GarmentCategory;
  watchedCondition: GarmentCondition;
  watchedSource: string;
  watchedFibers: FiberItem[];
  previewFiberClass: FiberClass;
  previewRecommendation: RouteRecommendation;
  photoPreviewUrl?: string | null;
}

/**
 * Langkah 3 Wizard: Pratinjau hasil klasifikasi mesin domain, rekomendasi rute sirkularitas, dan ringkasan data.
 */
export function GarmentFormConditionStep({
  watchedName,
  watchedCategory,
  watchedCondition,
  watchedSource,
  watchedFibers,
  previewFiberClass,
  previewRecommendation,
  photoPreviewUrl,
}: GarmentFormConditionStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="p-5 sm:p-6 rounded-3xl trce-glass-dark text-white space-y-4">
        <div className="flex items-center gap-2 text-[#FF7A4D] font-bold uppercase tracking-wider text-xs">
          <Sparkles className="w-4 h-4 text-[#E3F3F0]" />
          <span>Analisis Otomatis Mesin Domain Trce</span>
        </div>

        {/* Kelas Serat Terhitung */}
        <div className="bg-white/8 p-4 rounded-2xl border border-white/12 space-y-1.5">
          <span className="text-[11px] uppercase tracking-wider font-bold text-[#FF7A4D]">
            Kelas Serat Terhitung:
          </span>
          <div className="flex items-center gap-2">
            <Badge
              variant="default"
              className="rounded-full bg-[#FF7A4D] text-[#061716] text-xs py-1 font-bold"
            >
              <Layers className="w-3.5 h-3.5" />
              {FIBER_CLASS_LABELS[previewFiberClass]?.title || previewFiberClass}
            </Badge>
          </div>
          <p className="text-xs text-white/85 pt-1 leading-relaxed">
            {FIBER_CLASS_LABELS[previewFiberClass]?.description}
          </p>
        </div>

        {/* Rekomendasi Rute Awal */}
        <div className="bg-white/8 p-4 rounded-2xl border border-white/12 space-y-1.5">
          <span className="text-[11px] uppercase tracking-wider font-bold text-[#FF7A4D]">
            Rekomendasi Rute Akhir Masa Pakai:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="success"
              className="rounded-full bg-white text-[#061716] text-xs py-1 font-bold"
            >
              {ROUTE_LABELS[previewRecommendation.route]?.title}
            </Badge>
            <span className="text-[11px] font-mono font-bold text-[#FF7A4D] uppercase">
              Keyakinan: {previewRecommendation.confidence.toUpperCase()}
            </span>
          </div>
          <p className="text-xs text-white/85 pt-1 leading-relaxed">
            {ROUTE_LABELS[previewRecommendation.route]?.description}
          </p>
        </div>
      </div>

      {/* Ringkasan Input Pengguna */}
      <div className="trce-glass-subtle rounded-2xl p-4 divide-y divide-[#0F766E]/20 text-sm">
        {photoPreviewUrl && (
          <div className="pb-3 flex items-center gap-3">
            <Image
              src={photoPreviewUrl}
              alt="Pratinjau foto pakaian"
              width={64}
              height={64}
              unoptimized
              className="h-16 w-16 rounded-xl object-cover border border-[#0F766E]/25 shrink-0"
            />
            <span className="text-xs font-semibold text-[#0F766E]">
              Foto pakaian siap diunggah bersama paspor digital
            </span>
          </div>
        )}
        <div className="py-2 flex justify-between">
          <span className="text-[#3D5451]">Nama Pakaian:</span>
          <span className="font-semibold text-[#061716]">{watchedName}</span>
        </div>
        <div className="py-2 flex justify-between">
          <span className="text-[#3D5451]">Kategori / Kondisi:</span>
          <span className="font-medium text-[#061716]">
            {CATEGORY_LABELS[watchedCategory]} • {CONDITION_LABELS[watchedCondition]}
          </span>
        </div>
        <div className="py-2 flex justify-between">
          <span className="text-[#3D5451]">Sumber Komposisi:</span>
          <span className="font-medium text-[#061716] capitalize">
            {watchedSource === 'label'
              ? 'Label Pakaian'
              : watchedSource === 'estimated'
                ? 'Perkiraan Pengguna'
                : 'Tidak Diketahui'}
          </span>
        </div>
        {watchedSource !== 'unknown' && (
          <div className="py-2">
            <span className="text-[#3D5451] block mb-1">Rincian Serat:</span>
            <div className="flex flex-wrap gap-1.5">
              {watchedFibers.map((f, i) => (
                <span
                  key={i}
                  className="bg-white/75 border border-[#0F766E]/30 text-[#061716] text-xs px-3 py-1 rounded-full font-mono font-semibold"
                >
                  {FIBER_TYPE_LABELS[f.fiber_type as FiberType] || f.fiber_type} {f.percentage}%
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
