'use client';

import * as React from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { CheckCircle, Clock, ExternalLink, Inbox, Loader2, Send, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { apiClient, ApiClientError } from '@/lib/api-client';

export interface MyExchangeRequestItem {
  id: string;
  listing_id: string;
  requester_id: string;
  message: string | null;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
  created_at: string;
  resolved_at: string | null;
  requester: {
    id: string;
    display_name: string;
    city: string | null;
  };
  listing: {
    id: string;
    type: 'swap' | 'donate';
    city: string;
    status: string;
    garment: {
      id: string;
      public_code: string;
      name: string;
      category: string;
      size: string | null;
    };
  };
}

export function ExchangeRequestsView() {
  const [requests, setRequests] = React.useState<MyExchangeRequestItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [confirmingId, setConfirmingId] = React.useState<string | null>(null);

  const fetchMyRequests = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiClient<{ data: MyExchangeRequestItem[] }>('/v1/exchange-requests/my');
      setRequests(res.data || []);
    } catch {
      toast.error('Gagal memuat permintaan Anda.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchMyRequests();
  }, [fetchMyRequests]);

  const handleConfirmReceipt = async (requestId: string, garmentName: string) => {
    setConfirmingId(requestId);
    try {
      await apiClient(`/v1/exchange-requests/${requestId}/confirm-receipt`, {
        method: 'POST',
      });

      toast.success('Penerimaan Berhasil Dikonfirmasi!', {
        description: `Pakaian "${garmentName}" kini resmi menjadi milik Anda dan telah masuk ke Lemari Pakaian Anda.`,
      });

      fetchMyRequests();
    } catch (err) {
      if (err instanceof ApiClientError) {
        toast.error('Gagal mengonfirmasi penerimaan', {
          description: err.message,
        });
      } else {
        toast.error('Terjadi kesalahan yang tidak terduga.');
      }
    } finally {
      setConfirmingId(null);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    try {
      await apiClient(`/v1/exchange-requests/${requestId}/cancel`, {
        method: 'POST',
      });

      toast.success('Permintaan berhasil dibatalkan.');
      fetchMyRequests();
    } catch (err) {
      if (err instanceof ApiClientError) {
        toast.error(err.message);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center text-center trce-glass rounded-3xl">
        <Loader2 className="w-8 h-8 text-[#061716] animate-spin mb-3" />
        <p className="text-xs font-bold uppercase tracking-wider text-[#3D5451]">
          Memuat riwayat permintaan Anda...
        </p>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl border-2 border-dashed border-[#0F766E]/40 trce-glass">
        <div className="h-14 w-14 rounded-2xl bg-[#061716] flex items-center justify-center text-white shadow-sm mb-4">
          <Inbox className="h-7 w-7" />
        </div>
        <h2 className="text-lg font-black uppercase tracking-tight text-[#061716]">
          Belum Ada Permintaan
        </h2>
        <p className="mt-2 text-sm text-[#3D5451] max-w-md">
          Anda belum mengajukan permintaan tukar atau donasi pakaian. Jelajahi pakaian yang tersedia
          di katalog komunitas.
        </p>
        <div className="mt-6">
          <Link href="/wardrobe/explore">
            <Button
              variant="default"
              className="gap-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] text-white text-xs font-bold uppercase tracking-widest"
            >
              <Send className="w-4 h-4" />
              <span>Jelajah Pakaian Sekarang</span>
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {requests.map((item) => {
        const isAccepted = item.status === 'accepted';
        const isPending = item.status === 'pending';
        const isCompleted = item.status === 'completed';

        return (
          <Card
            key={item.id}
            className={`rounded-3xl overflow-hidden transition-all trce-glass ${
              isAccepted
                ? 'ring-2 ring-[#061716]/70 border-[#061716]/50'
                : 'hover:border-[#0F766E]/60'
            }`}
          >
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono text-white bg-[#061716] px-2.5 py-0.5 rounded-full font-bold mb-1.5 inline-block">
                    {item.listing?.garment?.public_code}
                  </span>
                  <h3 className="font-black text-base text-[#061716] tracking-tight">
                    {item.listing?.garment?.name}
                  </h3>
                  <p className="text-xs text-[#3D5451] mt-0.5">
                    Lokasi: {item.listing?.city} • Tipe:{' '}
                    <span className="capitalize font-semibold text-[#061716]">
                      {item.listing?.type === 'swap' ? 'Tukar' : 'Donasi'}
                    </span>
                  </p>
                </div>

                <Badge
                  variant={
                    isCompleted
                      ? 'success'
                      : isAccepted
                        ? 'success'
                        : isPending
                          ? 'warning'
                          : 'secondary'
                  }
                  className="gap-1 text-xs rounded-full"
                >
                  {isCompleted ? (
                    <>
                      <CheckCircle className="w-3 h-3" /> Kepemilikan Berpindah
                    </>
                  ) : isAccepted ? (
                    <>
                      <CheckCircle className="w-3 h-3" /> Disetujui Pemilik
                    </>
                  ) : isPending ? (
                    <>
                      <Clock className="w-3 h-3" /> Menunggu Persetujuan
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3 h-3" /> {item.status}
                    </>
                  )}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-3 pb-3 text-xs">
              {item.message && (
                <div className="p-3 trce-glass-subtle rounded-2xl text-[#061716] italic">
                  &quot;{item.message}&quot;
                </div>
              )}

              {/* Action Banner when Accepted */}
              {isAccepted && (
                <div className="p-4 rounded-2xl trce-glass-dark text-white space-y-2.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider text-[#FF7A4D]">
                    <CheckCircle className="w-4 h-4" />
                    Permintaan Anda Telah Disetujui!
                  </div>
                  <p className="text-xs text-white/80 leading-relaxed">
                    Pemilik telah menyetujui pertukaran/donasi ini. Silakan temui pemilik atau
                    terima kiriman pakaian. Setelah pakaian fisik berada di tangan Anda, klik tombol
                    konfirmasi di bawah untuk memindahkan paspor pakaian ke lemari Anda.
                  </p>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    disabled={confirmingId === item.id}
                    onClick={() => handleConfirmReceipt(item.id, item.listing?.garment?.name)}
                    className="w-full sm:w-auto rounded-xl bg-[#FF7A4D] text-[#061716] hover:bg-[#F26434] gap-2 text-xs font-bold uppercase tracking-wider"
                  >
                    {confirmingId === item.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Memproses Pemindahan...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" /> Saya Sudah Menerima Pakaian Ini
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>

            <CardFooter className="pt-3 border-t border-[#0F766E]/20 flex items-center justify-between text-xs text-[#3D5451]">
              <span>
                Diajukan pada{' '}
                {new Date(item.created_at).toLocaleDateString('id-ID', {
                  dateStyle: 'medium',
                })}
              </span>

              <div className="flex items-center gap-3">
                <Link
                  href={`/wardrobe/g/${item.listing?.garment?.public_code}`}
                  className="inline-flex items-center gap-1 text-[#061716] hover:underline font-bold uppercase tracking-wider"
                >
                  <ExternalLink className="w-3 h-3" /> Paspor
                </Link>

                {isPending && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCancelRequest(item.id)}
                    className="text-[#3D5451] hover:text-red-700 text-xs h-7 px-2 rounded-xl"
                  >
                    Batalkan
                  </Button>
                )}
              </div>
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
