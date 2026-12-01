'use client';

import React, { useEffect, useMemo } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  DROP_POINT_TYPE_LABELS,
  ROUTE_LABELS,
  type DropPointItem,
  type RouteType,
} from '@trce/shared';
import { MapPin, Clock, Phone, Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface DropPointMapProps {
  items: DropPointItem[];
  selectedPointId?: string;
  onSelectPoint?: (point: DropPointItem) => void;
  userLocation?: { latitude: number; longitude: number } | null;
  className?: string;
}

function MapRecenter({
  items,
  userLocation,
}: {
  items: DropPointItem[];
  userLocation?: { latitude: number; longitude: number } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (items.length === 0 && !userLocation) return;

    const bounds = L.latLngBounds([]);

    if (userLocation) {
      bounds.extend([userLocation.latitude, userLocation.longitude]);
    }

    items.forEach((item) => {
      bounds.extend([item.latitude, item.longitude]);
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [items, userLocation, map]);

  return null;
}

export function DropPointMap({
  items,
  selectedPointId,
  onSelectPoint,
  userLocation,
  className = 'h-[450px] w-full rounded-3xl overflow-hidden border border-[#0F766E]/30 shadow-lg',
}: DropPointMapProps) {
  // Center default: Jakarta Pusat (-6.185, 106.845)
  const defaultCenter: [number, number] = userLocation
    ? [userLocation.latitude, userLocation.longitude]
    : items[0]
      ? [items[0].latitude, items[0].longitude]
      : [-6.1852, 106.8681];

  const markerIcons = useMemo(() => {
    // Penanda marker Leaflet (L.divIcon) menggunakan palet Teal Daur (#0F766E),
    // Tinta Malam (#061716), dan Jingga Benang (#FF7A4D) karena di-render ke DOM Leaflet:
    const normal = L.divIcon({
      className: 'custom-drop-marker',
      html: `
        <div style="
          background-color: #0F766E;
          width: 30px;
          height: 30px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 2px solid #E3F3F0;
          box-shadow: 0 4px 10px -1px rgba(6, 23, 22, 0.32);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="
            width: 8px;
            height: 8px;
            background-color: #FAF6EF;
            border-radius: 50%;
            transform: rotate(45deg);
          "></div>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 30],
      popupAnchor: [0, -30],
    });

    const active = L.divIcon({
      className: 'custom-drop-marker-active',
      html: `
        <div style="
          background-color: #061716;
          width: 36px;
          height: 36px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 3px solid #FF7A4D;
          box-shadow: 0 0 0 4px rgba(255, 122, 77, 0.42), 0 6px 12px rgba(6, 23, 22, 0.36);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="
            width: 10px;
            height: 10px;
            background-color: #FF7A4D;
            border-radius: 50%;
            transform: rotate(45deg);
          "></div>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 36],
      popupAnchor: [0, -36],
    });

    const user = L.divIcon({
      className: 'custom-user-marker',
      html: `
        <div style="
          width: 18px;
          height: 18px;
          background-color: #FF7A4D;
          border-radius: 50%;
          border: 3px solid #ffffff;
          box-shadow: 0 0 0 6px rgba(255, 122, 77, 0.35);
        "></div>
      `,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      popupAnchor: [0, -9],
    });

    return { normal, active, user };
  }, []);

  return (
    <div
      className={`relative z-0 isolate ${className}`}
      tabIndex={0}
      aria-label="Peta interaktif lokasi titik kumpul"
    >
      <MapContainer
        center={defaultCenter}
        zoom={12}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapRecenter items={items} userLocation={userLocation} />

        {userLocation && (
          <Marker
            position={[userLocation.latitude, userLocation.longitude]}
            icon={markerIcons.user}
          >
            <Popup>
              <div className="text-xs p-1 font-sans">
                <p className="font-semibold text-[#061716] flex items-center gap-1">
                  <Navigation className="w-3.5 h-3.5" />
                  Lokasi Anda Saat Ini
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {items.map((item) => {
          const isSelected = item.id === selectedPointId;
          return (
            <Marker
              key={item.id}
              position={[item.latitude, item.longitude]}
              icon={isSelected ? markerIcons.active : markerIcons.normal}
            >
              <Popup>
                <div className="text-xs p-1 space-y-2 font-sans max-w-[260px]">
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-[#061716] text-[#FF7A4D]">
                        {DROP_POINT_TYPE_LABELS[item.type] || item.type}
                      </span>
                      {item.distance_km !== undefined && (
                        <span className="text-xs font-semibold text-[#061716] bg-[#E3F3F0] px-2 py-0.5 rounded-full">
                          {item.distance_km} km
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-[#061716] text-sm">{item.name}</p>
                    {item.address && (
                      <p className="text-[#3D5451] flex items-start gap-1 mt-1 text-xs">
                        <MapPin className="w-3 h-3 text-[#3D5451] shrink-0 mt-0.5" />
                        <span>
                          {item.address}, {item.city}
                        </span>
                      </p>
                    )}
                  </div>

                  {item.opening_hours && (
                    <p className="text-[#3D5451] flex items-center gap-1 text-xs">
                      <Clock className="w-3 h-3 text-[#3D5451] shrink-0" />
                      <span>{item.opening_hours}</span>
                    </p>
                  )}

                  {item.contact && (
                    <p className="text-[#3D5451] flex items-center gap-1 text-xs">
                      <Phone className="w-3 h-3 text-[#3D5451] shrink-0" />
                      <span>{item.contact}</span>
                    </p>
                  )}

                  <div>
                    <p className="text-xs font-medium text-[#3D5451] mb-1">Rute Diterima:</p>
                    <div className="flex flex-wrap gap-1">
                      {item.accepted_routes.map((r: RouteType) => (
                        <Badge key={r} variant="outline" className="text-xs px-1.5 py-0">
                          {ROUTE_LABELS[r]?.badge || r}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {onSelectPoint && (
                    <div className="pt-1 border-t border-[#0F766E]/20">
                      <Button
                        size="sm"
                        variant={isSelected ? 'secondary' : 'default'}
                        className="w-full text-xs h-7"
                        onClick={() => onSelectPoint(item)}
                      >
                        {isSelected ? '✓ Terpilih' : 'Pilih Titik Kumpul Ini'}
                      </Button>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
