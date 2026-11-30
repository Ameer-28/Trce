import { notFound } from 'next/navigation';
import {
  CATEGORY_LABELS,
  COMPOSITION_SOURCE_LABELS,
  CONDITION_LABELS,
  CONFIDENCE_LABELS,
  FIBER_CLASS_LABELS,
  GARMENT_STATUS_LABELS,
  ROUTE_LABELS,
  ROUTE_REASON_TEXTS,
  type CompositionSource,
  type FiberClass,
  type GarmentCategory,
  type GarmentCondition,
  type GarmentStatus,
} from '@trce/shared';
import { AlertTriangle, Calendar, ShieldCheck, Tag } from 'lucide-react';
import { LandingCtaButton } from '@/components/layout/landing-cta';
import { BackLink } from '@/components/common/back-link';
import { resolveGarmentPhoto } from '@/lib/garment-photos';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { PassportGallery } from '@/features/garments/components/passport-gallery';
import { PassportActions } from '@/features/garments/components/passport-actions';
import { PassportAccordion } from '@/features/garments/components/passport-accordion';

export interface PublicGarmentData {
  public_code: string;
  name: string;
  category: GarmentCategory;
  size: string | null;
  color: string | null;
  condition: GarmentCondition;
  composition_source: CompositionSource;
  fiber_class: FiberClass;
  is_verified: boolean;
  verified_at: string | null;
  status: GarmentStatus;
  note: string | null;
  photo_url?: string | null;
  label_photo_url?: string | null;
  created_at: string;
  fibers: Array<{ fiber_type: string; percentage: number }>;
  recommendation: {
    route: keyof typeof ROUTE_LABELS;
    confidence: 'high' | 'medium' | 'low';
    reason_id: keyof typeof ROUTE_REASON_TEXTS;
  };
  active_listing?: {
    id: string;
    type: 'swap' | 'donate';
    city: string;
    description: string | null;
    status: string;
  } | null;
  timeline: Array<{
    id: number;
    event_type: string;
    actor_label: string;
    created_at: string;
    metadata: Record<string, unknown>;
  }>;
}

async function getPublicGarment(code: string): Promise<PublicGarmentData | null> {
  try {
    const res = await apiClient<{ data: PublicGarmentData }>(
      `/v1/public/garments/${encodeURIComponent(code)}`,
      { cache: 'no-store' },
    );
    return res.data;
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) {
      return null;
    }
    return null;
  }
}

/**
 * Konten paspor pakaian anonim untuk rute publik maupun portal peran terotentikasi.
 */
export async function PublicPassportPageView({ code }: { code: string }) {
  const garment = await getPublicGarment(code);

  if (!garment) {
    notFound();
  }

  const categoryLabel = CATEGORY_LABELS[garment.category] || garment.category;
  const conditionLabel = CONDITION_LABELS[garment.condition] || garment.condition;
  const statusLabel = GARMENT_STATUS_LABELS[garment.status] || garment.status;
  const fiberInfo = FIBER_CLASS_LABELS[garment.fiber_class];
  const routeInfo = ROUTE_LABELS[garment.recommendation.route];
  const reasonText = ROUTE_REASON_TEXTS[garment.recommendation.reason_id];
  const confidenceInfo = CONFIDENCE_LABELS[garment.recommendation.confidence];
  const compositionSourceLabel =
    COMPOSITION_SOURCE_LABELS[garment.composition_source] || garment.composition_source;
  const mainPhotoUrl = resolveGarmentPhoto(
    garment.public_code,
    garment.category,
    garment.photo_url,
  );
  const formattedCreatedAt = new Date(garment.created_at).toLocaleDateString('id-ID', {
    dateStyle: 'long',
    timeZone: 'Asia/Jakarta',
  });

  return (
    <div className="space-y-10">
      <div className="border-b border-[#0F766E]/20 pb-3">
        <BackLink
          className="mb-0"
          categoryLabel={categoryLabel}
          categorySlug={garment.category}
          leafLabel={garment.public_code}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
        <div className="lg:col-span-7">
          <PassportGallery
            publicCode={garment.public_code}
            garmentName={garment.name}
            categoryLabel={categoryLabel}
            mainPhotoUrl={mainPhotoUrl}
            labelPhotoUrl={garment.label_photo_url}
          />
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-8 trce-glass rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#3D5451]">
              Paspor Pakaian Digital
            </span>

            {garment.is_verified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#061716] text-[#FF7A4D] border border-[#061716] px-3 py-1 text-[11px] font-bold uppercase tracking-wide">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Terverifikasi Operator</span>
              </span>
            ) : garment.composition_source === 'label' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full trce-glass-subtle text-[#061716] px-3 py-1 text-[11px] font-bold uppercase tracking-wide">
                <Tag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Label Pakaian Asli</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full trce-glass-tan text-[#061716] px-3 py-1 text-[11px] font-bold uppercase tracking-wide">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {garment.composition_source === 'estimated'
                    ? 'Perkiraan Pengguna'
                    : 'Komposisi Belum Dicatat'}
                </span>
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-black uppercase tracking-tight text-[#061716] leading-[1.08]">
              {garment.name}
            </h1>

            <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
              <p className="text-xl sm:text-2xl font-extrabold text-[#061716]">
                {routeInfo?.badge || routeInfo?.title}
              </p>
              <span className="text-xs sm:text-[13px] font-mono font-bold uppercase tracking-wider text-[#3D5451]">
                Kode: {garment.public_code}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#3D5451] leading-relaxed">
              {reasonText || routeInfo?.description}
            </p>
          </div>

          <PassportActions
            publicCode={garment.public_code}
            garmentName={garment.name}
            color={garment.color}
            size={garment.size}
            categoryLabel={categoryLabel}
            conditionLabel={conditionLabel}
            statusLabel={statusLabel}
            activeListing={garment.active_listing ?? null}
          />

          <div className="border-t border-[#0F766E]/20 pt-4 space-y-2 text-xs sm:text-[13px] text-[#3D5451]">
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#061716] shrink-0" aria-hidden="true" />
              <span>Identitas pemilik disamarkan — bebas kebocoran data pribadi.</span>
            </p>
            <p className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#3D5451] shrink-0" aria-hidden="true" />
              <span>Terdaftar di jaringan Trce sejak {formattedCreatedAt}.</span>
            </p>
          </div>
        </div>
      </div>

      <PassportAccordion
        note={garment.note}
        listing={garment.active_listing ?? null}
        routeTitle={routeInfo?.title || garment.recommendation.route}
        routeDescription={reasonText || routeInfo?.description || ''}
        confidenceTitle={confidenceInfo?.title || garment.recommendation.confidence}
        fiberTitle={fiberInfo?.title || garment.fiber_class}
        fiberDescription={fiberInfo?.description || ''}
        compositionSourceLabel={compositionSourceLabel}
        fibers={garment.fibers || []}
        timeline={garment.timeline || []}
      />

      <section className="trce-hero-bg rounded-3xl text-white p-7 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-xl border border-[#0F766E]/30">
        <div className="space-y-2 max-w-xl">
          <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#FF7A4D]">
            Ekonomi Sirkular Tekstil
          </span>
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight">
            Buat Paspor Digital Untuk Koleksi Pakaianmu
          </h2>
          <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
            Catat komposisi serat pakaianmu, perpanjang usia pakainya lewat bursa tukar/donasi, atau
            arahkan ke titik kumpul terverifikasi tanpa membocorkan identitas pribadi.
          </p>
        </div>
        <LandingCtaButton className="shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF7A4D] hover:bg-[#FF8E68] text-[#061716] px-6 min-h-[48px] text-xs font-bold uppercase tracking-wider transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#FF7A4D]" />
      </section>
    </div>
  );
}
