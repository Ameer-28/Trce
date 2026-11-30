'use client';

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  classifyFiber,
  FIBER_CLASS_LABELS,
  FIBER_TYPE_LABELS,
  FIBER_TYPES,
  recommendRoute,
  ROUTE_LABELS,
  type CompositionSource,
  type FiberType,
} from '@trce/shared';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Boxes,
  Camera,
  CheckCircle2,
  FileText,
  Layers,
  Loader2,
  Plus,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  fetchOperatorDropPoints,
  inspectDropOff,
  submitDropOff,
  type DropOffResult,
  type InspectResult,
} from '../api';
import { CameraQrScannerModal } from './camera-qr-scanner-modal';

interface FiberInputRow {
  fiber_type: FiberType;
  percentage: number;
}

export function DropOffWizard() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form State - Screen 1
  const [selectedDropPointId, setSelectedDropPointId] = useState<string>('');
  const [publicCode, setPublicCode] = useState<string>('');
  const [token, setToken] = useState<string>('');
  const [inspectData, setInspectData] = useState<InspectResult | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // Form State - Screen 2 (Verification)
  const [verifiedSource, setVerifiedSource] = useState<CompositionSource>('label');
  const [verifiedFibers, setVerifiedFibers] = useState<FiberInputRow[]>([
    { fiber_type: 'cotton', percentage: 100 },
  ]);

  // Form State - Screen 4 (Success Result)
  const [dropOffResult, setDropOffResult] = useState<DropOffResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch operator drop points
  const { data: operatorPoints = [], isLoading: isLoadingPoints } = useQuery({
    queryKey: ['operator-drop-points'],
    queryFn: fetchOperatorDropPoints,
  });

  // Default to first drop point when loaded
  const activeDropPointId = selectedDropPointId || operatorPoints[0]?.id || '';

  React.useEffect(() => {
    const firstPoint = operatorPoints[0];
    if (firstPoint && !selectedDropPointId) {
      setSelectedDropPointId(firstPoint.id);
    }
  }, [operatorPoints, selectedDropPointId]);

  // Screen 1: Inspect Mutation
  const inspectMutation = useMutation({
    mutationFn: () =>
      inspectDropOff({
        public_code: publicCode.trim().toUpperCase(),
        token: token.trim(),
        drop_point_id: activeDropPointId,
      }),
    onSuccess: (result) => {
      setInspectData(result);
      setErrorMessage(null);

      // Pre-fill screen 2 with current garment fibers if available
      if (result.garment.fibers && result.garment.fibers.length > 0) {
        setVerifiedFibers(
          result.garment.fibers.map((f) => ({
            fiber_type: f.fiber_type,
            percentage: f.percentage,
          })),
        );
        setVerifiedSource(result.garment.composition_source);
      } else {
        setVerifiedFibers([{ fiber_type: 'cotton', percentage: 100 }]);
        setVerifiedSource('label');
      }

      setStep(2);
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || 'Pemeriksaan kode serah-terima gagal.');
    },
  });

  // Screen 3: Submit Drop-Off Mutation
  const dropOffMutation = useMutation({
    mutationFn: () => {
      if (!inspectData) throw new Error('Data pakaian tidak tersedia.');

      return submitDropOff({
        public_code: inspectData.garment.public_code,
        token: token.trim(),
        drop_point_id: activeDropPointId,
        composition_source: verifiedSource,
        verified_fibers: verifiedSource !== 'unknown' ? verifiedFibers : [],
      });
    },
    onSuccess: (result) => {
      setDropOffResult(result);
      setErrorMessage(null);
      setStep(4);
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || 'Gagal memproses drop-off pakaian.');
    },
  });

  // Fiber calculation helpers
  const totalPercentage =
    verifiedSource === 'unknown'
      ? 100
      : verifiedFibers.reduce((acc, curr) => acc + (Number(curr.percentage) || 0), 0);

  const isPercentageValid = verifiedSource === 'unknown' || totalPercentage === 100;

  // Live route recalculation preview on Screen 2
  const livePreview = React.useMemo(() => {
    if (!inspectData) return null;
    if (verifiedSource === 'unknown') {
      const rec = recommendRoute({
        condition: inspectData.garment.condition,
        fiber_class: 'unknown',
        composition_source: 'unknown',
        verified: true,
      });
      return { fiberClass: 'unknown', recommendation: rec };
    }

    if (!isPercentageValid) return null;

    const computedClass = classifyFiber(verifiedSource, verifiedFibers);
    const rec = recommendRoute({
      condition: inspectData.garment.condition,
      fiber_class: computedClass,
      composition_source: verifiedSource,
      verified: true,
    });

    return { fiberClass: computedClass, recommendation: rec };
  }, [inspectData, verifiedSource, verifiedFibers, isPercentageValid]);

  const handleAddFiber = () => {
    const existingTypes = new Set(verifiedFibers.map((f) => f.fiber_type));
    const nextAvailable = FIBER_TYPES.find((t) => !existingTypes.has(t)) || 'other';
    const remaining = Math.max(0, 100 - totalPercentage);
    setVerifiedFibers([...verifiedFibers, { fiber_type: nextAvailable, percentage: remaining }]);
  };

  const handleRemoveFiber = (index: number) => {
    setVerifiedFibers(verifiedFibers.filter((_, i) => i !== index));
  };

  const handleFiberChange = (
    index: number,
    field: 'fiber_type' | 'percentage',
    val: string | number,
  ) => {
    setVerifiedFibers(
      verifiedFibers.map((f, i) => {
        if (i !== index) return f;
        return {
          ...f,
          [field]: field === 'percentage' ? Math.max(0, Math.min(100, Number(val) || 0)) : val,
        };
      }),
    );
  };

  const resetForm = () => {
    setStep(1);
    setPublicCode('');
    setToken('');
    setInspectData(null);
    setDropOffResult(null);
    setErrorMessage(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Wizard Progress Bar */}
      <div className="flex items-center justify-between trce-glass px-6 py-4 rounded-3xl">
        {[
          { num: 1, title: 'Autentikasi' },
          { num: 2, title: 'Verifikasi Fisik' },
          { num: 3, title: 'Alokasi Batch' },
        ].map((s) => {
          const isActive = step === s.num;
          const isDone = step > s.num;
          return (
            <div key={s.num} className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold font-mono transition-colors ${
                  isDone
                    ? 'bg-[#061716] text-white shadow-sm'
                    : isActive
                      ? 'bg-[#FF7A4D] text-[#061716] ring-2 ring-[#061716]/25'
                      : 'bg-white/60 text-[#3D5451] border border-[#0F766E]/25'
                }`}
              >
                {isDone ? '✓' : s.num}
              </div>
              <span
                className={`text-xs font-bold uppercase tracking-wider hidden sm:inline ${
                  isActive || isDone ? 'text-[#061716]' : 'text-[#3D5451]'
                }`}
              >
                {s.title}
              </span>
            </div>
          );
        })}
      </div>

      {errorMessage && (
        <div className="p-3.5 bg-red-50/90 border border-red-300 rounded-2xl text-xs text-red-900 flex items-start gap-2.5 animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* LAYAR 1 — Autentikasi Drop-off (FR-031) */}
      {/* ========================================================================= */}
      {step === 1 && (
        <Card className="p-6 sm:p-8 rounded-3xl trce-glass space-y-5">
          <div className="space-y-1 pb-4 border-b border-[#0F766E]/20">
            <h2 className="text-xl font-black uppercase tracking-tight text-[#061716] flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#061716]" />
              <span>Layar 1: Identifikasi & Kode Serah-Terima</span>
            </h2>
            <p className="text-xs text-[#3D5451]">
              Masukkan titik kumpul Anda, kode publik dari hangtag pakaian, dan 6 digit token
              serah-terima pemilik.
            </p>
          </div>

          <div className="space-y-4 pt-1">
            <div>
              <label
                htmlFor="select-point"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#061716] mb-1.5"
              >
                Pilih Titik Kumpul Penerima:
              </label>
              {isLoadingPoints ? (
                <div className="h-10 bg-[#0F766E]/20 rounded-xl animate-pulse" />
              ) : (
                <Select
                  id="select-point"
                  value={activeDropPointId}
                  onChange={(e) => setSelectedDropPointId(e.target.value)}
                  className="text-xs font-medium rounded-xl"
                >
                  {operatorPoints.map((dp) => (
                    <option key={dp.id} value={dp.id}>
                      {dp.name} — {dp.city}
                    </option>
                  ))}
                </Select>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="input-public-code"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#061716]"
                >
                  Kode Publik Pakaian (dari Hangtag/QR):
                </label>
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#061716] hover:bg-[#061716] hover:text-white transition-colors px-3 py-1 rounded-full trce-glass-tan cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Pindai QR Kamera</span>
                </button>
              </div>
              <Input
                id="input-public-code"
                type="text"
                placeholder="Contoh: TR-3K9M2P4X"
                value={publicCode}
                onChange={(e) => setPublicCode(e.target.value.toUpperCase())}
                className="font-mono text-sm tracking-wider uppercase rounded-xl"
                maxLength={11}
              />
              <p className="text-xs text-[#3D5451] mt-1">
                Format: TR-XXXXXXXX (8 karakter Crockford Base32)
              </p>
            </div>

            <div>
              <label
                htmlFor="input-token"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#061716] mb-1.5"
              >
                Token Serah-Terima Pemilik (6 Digit Angka):
              </label>
              <Input
                id="input-token"
                type="text"
                placeholder="Contoh: 123456"
                value={token}
                onChange={(e) => setToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="font-mono text-lg font-bold tracking-[0.2em] text-[#061716] rounded-xl"
                maxLength={6}
              />
              <p className="text-xs text-[#3D5451] mt-1">
                Token 6 digit yang ditampilkan di layar aplikasi ponsel pemilik pakaian.
              </p>
            </div>

            <div className="pt-2">
              <Button
                type="button"
                variant="default"
                onClick={() => inspectMutation.mutate()}
                disabled={
                  inspectMutation.isPending ||
                  publicCode.length < 11 ||
                  token.length < 6 ||
                  !activeDropPointId
                }
                className="w-full gap-2 font-bold uppercase tracking-widest text-xs rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] text-white min-h-[48px]"
              >
                {inspectMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi Kode...</span>
                  </>
                ) : (
                  <>
                    <span>Periksa Kode Pakaian</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* LAYAR 2 — Verifikasi Fisik & Komposisi Serat (FR-032) */}
      {/* ========================================================================= */}
      {step === 2 && inspectData && (
        <Card className="p-6 sm:p-8 rounded-3xl trce-glass space-y-6">
          <div className="flex items-center justify-between border-b border-[#0F766E]/20 pb-4">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#061716] text-white text-[11px] font-mono font-bold uppercase tracking-wider">
                {inspectData.garment.public_code}
              </span>
              <h2 className="text-xl font-black uppercase tracking-tight text-[#061716] mt-1.5">
                {inspectData.garment.name}
              </h2>
            </div>
            <Badge variant="outline" className="rounded-full text-xs font-bold uppercase">
              Kondisi: {inspectData.garment.condition}
            </Badge>
          </div>

          {/* Warning banner if initial data was estimated/unknown */}
          {(inspectData.garment.composition_source === 'estimated' ||
            inspectData.garment.composition_source === 'unknown') && (
            <div className="p-3.5 bg-amber-50/90 border border-amber-300 rounded-2xl flex items-start gap-2.5 text-xs text-amber-950">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Verifikasi Fisik Label Diperlukan (FR-032)</p>
                <p className="mt-0.5 text-amber-900 leading-relaxed">
                  Data awal pakaian ini bersumber dari {inspectData.garment.composition_source}.
                  Sebagai petugas titik kumpul, Anda wajib memeriksa label fisik pada pakaian untuk
                  memastikan kemurnian serat sebelum masuk ke batch daur ulang.
                </p>
              </div>
            </div>
          )}

          {/* Form Verifikasi Komposisi */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="verify-source"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#061716] mb-1.5"
              >
                Hasil Pemeriksaan Fisik Label:
              </label>
              <Select
                id="verify-source"
                value={verifiedSource}
                onChange={(e) => setVerifiedSource(e.target.value as CompositionSource)}
                className="text-xs font-medium rounded-xl"
              >
                <option value="label">Label Fisik Terbaca Jelas (Diverifikasi dari Label)</option>
                <option value="estimated">Label Pudar / Perkiraan Visual Petugas</option>
                <option value="unknown">Label Hilang & Bahan Tidak Dapat Dikenali</option>
              </Select>
            </div>

            {verifiedSource !== 'unknown' && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#061716] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#061716]" />
                    Rincian Serat Terverifikasi:
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-mono font-bold ${
                        totalPercentage === 100 ? 'text-[#061716]' : 'text-red-700'
                      }`}
                    >
                      Total: {totalPercentage}%
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddFiber}
                      className="text-xs font-bold uppercase tracking-wider h-8 gap-1 rounded-xl"
                    >
                      <Plus className="w-3 h-3" />
                      Tambah Serat
                    </Button>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-[#0F766E]/20 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      totalPercentage === 100
                        ? 'bg-[#061716]'
                        : totalPercentage > 100
                          ? 'bg-red-700'
                          : 'bg-[#FF7A4D]'
                    }`}
                    style={{ width: `${Math.min(100, totalPercentage)}%` }}
                  />
                </div>

                {/* Fiber input rows */}
                <div className="space-y-2">
                  {verifiedFibers.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Select
                        value={row.fiber_type}
                        onChange={(e) => handleFiberChange(idx, 'fiber_type', e.target.value)}
                        className="flex-1 text-xs rounded-xl"
                      >
                        {FIBER_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {FIBER_TYPE_LABELS[t] || t}
                          </option>
                        ))}
                      </Select>
                      <div className="w-24 relative">
                        <Input
                          type="number"
                          min={1}
                          max={100}
                          value={row.percentage}
                          onChange={(e) => handleFiberChange(idx, 'percentage', e.target.value)}
                          className="text-xs pr-6 rounded-xl"
                        />
                        <span className="text-xs text-[#3D5451] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                          %
                        </span>
                      </div>
                      {verifiedFibers.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveFiber(idx)}
                          className="text-[#3D5451] hover:text-red-700 h-9 w-9 p-0 rounded-xl"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Live Recalculated Route Preview (Dark Glass Showcase) */}
            {livePreview && (
              <div className="p-4 trce-glass-dark rounded-2xl text-white space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-white/75">
                  <span>Hasil Rekomendasi Rute Baru:</span>
                  <span className="font-bold text-white">
                    {
                      FIBER_CLASS_LABELS[livePreview.fiberClass as keyof typeof FIBER_CLASS_LABELS]
                        ?.title
                    }
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <Badge
                    variant="default"
                    className="rounded-full text-xs font-bold bg-[#FF7A4D] text-[#061716]"
                  >
                    {ROUTE_LABELS[livePreview.recommendation.route]?.badge ||
                      livePreview.recommendation.route}
                  </Badge>
                  <span className="text-xs font-bold text-white">
                    {ROUTE_LABELS[livePreview.recommendation.route]?.title}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-4 border-t border-[#0F766E]/20">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStep(1)}
              className="gap-1.5 w-full sm:w-auto rounded-xl text-xs font-bold uppercase tracking-wider min-h-[44px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={!isPercentageValid}
              onClick={() => setStep(3)}
              className="gap-1.5 font-bold uppercase tracking-widest text-xs w-full sm:w-auto rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] text-white min-h-[44px]"
            >
              Lanjut ke Alokasi Batch
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* LAYAR 3 — Konfirmasi Alokasi Batch Otomatis (FR-033, G4) */}
      {/* ========================================================================= */}
      {step === 3 && inspectData && livePreview && (
        <Card className="p-6 sm:p-8 rounded-3xl trce-glass space-y-6">
          <div className="space-y-1 pb-4 border-b border-[#0F766E]/20">
            <h2 className="text-xl font-black uppercase tracking-tight text-[#061716] flex items-center gap-2">
              <Boxes className="w-5 h-5 text-[#061716]" />
              <span>Layar 3: Konfirmasi Alokasi Batch Otomatis</span>
            </h2>
            <p className="text-xs text-[#3D5451]">
              Periksa ringkasan verifikasi. Sistem akan memasukkan pakaian ini secara atomik ke
              batch terbuka yang sesuai.
            </p>
          </div>

          {/* Summary Box */}
          <div className="space-y-3 trce-glass-subtle p-4 rounded-2xl text-xs">
            <div className="flex justify-between items-center py-1 border-b border-[#0F766E]/20">
              <span className="text-[#3D5451]">Pakaian:</span>
              <span className="font-bold text-[#061716]">
                {inspectData.garment.name} ({inspectData.garment.public_code})
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-[#0F766E]/20">
              <span className="text-[#3D5451]">Titik Kumpul:</span>
              <span className="font-bold text-[#061716]">{inspectData.drop_point.name}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-[#0F766E]/20">
              <span className="text-[#3D5451]">Komposisi Terverifikasi:</span>
              <span className="font-semibold text-[#061716]">
                {verifiedSource === 'unknown'
                  ? 'Tidak Diketahui'
                  : verifiedFibers.map((f) => `${f.percentage}% ${f.fiber_type}`).join(', ')}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-[#0F766E]/20">
              <span className="text-[#3D5451]">Kelas Serat Terverifikasi:</span>
              <span className="font-bold text-[#061716]">
                {
                  FIBER_CLASS_LABELS[livePreview.fiberClass as keyof typeof FIBER_CLASS_LABELS]
                    ?.title
                }
              </span>
            </div>
            <div className="flex justify-between items-center py-1 pt-2">
              <span className="text-[#061716] font-bold">Rute &amp; Batch Tujuan:</span>
              <Badge
                variant="default"
                className="rounded-full text-xs font-bold bg-[#061716] text-white"
              >
                {ROUTE_LABELS[livePreview.recommendation.route]?.title}
              </Badge>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-4 border-t border-[#0F766E]/20">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStep(2)}
              disabled={dropOffMutation.isPending}
              className="gap-1.5 w-full sm:w-auto rounded-xl text-xs font-bold uppercase tracking-wider min-h-[44px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => dropOffMutation.mutate()}
              disabled={dropOffMutation.isPending}
              className="gap-2 font-bold uppercase tracking-wider px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] text-white w-full sm:w-auto text-xs min-h-[44px]"
            >
              {dropOffMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses Drop-Off...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Konfirmasi Penerimaan & Masukkan Batch</span>
                </>
              )}
            </Button>
          </div>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* LAYAR 4 — Sukses Selesai & Tindak Lanjut */}
      {/* ========================================================================= */}
      {step === 4 && dropOffResult && (
        <Card className="p-8 rounded-3xl trce-glass text-center space-y-6 animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-2xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center mx-auto shadow-md">
            <ShieldCheck className="w-9 h-9" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-black uppercase tracking-tight text-[#061716]">
              Pakaian Berhasil Diterima!
            </h2>
            <p className="text-xs text-[#3D5451] max-w-md mx-auto leading-relaxed">
              Pakaian telah berstatus{' '}
              <strong className="text-[#061716] font-bold">Di Titik Kumpul</strong> dan{' '}
              {dropOffResult.batch_id
                ? 'otomatis dimasukkan ke batch terbuka untuk rute '
                : 'siap disalurkan melalui rute '}
              <strong className="text-[#061716] font-bold">{dropOffResult.route_label}</strong>.
            </p>
          </div>

          {dropOffResult.batch_id && (
            <div className="p-4 trce-glass-tan rounded-2xl max-w-sm mx-auto text-xs text-[#3D5451] space-y-1">
              <span className="text-[#3D5451] font-bold uppercase tracking-wider block text-[11px]">
                ID Batch Terbuka:
              </span>
              <span className="font-mono font-bold text-sm text-[#061716] select-all block">
                {dropOffResult.batch_id}
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            {dropOffResult.batch_id && (
              <Link href={`/collector/batches/${dropOffResult.batch_id}`}>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  className="w-full sm:w-auto gap-1.5 font-bold uppercase tracking-wider text-xs rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] text-white min-h-[44px] px-5"
                >
                  <FileText className="w-4 h-4" />
                  Lihat & Cetak Manifest Batch
                </Button>
              </Link>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetForm}
              className="w-full sm:w-auto gap-1.5 rounded-xl text-xs font-bold uppercase tracking-wider min-h-[44px] px-5"
            >
              <Plus className="w-4 h-4" />
              Proses Drop-Off Lainnya
            </Button>
          </div>
        </Card>
      )}
      {/* Camera QR Scanner Modal (T-207) */}
      <CameraQrScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={(code) => {
          setPublicCode(code);
          setIsScannerOpen(false);
        }}
      />
    </div>
  );
}
