'use client';

import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  CONFIDENCE_LABELS,
  FIBER_CLASS_LABELS,
  ROUTE_LABELS,
  ROUTE_REASONS,
  type DropPointItem,
} from '@trce/shared';
import {
  MapPin,
  Compass,
  List,
  Navigation,
  AlertCircle,
  HelpCircle,
  Loader2,
  CheckCircle2,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { BackLink } from '@/components/common/back-link';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DropPointMapWrapper } from './drop-point-map-wrapper';
import { DropPointList } from './drop-point-list';
import { HandoverTokenModal } from './handover-token-modal';
import { createHandoverIntent, fetchGarmentRoute, type HandoverIntentResult } from '../api';

interface EndOfLifeViewProps {
  garmentId: string;
}

export function EndOfLifeView({ garmentId }: EndOfLifeViewProps) {
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPoint, setSelectedPoint] = useState<DropPointItem | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(
    null,
  );
  const [isLocating, setIsLocating] = useState(false);
  const [activeIntent, setActiveIntent] = useState<HandoverIntentResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch garment route & matching drop points
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['garment-route', garmentId, userLocation?.latitude, userLocation?.longitude],
    queryFn: () =>
      fetchGarmentRoute(garmentId, {
        latitude: userLocation?.latitude,
        longitude: userLocation?.longitude,
      }),
  });

  // Mutation to create handover intent
  const intentMutation = useMutation({
    mutationFn: (dropPointId: string) => createHandoverIntent(garmentId, dropPointId),
    onSuccess: (result) => {
      setActiveIntent(result);
      setErrorMessage(null);
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || 'Gagal membuat kode serah-terima.');
    },
  });

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert('Perangkat Anda tidak mendukung fitur lokasi peramban (Geolocation).');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        setUserLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      () => {
        setIsLocating(false);
        alert(
          'Izin lokasi ditolak atau tidak tersedia. Anda tetap dapat memilih kota secara manual.',
        );
      },
      { timeout: 10000, enableHighAccuracy: true },
    );
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-[#3D5451] gap-3 trce-glass rounded-3xl">
        <Loader2 className="w-8 h-8 animate-spin text-[#061716]" />
        <p className="text-xs font-bold uppercase tracking-wider">
          Menganalisis rute akhir masa pakai pakaian...
        </p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-2xl mx-auto p-6 trce-glass rounded-3xl text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-red-700 mx-auto" />
        <h3 className="text-lg font-black uppercase tracking-tight text-[#061716]">
          Gagal Memuat Rute Pakaian
        </h3>
        <p className="text-sm text-[#3D5451]">
          {(error as Error)?.message ||
            'Pakaian tidak ditemukan atau Anda tidak memiliki izin akses.'}
        </p>
        <div className="pt-2">
          <Link href="/wardrobe">
            <Button variant="outline" size="sm" className="rounded-xl">
              Kembali ke Lemari
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const { garment, recommendation, drop_points: allDropPoints } = data;
  const routeMeta = ROUTE_LABELS[recommendation.route];
  const reasonText = ROUTE_REASONS[recommendation.reason_id];
  const confidenceMeta = CONFIDENCE_LABELS[recommendation.confidence];

  // Unique cities from drop points for filtering
  const availableCities = Array.from(new Set(allDropPoints.map((dp) => dp.city))).sort();

  // Filtered drop points
  const filteredDropPoints = allDropPoints.filter((dp) => {
    const matchesCity =
      selectedCity === 'all' || dp.city.toLowerCase() === selectedCity.toLowerCase();
    const matchesSearch =
      searchQuery.trim().length === 0 ||
      dp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (dp.address && dp.address.toLowerCase().includes(searchQuery.toLowerCase())) ||
      dp.city.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCity && matchesSearch;
  });

  return (
    <div className="space-y-8">
      {/* Navigation header */}
      <header className="space-y-3 pb-6 border-b border-[#0F766E]/20">
        <BackLink className="mb-0" />
        <div className="text-[11px] font-bold tracking-widest uppercase text-[#3D5451]">
          REKOMENDASI RUTE &amp; SERAH-TERIMA TITIK KUMPUL
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#061716] uppercase leading-[1.06]">
          Akhiri Masa Pakai Pakaian
        </h1>
        <p className="text-sm sm:text-base text-[#3D5451] max-w-3xl leading-relaxed">
          Rekomendasi rute sirkular berdasarkan kondisi dan serat bahan pakaian Anda
        </p>
      </header>

      {/* Garment Summary & Route Recommendation Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Garment Summary */}
        <Card className="p-5 sm:p-6 rounded-3xl trce-glass space-y-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#061716] text-white text-[11px] font-mono font-bold uppercase tracking-wider">
              {garment.public_code}
            </span>
            <h2 className="text-lg font-black text-[#061716] tracking-tight mt-2">
              {garment.name}
            </h2>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <Badge variant="outline" className="rounded-full text-xs">
                {garment.category}
              </Badge>
              {garment.size && (
                <Badge variant="outline" className="rounded-full text-xs">
                  Ukuran {garment.size}
                </Badge>
              )}
              {garment.color && (
                <Badge variant="outline" className="rounded-full text-xs">
                  {garment.color}
                </Badge>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-[#0F766E]/20 space-y-2.5 text-xs text-[#3D5451]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451]">
                Kelas Serat:
              </p>
              <p className="font-bold text-[#061716] mt-0.5">
                {FIBER_CLASS_LABELS[garment.fiber_class as keyof typeof FIBER_CLASS_LABELS]
                  ?.title || garment.fiber_class}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451]">
                Rincian Serat:
              </p>
              <p className="font-semibold text-[#061716] mt-0.5">
                {garment.fibers.length > 0
                  ? garment.fibers.map((f) => `${f.percentage}% ${f.fiber_type}`).join(', ')
                  : 'Komposisi tidak diketahui'}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451]">
                Kondisi Saat Ini:
              </p>
              <p className="font-semibold text-[#061716] mt-0.5">
                {garment.condition === 'wearable'
                  ? 'Layak Pakai'
                  : garment.condition === 'repairable'
                    ? 'Perlu Perbaikan Ringan'
                    : 'Tidak Layak Pakai'}
              </p>
            </div>
          </div>
        </Card>

        {/* Recommended Route Panel */}
        <Card className="p-5 sm:p-6 rounded-3xl trce-glass md:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#3D5451]">
              Rute Akhir Masa Pakai Yang Direkomendasikan
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#3D5451]">Tingkat Keyakinan:</span>
              <Badge
                variant="outline"
                className={`rounded-full text-xs font-bold uppercase tracking-wider ${
                  recommendation.confidence === 'high'
                    ? 'bg-[#E3F3F0] text-[#061716] border-[#0F766E]/35'
                    : recommendation.confidence === 'medium'
                      ? 'bg-[#0F766E]/20 text-[#061716] border-[#0F766E]/40'
                      : 'bg-white/60 text-[#3D5451] border-[#0F766E]/30'
                }`}
              >
                {confidenceMeta?.title || recommendation.confidence}
              </Badge>
            </div>
          </div>

          <div className="p-5 rounded-2xl trce-glass-dark text-white space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full bg-[#FF7A4D] text-[#061716] font-black uppercase text-xs tracking-wider">
                {routeMeta?.badge || recommendation.route}
              </span>
              <h3 className="font-black text-white uppercase tracking-tight text-lg sm:text-xl">
                {routeMeta?.title || recommendation.route}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed font-normal">
              {routeMeta?.description}
            </p>
          </div>

          <div className="space-y-1.5 text-xs text-[#3D5451] trce-glass-subtle p-4 rounded-2xl">
            <p className="font-bold uppercase tracking-wider text-[#061716] flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-[#061716]" />
              <span>Alasan Rekomendasi:</span>
            </p>
            <p className="leading-relaxed text-[#061716]">{reasonText}</p>
          </div>

          {/* Low Confidence Callout */}
          {recommendation.confidence === 'low' && (
            <div className="p-3.5 bg-amber-50/90 border border-amber-300 rounded-2xl flex items-start gap-2.5 text-xs text-amber-950">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Verifikasi Fisik di Titik Kumpul Disarankan</p>
                <p className="mt-0.5 text-amber-900">
                  Data komposisi pakaian ini berasal dari perkiraan atau belum diketahui. Untuk
                  menjaga kemurnian batch daur ulang, petugas titik kumpul akan memeriksa label
                  fisik saat pakaian diserahkan.
                </p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Drop Points Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-black uppercase tracking-tight text-[#061716] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#061716]" />
              <span>Pilih Titik Kumpul Penerima</span>
            </h3>
            <p className="text-xs text-[#3D5451] mt-0.5">
              Menampilkan {filteredDropPoints.length} titik kumpul yang menerima rute{' '}
              <strong className="text-[#061716] font-bold">{routeMeta?.badge}</strong>
            </p>
          </div>

          {/* Controls: Geolocation & View Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={userLocation ? 'secondary' : 'outline'}
              size="sm"
              onClick={handleGetLocation}
              disabled={isLocating}
              className="gap-1.5 text-xs font-bold uppercase tracking-wider rounded-xl"
            >
              {isLocating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Mendeteksi Lokasi...</span>
                </>
              ) : (
                <>
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{userLocation ? 'Lokasi Aktif' : 'Gunakan Lokasi Saya'}</span>
                </>
              )}
            </Button>

            <div className="inline-flex rounded-2xl trce-glass-subtle p-1">
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer ${
                  viewMode === 'map'
                    ? 'bg-[#061716] text-white'
                    : 'text-[#3D5451] hover:text-[#061716]'
                }`}
                aria-pressed={viewMode === 'map'}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Peta</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#061716] text-white'
                    : 'text-[#3D5451] hover:text-[#061716]'
                }`}
                aria-pressed={viewMode === 'list'}
              >
                <List className="w-3.5 h-3.5" />
                <span>Daftar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filter bar: City and Search */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="sm:w-56">
            <Select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              aria-label="Pilih Kota"
              className="rounded-xl"
            >
              <option value="all">Semua Kota ({allDropPoints.length})</option>
              {availableCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </Select>
          </div>

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#3D5451] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Cari nama titik kumpul atau jalan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-xs rounded-xl"
            />
          </div>
        </div>

        {/* Selected drop point callout & action bar */}
        {selectedPoint && (
          <div className="p-5 trce-glass-tan rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in duration-150">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#061716]" />
                <span className="text-[11px] font-bold text-[#061716] uppercase tracking-widest">
                  Titik Kumpul Terpilih
                </span>
                {selectedPoint.distance_km !== undefined && (
                  <span className="text-xs font-mono font-bold text-white bg-[#061716] px-2.5 py-0.5 rounded-full">
                    {selectedPoint.distance_km} km
                  </span>
                )}
              </div>
              <h4 className="font-black text-[#061716] text-base">{selectedPoint.name}</h4>
              <p className="text-xs text-[#3D5451]">
                {selectedPoint.address}, {selectedPoint.city}
              </p>
            </div>

            <div className="shrink-0 flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedPoint(null)}
                className="text-xs font-bold uppercase tracking-wider rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => intentMutation.mutate(selectedPoint.id)}
                disabled={intentMutation.isPending}
                className="text-xs font-bold uppercase tracking-widest gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] text-white"
              >
                {intentMutation.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Membuat Token...</span>
                  </>
                ) : (
                  <span>Buat Kode Serah-Terima</span>
                )}
              </Button>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Map view or Accessible List view */}
        {viewMode === 'map' ? (
          <div className="space-y-2">
            <DropPointMapWrapper
              items={filteredDropPoints}
              selectedPointId={selectedPoint?.id}
              onSelectPoint={(point) => setSelectedPoint(point)}
              userLocation={userLocation}
            />
            <p className="text-xs text-[#3D5451] text-center">
              Klik pada penanda peta untuk melihat detail jam buka dan memilih titik kumpul.
            </p>
          </div>
        ) : (
          <DropPointList
            items={filteredDropPoints}
            selectedPointId={selectedPoint?.id}
            onSelectPoint={(point) => setSelectedPoint(point)}
          />
        )}
      </div>

      {/* Handover Token Modal (Shown Once) */}
      {activeIntent && (
        <HandoverTokenModal
          intent={activeIntent}
          onClose={() => {
            setActiveIntent(null);
            refetch();
          }}
        />
      )}
    </div>
  );
}
