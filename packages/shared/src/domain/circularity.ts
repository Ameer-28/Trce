/**
 * Domain Logic: Gamifikasi & Lencana Sirkularitas (T-206)
 *
 * Aturan penting:
 * - Dilarang keras mengarang angka emisi karbon atau klaim penghematan air (PRD Â§1.5).
 * - Perhitungan poin dan lencana murni berbasis pada aksi nyata pengguna:
 *   pendataan pakaian, verifikasi label fisik, pakaian serat murni, tukar/donasi,
 *   dan penyerahan ke titik kumpul sirkular.
 */

export type BadgeId =
  | 'first_garment'
  | 'wardrobe_curator'
  | 'label_detective'
  | 'pure_fiber'
  | 'circular_hero'
  | 'sharing_champion';

export interface CircularityBadge {
  id: BadgeId;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  criteria: string;
}

export interface CircularityLevel {
  tier: number;
  title: string;
  current_points: number;
  next_tier_points: number | null;
  progress_percent: number;
}

export interface UserCircularityInput {
  total_garments: number;
  label_verified_garments: number;
  pure_fiber_garments: number;
  recycled_garments: number;
  shared_garments: number;
}

export interface UserCircularityResult {
  points: number;
  level: CircularityLevel;
  badges: CircularityBadge[];
  summary: UserCircularityInput;
}

export const CIRCULARITY_TIERS = [
  { tier: 1, title: 'Pemula Sirkular', minPoints: 0, maxPoints: 49 },
  { tier: 2, title: 'Penyelamat Serat', minPoints: 50, maxPoints: 149 },
  { tier: 3, title: 'Pejuang Sirkular', minPoints: 150, maxPoints: 299 },
  { tier: 4, title: 'Pelopor Nol Limbah', minPoints: 300, maxPoints: null },
] as const;

export const BADGE_DEFINITIONS: Record<
  BadgeId,
  { title: string; description: string; icon: string; criteria: string }
> = {
  first_garment: {
    title: 'Pencatat Pertama',
    description: 'Mendaftarkan Kartu Pakaian digital pertama ke dalam lemari.',
    icon: 'Sparkles',
    criteria: 'Minimal 1 pakaian terdaftar',
  },
  wardrobe_curator: {
    title: 'Kurator Lemari',
    description: 'Mendata koleksi lemari pakaian secara terstruktur dan transparan.',
    icon: 'Boxes',
    criteria: 'Minimal 5 pakaian terdaftar',
  },
  label_detective: {
    title: 'Pencatat Akurat',
    description: 'Mendaftarkan pakaian dengan label fisik asli atau diverifikasi petugas.',
    icon: 'Tag',
    criteria: 'Minimal 1 pakaian dengan komposisi label terverifikasi',
  },
  pure_fiber: {
    title: 'Pelindung Serat Murni',
    description: 'Memiliki pakaian berserat murni tanpa kontaminan sintetis/campuran.',
    icon: 'Layers',
    criteria: 'Minimal 1 pakaian kelas selulosa/sintetis murni',
  },
  circular_hero: {
    title: 'Pahlawan Daur Ulang',
    description: 'Menyerahkan pakaian ke titik kumpul atau fasilitas daur ulang mitra.',
    icon: 'Recycle',
    criteria: 'Minimal 1 pakaian diserahkan ke titik kumpul / daur ulang',
  },
  sharing_champion: {
    title: 'Pejuang Berbagi',
    description: 'Memperpanjang usia pakai pakaian lewat listing barter atau donasi.',
    icon: 'HeartHandshake',
    criteria: 'Minimal 1 pakaian dipasang di tukar/donasi',
  },
};

/**
 * Menghitung level pengguna berdasarkan total poin sirkularitas.
 */
export function calculateLevel(points: number): CircularityLevel {
  const safePoints = Math.max(0, Math.floor(points));

  if (safePoints >= 300) {
    return {
      tier: 4,
      title: 'Pelopor Nol Limbah',
      current_points: safePoints,
      next_tier_points: null,
      progress_percent: 100,
    };
  }

  if (safePoints >= 150) {
    const range = 300 - 150;
    const currentInRange = safePoints - 150;
    const progress_percent = Math.min(100, Math.round((currentInRange / range) * 100));
    return {
      tier: 3,
      title: 'Pejuang Sirkular',
      current_points: safePoints,
      next_tier_points: 300,
      progress_percent,
    };
  }

  if (safePoints >= 50) {
    const range = 150 - 50;
    const currentInRange = safePoints - 50;
    const progress_percent = Math.min(100, Math.round((currentInRange / range) * 100));
    return {
      tier: 2,
      title: 'Penyelamat Serat',
      current_points: safePoints,
      next_tier_points: 150,
      progress_percent,
    };
  }

  const range = 50;
  const progress_percent = Math.min(100, Math.round((safePoints / range) * 100));
  return {
    tier: 1,
    title: 'Pemula Sirkular',
    current_points: safePoints,
    next_tier_points: 50,
    progress_percent,
  };
}

/**
 * Menghitung skor poin sirkularitas, penentuan level, dan status perolehan lencana.
 */
export function calculateCircularity(input: UserCircularityInput): UserCircularityResult {
  const safeInput: UserCircularityInput = {
    total_garments: Math.max(0, Math.floor(input.total_garments || 0)),
    label_verified_garments: Math.max(0, Math.floor(input.label_verified_garments || 0)),
    pure_fiber_garments: Math.max(0, Math.floor(input.pure_fiber_garments || 0)),
    recycled_garments: Math.max(0, Math.floor(input.recycled_garments || 0)),
    shared_garments: Math.max(0, Math.floor(input.shared_garments || 0)),
  };

  // Komputasi poin berbasis aksi nyata:
  // - 10 poin per pakaian terdata di lemari
  // - 15 poin per pakaian dengan data label terverifikasi
  // - 10 poin per pakaian serat murni (kualitas daur ulang tinggi)
  // - 20 poin per pakaian tukar/donasi
  // - 30 poin per pakaian berhasil diserahkan ke titik kumpul
  const points =
    safeInput.total_garments * 10 +
    safeInput.label_verified_garments * 15 +
    safeInput.pure_fiber_garments * 10 +
    safeInput.shared_garments * 20 +
    safeInput.recycled_garments * 30;

  const level = calculateLevel(points);

  const badges: CircularityBadge[] = [
    {
      id: 'first_garment',
      ...BADGE_DEFINITIONS.first_garment,
      unlocked: safeInput.total_garments >= 1,
    },
    {
      id: 'wardrobe_curator',
      ...BADGE_DEFINITIONS.wardrobe_curator,
      unlocked: safeInput.total_garments >= 5,
    },
    {
      id: 'label_detective',
      ...BADGE_DEFINITIONS.label_detective,
      unlocked: safeInput.label_verified_garments >= 1,
    },
    {
      id: 'pure_fiber',
      ...BADGE_DEFINITIONS.pure_fiber,
      unlocked: safeInput.pure_fiber_garments >= 1,
    },
    {
      id: 'circular_hero',
      ...BADGE_DEFINITIONS.circular_hero,
      unlocked: safeInput.recycled_garments >= 1,
    },
    {
      id: 'sharing_champion',
      ...BADGE_DEFINITIONS.sharing_champion,
      unlocked: safeInput.shared_garments >= 1,
    },
  ];

  return {
    points,
    level,
    badges,
    summary: safeInput,
  };
}
