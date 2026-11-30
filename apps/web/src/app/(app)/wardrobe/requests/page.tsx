import { BackLink } from '@/components/common/back-link';
import { ExchangeRequestsView } from '@/features/listings/components/exchange-requests-view';

export default function WardrobeRequestsPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-3 pb-6 border-b border-[#0F766E]/20">
        <BackLink className="mb-0" />
        <div className="text-[11px] font-bold tracking-widest uppercase text-[#3D5451]">
          BURSA TUKAR &amp; DONASI KOMUNITAS
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#061716] uppercase leading-[1.06]">
          Riwayat Permintaan Pertukaran
        </h1>
        <p className="text-sm sm:text-base text-[#3D5451] max-w-3xl leading-relaxed">
          Pantau status permintaan pakaian yang Anda ajukan dan konfirmasikan penerimaan pakaian
          setelah serah terima selesai.
        </p>
      </header>

      <ExchangeRequestsView />
    </div>
  );
}
