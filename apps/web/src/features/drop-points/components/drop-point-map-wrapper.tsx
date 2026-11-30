'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import type { DropPointItem } from '@trce/shared';
import { MapPin, Loader2 } from 'lucide-react';

interface DropPointMapWrapperProps {
  items: DropPointItem[];
  selectedPointId?: string;
  onSelectPoint?: (point: DropPointItem) => void;
  userLocation?: { latitude: number; longitude: number } | null;
  className?: string;
}

const DynamicMap = dynamic(
  () =>
    import('./drop-point-map').then((mod) => ({
      default: mod.DropPointMap,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="h-[450px] w-full rounded-3xl trce-glass flex flex-col items-center justify-center text-[#061716] gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-[#061716]" />
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
          <MapPin className="w-4 h-4 text-[#061716]" />
          <span>Memuat peta interaktif...</span>
        </div>
      </div>
    ),
  },
);

export function DropPointMapWrapper(props: DropPointMapWrapperProps) {
  return <DynamicMap {...props} />;
}
