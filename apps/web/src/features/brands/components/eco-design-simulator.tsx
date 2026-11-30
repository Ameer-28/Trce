'use client';

import * as React from 'react';
import { Info, Plus, Trash2 } from 'lucide-react';
import {
  FIBER_TYPE_LABELS,
  FIBER_TYPES,
  ROUTE_LABELS,
  evaluateEcoDesign,
  type BrandEcoDesignOutput,
  type FiberItem,
  type FiberType,
} from '@trce/shared';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';

export function EcoDesignSimulator() {
  const [fibers, setFibers] = React.useState<FiberItem[]>([
    { fiber_type: 'cotton', percentage: 100 },
  ]);

  const totalPercentage = fibers.reduce((sum, f) => sum + (Number(f.percentage) || 0), 0);

  const evaluation: BrandEcoDesignOutput = React.useMemo(() => {
    return evaluateEcoDesign(fibers);
  }, [fibers]);

  const handleUpdatePercentage = (index: number, val: number) => {
    const updated = [...fibers];
    const item = updated[index];
    if (item) {
      item.percentage = Math.max(0, Math.min(100, Math.floor(val)));
      setFibers(updated);
    }
  };

  const handleUpdateType = (index: number, type: FiberType) => {
    const updated = [...fibers];
    const item = updated[index];
    if (item) {
      item.fiber_type = type;
      setFibers(updated);
    }
  };

  const handleRemoveFiber = (index: number) => {
    if (fibers.length <= 1) return;
    setFibers(fibers.filter((_, i) => i !== index));
  };

  const handleAddFiber = () => {
    if (fibers.length >= 5) return;
    setFibers([...fibers, { fiber_type: 'polyester', percentage: 0 }]);
  };

  const handleApplyPreset = (presetFibers: FiberItem[]) => {
    setFibers(presetFibers);
  };

  const scoreBadgeColors: Record<'A' | 'B' | 'C' | 'D', string> = {
    A: 'bg-[#FF7A4D] text-[#061716] border-[#0F766E]/35',
    B: 'bg-white/90 text-[#061716] border-white/80',
    C: 'bg-amber-300 text-[#061716] border-amber-200',
    D: 'bg-red-500 text-white border-red-400',
  };

  return (
    <Card className="p-6 sm:p-8 rounded-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#0F766E]/20 pb-5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#3D5451] mb-1.5">
            Asisten Desain Ramah Daur Ulang
          </div>
          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-[#061716]">
            Simulasi Sirkularitas Desain Pakaian Sebelum Produksi
          </h3>
          <p className="text-xs sm:text-sm text-[#3D5451] mt-1">
            Uji komposisi bahan kain untuk memastikan pakaian dirancang ramah daur ulang (Design for
            Disassembly &amp; Recycling)
          </p>
        </div>

        {/* Total Persentase Chip */}
        <div className="flex items-center shrink-0">
          <Badge
            variant={totalPercentage === 100 ? 'default' : 'secondary'}
            className={`rounded-full text-xs px-3.5 py-1.5 font-mono font-bold ${
              totalPercentage === 100
                ? 'bg-[#061716] text-[#FF7A4D]'
                : 'trce-glass-tan text-[#061716]'
            }`}
          >
            Total: {totalPercentage}% {totalPercentage === 100 ? '✓ Tepat' : '≠ 100%'}
          </Badge>
        </div>
      </div>

      {/* Preset Cepat */}
      <div className="space-y-2">
        <span className="block text-[11px] font-bold uppercase tracking-widest text-[#3D5451]">
          Preset Desain Populer:
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleApplyPreset([{ fiber_type: 'cotton', percentage: 100 }])}
            className="px-3.5 py-2 text-xs rounded-xl trce-glass-subtle hover:bg-[#061716] hover:text-white font-semibold text-[#061716] transition-colors cursor-pointer"
          >
            Mono-material 100% Katun
          </button>
          <button
            type="button"
            onClick={() =>
              handleApplyPreset([
                { fiber_type: 'cotton', percentage: 95 },
                { fiber_type: 'elastane', percentage: 5 },
              ])
            }
            className="px-3.5 py-2 text-xs rounded-xl trce-glass-subtle hover:bg-[#061716] hover:text-white font-semibold text-[#061716] transition-colors cursor-pointer"
          >
            Katun Stretch (95% Katun, 5% Spandeks)
          </button>
          <button
            type="button"
            onClick={() =>
              handleApplyPreset([
                { fiber_type: 'cotton', percentage: 60 },
                { fiber_type: 'polyester', percentage: 40 },
              ])
            }
            className="px-3.5 py-2 text-xs rounded-xl trce-glass-subtle hover:bg-[#061716] hover:text-white font-semibold text-[#061716] transition-colors cursor-pointer"
          >
            Polycotton Blend (60% Katun, 40% Poliester)
          </button>
          <button
            type="button"
            onClick={() => handleApplyPreset([{ fiber_type: 'polyester', percentage: 100 }])}
            className="px-3.5 py-2 text-xs rounded-xl trce-glass-subtle hover:bg-[#061716] hover:text-white font-semibold text-[#061716] transition-colors cursor-pointer"
          >
            Mono-material 100% Poliester (rPET)
          </button>
        </div>
      </div>

      {/* Fiber Rows Input */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#061716]">
            Komposisi Serat yang Dirancang
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddFiber}
            disabled={fibers.length >= 5}
            className="gap-1.5 text-xs font-bold uppercase tracking-wider h-8 rounded-xl"
          >
            <Plus className="w-3.5 h-3.5 text-[#061716]" />
            <span>Tambah Serat</span>
          </Button>
        </div>

        <div className="space-y-2">
          {fibers.map((item, index) => (
            <div key={index} className="flex items-center gap-3 p-3 rounded-2xl trce-glass-subtle">
              <div className="flex-1">
                <Select
                  value={item.fiber_type}
                  onChange={(e) => handleUpdateType(index, e.target.value as FiberType)}
                  aria-label={`Jenis serat baris ${index + 1}`}
                  className="text-xs"
                >
                  {FIBER_TYPES.map((fType) => (
                    <option key={fType} value={fType}>
                      {FIBER_TYPE_LABELS[fType]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="w-32 flex items-center gap-1.5">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={item.percentage}
                  onChange={(e) => handleUpdatePercentage(index, Number(e.target.value))}
                  aria-label={`Persentase serat baris ${index + 1}`}
                  className="text-xs font-mono text-right"
                />
                <span className="text-xs font-bold text-[#3D5451]">%</span>
              </div>

              {fibers.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveFiber(index)}
                  className="text-[#3D5451] hover:text-red-700 p-1.5 rounded-xl hover:bg-[#0F766E]/15 transition-colors cursor-pointer"
                  aria-label={`Hapus baris serat ${index + 1}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Live Simulation Evaluation Card (Dark Glass) */}
      <div className="rounded-3xl trce-glass-dark text-white p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl border ${
                scoreBadgeColors[evaluation.recyclability_score]
              }`}
            >
              {evaluation.recyclability_score}
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#FF7A4D] font-bold">
                Prediksi Kemudahan Daur Ulang:
              </div>
              <div className="text-base font-black text-white flex flex-wrap items-center gap-2 mt-0.5">
                <span>
                  {evaluation.recyclability_score === 'A' && 'Sangat Tinggi (Optimal)'}
                  {evaluation.recyclability_score === 'B' && 'Baik (Bersyarat)'}
                  {evaluation.recyclability_score === 'C' && 'Terbatas (Downcycle)'}
                  {evaluation.recyclability_score === 'D' && 'Rendah (Sortir Manual)'}
                </span>
                {evaluation.mono_material && (
                  <Badge
                    variant="default"
                    className="rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FF7A4D]/18 border border-[#FF7A4D]/40 text-[#FF7A4D]"
                  >
                    Mono-Material
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="sm:text-right text-xs">
            <span className="text-white/75">Rute Akhir Masa Pakai:</span>
            <div className="font-bold text-white mt-0.5">
              {ROUTE_LABELS[evaluation.recommended_route]?.title || evaluation.recommended_route}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white/8 border border-white/12 text-xs text-white/90 leading-relaxed flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#FF7A4D] shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-[#FF7A4D] uppercase tracking-wider text-[11px] block mb-1">
              Rekomendasi Tim Sirkular Trce:
            </span>
            <span>{evaluation.design_recommendation}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
