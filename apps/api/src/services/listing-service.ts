import type { CreateListingInput, ListingQueryInput } from '@trce/shared';
import { AppError } from '../lib/errors.js';
import { garmentRepository } from '../repositories/garment-repository.js';
import {
  listingRepository,
  type ExchangeRequestWithDetails,
  type ListingRow,
  type ListingWithGarment,
  type MyListingItem,
} from '../repositories/listing-repository.js';

export class ListingService {
  private async attachListingPhotoUrls<T extends ListingWithGarment>(items: T[]): Promise<T[]> {
    return Promise.all(
      items.map(async (item) => {
        if (!item.garment.photo_path) {
          return item;
        }
        const photoUrl = await garmentRepository.createSignedPhotoUrl(
          item.garment.photo_path,
          3600,
        );
        return {
          ...item,
          garment: {
            ...item.garment,
            photo_url: photoUrl,
          },
        };
      }),
    );
  }
  async createListing(ownerId: string, input: CreateListingInput): Promise<ListingRow> {
    const garment = await garmentRepository.findById(input.garment_id);

    if (!garment) {
      throw new AppError('NOT_FOUND', 404, 'Pakaian tidak ditemukan.');
    }

    if (garment.owner_id !== ownerId) {
      throw new AppError(
        'FORBIDDEN',
        403,
        'Akses ditolak. Anda hanya dapat mendaftarkan pakaian milik Anda sendiri.',
      );
    }

    // Hanya pakaian dengan kondisi layak pakai (wearable) yang boleh dipasang (PRD FR-040)
    if (garment.condition !== 'wearable') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        'Hanya pakaian dengan kondisi layak pakai yang dapat didaftarkan untuk tukar atau donasi. Untuk pakaian rusak, silakan pilih rute perbaikan atau daur ulang.',
      );
    }

    // Hanya pakaian dengan status aktif di lemari yang boleh dipasang (PRD FR-040)
    if (garment.status !== 'active') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        `Pakaian saat ini berstatus "${garment.status}" dan tidak dapat dipasang untuk pertukaran.`,
      );
    }

    return listingRepository.createListing(ownerId, input);
  }

  async getListings(
    query: ListingQueryInput,
  ): Promise<{ items: ListingWithGarment[]; total: number }> {
    const result = await listingRepository.findListings(query);
    const items = await this.attachListingPhotoUrls(result.items);

    return {
      items,
      total: result.total,
    };
  }

  async getMyListings(ownerId: string): Promise<MyListingItem[]> {
    const items = await listingRepository.findListingsByOwner(ownerId);
    return this.attachListingPhotoUrls(items);
  }

  async getListingById(id: string): Promise<ListingWithGarment> {
    const listing = await listingRepository.findListingById(id);

    if (!listing) {
      throw new AppError('NOT_FOUND', 404, 'Listing pakaian tidak ditemukan.');
    }

    return listing;
  }

  async cancelListing(id: string, ownerId: string): Promise<void> {
    const listing = await listingRepository.findListingById(id);

    if (!listing) {
      throw new AppError('NOT_FOUND', 404, 'Listing pakaian tidak ditemukan.');
    }

    if (listing.owner_id !== ownerId) {
      throw new AppError('FORBIDDEN', 403, 'Akses ditolak. Anda bukan pemilik dari listing ini.');
    }

    if (listing.status !== 'open') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        `Listing dengan status "${listing.status}" tidak dapat dibatalkan.`,
      );
    }

    await listingRepository.cancelListing(id, listing.garment_id, ownerId);
  }

  async createExchangeRequest(listingId: string, requesterId: string, message?: string | null) {
    const listing = await listingRepository.findListingById(listingId);

    if (!listing) {
      throw new AppError('NOT_FOUND', 404, 'Listing pakaian tidak ditemukan.');
    }

    if (listing.status !== 'open') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        'Listing pakaian ini sudah tidak menerima permintaan baru.',
      );
    }

    // Pemilik tidak boleh meminta pakaiannya sendiri (PRD FR-042)
    if (listing.owner_id === requesterId) {
      throw new AppError(
        'BAD_REQUEST',
        400,
        'Anda tidak dapat mengajukan permintaan pada pakaian milik Anda sendiri.',
      );
    }

    return listingRepository.createExchangeRequest(listingId, requesterId, message);
  }

  async getListingRequests(
    listingId: string,
    ownerId: string,
  ): Promise<ExchangeRequestWithDetails[]> {
    const listing = await listingRepository.findListingById(listingId);

    if (!listing) {
      throw new AppError('NOT_FOUND', 404, 'Listing pakaian tidak ditemukan.');
    }

    if (listing.owner_id !== ownerId) {
      throw new AppError(
        'FORBIDDEN',
        403,
        'Akses ditolak. Hanya pemilik pakaian yang dapat melihat daftar permintaan.',
      );
    }

    return listingRepository.findExchangeRequestsByListing(listingId);
  }

  async getMyExchangeRequests(requesterId: string): Promise<ExchangeRequestWithDetails[]> {
    return listingRepository.findExchangeRequestsByRequester(requesterId);
  }

  async respondExchangeRequest(
    requestId: string,
    ownerId: string,
    action: 'accept' | 'decline',
  ): Promise<void> {
    const request = await listingRepository.findExchangeRequestById(requestId);

    if (!request || !request.listing) {
      throw new AppError('NOT_FOUND', 404, 'Permintaan pertukaran tidak ditemukan.');
    }

    if (request.listing.owner_id !== ownerId) {
      throw new AppError(
        'FORBIDDEN',
        403,
        'Akses ditolak. Anda bukan pemilik pakaian dalam permintaan ini.',
      );
    }

    if (request.status !== 'pending') {
      throw new AppError(
        'INVALID_STATE',
        409,
        `Permintaan ini sudah berstatus "${request.status}" dan tidak dapat diubah lagi.`,
      );
    }

    if (action === 'accept') {
      if (request.listing.status !== 'open') {
        throw new AppError(
          'INVALID_STATE',
          409,
          'Listing ini sudah tidak berstatus terbuka untuk diterima.',
        );
      }

      await listingRepository.acceptExchangeRequest(requestId, ownerId);
    } else {
      await listingRepository.declineExchangeRequest(requestId);
    }
  }

  async cancelExchangeRequest(requestId: string, requesterId: string): Promise<void> {
    const request = await listingRepository.findExchangeRequestById(requestId);

    if (!request) {
      throw new AppError('NOT_FOUND', 404, 'Permintaan pertukaran tidak ditemukan.');
    }

    if (request.requester_id !== requesterId) {
      throw new AppError(
        'FORBIDDEN',
        403,
        'Akses ditolak. Anda hanya dapat membatalkan permintaan yang Anda buat sendiri.',
      );
    }

    if (request.status !== 'pending') {
      throw new AppError(
        'INVALID_STATE',
        409,
        'Hanya permintaan yang berstatus menunggu (pending) yang dapat dibatalkan.',
      );
    }

    await listingRepository.cancelExchangeRequest(requestId);
  }

  async confirmReceipt(requestId: string, actorId: string) {
    const request = await listingRepository.findExchangeRequestById(requestId);

    if (!request) {
      throw new AppError('NOT_FOUND', 404, 'Permintaan pertukaran tidak ditemukan.');
    }

    if (request.requester_id !== actorId) {
      throw new AppError(
        'FORBIDDEN',
        403,
        'Akses ditolak. Hanya pemohon pakaian yang dapat mengonfirmasi penerimaan pakaian.',
      );
    }

    if (request.status !== 'accepted') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        'Penerimaan hanya dapat dikonfirmasi jika permintaan telah disetujui oleh pemilik.',
      );
    }

    return listingRepository.completeTransfer(requestId, actorId);
  }

  async expireReservations(
    olderThanDays = 7,
  ): Promise<{ expiredCount: number; skippedCount: number }> {
    return listingRepository.expireOldReservations(olderThanDays);
  }
}

export const listingService = new ListingService();
