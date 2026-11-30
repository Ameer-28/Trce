import { classifyFiber } from '../../packages/shared/src/domain/classify-fiber';
import { recommendRoute } from '../../packages/shared/src/domain/recommend-route';
import type {
  CompositionSource,
  FiberType,
  GarmentCategory,
  GarmentCondition,
  GarmentStatus,
} from '../../packages/shared/src/enums';
import { OPERATOR_DROP_POINT_ID } from './seed-drop-points.js';

export interface SeedGarment {
  id: string;
  public_code: string;
  name: string;
  category: GarmentCategory;
  size: string;
  color: string;
  condition: GarmentCondition;
  composition_source: CompositionSource;
  owner_email: string;
  status: GarmentStatus;
  note?: string;
  fibers: Array<{ fiber_type: FiberType; percentage: number }>;
  // Optional batch assignment
  batch_id?: string;
  // Optional listing
  listing?: {
    id: string;
    type: 'swap' | 'donate';
    description: string;
    city: string;
    status: 'open' | 'reserved' | 'completed' | 'cancelled';
  };
}

export const DEMO_GARMENTS: SeedGarment[] = [
  // --- CELLULOSE PURE (9 items) ---
  {
    id: 'e0100000-0000-4000-8000-000000000001',
    public_code: 'TR-2K9M4P7V',
    name: 'Kaus Katun Combed 30s Basic Hitam',
    category: 'top',
    size: 'M',
    color: 'Hitam',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Kaus katun combed adem, beli 2024, kondisi masih sangat mulus.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    listing: {
      id: 'f0100000-0000-4000-8000-000000000007',
      type: 'donate',
      description: 'Donasi kaus katun combed hitam kondisi mulus, cocok untuk dipakai harian.',
      city: 'Jakarta Selatan',
      status: 'open',
    },
  },
  {
    id: 'e0100000-0000-4000-8000-000000000002',
    public_code: 'TR-3N8V5X9Q',
    name: 'Kemeja Linen Putih Kerah Shanghai',
    category: 'top',
    size: 'L',
    color: 'Putih Bersih',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Linen asli 100% serat rami alami, nyaman untuk cuaca panas.',
    fibers: [{ fiber_type: 'linen', percentage: 100 }],
    listing: {
      id: 'f0100000-0000-4000-8000-000000000008',
      type: 'donate',
      description: 'Kemeja linen putih bersih siap pakai, disumbangkan bagi yang membutuhkan.',
      city: 'Jakarta Selatan',
      status: 'open',
    },
  },
  {
    id: 'e0100000-0000-4000-8000-000000000003',
    public_code: 'TR-4P7W2M8K',
    name: 'Kemeja Katun Linen Safari Sage',
    category: 'top',
    size: 'M',
    color: 'Sage Green',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Kombinasi katun 80% dan linen 20%, sangat rapi untuk ngantor.',
    fibers: [
      { fiber_type: 'cotton', percentage: 80 },
      { fiber_type: 'linen', percentage: 20 },
    ],
    listing: {
      id: 'f0100000-0000-4000-8000-000000000001',
      type: 'swap',
      description: 'Ingin tukar kemeja safari katun linen ini dengan outer denim ukuran M/L.',
      city: 'Jakarta Selatan',
      status: 'open',
    },
  },
  {
    id: 'e0100000-0000-4000-8000-000000000004',
    public_code: 'TR-5Q6Y3N7J',
    name: 'Blus Rayon Viskosa Bunga Tropis',
    category: 'top',
    size: 'S',
    color: 'Kuning Motif',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Bahan 100% rayon viskosa selulosa regenerasi, jatuh dan dingin.',
    fibers: [{ fiber_type: 'viscose', percentage: 100 }],
    listing: {
      id: 'f0100000-0000-4000-8000-000000000002',
      type: 'donate',
      description: 'Donasi blus viskosa santai bagi yang membutuhkan. Siap kirim/ambil.',
      city: 'Jakarta Selatan',
      status: 'open',
    },
  },
  {
    id: 'e0100000-0000-4000-8000-000000000005',
    public_code: 'TR-6R5Z4P6H',
    name: 'Dress Katun Polos Navy Kancing Lepas',
    category: 'dress',
    size: 'M',
    color: 'Navy',
    condition: 'repairable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: 'Katun 100%, ada 2 kancing depan lepas tapi bahan masih sangat kuat.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
  },
  {
    id: 'e0100000-0000-4000-8000-000000000006',
    public_code: 'TR-7T4A5Q5F',
    name: 'Kaus Oblong Katun Sobek Lengan',
    category: 'top',
    size: 'XL',
    color: 'Abu Misty',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'at_drop_point',
    note: 'Katun 100% murni, sobek parah di ketiak dan leher melar.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    batch_id: 'ba111111-1111-4111-8111-111111111111',
  },
  {
    id: 'e0100000-0000-4000-8000-000000000007',
    public_code: 'TR-8V3B6R4D',
    name: 'Kemeja Katun Putih Kerah Menguning Parah',
    category: 'top',
    size: 'L',
    color: 'Putih Tulang',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'at_drop_point',
    note: 'Katun 100%, noda keringat membandel di kerah dan ketiak.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    batch_id: 'ba111111-1111-4111-8111-111111111111',
  },
  {
    id: 'e0100000-0000-4000-8000-000000000008',
    public_code: 'TR-9W2C7T3C',
    name: 'Kaus Katun Salur Robek Punggung',
    category: 'top',
    size: 'M',
    color: 'Biru Garis Putih',
    condition: 'not_wearable',
    composition_source: 'estimated',
    owner_email: 'budi@trce.demo',
    status: 'at_drop_point',
    note: 'Perkiraan katun murni 100%, robek tersangkut paku.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    batch_id: 'ba111111-1111-4111-8111-111111111111',
  },
  {
    id: 'e0100000-0000-4000-8000-000000000009',
    public_code: 'TR-A18D8V2B',
    name: 'Piyama Katun Bambu Tipis Bolong',
    category: 'other',
    size: 'L',
    color: 'Hijau Mint',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'at_drop_point',
    note: '95% katun, 5% viskosa (total selulosa 100%).',
    fibers: [
      { fiber_type: 'cotton', percentage: 95 },
      { fiber_type: 'viscose', percentage: 5 },
    ],
    batch_id: 'ba111111-1111-4111-8111-111111111111',
  },

  // --- SYNTHETIC PURE (7 items) ---
  {
    id: 'e0200000-0000-4000-8000-000000000010',
    public_code: 'TR-B27E9W1A',
    name: 'Jaket Windbreaker Polyester Navy',
    category: 'outerwear',
    size: 'L',
    color: 'Navy',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Polyester 100% tahan angin ringan, resleting lancar.',
    fibers: [{ fiber_type: 'polyester', percentage: 100 }],
    listing: {
      id: 'f0200000-0000-4000-8000-000000000009',
      type: 'swap',
      description:
        'Tukar windbreaker navy ringan dengan jaket outdoor atau kemeja flanel ukuran L.',
      city: 'Depok',
      status: 'open',
    },
  },
  {
    id: 'e0200000-0000-4000-8000-000000000011',
    public_code: 'TR-C36F1X9Z',
    name: 'Kaus Olahraga Running Jersey Dry-Fit Merah',
    category: 'top',
    size: 'M',
    color: 'Merah Terang',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'listed',
    note: 'Jersey 100% polyester cepat kering, jarang dipakai.',
    fibers: [{ fiber_type: 'polyester', percentage: 100 }],
    listing: {
      id: 'f0200000-0000-4000-8000-000000000003',
      type: 'swap',
      description: 'Tukar jersey lari polyester ini dengan celana training ukuran M.',
      city: 'Jakarta Selatan',
      status: 'open',
    },
  },
  {
    id: 'e0200000-0000-4000-8000-000000000012',
    public_code: 'TR-D45G2Y8Y',
    name: 'Rompi Parasut Outdoor Hitam',
    category: 'outerwear',
    size: 'XL',
    color: 'Hitam',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Parasut 100% nylon tahan gesek, cocok untuk motoran malam.',
    fibers: [{ fiber_type: 'nylon', percentage: 100 }],
    listing: {
      id: 'f0200000-0000-4000-8000-000000000010',
      type: 'donate',
      description:
        'Rompi outdoor nilon tahan angin siap pakai untuk didonasikan di area Tangerang.',
      city: 'Tangerang Selatan',
      status: 'open',
    },
  },
  {
    id: 'e0200000-0000-4000-8000-000000000013',
    public_code: 'TR-E54H3Z7X',
    name: 'Sweater Rajut Acrylic Hangat Mustard',
    category: 'top',
    size: 'M',
    color: 'Mustard',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Rajut 100% acrylic lembut tidak gatal di kulit.',
    fibers: [{ fiber_type: 'acrylic', percentage: 100 }],
    listing: {
      id: 'f0200000-0000-4000-8000-000000000011',
      type: 'donate',
      description: 'Sweater rajut hangat warna mustard layak pakai untuk didonasikan di Bandung.',
      city: 'Bandung',
      status: 'open',
    },
  },
  {
    id: 'e0200000-0000-4000-8000-000000000014',
    public_code: 'TR-F63J4A6W',
    name: 'Jaket Fleece Polyester Robek Parah Terbakar',
    category: 'outerwear',
    size: 'L',
    color: 'Abu Gelap',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'at_drop_point',
    note: 'Bahan 100% polyester fleece, ada lubang gosong setrika parah.',
    fibers: [{ fiber_type: 'polyester', percentage: 100 }],
    batch_id: 'ba222222-2222-4222-8222-222222222222',
  },
  {
    id: 'e0200000-0000-4000-8000-000000000015',
    public_code: 'TR-G72K5B5V',
    name: 'Kaus Jersey Bolong Puntung Rokok',
    category: 'top',
    size: 'L',
    color: 'Biru Elektrik',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'at_drop_point',
    note: '100% polyester jersey, bolong di bagian perut.',
    fibers: [{ fiber_type: 'polyester', percentage: 100 }],
    batch_id: 'ba222222-2222-4222-8222-222222222222',
  },
  {
    id: 'e0200000-0000-4000-8000-000000000016',
    public_code: 'TR-H81M6C4T',
    name: 'Celana Parasut Sobek Selangkangan Parah',
    category: 'bottom',
    size: 'M',
    color: 'Hitam',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'at_drop_point',
    note: '100% nylon parasut, sobek lebar tidak dapat diperbaiki.',
    fibers: [{ fiber_type: 'nylon', percentage: 100 }],
    batch_id: 'ba222222-2222-4222-8222-222222222222',
  },

  // --- OTHER PURE (4 items) ---
  {
    id: 'e0300000-0000-4000-8000-000000000017',
    public_code: 'TR-J92N7D3S',
    name: 'Sweater Rajut Wol Merino Cokelat',
    category: 'top',
    size: 'M',
    color: 'Cokelat Kayu',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: '100% wol merino halus, disimpan rapi dengan silica gel.',
    fibers: [{ fiber_type: 'wool', percentage: 100 }],
  },
  {
    id: 'e0300000-0000-4000-8000-000000000018',
    public_code: 'TR-K83P8E2R',
    name: 'Cardigan Wol Tebal Abu-abu',
    category: 'outerwear',
    size: 'L',
    color: 'Abu-abu',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: '95% wol murni, 5% nylon penguat rajutan.',
    fibers: [
      { fiber_type: 'wool', percentage: 95 },
      { fiber_type: 'nylon', percentage: 5 },
    ],
    listing: {
      id: 'f0300000-0000-4000-8000-000000000012',
      type: 'swap',
      description: 'Tukar cardigan rajut wol hangat dengan kemeja linen atau sweater ukuran M/L.',
      city: 'Yogyakarta',
      status: 'open',
    },
  },
  {
    id: 'e0300000-0000-4000-8000-000000000019',
    public_code: 'TR-M74Q9F1Q',
    name: 'Syal Rajut Wol Hangat Hijau Zaitun',
    category: 'other',
    size: 'Free',
    color: 'Olive Green',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Syal wol 100% rajut tangan tebal dan hangat untuk musim dingin.',
    fibers: [{ fiber_type: 'wool', percentage: 100 }],
    listing: {
      id: 'f0300000-0000-4000-8000-000000000004',
      type: 'swap',
      description:
        'Syal wol tebal, ingin ditukar dengan topi beanie wol atau syal katun motif etnik.',
      city: 'Jakarta Selatan',
      status: 'open',
    },
  },
  {
    id: 'e0300000-0000-4000-8000-000000000020',
    public_code: 'TR-N65R1G9P',
    name: 'Sweater Wol Berlubang Dimakan Ngengat',
    category: 'top',
    size: 'L',
    color: 'Maroon',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: '100% wol murni, berlubang di beberapa titik karena ngengat.',
    fibers: [{ fiber_type: 'wool', percentage: 100 }],
  },

  // --- BLEND (8 items) ---
  {
    id: 'e0400000-0000-4000-8000-000000000021',
    public_code: 'TR-P56S2H8N',
    name: 'Kaus Katun CVC 60/40 Abu Misty',
    category: 'top',
    size: 'M',
    color: 'Abu Muda',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: 'Campuran 60% katun dan 40% polyester, tidak mudah kusut.',
    fibers: [
      { fiber_type: 'cotton', percentage: 60 },
      { fiber_type: 'polyester', percentage: 40 },
    ],
  },
  {
    id: 'e0400000-0000-4000-8000-000000000022',
    public_code: 'TR-Q47T3J7M',
    name: 'Celana Denim Stretch Biru Indigo',
    category: 'bottom',
    size: '30',
    color: 'Biru Indigo',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Denim elastis 92% katun, 6% polyester, 2% elastane.',
    fibers: [
      { fiber_type: 'cotton', percentage: 92 },
      { fiber_type: 'polyester', percentage: 6 },
      { fiber_type: 'elastane', percentage: 2 },
    ],
    listing: {
      id: 'f0400000-0000-4000-8000-000000000005',
      type: 'swap',
      description:
        'Celana denim stretch masih pekat, ingin tukar celana chino non-stretch size 31.',
      city: 'Jakarta Selatan',
      status: 'open',
    },
  },
  {
    id: 'e0400000-0000-4000-8000-000000000023',
    public_code: 'TR-R38V4K6K',
    name: 'Kemeja Flannel Kotak Merah Hitam',
    category: 'top',
    size: 'L',
    color: 'Merah Kotak',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'listed',
    note: 'Flannel tebal 50% katun, 50% polyester hangat dipakai naik gunung.',
    fibers: [
      { fiber_type: 'cotton', percentage: 50 },
      { fiber_type: 'polyester', percentage: 50 },
    ],
    listing: {
      id: 'f0400000-0000-4000-8000-000000000013',
      type: 'swap',
      description: 'Ingin tukar kemeja flannel katun tebal dengan celana chino atau kaus ukuran L.',
      city: 'Bandung',
      status: 'open',
    },
  },
  {
    id: 'e0400000-0000-4000-8000-000000000024',
    public_code: 'TR-S29W5M5J',
    name: 'Jaket Hoodie TC Maroon Resleting Besi',
    category: 'outerwear',
    size: 'L',
    color: 'Maroon',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Hoodie bahan TC 65% polyester, 35% katun tebal.',
    fibers: [
      { fiber_type: 'polyester', percentage: 65 },
      { fiber_type: 'cotton', percentage: 35 },
    ],
    listing: {
      id: 'f0400000-0000-4000-8000-000000000014',
      type: 'swap',
      description:
        'Tukar jaket hoodie zip maroon mulus dengan sweater rajut atau luaran ukuran M/L.',
      city: 'Yogyakarta',
      status: 'open',
    },
  },
  {
    id: 'e0400000-0000-4000-8000-000000000025',
    public_code: 'TR-T1AX6N4H',
    name: 'Celana Kerja Wol Campuran Jahitan Lepas',
    category: 'bottom',
    size: '32',
    color: 'Hitam Polos',
    condition: 'repairable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: '70% polyester, 30% wol. Bagian keliman bawah lepas perlu dijahit ulang.',
    fibers: [
      { fiber_type: 'polyester', percentage: 70 },
      { fiber_type: 'wool', percentage: 30 },
    ],
  },
  {
    id: 'e0400000-0000-4000-8000-000000000026',
    public_code: 'TR-V2BY7P3G',
    name: 'Kaus Polos TC Kusam dan Bolong Punggung',
    category: 'top',
    size: 'M',
    color: 'Hijau Lumut',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'at_drop_point',
    note: '65% polyester, 35% katun. Bekas kena cat minyak dan sobek.',
    fibers: [
      { fiber_type: 'polyester', percentage: 65 },
      { fiber_type: 'cotton', percentage: 35 },
    ],
    batch_id: 'ba333333-3333-4333-8333-333333333333',
  },
  {
    id: 'e0400000-0000-4000-8000-000000000027',
    public_code: 'TR-W3CZ8Q2F',
    name: 'Celana Jeans Belel Sobek Total Seluruh Bagian',
    category: 'bottom',
    size: '31',
    color: 'Biru Belel',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'at_drop_point',
    note: '80% katun, 20% polyester, sobek luas bekas kerja proyek.',
    fibers: [
      { fiber_type: 'cotton', percentage: 80 },
      { fiber_type: 'polyester', percentage: 20 },
    ],
    batch_id: 'ba333333-3333-4333-8333-333333333333',
  },
  {
    id: 'e0400000-0000-4000-8000-000000000028',
    public_code: 'TR-X4DA9R1D',
    name: 'Kaus CVC Belang Luntur Bekas Kaporit (Demo Token)',
    category: 'top',
    size: 'M',
    color: 'Biru Luntur Putih',
    condition: 'not_wearable',
    composition_source: 'estimated',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: 'Kaus CVC perkiraan 60% katun 40% polyester. Memiliki token serah-terima aktif untuk demo juri.',
    fibers: [
      { fiber_type: 'cotton', percentage: 60 },
      { fiber_type: 'polyester', percentage: 40 },
    ],
  },

  // --- UNKNOWN (6 items) ---
  {
    id: 'e0500000-0000-4000-8000-000000000029',
    public_code: 'TR-Y5EB1S9C',
    name: 'Kaus Thrifting Vintage Tag Terpotong',
    category: 'top',
    size: 'L',
    color: 'Abu Gelap Motif Musik',
    condition: 'wearable',
    composition_source: 'unknown',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: 'Kaus thrifting label care sudah digunting pemilik sebelumnya, bahan lembut.',
    fibers: [],
  },
  {
    id: 'e0500000-0000-4000-8000-000000000030',
    public_code: 'TR-Z6FC2T8B',
    name: 'Rok Motif Bunga Vintage Tanpa Label',
    category: 'bottom',
    size: 'M',
    color: 'Cokelat Bunga Merah',
    condition: 'wearable',
    composition_source: 'unknown',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Rok vintage retro cantik bahan halus tidak berlabel.',
    fibers: [],
    listing: {
      id: 'f0500000-0000-4000-8000-000000000006',
      type: 'swap',
      description: 'Rok retro vintage motif bunga cantik, mau barter dengan midi skirt polos.',
      city: 'Jakarta Selatan',
      status: 'open',
    },
  },
  {
    id: 'e0500000-0000-4000-8000-000000000031',
    public_code: 'TR-07GD3V7A',
    name: 'Cardigan Rajut Tebal Lembut Tag Hilang',
    category: 'outerwear',
    size: 'Free',
    color: 'Krem Vanila',
    condition: 'repairable',
    composition_source: 'unknown',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: 'Cardigan rajut kancing longgar, tag hilang saat laundry.',
    fibers: [],
  },
  {
    id: 'e0500000-0000-4000-8000-000000000032',
    public_code: 'TR-18HE4W6Z',
    name: 'Gamis Satin Mengkilap Tanpa Care Tag',
    category: 'dress',
    size: 'XL',
    color: 'Krem Champagne',
    condition: 'wearable',
    composition_source: 'unknown',
    owner_email: 'budi@trce.demo',
    status: 'listed',
    note: 'Gamis pesta satin mengkilap warna krem, tag care label tidak ada.',
    fibers: [],
    listing: {
      id: 'f0500000-0000-4000-8000-000000000015',
      type: 'donate',
      description: 'Donasi gamis satin krem kondisi rapi untuk acara formal atau hari raya.',
      city: 'Surabaya',
      status: 'open',
    },
  },
  {
    id: 'e0500000-0000-4000-8000-000000000033',
    public_code: 'TR-29JF5X5Y',
    name: 'Kemeja Batik Lawasan Halus Sobek Ketiak',
    category: 'top',
    size: 'L',
    color: 'Cokelat Sogan',
    condition: 'not_wearable',
    composition_source: 'unknown',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: 'Batik kuno warisan kakek, kain sudah getas dan sobek di beberapa bagian.',
    fibers: [],
  },
  {
    id: 'e0500000-0000-4000-8000-000000000034',
    public_code: 'TR-3AKG6Y4X',
    name: 'Mantel Tebal Vintage Bahan Campur Aduk Rusak Parah',
    category: 'outerwear',
    size: 'XL',
    color: 'Cokelat Tua',
    condition: 'not_wearable',
    composition_source: 'unknown',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: 'Mantel tua berjamur dan sobek, bahan tebal berlapis tanpa label.',
    fibers: [],
  },
  {
    id: 'e0600000-0000-4000-8000-000000000035',
    public_code: 'TR-2B8C4F6M',
    name: 'Celana Chino Panjang Katun Khaki',
    category: 'bottom',
    size: 'L',
    color: 'Cokelat Khaki',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'listed',
    note: 'Chino katun twill 100% potongan rapi, nyaman dipakai kerja maupun kasual.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    listing: {
      id: 'f0600000-0000-4000-8000-000000000016',
      type: 'donate',
      description:
        'Celana chino katun khaki ukuran L masih sangat rapi, siap didonasikan di Surabaya.',
      city: 'Surabaya',
      status: 'open',
    },
  },
  {
    id: 'e0600000-0000-4000-8000-000000000036',
    public_code: 'TR-3D9E5G7N',
    name: 'Dress Midi Katun Polos Terracotta',
    category: 'dress',
    size: 'M',
    color: 'Merah Terakota',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Dress katun combed adem potongan A-line, warna terakota natural.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    listing: {
      id: 'f0600000-0000-4000-8000-000000000017',
      type: 'swap',
      description: 'Tukar dress midi katun warna terakota dengan atasan linen atau tunik ukuran M.',
      city: 'Bandung',
      status: 'open',
    },
  },
  // --- BRAND SHOWCASE, RESERVED/COMPLETED EXCHANGES, SEALED/HANDED_OVER BATCHES & HANDOVER DEMO ---
  {
    id: 'e0700000-0000-4000-8000-000000000001',
    public_code: 'TR-A1B2C3D4',
    name: 'Kemeja Tenun Katun Nusantara',
    category: 'top',
    size: 'M',
    color: 'Putih Tulang',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: 'Produk kurasi mitra merek Tenun Nusa Studio berbahan 100% katun mono-material.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
  },
  {
    id: 'e0700000-0000-4000-8000-000000000002',
    public_code: 'TR-5M6K3J8H',
    name: 'Jersey Lari Monofilamen Sirkular',
    category: 'top',
    size: 'L',
    color: 'Biru Cobalt',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'active',
    note: 'Jersey 100% poliester monofilamen dari mitra Sirkular Activewear, bebas elastane.',
    fibers: [{ fiber_type: 'polyester', percentage: 100 }],
  },
  {
    id: 'e0700000-0000-4000-8000-000000000003',
    public_code: 'TR-6K5J4H7G',
    name: 'Legging Kompresi Nilon Teknis',
    category: 'bottom',
    size: 'M',
    color: 'Hitam',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: 'Serat nilon murni 100% rancangan Sirkular Activewear untuk daur ulang serat sintetis.',
    fibers: [{ fiber_type: 'nylon', percentage: 100 }],
  },
  {
    id: 'e0700000-0000-4000-8000-000000000004',
    public_code: 'TR-7J4H5G6F',
    name: 'Jaket Canvas Katun Murni Bumi',
    category: 'outerwear',
    size: 'L',
    color: 'Biru Indigo',
    condition: 'repairable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'active',
    note: 'Jaket kanvas katun 100% zero-blend mitra Bumi Denim, kancing saku perlu dijahit ulang.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
  },
  {
    id: 'e0700000-0000-4000-8000-000000000005',
    public_code: 'TR-8H3G6F5E',
    name: 'Celana Selvedge Katun Organik',
    category: 'bottom',
    size: '32',
    color: 'Indigo Gelap',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'handed_over',
    note: 'Katun 100% tanpa campuran, telah diserahterimakan ke pabrik pemintalan mitra recycler.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    batch_id: 'ba777777-7777-4777-8777-777777777777',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000006',
    public_code: 'TR-9C4D2E8F',
    name: 'Tunik Linen Krem Pesisir',
    category: 'top',
    size: 'M',
    color: 'Krem Natural',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'reserved',
    note: 'Tunik 100% linen alami, sedang dalam proses serah-terima tukar dengan Budi Santoso.',
    fibers: [{ fiber_type: 'linen', percentage: 100 }],
    listing: {
      id: 'f0700000-0000-4000-8000-000000000001',
      type: 'swap',
      description:
        'Tukar tunik linen krem ukuran M dengan kemeja kasual bersih di Jakarta Selatan.',
      city: 'Jakarta Selatan',
      status: 'reserved',
    },
  },
  {
    id: 'e0700000-0000-4000-8000-000000000007',
    public_code: 'TR-8P3Q7R2S',
    name: 'Kemeja Flanel Katun Senja',
    category: 'top',
    size: 'L',
    color: 'Cokelat Bata',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'active',
    note: 'Berhasil berpindah tangan melalui donasi sirkular dari Rina Maharani ke Budi Santoso.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    listing: {
      id: 'f0700000-0000-4000-8000-000000000002',
      type: 'donate',
      description: 'Kemeja flanel katun hangat ukuran L kondisi prima, selesai diserahkan.',
      city: 'Jakarta Selatan',
      status: 'completed',
    },
  },
  {
    id: 'e0700000-0000-4000-8000-000000000008',
    public_code: 'TR-4N7V9W3X',
    name: 'Cardigan Rajut Viskosa Zaitun',
    category: 'outerwear',
    size: 'M',
    color: 'Hijau Zaitun',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'listed',
    note: 'Serat selulosa viskosa 100%, ringan untuk luaran harian.',
    fibers: [{ fiber_type: 'viscose', percentage: 100 }],
    listing: {
      id: 'f0700000-0000-4000-8000-000000000003',
      type: 'swap',
      description:
        'Tukar cardigan viskosa hijau zaitun dengan kemeja katun atau jaket kasual ukuran M/L.',
      city: 'Bandung',
      status: 'open',
    },
  },
  {
    id: 'e0700000-0000-4000-8000-000000000009',
    public_code: 'TR-2W8X5Y4Z',
    name: 'Outerwear Linen Sogan Yogyakarta',
    category: 'outerwear',
    size: 'L',
    color: 'Cokelat Sogan',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'listed',
    note: 'Campuran serat alami linen 80% dan katun 20%, cocok untuk cuaca sejuk maupun kerja.',
    fibers: [
      { fiber_type: 'linen', percentage: 80 },
      { fiber_type: 'cotton', percentage: 20 },
    ],
    listing: {
      id: 'f0700000-0000-4000-8000-000000000004',
      type: 'donate',
      description: 'Donasi luaran linen sogan buatan perajin Yogyakarta, kondisi bersih terawat.',
      city: 'Yogyakarta',
      status: 'open',
    },
  },
  {
    id: 'e0700000-0000-4000-8000-000000000010',
    public_code: 'TR-3Y6Z9A2B',
    name: 'Sweater Wol Merino Hangat',
    category: 'top',
    size: 'L',
    color: 'Abu Slate',
    condition: 'wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'listed',
    note: 'Wol murni 100% lembut tanpa gatal.',
    fibers: [{ fiber_type: 'wool', percentage: 100 }],
    listing: {
      id: 'f0700000-0000-4000-8000-000000000005',
      type: 'swap',
      description: 'Tukar sweater wol merino abu hangat ukuran L untuk dipakai kembali.',
      city: 'Semarang',
      status: 'open',
    },
  },
  {
    id: 'e0700000-0000-4000-8000-000000000011',
    public_code: 'TR-6F9G3H2J',
    name: 'Kemeja Kerja Label Terpotong',
    category: 'top',
    size: 'L',
    color: 'Biru Muda',
    condition: 'not_wearable',
    composition_source: 'unknown',
    owner_email: 'budi@trce.demo',
    status: 'at_drop_point',
    note: 'Label komposisi hilang; masuk batch sortasi manual tersegel.',
    fibers: [],
    batch_id: 'ba444444-4444-4444-8444-444444444444',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000012',
    public_code: 'TR-7G2H4J8K',
    name: 'Jaket Musim Hujan Tanpa Label',
    category: 'outerwear',
    size: 'XL',
    color: 'Hijau Tua',
    condition: 'not_wearable',
    composition_source: 'unknown',
    owner_email: 'consumer@trce.demo',
    status: 'at_drop_point',
    note: 'Pelapis tahan air mengelupas, label hilang; dialokasikan ke sortasi manual.',
    fibers: [],
    batch_id: 'ba444444-4444-4444-8444-444444444444',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000013',
    public_code: 'TR-8M5N2P7Q',
    name: 'Kaus Katun Pudar Pasca Pakai',
    category: 'top',
    size: 'M',
    color: 'Abu Pudar',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'at_drop_point',
    note: 'Katun 100% terverifikasi label untuk daur ulang selulosa mekanis.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    batch_id: 'ba555555-5555-4555-8555-555555555555',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000014',
    public_code: 'TR-9N4P6Q3R',
    name: 'Celana Chino Katun Robek',
    category: 'bottom',
    size: '31',
    color: 'Khaki',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'at_drop_point',
    note: 'Katun 100% sobek lutut, siap dicacah menjadi pulp selulosa.',
    fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    batch_id: 'ba555555-5555-4555-8555-555555555555',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000015',
    public_code: 'TR-2P7Q8R5S',
    name: 'Kemeja Linen Kusut Usang',
    category: 'top',
    size: 'L',
    color: 'Putih',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'at_drop_point',
    note: 'Linen 100% dengan noda permanen, disegel di batch selulosa murni.',
    fibers: [{ fiber_type: 'linen', percentage: 100 }],
    batch_id: 'ba555555-5555-4555-8555-555555555555',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000016',
    public_code: 'TR-3Q8R9S6T',
    name: 'Jersey Latihan Poliester Melar',
    category: 'top',
    size: 'M',
    color: 'Merah Marun',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'at_drop_point',
    note: 'Poliester 100% kerah rusak, masuk batch daur ulang termal rPET.',
    fibers: [{ fiber_type: 'polyester', percentage: 100 }],
    batch_id: 'ba666666-6666-4666-8666-666666666666',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000017',
    public_code: 'TR-4R9S2T7V',
    name: 'Jaket Parasut Nilon Sobek',
    category: 'outerwear',
    size: 'L',
    color: 'Navy',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'at_drop_point',
    note: 'Nilon 100% ritsleting patah dan robek punggung, siap peletisasi.',
    fibers: [{ fiber_type: 'nylon', percentage: 100 }],
    batch_id: 'ba666666-6666-4666-8666-666666666666',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000018',
    public_code: 'TR-5S2T3V8W',
    name: 'Piyama Viskosa Rusak Total',
    category: 'dress',
    size: 'M',
    color: 'Cream',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'handed_over',
    note: 'Viskosa 100% sudah diserahkan ke fasilitas daur ulang selulosa.',
    fibers: [{ fiber_type: 'viscose', percentage: 100 }],
    batch_id: 'ba777777-7777-4777-8777-777777777777',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000019',
    public_code: 'TR-6T3V4W9X',
    name: 'Seragam Poly-Cotton 65/35 Pudar',
    category: 'top',
    size: 'L',
    color: 'Biru Tua',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'handed_over',
    note: 'Campuran katun 65% + poliester 35% telah diserahkan untuk downcycling panel insulasi.',
    fibers: [
      { fiber_type: 'cotton', percentage: 65 },
      { fiber_type: 'polyester', percentage: 35 },
    ],
    batch_id: 'ba888888-8888-4888-8888-888888888888',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000020',
    public_code: 'TR-7V4W5X2Y',
    name: 'Hoodie Fleece Campuran Sobek',
    category: 'outerwear',
    size: 'XL',
    color: 'Abu Tua',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'handed_over',
    note: 'Fleece campuran katun-poliester sudah diserahkan ke mitra daur ulang Bandung.',
    fibers: [
      { fiber_type: 'cotton', percentage: 55 },
      { fiber_type: 'polyester', percentage: 45 },
    ],
    batch_id: 'ba888888-8888-4888-8888-888888888888',
  },
  {
    id: 'e0700000-0000-4000-8000-000000000021',
    public_code: 'TR-5P8R2K4W',
    name: 'Kaus Linen Usang Siap Setor',
    category: 'top',
    size: 'M',
    color: 'Hijau Sage',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'consumer@trce.demo',
    status: 'active',
    note: 'Linen 100% murni dengan token serah-terima aktif 385192 siap dipindai petugas.',
    fibers: [{ fiber_type: 'linen', percentage: 100 }],
  },
  {
    id: 'e0700000-0000-4000-8000-000000000022',
    public_code: 'TR-7N3M9V6C',
    name: 'Kemeja Poly-Cotton Pudar Siap Setor',
    category: 'top',
    size: 'L',
    color: 'Abu Slate',
    condition: 'not_wearable',
    composition_source: 'label',
    owner_email: 'budi@trce.demo',
    status: 'active',
    note: 'Campuran katun 60% / poliester 40% dengan token serah-terima aktif 619405 di Tebet Eco Park.',
    fibers: [
      { fiber_type: 'cotton', percentage: 60 },
      { fiber_type: 'polyester', percentage: 40 },
    ],
  },
];

export function validateAllGarments(): void {
  for (const g of DEMO_GARMENTS) {
    const computedClass = classifyFiber(g.composition_source, g.fibers);
    const rec = recommendRoute({
      condition: g.condition,
      fiber_class: computedClass,
      composition_source: g.composition_source,
      verified: false,
    });

    if (g.fibers.length > 0) {
      const total = g.fibers.reduce((sum, f) => sum + f.percentage, 0);
      if (total !== 100) {
        throw new Error(`Garment ${g.public_code} has fiber total ${total}% != 100%`);
      }
    }

    // Validate that public code is Crockford Base32
    if (!/^TR-[0-9A-HJKMNP-TV-Z]{8}$/.test(g.public_code)) {
      throw new Error(`Garment ${g.public_code} has invalid public code format`);
    }

    console.log(
      `✓ [${g.public_code}] "${g.name.slice(0, 30)}..." -> class: ${computedClass}, route: ${rec.route} (${rec.confidence})`,
    );
  }
}

export function generateGarmentsSQL(emailToUserId: Map<string, string>): string {
  const sqlLines: string[] = [];
  sqlLines.push(`\n-- 4. Garments & Fibers (${DEMO_GARMENTS.length} Pakaian)`);

  for (const g of DEMO_GARMENTS) {
    const ownerId = emailToUserId.get(g.owner_email);
    const createdById =
      g.id === 'e0700000-0000-4000-8000-000000000007'
        ? (emailToUserId.get('consumer@trce.demo') ?? ownerId)
        : ownerId;
    const fiberClass = classifyFiber(g.composition_source, g.fibers);

    sqlLines.push(`
INSERT INTO public.garments (
  id, public_code, owner_id, name, category, size, color, condition,
  composition_source, fiber_class, status, note, created_at, updated_at
) VALUES (
  '${g.id}',
  '${g.public_code}',
  '${ownerId}',
  '${g.name.replace(/'/g, "''")}',
  '${g.category}',
  '${g.size}',
  '${g.color}',
  '${g.condition}',
  '${g.composition_source}',
  '${fiberClass}',
  '${g.status}',
  ${g.note ? `'${g.note.replace(/'/g, "''")}'` : 'NULL'},
  now() - interval '5 days',
  now()
) ON CONFLICT (id) DO UPDATE SET
  owner_id = EXCLUDED.owner_id,
  status = EXCLUDED.status,
  condition = EXCLUDED.condition,
  fiber_class = EXCLUDED.fiber_class;

INSERT INTO public.custody_events (
  garment_id, event_type, actor_id, metadata, created_at
)
SELECT
  '${g.id}',
  'created',
  '${createdById}',
  jsonb_build_object('source', '${g.composition_source}', 'note', 'Seed awal demo'),
  now() - interval '5 days'
WHERE NOT EXISTS (
  SELECT 1 FROM public.custody_events
  WHERE garment_id = '${g.id}' AND event_type = 'created'
);
`);

    for (const f of g.fibers) {
      sqlLines.push(`
INSERT INTO public.garment_fibers (garment_id, fiber_type, percentage)
VALUES ('${g.id}', '${f.fiber_type}', ${f.percentage})
ON CONFLICT (garment_id, fiber_type) DO UPDATE SET percentage = EXCLUDED.percentage;
`);
    }

    if (g.batch_id || g.status === 'at_drop_point' || g.status === 'handed_over') {
      sqlLines.push(`
INSERT INTO public.custody_events (
  garment_id, event_type, actor_id, drop_point_id, metadata, created_at
)
SELECT
  '${g.id}',
  'dropped_off',
  '${emailToUserId.get('collector@trce.demo')}',
  '${OPERATOR_DROP_POINT_ID}',
  jsonb_build_object('source', 'seed_demo'),
  now() - interval '2 days'
WHERE NOT EXISTS (
  SELECT 1 FROM public.custody_events
  WHERE garment_id = '${g.id}' AND event_type = 'dropped_off'
);
`);
    }

    // If garment is in a batch
    if (g.batch_id) {
      sqlLines.push(`
INSERT INTO public.batch_items (batch_id, garment_id, added_at)
VALUES ('${g.batch_id}', '${g.id}', now() - interval '1 day')
ON CONFLICT (batch_id, garment_id) DO NOTHING;

INSERT INTO public.custody_events (
  garment_id, event_type, actor_id, drop_point_id, batch_id, metadata, created_at
)
SELECT
  '${g.id}',
  'batched',
  '${emailToUserId.get('collector@trce.demo')}',
  '${OPERATOR_DROP_POINT_ID}',
  '${g.batch_id}',
  jsonb_build_object('auto_batched', true),
  now() - interval '1 day'
WHERE NOT EXISTS (
  SELECT 1 FROM public.custody_events
  WHERE garment_id = '${g.id}' AND event_type = 'batched'
);
`);

      if (g.status === 'handed_over') {
        sqlLines.push(`
INSERT INTO public.custody_events (
  garment_id, event_type, actor_id, drop_point_id, batch_id, metadata, created_at
)
SELECT
  '${g.id}',
  'batch_handed_over',
  '${emailToUserId.get('collector@trce.demo')}',
  '${OPERATOR_DROP_POINT_ID}',
  '${g.batch_id}',
  jsonb_build_object('source', 'seed_demo'),
  now() - interval '6 hours'
WHERE NOT EXISTS (
  SELECT 1 FROM public.custody_events
  WHERE garment_id = '${g.id}' AND event_type = 'batch_handed_over'
);
`);
      }
    }
  }

  return sqlLines.join('\n');
}
