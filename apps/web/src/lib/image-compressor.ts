/**
 * Utility kompresi dan sanitasi foto di sisi klien (FR-015 · T-100)
 *
 * Persyaratan PRD FR-015:
 * - Ukuran maksimal 1280 px (pertahankan rasio aspek)
 * - Encode ulang ke WebP/JPEG untuk membuang metadata EXIF kamera (lokasi, model perangkat, dsb.)
 * - Ukuran berkas hasil kompresi <= 3 MB
 */

export interface CompressionOptions {
  maxDimension?: number;
  quality?: number;
  mimeType?: 'image/webp' | 'image/jpeg';
}

export async function compressImage(file: File, options: CompressionOptions = {}): Promise<Blob> {
  const { maxDimension = 1280, quality = 0.85, mimeType = 'image/webp' } = options;

  return new Promise((resolve, reject) => {
    // 1. Baca berkas sumber sebagai image element
    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error('Gagal membaca berkas gambar.'));
    };

    reader.onload = (e) => {
      const img = new Image();

      img.onerror = () => {
        reject(new Error('Format berkas gambar tidak dapat diproses.'));
      };

      img.onload = () => {
        // 2. Hitung dimensi target proporsional (maks 1280 px)
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        // 3. Render ke elemen Canvas HTML5 (otomatis membersihkan seluruh metadata EXIF)
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Konteks grafis Canvas 2D tidak tersedia.'));
          return;
        }

        // Gambar ulang piksel raster
        ctx.drawImage(img, 0, 0, width, height);

        // 4. Encode ulang ke format aman (WebP atau JPEG)
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Gagal mengompresi gambar.'));
              return;
            }

            // Pastikan batas ukuran 3 MB tidak terlampaui
            if (blob.size > 3 * 1024 * 1024) {
              // Jika masih > 3MB, coba kompres ulang dengan kualitas lebih rendah
              canvas.toBlob(
                (fallbackBlob) => {
                  if (!fallbackBlob || fallbackBlob.size > 3 * 1024 * 1024) {
                    reject(new Error('Ukuran foto melebihi batas 3 MB setelah kompresi.'));
                  } else {
                    resolve(fallbackBlob);
                  }
                },
                mimeType,
                0.6,
              );
            } else {
              resolve(blob);
            }
          },
          mimeType,
          quality,
        );
      };

      img.src = e.target?.result as string;
    };

    reader.readAsDataURL(file);
  });
}
