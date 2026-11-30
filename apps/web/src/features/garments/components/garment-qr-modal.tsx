'use client';

import * as React from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Download, Printer, X, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FIBER_CLASS_LABELS, type FiberClass } from '@trce/shared';

interface GarmentQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  publicCode: string;
  garmentName: string;
  category: string;
  fiberClass: string;
}

export function GarmentQrModal({
  isOpen,
  onClose,
  publicCode,
  garmentName,
  category,
  fiberClass,
}: GarmentQrModalProps) {
  const canvasContainerRef = React.useRef<HTMLDivElement>(null);
  const svgContainerRef = React.useRef<HTMLDivElement>(null);

  const passportUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/g/${publicCode}`
      : `https://trce.id/g/${publicCode}`;

  const fiberLabel = FIBER_CLASS_LABELS[fiberClass as FiberClass]?.title || fiberClass;

  const handleDownloadPng = () => {
    const canvas = canvasContainerRef.current?.querySelector('canvas');
    if (!canvas) return;

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR-${publicCode}-${garmentName.replace(/\s+/g, '_')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadSvg = () => {
    const svg = svgContainerRef.current?.querySelector('svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR-${publicCode}-${garmentName.replace(/\s+/g, '_')}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  // Close on Escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-xs animate-in fade-in duration-200 print:p-0 print:bg-white print:fixed print:inset-0"
    >
      <div
        className="w-full max-w-md rounded-3xl trce-glass p-6 relative print:shadow-none print:border-none print:w-full print:max-w-none print:bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (Hidden on print) */}
        <div className="flex items-center justify-between pb-4 border-b border-[#0F766E]/20 print:hidden">
          <div className="flex items-center gap-2 text-[#061716]">
            <QrCode className="w-5 h-5" />
            <h2 id="qr-modal-title" className="text-lg font-bold text-[#061716]">
              Kartu QR Paspor Pakaian
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela modal"
            className="rounded-xl p-1.5 text-[#3D5451] hover:text-[#061716] hover:bg-[#0F766E]/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Hangtag Card */}
        <div className="my-5 p-5 rounded-2xl border border-dashed border-[#0F766E]/45 trce-glass-tan flex flex-col items-center text-center print:border print:border-[#061716] print:bg-white print:m-0 print:p-8 print:w-80 print:mx-auto">
          {/* Logo / Brand Header */}
          <div className="flex items-center gap-1.5 mb-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#061716]" />
            <span className="font-bold text-[#061716] tracking-tight text-sm">Trce</span>
            <span className="text-xs text-[#3D5451] font-normal">Paspor Digital</span>
          </div>

          <p className="font-semibold text-[#061716] text-base max-w-[280px] truncate">
            {garmentName}
          </p>
          <p className="text-xs text-[#3D5451] mb-3 capitalize">
            {category} • {fiberLabel}
          </p>

          {/* QR Canvas for display & PNG download */}
          <div
            ref={canvasContainerRef}
            className="p-3 bg-white rounded-2xl border border-[#0F766E]/25 shadow-xs mb-3 inline-block"
          >
            {/* Palet Space Cadet #061716 untuk rendering 2D canvas QR Code */}
            <QRCodeCanvas
              value={passportUrl}
              size={180}
              level="M"
              marginSize={2}
              bgColor="#ffffff"
              fgColor="#061716"
            />
          </div>

          {/* Hidden SVG for vector download */}
          <div ref={svgContainerRef} className="hidden">
            <QRCodeSVG
              value={passportUrl}
              size={300}
              level="M"
              marginSize={2}
              bgColor="#ffffff"
              fgColor="#061716"
            />
          </div>

          <div className="bg-[#061716] text-[#FF7A4D] rounded-full px-3.5 py-1 text-xs font-mono font-bold tracking-wider mb-1">
            {publicCode}
          </div>
          <p className="text-xs text-[#3D5451]">
            Pindai untuk melihat silsilah dan rute akhir masa pakai
          </p>
        </div>

        {/* Actions (Hidden on Print) */}
        <div className="space-y-2 pt-2 border-t border-[#0F766E]/20 print:hidden">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadPng}
              className="w-full gap-1.5"
            >
              <Download className="w-4 h-4 text-[#061716]" />
              Unduh PNG
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadSvg}
              className="w-full gap-1.5"
            >
              <Download className="w-4 h-4 text-[#061716]" />
              Unduh SVG
            </Button>
          </div>

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handlePrint}
            className="w-full gap-1.5"
          >
            <Printer className="w-4 h-4 text-[#E3F3F0]" />
            Cetak Kartu Hangtag
          </Button>

          <Button type="button" variant="ghost" size="sm" onClick={onClose} className="w-full">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
