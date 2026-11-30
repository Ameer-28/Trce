'use client';

import * as React from 'react';
import { ChevronDown, Clock, History, Layers, Sparkles } from 'lucide-react';
import { FIBER_TYPE_LABELS, type FiberType } from '@trce/shared';

interface TimelineEntry {
  id: number;
  event_type: string;
  actor_label: string;
  created_at: string;
}

interface PassportAccordionProps {
  note: string | null;
  listing?: {
    id: string;
    type: 'swap' | 'donate';
    city: string;
    description?: string | null;
    status?: string;
  } | null;
  routeTitle: string;
  routeDescription: string;
  confidenceTitle: string;
  fiberTitle: string;
  fiberDescription: string;
  compositionSourceLabel: string;
  fibers: Array<{ fiber_type: string; percentage: number }>;
  timeline: TimelineEntry[];
}

interface AccordionToggleProps {
  panelId: string;
  isOpen: boolean;
  icon: React.ReactNode;
  title: string;
  onToggle: () => void;
}

function AccordionToggle({ panelId, isOpen, icon, title, onToggle }: AccordionToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      aria-controls={panelId}
      className="w-full min-h-[56px] py-4 flex items-center justify-between gap-4 text-left cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
    >
      <span className="inline-flex items-center gap-2.5 text-sm sm:text-base font-extrabold uppercase tracking-wide text-[#061716]">
        {icon}
        <span>{title}</span>
      </span>
      <ChevronDown
        className={`w-5 h-5 text-[#3D5451] transition-transform ${isOpen ? 'rotate-180' : ''}`}
        aria-hidden="true"
      />
    </button>
  );
}

/**
 * Akordeon detail teknis yang mengelompokkan rekomendasi rute sirkular,
 * spesifikasi komposisi serat, dan riwayat kustodi anonim.
 */
export function PassportAccordion(props: PassportAccordionProps) {
  const [openSections, setOpenSections] = React.useState({
    route: true,
    materials: true,
    timeline: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <section
      aria-label="Detail teknis dan riwayat pakaian"
      className="trce-glass rounded-3xl px-6 sm:px-8 divide-y divide-[#0F766E]/20"
    >
      <div>
        <AccordionToggle
          panelId="panel-route"
          isOpen={openSections.route}
          icon={<Sparkles className="w-4 h-4 text-[#061716] shrink-0" aria-hidden="true" />}
          title="Cerita Pakaian & Rekomendasi Rute"
          onToggle={() => toggleSection('route')}
        />
        {openSections.route && (
          <div id="panel-route" className="pb-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <div className="space-y-1.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#3D5451]">
                  Catatan Identitas Pakaian
                </h2>
                <p className="text-sm text-[#061716] leading-relaxed">
                  {props.note ||
                    'Pakaian ini memiliki identitas sirkular terdaftar di jaringan Trce.'}
                </p>
              </div>
              {props.listing?.description && (
                <div className="space-y-1.5 pt-3 border-t border-[#0F766E]/15">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#3D5451]">
                    Catatan / Keinginan Pertukaran
                  </h2>
                  <p className="text-sm font-medium text-[#061716] leading-relaxed">
                    {props.listing.description}
                  </p>
                </div>
              )}
            </div>
            <div className="lg:col-span-6 trce-glass-tan rounded-2xl p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#061716]">
                  Rute Akhir Masa Pakai
                </span>
                <span className="text-[11px] font-bold text-[#061716] bg-white/75 border border-[#0F766E]/30 rounded-full px-3 py-0.5">
                  Keyakinan: {props.confidenceTitle}
                </span>
              </div>
              <p className="text-lg font-extrabold text-[#061716]">{props.routeTitle}</p>
              <p className="text-xs sm:text-sm text-[#3D5451] leading-relaxed">
                {props.routeDescription}
              </p>
            </div>
          </div>
        )}
      </div>

      <div>
        <AccordionToggle
          panelId="panel-materials"
          isOpen={openSections.materials}
          icon={<Layers className="w-4 h-4 text-[#061716] shrink-0" aria-hidden="true" />}
          title="Komposisi & Klasifikasi Serat"
          onToggle={() => toggleSection('materials')}
        />
        {openSections.materials && (
          <div id="panel-materials" className="pb-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 trce-glass-subtle rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-[#3D5451]">
                  Kelas Serat
                </span>
                <span className="font-semibold text-[#061716]">{props.compositionSourceLabel}</span>
              </div>
              <p className="text-base font-extrabold text-[#061716]">{props.fiberTitle}</p>
              <p className="text-xs text-[#3D5451] leading-relaxed">{props.fiberDescription}</p>
            </div>
            <div className="lg:col-span-7 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#3D5451]">
                Rincian Proporsi Bahan
              </h2>
              {props.fibers.length > 0 ? (
                <div className="space-y-3">
                  {props.fibers.map((fiber, idx) => (
                    <div key={`${fiber.fiber_type}-${idx}`} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-[#061716]">
                        <span>
                          {FIBER_TYPE_LABELS[fiber.fiber_type as FiberType] || fiber.fiber_type}
                        </span>
                        <span className="font-mono font-bold">{fiber.percentage}%</span>
                      </div>
                      <div className="w-full bg-[#0F766E]/20 rounded-full h-2.5 overflow-hidden">
                        <div
                          className="bg-[#061716] h-full rounded-full transition-all"
                          style={{ width: `${fiber.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-[#3D5451] trce-glass-subtle rounded-2xl p-4">
                  Belum ada rincian serat yang dicatat (komposisi belum diverifikasi secara fisik).
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div>
        <AccordionToggle
          panelId="panel-timeline"
          isOpen={openSections.timeline}
          icon={<History className="w-4 h-4 text-[#061716] shrink-0" aria-hidden="true" />}
          title="Riwayat & Silsilah Pakaian (Anonim)"
          onToggle={() => toggleSection('timeline')}
        />
        {openSections.timeline && (
          <div id="panel-timeline" className="pb-6 grid grid-cols-1 md:grid-cols-2 gap-3">
            {props.timeline.map((event, index) => (
              <div
                key={event.id || index}
                className="trce-glass-subtle rounded-2xl p-4 flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-[#061716] text-[#FF7A4D] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold uppercase tracking-wide text-[#061716]">
                      {event.event_type.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[#3D5451] font-mono">
                      {new Date(event.created_at).toLocaleDateString('id-ID', {
                        dateStyle: 'medium',
                        timeZone: 'Asia/Jakarta',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-[#3D5451] font-medium mt-1">
                    Penanggung Jawab: {event.actor_label}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
