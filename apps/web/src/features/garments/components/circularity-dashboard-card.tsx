'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Boxes,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
  Info,
  Layers,
  Lock,
  Recycle,
  Sparkles,
  Tag,
  Trophy,
} from 'lucide-react';
import type { BadgeId, CircularityBadge } from '@trce/shared';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { fetchMyCircularity } from '../api';
import { CircularityCardSkeleton } from './wardrobe-skeletons';

const BADGE_ICONS: Record<BadgeId, React.ComponentType<{ className?: string }>> = {
  first_garment: Sparkles,
  wardrobe_curator: Boxes,
  label_detective: Tag,
  pure_fiber: Layers,
  circular_hero: Recycle,
  sharing_champion: HeartHandshake,
};

export function CircularityDashboardCard() {
  const [selectedBadge, setSelectedBadge] = React.useState<CircularityBadge | null>(null);
  const [isExpanded, setIsExpanded] = React.useState(false);

  const {
    data: circularity,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['my-circularity'],
    queryFn: fetchMyCircularity,
  });

  if (isLoading) {
    return <CircularityCardSkeleton />;
  }

  if (isError || !circularity) {
    return null; // Don't block wardrobe view if circularity fails
  }

  const { points, level, badges, summary } = circularity;
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  return (
    <>
      <Card className="overflow-hidden rounded-3xl">
        {/* Top Space Cadet Glass Header Strip */}
        <div
          className={`trce-hero-bg p-4 sm:p-6 text-white ${
            isExpanded ? 'border-b border-white/15' : ''
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white border border-white/15">
                  <Trophy className="w-3.5 h-3.5 text-[#FF7A4D]" />
                  <span>
                    Level {level.tier} · {level.title}
                  </span>
                </span>
                <span className="text-xs text-[#FF7A4D] font-mono hidden sm:inline">
                  {unlockedBadgesCount}/{badges.length} Lencana
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight uppercase">
                {points}{' '}
                <span className="text-xs sm:text-sm font-bold text-[#FF7A4D] tracking-widest uppercase">
                  Poin Sirkularitas
                </span>
              </h2>
            </div>

            {/* Level Progress Indicator & Collapse Toggle */}
            <div className="flex flex-wrap sm:flex-col sm:items-end justify-between gap-2.5 w-full sm:w-auto">
              {level.next_tier_points !== null ? (
                <div className="space-y-1.5 w-full sm:w-auto">
                  <div className="text-xs text-white/80 flex items-center justify-between sm:justify-end gap-2 font-medium">
                    <span>
                      {level.next_tier_points - level.current_points} poin menuju level berikutnya
                    </span>
                    <span className="font-bold font-mono text-[#FF7A4D]">
                      {level.progress_percent}%
                    </span>
                  </div>
                  <div className="w-full sm:w-48 h-2 rounded-full bg-white/15 overflow-hidden border border-white/15">
                    <div
                      className="h-full bg-[#FF7A4D] rounded-full transition-all duration-500"
                      style={{ width: `${level.progress_percent}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#FF7A4D]/40 text-xs font-bold text-[#FF7A4D]">
                  <Award className="w-4 h-4 text-[#FF7A4D]" />
                  <span>Level Maksimal Tercapai!</span>
                </div>
              )}

              <button
                type="button"
                data-testid="circularity-toggle-btn"
                aria-expanded={isExpanded}
                aria-controls="circularity-details-panel"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer min-h-[36px]"
              >
                <span>{isExpanded ? 'Sembunyikan Rincian' : 'Rincian & Lencana'}</span>
                {isExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {isExpanded && (
          <div id="circularity-details-panel">
            {/* Action Summary Counter */}
            <div className="grid grid-cols-2 sm:grid-cols-5 divide-x divide-y sm:divide-y-0 divide-[#0F766E]/20 bg-[#E3F3F0]/65 border-b border-[#0F766E]/20 text-xs">
              <div className="p-3.5 text-center">
                <div className="font-black text-lg text-[#061716]">{summary.total_garments}</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451] mt-0.5">
                  Pakaian Terdata
                </div>
              </div>
              <div className="p-3.5 text-center">
                <div className="font-black text-lg text-[#061716]">
                  {summary.label_verified_garments}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451] mt-0.5">
                  Label Asli/Valid
                </div>
              </div>
              <div className="p-3.5 text-center">
                <div className="font-black text-lg text-[#061716]">
                  {summary.pure_fiber_garments}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451] mt-0.5">
                  Serat Murni
                </div>
              </div>
              <div className="p-3.5 text-center">
                <div className="font-black text-lg text-[#061716]">{summary.shared_garments}</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451] mt-0.5">
                  Tukar/Donasi
                </div>
              </div>
              <div className="p-3.5 text-center col-span-2 sm:col-span-1">
                <div className="font-black text-lg text-[#061716]">{summary.recycled_garments}</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451] mt-0.5">
                  Didaur Ulang/Titik Kumpul
                </div>
              </div>
            </div>

            {/* Badges Collection Grid */}
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#061716]" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#061716]">
                    Koleksi Lencana Sirkularitas
                  </h3>
                </div>
                <span className="text-xs text-[#3D5451]">Klik lencana untuk rincian kriteria</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                {badges.map((badge) => {
                  const IconComponent = BADGE_ICONS[badge.id] || Award;
                  return (
                    <button
                      key={badge.id}
                      type="button"
                      onClick={() => setSelectedBadge(badge)}
                      className={`p-3.5 rounded-2xl border text-left transition-all relative flex flex-col justify-between cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                        badge.unlocked
                          ? 'trce-glass hover:border-[#0F766E]/45'
                          : 'trce-glass-subtle opacity-65 hover:opacity-90'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                            badge.unlocked
                              ? 'bg-[#061716] text-[#FF7A4D]'
                              : 'bg-[#0F766E]/20 text-[#3D5451]'
                          }`}
                        >
                          <IconComponent className="w-4 h-4" />
                        </div>
                        {badge.unlocked ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#061716]" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-[#3D5451]" />
                        )}
                      </div>

                      <div>
                        <div className="text-xs font-bold text-[#061716] leading-tight">
                          {badge.title}
                        </div>
                        <div className="text-xs text-[#3D5451] mt-1 line-clamp-2">
                          {badge.criteria}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Transparent Footnote Guaranteeing No False Carbon Claims */}
              <div className="flex items-start gap-2 pt-2 text-xs text-[#3D5451] leading-relaxed border-t border-[#0F766E]/20">
                <Info className="w-3.5 h-3.5 text-[#3D5451] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#061716]">Poin &amp; Lencana Terverifikasi:</strong>{' '}
                  Diperoleh murni berdasarkan tindakan sirkular nyata pengguna (pencatatan pakaian,
                  verifikasi label fisik, pakaian selulosa murni, dan serah-terima ke titik kumpul),
                  tanpa estimasi karbon sintetis atau klaim tanpa dasar ilmiah.
                </span>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Badge Detail Modal */}
      {selectedBadge && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="badge-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-xs"
        >
          <div className="trce-glass rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                  selectedBadge.unlocked
                    ? 'bg-[#061716] text-[#FF7A4D]'
                    : 'bg-[#0F766E]/20 text-[#3D5451]'
                }`}
              >
                {React.createElement(BADGE_ICONS[selectedBadge.id] || Award, {
                  className: 'w-6 h-6',
                })}
              </div>
              <div>
                <Badge
                  variant={selectedBadge.unlocked ? 'default' : 'secondary'}
                  className="mb-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
                >
                  {selectedBadge.unlocked ? 'Lencana Terbuka' : 'Terkunci'}
                </Badge>
                <h4
                  id="badge-detail-title"
                  className="text-base font-black text-[#061716] uppercase tracking-tight"
                >
                  {selectedBadge.title}
                </h4>
              </div>
            </div>

            <p className="text-xs text-[#3D5451] leading-relaxed">{selectedBadge.description}</p>

            <div className="p-3.5 rounded-2xl trce-glass-subtle text-xs space-y-1">
              <div className="font-bold uppercase tracking-wider text-[11px] text-[#061716]">
                Kriteria Pembukaan:
              </div>
              <div className="text-[#3D5451]">{selectedBadge.criteria}</div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedBadge(null)}
              className="w-full py-2.5 rounded-xl bg-[#0F766E] text-white font-bold uppercase tracking-widest text-xs hover:bg-[#0B5B55] transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </>
  );
}
