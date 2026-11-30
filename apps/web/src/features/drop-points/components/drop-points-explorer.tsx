'use client';

import React, { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ROUTE_LABELS, type DropPointItem, type RouteType } from '@trce/shared';
import { MapPin, Compass, List, Navigation, Loader2, Search } from 'lucide-react';

import { Select } from '@/components/ui/select';
import { DropPointMapWrapper } from './drop-point-map-wrapper';
import { DropPointList } from './drop-point-list';
import { SelectedDropPointBar } from './selected-drop-point-bar';
import { fetchPublicDropPoints } from '../api';

export function DropPointsExplorer() {
  const [viewMode, setViewMode] = useState<'map' | 'list'>('list');
  const [selectedRoute, setSelectedRoute] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(
    null,
  );
  const [isLocating, setIsLocating] = useState(false);
  const [selectedPointId, setSelectedPointId] = useState<string | undefined>(undefined);
  const selectedBarRef = useRef<HTMLDivElement>(null);

  const { data: dropPoints = [], isLoading } = useQuery({
    queryKey: [
      'public-drop-points',
      selectedRoute,
      userLocation?.latitude,
      userLocation?.longitude,
    ],
    queryFn: () =>
      fetchPublicDropPoints({
        route: selectedRoute !== 'all' ? (selectedRoute as RouteType) : undefined,
        latitude: userLocation?.latitude,
        longitude: userLocation?.longitude,
        limit: 50,
      }),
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

  const availableCities = Array.from(new Set(dropPoints.map((dp) => dp.city))).sort();

  const filteredItems = dropPoints.filter((dp) => {
    const matchesCity =
      selectedCity === 'all' || dp.city.toLowerCase() === selectedCity.toLowerCase();
    const matchesSearch =
      searchQuery.trim().length === 0 ||
      dp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (dp.address && dp.address.toLowerCase().includes(searchQuery.toLowerCase())) ||
      dp.city.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCity && matchesSearch;
  });

  const selectedPoint =
    filteredItems.find((dp) => dp.id === selectedPointId) ??
    dropPoints.find((dp) => dp.id === selectedPointId) ??
    null;

  const handleSelectPoint = (point: DropPointItem) => {
    setSelectedPointId((prev) => {
      const nextId = prev === point.id ? undefined : point.id;
      if (nextId) {
        requestAnimationFrame(() => {
          const prefersReduced =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          selectedBarRef.current?.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'nearest',
          });
        });
      }
      return nextId;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Editorial */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#0F766E]/20">
        <div className="space-y-3">
          <div className="inline-block px-3.5 py-1 rounded-full trce-glass-tan text-[11px] font-bold tracking-widest uppercase text-[#061716]">
            JARINGAN TITIK KUMPUL INDONESIA
          </div>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#061716] uppercase leading-[1.06]">
            Direktori Titik Kumpul Sirkular
          </h1>
          <p className="text-sm sm:text-base text-[#3D5451] max-w-2xl leading-relaxed">
            Temukan bank sampah, drop box tekstil, bengkel perbaikan, dan mitra daur ulang terdekat
            untuk menyalurkan pakaian Anda.
          </p>
        </div>

        {/* Kontrol Lokasi & Mode Tampilan */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleGetLocation}
            disabled={isLocating}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold tracking-widest uppercase border transition-all cursor-pointer disabled:opacity-50 ${
              userLocation
                ? 'bg-[#0F766E] text-white border-[#061716] hover:bg-[#0B5B55]'
                : 'trce-glass text-[#061716] hover:border-[#0F766E]/45'
            }`}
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
          </button>

          <div className="inline-flex rounded-2xl trce-glass p-1">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer ${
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
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer ${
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
      </header>

      {/* Dark Glass Operational Strip */}
      <div className="trce-glass-dark text-white rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest">
          <MapPin className="w-4 h-4 text-[#FF7A4D] shrink-0" />
          <span>{filteredItems.length} Titik Kumpul Tersedia</span>
        </div>
        <div className="text-xs text-[#FF7A4D]">
          Pemilahan rute deterministik · Token serah-terima 6 digit
        </div>
      </div>

      {/* Filter Bar Glass */}
      <div className="p-5 sm:p-6 trce-glass rounded-3xl grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label
            htmlFor="filter-route"
            className="block text-[11px] font-bold text-[#3D5451] uppercase tracking-widest mb-1.5"
          >
            Rute Diterima
          </label>
          <Select
            id="filter-route"
            value={selectedRoute}
            onChange={(e) => setSelectedRoute(e.target.value)}
            className="text-xs"
          >
            <option value="all">Semua Rute Pakaian</option>
            {Object.entries(ROUTE_LABELS).map(([routeKey, meta]) => (
              <option key={routeKey} value={routeKey}>
                {meta.title}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label
            htmlFor="filter-city"
            className="block text-[11px] font-bold text-[#3D5451] uppercase tracking-widest mb-1.5"
          >
            Kota / Wilayah
          </label>
          <Select
            id="filter-city"
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="text-xs"
          >
            <option value="all">Semua Kota ({availableCities.length})</option>
            {availableCities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label
            htmlFor="search-input"
            className="block text-[11px] font-bold text-[#3D5451] uppercase tracking-widest mb-1.5"
          >
            Pencarian Nama / Jalan
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#3D5451] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="search-input"
              type="text"
              placeholder="Contoh: Bank Sampah, Senopati..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#0F766E]/35 bg-white/75 backdrop-blur-md pl-9 pr-3 py-2 text-xs text-[#061716] placeholder:text-[#4D6662] focus:border-[#0F766E] focus:outline-hidden transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Selected Drop-Point Summary & Action Bar */}
      {selectedPoint && (
        <div ref={selectedBarRef}>
          <SelectedDropPointBar
            point={selectedPoint}
            userLocation={userLocation}
            onClear={() => setSelectedPointId(undefined)}
          />
        </div>
      )}

      {/* Main Content: Map or List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-[#3D5451] gap-2 trce-glass rounded-3xl">
          <Loader2 className="w-8 h-8 animate-spin text-[#061716]" />
          <p className="text-xs font-bold uppercase tracking-wider">Memuat titik kumpul...</p>
        </div>
      ) : viewMode === 'map' ? (
        <div className="space-y-2">
          <DropPointMapWrapper
            items={filteredItems}
            selectedPointId={selectedPointId}
            onSelectPoint={handleSelectPoint}
            userLocation={userLocation}
            className="h-[520px] w-full rounded-3xl overflow-hidden border border-[#0F766E]/30 shadow-lg"
          />
          <p className="text-xs text-[#3D5451] text-center">
            Peta menampilkan {filteredItems.length} titik kumpul. Klik penanda untuk melihat alamat
            dan jam operasional.
          </p>
        </div>
      ) : (
        <DropPointList
          items={filteredItems}
          selectedPointId={selectedPointId}
          onSelectPoint={handleSelectPoint}
        />
      )}
    </div>
  );
}
