'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowRight, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { apiClient, ApiClientError } from '@/lib/api-client';

interface ExchangeRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  listingId: string;
  garmentName: string;
  listingType: 'swap' | 'donate';
  ownerName: string;
}

export function ExchangeRequestModal({
  isOpen,
  onClose,
  listingId,
  garmentName,
  listingType,
  ownerName,
}: ExchangeRequestModalProps) {
  const router = useRouter();
  const [message, setMessage] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !isMounted) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await apiClient(`/v1/listings/${listingId}/requests`, {
        method: 'POST',
        body: JSON.stringify({ message: message.trim() || null }),
      });

      toast.success('Permintaan berhasil dikirim!', {
        description: `Pemilik (${ownerName}) telah menerima permintaan Anda. Pantau di halaman permintaan.`,
      });

      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 401) {
          toast.error('Silakan masuk terlebih dahulu untuk mengajukan permintaan.');
          router.push(`/login?redirect=/explore`);
          return;
        }
        toast.error('Gagal mengajukan permintaan', {
          description: err.message,
        });
      } else {
        toast.error('Terjadi kesalahan yang tidak terduga.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#061716]/55 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        className="w-full max-w-md rounded-3xl trce-glass p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#0F766E]/20">
          <div className="flex items-center gap-2 text-[#061716]">
            <Send className="w-5 h-5" />
            <h2 id="request-modal-title" className="text-lg font-bold text-[#061716]">
              {listingType === 'swap' ? 'Ajukan Pertukaran' : 'Ajukan Permintaan Donasi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela modal"
            className="rounded-xl p-1.5 text-[#3D5451] hover:text-[#061716] hover:bg-white/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="p-3 trce-glass-subtle rounded-2xl text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-[#3D5451]">Pakaian:</span>
              <span className="font-semibold text-[#061716]">{garmentName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#3D5451]">Pemilik:</span>
              <span className="font-medium text-[#061716]">{ownerName}</span>
            </div>
          </div>

          <div>
            <label htmlFor="message" className="block text-sm font-semibold text-[#061716] mb-1">
              Pesan untuk Pemilik{' '}
              <span className="text-[#3D5451] font-normal">(opsional, maks 200 kar.)</span>
            </label>
            <Textarea
              id="message"
              rows={3}
              maxLength={200}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                listingType === 'swap'
                  ? 'Contoh: Halo! Saya punya kemeja katun ukuran L yang siap ditukar dengan pakaian ini.'
                  : 'Contoh: Halo! Saya sangat membutuhkan pakaian ini untuk adik saya. Terima kasih banyak.'
              }
            />
            <div className="text-right text-xs text-[#3D5451] mt-1">{message.length}/200</div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#0F766E]/20">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" variant="default" disabled={isSubmitting} className="gap-1.5">
              {isSubmitting ? 'Mengirim...' : 'Kirim Permintaan'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
