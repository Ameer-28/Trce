import { BackLink } from '@/components/common/back-link';
import { MyListingsView } from '@/features/listings/components/my-listings-view';

export default function WardrobeListingsPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-3 pb-6 border-b border-[#0F766E]/20">
        <BackLink href="/wardrobe" label="Lemari Pakaian" className="mb-0" />
        <div className="text-[11px] font-bold tracking-widest uppercase text-[#3D5451]">
          BURSA TUKAR &amp; DONASI KOMUNITAS
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#061716] uppercase leading-[1.06]">
          Listing Saya
        </h1>
        <p className="text-sm sm:text-base text-[#3D5451] max-w-3xl leading-relaxed">
          Kelola pakaian yang Anda pasang untuk ditukar atau didonasikan, tinjau permintaan masuk,
          dan batalkan listing yang masih terbuka kapan saja.
        </p>
      </header>

      <MyListingsView />
    </div>
  );
}
