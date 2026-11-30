'use client';

import * as React from 'react';

export interface StepMicroOverlayProps {
  stepNumber: 1 | 2 | 3 | 4;
  isActive: boolean;
}

/**
 * Lapisan efek mikro animasi kontekstual (scan QR, asap pabrik, kilau token) per tahap.
 */
export function StepMicroOverlay({ stepNumber, isActive }: StepMicroOverlayProps) {
  if (stepNumber === 1) {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {/* Garis laser pemindai di area kode QR tablet */}
        <div
          className="absolute overflow-hidden rounded-sm"
          style={{ left: '64.5%', top: '48.2%', width: '13.5%', height: '19%' }}
        >
          <div className="trce-flow-qr-beam h-[2.5px] w-full bg-gradient-to-r from-transparent via-[#0F766E] to-transparent shadow-[0_0_8px_#0F766E]" />
        </div>
        {/* Denyut hijau di sekitar ikon centang tablet */}
        <div
          className={`absolute rounded-full border-2 border-[#0F766E]/60 transition-opacity duration-300 ${
            isActive ? 'animate-ping opacity-80' : 'opacity-0'
          }`}
          style={{ left: '71.4%', top: '71.4%', width: '9.8%', height: '11.4%' }}
        />
      </div>
    );
  }

  if (stepNumber === 2) {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {/* Aura lembut saat pakaian berpindah tangan */}
        <div
          className={`absolute rounded-full bg-[#0F766E]/15 blur-md transition-opacity duration-500 ${
            isActive ? 'opacity-90' : 'opacity-25'
          }`}
          style={{ left: '26%', top: '42%', width: '32%', height: '30%' }}
        />
      </div>
    );
  }

  if (stepNumber === 3) {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {/* Kilau cahaya melintas pada kartu Token 123456 */}
        <div
          className="absolute overflow-hidden rounded-md"
          style={{ left: '66%', top: '46%', width: '28%', height: '42%' }}
        >
          <div className="trce-flow-glint h-full w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent" />
        </div>
        {/* Pendar lembut di logo daur ulang drop box */}
        <div
          className={`absolute rounded-full bg-[#FF7A4D]/25 blur-sm transition-opacity duration-500 ${
            isActive ? 'opacity-90' : 'opacity-20'
          }`}
          style={{ left: '28%', top: '61%', width: '22%', height: '22%' }}
        />
      </div>
    );
  }

  // Step 4: Kepulan asap naik perlahan di atas kedua cerobong pabrik + kilau gulungan benang
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div
        className="trce-flow-smoke absolute rounded-full bg-[#94A3B8]/40 blur-[2px]"
        style={{ left: '14.2%', top: '21.5%', width: '5.5%', height: '7%' }}
      />
      <div
        className="trce-flow-smoke trce-flow-smoke-delay absolute rounded-full bg-[#94A3B8]/35 blur-[2px]"
        style={{ left: '22.8%', top: '22%', width: '5%', height: '6.5%' }}
      />
      <div
        className={`absolute rounded-full bg-[#FF7A4D]/15 blur-md transition-opacity duration-500 ${
          isActive ? 'opacity-90' : 'opacity-25'
        }`}
        style={{ left: '58%', top: '58%', width: '38%', height: '36%' }}
      />
    </div>
  );
}
