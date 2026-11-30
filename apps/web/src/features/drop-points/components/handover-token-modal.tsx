'use client';

import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, Clock, MapPin, ShieldCheck, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import type { HandoverIntentResult } from '../api';

interface HandoverTokenModalProps {
  intent: HandoverIntentResult;
  onClose: () => void;
}

export function HandoverTokenModal({ intent, onClose }: HandoverTokenModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(intent.token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Handled: Clipboard API may be denied or unsupported in non-secure context
    }
  };

  const expiresDate = new Date(intent.expires_at).toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="token-modal-title"
    >
      <div className="trce-glass rounded-3xl max-w-lg w-full p-6 shadow-2xl text-[#061716] space-y-5 animate-in zoom-in-95 duration-200">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#E3F3F0] text-[#061716] flex items-center justify-center mx-auto border border-[#0F766E]/35">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h3 id="token-modal-title" className="text-xl font-bold text-[#061716]">
            Kode Serah-Terima Pakaian
          </h3>
          <p className="text-xs text-[#3D5451] max-w-sm mx-auto">
            Tunjukkan kode ini kepada petugas di titik kumpul untuk memvalidasi dan memproses
            pakaian Anda.
          </p>
        </div>

        {/* Warning banner: Shown once! */}
        <div className="p-3 bg-amber-50/90 rounded-2xl border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Kode ini hanya ditampilkan sekali!</p>
            <p className="text-amber-800 mt-0.5">
              Simpan tangkapan layar (screenshot) atau catat 6 digit angka di bawah ini sekarang
              sebelum menutup halaman.
            </p>
          </div>
        </div>

        {/* Big 6-digit display */}
        <div className="p-6 trce-glass-tan rounded-3xl border-2 border-dashed border-[#061716]/35 text-center space-y-3">
          <p className="text-xs font-semibold text-[#3D5451] uppercase tracking-wider">
            Token 6-Digit Drop-Off
          </p>
          <div className="text-4xl sm:text-5xl font-mono font-extrabold tracking-[0.25em] text-[#061716] select-all">
            {intent.token}
          </div>
          <div className="pt-2">
            <Button
              type="button"
              variant={copied ? 'secondary' : 'outline'}
              size="sm"
              onClick={handleCopy}
              className="gap-1.5 text-xs font-medium"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#061716]" />
                  <span>Kode Berhasil Disalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Salin Kode</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Details: Garment & Destination */}
        <div className="space-y-2 text-xs trce-glass-subtle p-4 rounded-2xl text-[#061716]">
          <div className="flex justify-between items-center py-0.5">
            <span className="text-[#3D5451]">Pakaian:</span>
            <span className="font-semibold text-[#061716]">{intent.garment.name}</span>
          </div>
          <div className="flex justify-between items-center py-0.5">
            <span className="text-[#3D5451]">Kode Publik:</span>
            <span className="font-mono font-semibold text-[#061716]">
              {intent.garment.public_code}
            </span>
          </div>
          <div className="flex justify-between items-start py-0.5">
            <span className="text-[#3D5451] shrink-0">Titik Kumpul:</span>
            <span className="font-semibold text-[#061716] text-right flex items-center gap-1 justify-end">
              <MapPin className="w-3.5 h-3.5 text-[#3D5451] shrink-0" />
              <span>
                {intent.drop_point.name} ({intent.drop_point.city})
              </span>
            </span>
          </div>
          <div className="flex justify-between items-center py-0.5 border-t border-[#0F766E]/20 pt-1.5 text-[#3D5451]">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Berlaku Hingga:</span>
            </span>
            <span className="font-medium text-[#061716]">{expiresDate}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <Link href="/wardrobe" className="flex-1">
            <Button type="button" variant="default" className="w-full gap-1.5" onClick={onClose}>
              <span>Kembali ke Lemari Pakaian</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Button type="button" variant="outline" onClick={onClose} className="sm:w-auto">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
