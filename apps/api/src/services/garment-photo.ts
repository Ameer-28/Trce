import { AppError } from '../lib/errors.js';
import { garmentRepository, type GarmentDetail } from '../repositories/garment-repository.js';

export async function attachSignedPhotoUrls<T extends { photo_path: string | null }>(
  items: T[],
): Promise<Array<T & { photo_url: string | null }>> {
  return Promise.all(
    items.map(async (item) => {
      if (!item.photo_path) {
        return { ...item, photo_url: null };
      }
      const photoUrl = await garmentRepository.createSignedPhotoUrl(item.photo_path, 3600);
      return { ...item, photo_url: photoUrl };
    }),
  );
}

export async function processGarmentPhotoUpload(
  garment: GarmentDetail,
  ownerId: string,
  type: 'photo' | 'label_photo',
  file: { buffer: Buffer; mimeType: string },
): Promise<{ path: string; signed_url: string }> {
  if (garment.owner_id !== ownerId) {
    throw new AppError('FORBIDDEN', 403, 'Akses ditolak. Anda bukan pemilik dari pakaian ini.');
  }

  if (garment.status !== 'active' && garment.status !== 'listed') {
    throw new AppError(
      'BAD_REQUEST',
      400,
      `Foto pakaian dengan status "${garment.status}" tidak dapat diubah.`,
    );
  }

  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedMimeTypes.includes(file.mimeType)) {
    throw new AppError(
      'BAD_REQUEST',
      400,
      'Format berkas tidak didukung. Gunakan format JPEG, PNG, atau WebP.',
    );
  }

  const MAX_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB (FR-015)
  if (file.buffer.length > MAX_SIZE_BYTES) {
    throw new AppError('BAD_REQUEST', 400, 'Ukuran berkas melebihi batas maksimal 3 MB.');
  }

  const ext =
    file.mimeType === 'image/webp' ? 'webp' : file.mimeType === 'image/png' ? 'png' : 'jpg';
  const storagePath = `${ownerId}/${garment.id}/${type}-${Date.now()}.${ext}`;

  await garmentRepository.uploadPhotoToStorage(storagePath, file.buffer, file.mimeType);

  await garmentRepository.updatePhotos(garment.id, {
    [type === 'photo' ? 'photo_path' : 'label_photo_path']: storagePath,
  });

  const signedUrl = await garmentRepository.createSignedPhotoUrl(storagePath, 3600);

  return {
    path: storagePath,
    signed_url: signedUrl || '',
  };
}
