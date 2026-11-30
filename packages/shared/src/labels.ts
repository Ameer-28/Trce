import type {
  BatchStatus,
  CompositionSource,
  DropPointType,
  FiberClass,
  FiberType,
  GarmentCategory,
  GarmentCondition,
  GarmentStatus,
  ListingType,
  RouteType,
  UserRole,
} from './enums';


import type { RouteConfidence, RouteReasonId } from './domain/recommend-route';

export const FIBER_TYPE_LABELS: Record<FiberType, string> = {
  cotton: 'Katun',
  linen: 'Linen',
  viscose: 'Viskosa / Rayon',
  polyester: 'Poliester',
  nylon: 'Nilon',
  acrylic: 'Akrilik',
  wool: 'Wol',
  elastane: 'Elastane / Spandex',
  other: 'Serat Lainnya',
};

export const FIBER_CLASS_LABELS: Record<FiberClass, { title: string; description: string }> = {
  cellulose_pure: {
    title: 'Serat Selulosa Murni',
    description: 'Komposisi katun/linen/viskosa ≥ 95% tanpa elastane, siap daur ulang serat selulosa.',
  },
  synthetic_pure: {
    title: 'Serat Sintetis Murni',
    description: 'Tunggal sintetis (poliester/nilon/akrilik) ≥ 95%, bernilai tinggi untuk daur ulang polimer.',
  },
  other_pure: {
    title: 'Serat Alami Lainnya',
    description: 'Serat hewani atau jenis tunggal lainnya ≥ 95%.',
  },
  blend: {
    title: 'Campuran Serat (Blend)',
    description: 'Kombinasi multi-serat atau mengandung elastane, diarahkan untuk produk downcycling.',
  },
  unknown: {
    title: 'Komposisi Tidak Diketahui',
    description: 'Perlu pemeriksaan dan verifikasi fisik manual di titik kumpul.',
  },
};

export const ROUTE_LABELS: Record<
  RouteType,
  { title: string; badge: string; description: string }
> = {
  reuse: {
    title: 'Pakai Ulang (Tukar / Donasi)',
    badge: 'Pakai Ulang',
    description: 'Pakaian masih layak pakai untuk ditukarkan atau disumbangkan ke pemilik baru.',
  },
  repair: {
    title: 'Perbaikan / Permak',
    badge: 'Perbaikan',
    description: 'Pakaian memiliki kerusakan ringan yang masih bernilai untuk diperbaiki di bengkel jahit.',
  },
  recycle_cellulose: {
    title: 'Daur Ulang Serat Selulosa',
    badge: 'Daur Ulang Selulosa',
    description: 'Diproses menjadi benang atau bubur serat selulosa daur ulang.',
  },
  recycle_synthetic: {
    title: 'Daur Ulang Serat Sintetis',
    badge: 'Daur Ulang Sintetis',
    description: 'Dilelehkan dan diproses kembali menjadi serat polimer atau pelet rPET.',
  },
  downcycle_blend: {
    title: 'Upcycle / Downcycle Bahan Campuran',
    badge: 'Upcycle / Downcycle',
    description: 'Dipotong dan dicacah menjadi bahan insulasi, kain majun, atau produk kerajinan lapis kedua.',
  },
  manual_sort: {
    title: 'Sortir Manual di Titik Kumpul',
    badge: 'Sortir Manual',
    description: 'Memerlukan pemeriksaan fisik oleh operator titik kumpul sebelum pengelompokan.',
  },
};

export const ROUTE_REASON_TEXTS: Record<RouteReasonId, string> = {
  wearable_reuse:
    'Pakaian masih dalam kondisi layak pakai. Pilihan terbaik untuk lingkungan adalah memperpanjang masa pakainya lewat pertukaran atau donasi.',
  repairable_repair:
    'Pakaian memerlukan perbaikan ringan (seperti kancing lepas atau jahitan sobek). Memperbaiki pakaian menjaga fungsinya tetap bernilai tinggi.',
  cellulose_pure_recycle:
    'Pakaian tidak layak pakai tetapi memiliki kemurnian serat selulosa (katun/linen/viskosa) ≥ 95% yang terverifikasi, memenuhi syarat daur ulang serat murni.',
  synthetic_pure_recycle:
    'Pakaian tidak layak pakai tetapi memiliki kemurnian serat sintetis tunggal ≥ 95% yang terverifikasi, siap diproses daur ulang daur polimer murni.',
  blend_downcycle:
    'Pakaian berbahan serat campuran atau mengandung elastane sulit dipisahkan secara kimiawi/mekanis, sehingga dialirkan ke rute downcycle (kain perca, insulasi, majun).',
  other_pure_manual_sort:
    'Pakaian berbahan serat khusus seperti wol memerlukan penanganan dan penyortiran manual oleh mitra daur ulang khusus.',
  untrusted_manual_sort:
    'Data komposisi masih perkiraan dan belum diverifikasi labelnya. Untuk mencegah kontaminasi batch daur ulang murni, pakaian perlu disortir manual di titik kumpul.',
  unknown_manual_sort:
    'Komposisi bahan tidak diketahui. Bawa pakaian ke titik kumpul agar operator dapat memeriksa fisiknya.',
};

export const ROUTE_REASONS = ROUTE_REASON_TEXTS;


export const CONFIDENCE_LABELS: Record<RouteConfidence, { title: string; color: string }> = {
  high: { title: 'Tinggi', color: 'emerald' },
  medium: { title: 'Sedang', color: 'amber' },
  low: { title: 'Rendah (Butuh Verifikasi)', color: 'stone' },
};

export const CONDITION_LABELS: Record<GarmentCondition, string> = {
  wearable: 'Layak Pakai',
  repairable: 'Perlu Perbaikan',
  not_wearable: 'Tidak Layak Pakai',
};

export const CATEGORY_LABELS: Record<GarmentCategory, string> = {
  top: 'Atasan',
  bottom: 'Bawahan',
  dress: 'Gaun / Terusan',
  outerwear: 'Luaran / Jaket',
  other: 'Lainnya',
};

export const COMPOSITION_SOURCE_LABELS: Record<CompositionSource, string> = {
  label: 'Label Pakaian',
  estimated: 'Perkiraan Pengguna',
  unknown: 'Tidak Diketahui',
};

export const GARMENT_STATUS_LABELS: Record<GarmentStatus, string> = {
  active: 'Di Lemari',
  listed: 'Dipasang Tukar/Donasi',
  reserved: 'Dalam Proses Serah Terima',
  at_drop_point: 'Di Titik Kumpul',
  handed_over: 'Diterima Recycler',
};

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  swap: 'Tukar',
  donate: 'Donasi',
};

export const DROP_POINT_TYPE_LABELS: Record<DropPointType, string> = {
  drop_box: 'Drop Box Tekstil',
  bank_sampah: 'Bank Sampah',
  community: 'Komunitas Lingkungan',
  repair_workshop: 'Bengkel Jahit / Permak',
  thrift_partner: 'Mitra Toko Bekas (Thrift)',
  recycler: 'Fasilitas Daur Ulang',
};

export const BATCH_STATUS_LABELS: Record<BatchStatus, string> = {
  open: 'Batch Terbuka (Open)',
  sealed: 'Disegel (Sealed)',
  handed_over: 'Diserahkan ke Recycler',
};

export const ROLE_LABELS: Record<
  UserRole,
  { title: string; badge: string; description: string }
> = {
  consumer: {
    title: 'Konsumen',
    badge: 'Konsumen',
    description: 'Pengguna lemari pakaian digital dan penukar/pendonor pakaian.',
  },
  collector: {
    title: 'Petugas Titik Kumpul',
    badge: 'Petugas',
    description: 'Petugas operator titik kumpul yang memverifikasi dan mengelompokkan pakaian.',
  },
  admin: {
    title: 'Administrator',
    badge: 'Admin',
    description: 'Pengelola master data titik kumpul dan peran pengguna platform.',
  },
};



