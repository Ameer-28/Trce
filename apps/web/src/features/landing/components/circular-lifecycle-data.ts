export interface FlowSpriteCoord {
  left: string;
  top: string;
  width: string;
  imgWidth: number;
  imgHeight: number;
}

export interface LifecycleStageMeta {
  step: 1 | 2 | 3 | 4;
  shortLabel: string;
  title: string;
  summary: string;
  spriteSrc: string;
  alt: string;
  coord: FlowSpriteCoord;
  arrowSrc: string;
  arrowCoord: FlowSpriteCoord;
  arrowNudgeClass: string;
}

/**
 * Koordinat persentase presisi terhadap kanvas oval 795x568 yang dipangkas simetris
 * dari ilustrasi asli 1024x575 (ox=98, oy=4), agar proporsi visual tetap identik.
 */
export const LIFECYCLE_STAGES: readonly LifecycleStageMeta[] = [
  {
    step: 1,
    shortLabel: '1. Catat & Tukar',
    title: 'Konsumen Pertama Mencatat & Mendonasikan / Menukar Pakaian',
    summary:
      'Pakaian didaftarkan lewat aplikasi untuk mendapat Kartu QR (TR-XXXXXXXX) beserta komposisi seratnya.',
    spriteSrc: '/editorial/flow-step-1.png',
    alt: 'Langkah 1: Konsumen pertama memindai pakaian dan mendapatkan kartu QR TR-12345678',
    coord: { left: '31.95%', top: '2.64%', width: '29.81%', imgWidth: 948, imgHeight: 812 },
    arrowSrc: '/editorial/flow-arrow-12.png',
    arrowCoord: { left: '60.00%', top: '20.25%', width: '8.05%', imgWidth: 256, imgHeight: 224 },
    arrowNudgeClass: 'translate-x-1.5 translate-y-1.5 scale-110',
  },
  {
    step: 2,
    shortLabel: '2. Pakai Ulang',
    title: 'Dipakai Ulang Berulang Kali oleh Pemilik Berikutnya (Loop Pakai Ulang)',
    summary:
      'Pakaian layak pakai berpindah ke pemilik baru dan dapat terus diputar untuk donasi atau tukar.',
    spriteSrc: '/editorial/flow-step-2.png',
    alt: 'Langkah 2: Pakaian diserahkan dan dipakai ulang secara sirkular oleh pemilik berikutnya',
    coord: { left: '64.78%', top: '19.01%', width: '31.19%', imgWidth: 992, imgHeight: 820 },
    arrowSrc: '/editorial/flow-arrow-23.png',
    arrowCoord: { left: '83.40%', top: '56.16%', width: '5.16%', imgWidth: 164, imgHeight: 276 },
    arrowNudgeClass: '-translate-x-1 translate-y-1.5 scale-110',
  },
  {
    step: 3,
    shortLabel: '3. Titik Kumpul',
    title: 'Ketika Sudah Tidak Layak Pakai -> Diserahkan ke Titik Kumpul',
    summary:
      'Saat tak lagi layak pakai, pemilik membuat Token 6 Digit dan petugas memverifikasi label di titik kumpul.',
    spriteSrc: '/editorial/flow-step-3.png',
    alt: 'Langkah 3: Pakaian tak layak pakai dimasukkan ke drop box titik kumpul memakai Token 123456',
    coord: { left: '57.48%', top: '60.56%', width: '29.81%', imgWidth: 948, imgHeight: 820 },
    arrowSrc: '/editorial/flow-arrow-34.png',
    arrowCoord: { left: '50.57%', top: '80.63%', width: '11.32%', imgWidth: 360, imgHeight: 184 },
    arrowNudgeClass: '-translate-x-2 translate-y-0.5 scale-110',
  },
  {
    step: 4,
    shortLabel: '4. Daur Ulang',
    title: 'Dikelompokkan Menjadi Batch untuk Daur Ulang Jadi Benang / Produk Baru',
    summary:
      'Serat sejenis dikelompokkan untuk daur ulang selulosa, sintetis, atau downcycle menjadi bahan pakaian baru.',
    spriteSrc: '/editorial/flow-step-4.png',
    alt: 'Langkah 4: Pabrik daur ulang mengolah serat selulosa dan sintetis menjadi gulungan benang dan baju baru',
    coord: { left: '4.03%', top: '52.46%', width: '45.91%', imgWidth: 1460, imgHeight: 948 },
    arrowSrc: '/editorial/flow-arrow-41.png',
    arrowCoord: { left: '19.25%', top: '20.95%', width: '12.08%', imgWidth: 384, imgHeight: 500 },
    arrowNudgeClass: 'translate-x-1.5 -translate-y-1.5 scale-110',
  },
] as const;
