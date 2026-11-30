import {
  classifyFiber,
  generateUniquePublicCode,
  recommendRoute,
  type CreateGarmentInput,
  type GarmentQueryInput,
  type RouteRecommendation,
  type UpdateGarmentInput,
} from '@trce/shared';
import { AppError } from '../lib/errors.js';
import {
  garmentRepository,
  type GarmentDetail,
  type GarmentWithFibers,
} from '../repositories/garment-repository.js';
import {
  buildAnonymizedTimeline,
  type AnonymizedCustodyEvent,
  type PublicGarmentResponse,
} from './garment-timeline.js';
import { attachSignedPhotoUrls, processGarmentPhotoUpload } from './garment-photo.js';

export type { AnonymizedCustodyEvent, PublicGarmentResponse };

export interface GarmentResponse extends GarmentWithFibers {
  recommendation: RouteRecommendation;
  photo_url?: string | null;
}

export interface GarmentDetailResponse extends GarmentDetail {
  recommendation: RouteRecommendation;
  photo_url?: string | null;
  label_photo_url?: string | null;
}

export class GarmentService {
  async createGarment(ownerId: string, input: CreateGarmentInput): Promise<GarmentDetailResponse> {
    // 1. Generate kode publik unik Crockford Base32
    const publicCode = await generateUniquePublicCode((code) =>
      garmentRepository.existsByPublicCode(code),
    );

    // 2. Server SELALU menghitung fiber_class (PRD FR-020, AGENTS §1)
    const fiberClass = classifyFiber(input.composition_source, input.fibers);

    // 3. Simpan lewat RPC atomik
    const created = await garmentRepository.create(ownerId, {
      public_code: publicCode,
      name: input.name,
      category: input.category,
      size: input.size ?? null,
      color: input.color ?? null,
      condition: input.condition,
      composition_source: input.composition_source,
      fiber_class: fiberClass,
      note: input.note ?? null,
      fibers: input.fibers.map((f) => ({
        fiber_type: f.fiber_type,
        percentage: f.percentage,
      })),
    });

    // 4. Ambil detail lengkap
    const detail = await garmentRepository.findById(created.id);
    if (!detail) {
      throw new AppError('INTERNAL_ERROR', 500, 'Gagal mengambil data pakaian yang baru dibuat.');
    }

    const recommendation = recommendRoute({
      condition: detail.condition,
      fiber_class: detail.fiber_class,
      composition_source: detail.composition_source,
      verified: !!detail.verified_at,
    });
    return { ...detail, recommendation };
  }

  async getGarments(
    ownerId: string,
    query: GarmentQueryInput,
  ): Promise<{ items: GarmentResponse[]; total: number }> {
    const { items, total } = await garmentRepository.findByOwner(ownerId, query);
    const itemsWithPhotos = await attachSignedPhotoUrls(items);
    const enrichedItems: GarmentResponse[] = itemsWithPhotos.map((item) => ({
      ...item,
      recommendation: recommendRoute({
        condition: item.condition,
        fiber_class: item.fiber_class,
        composition_source: item.composition_source,
        verified: !!item.verified_at,
      }),
    }));
    return { items: enrichedItems, total };
  }

  async getGarmentById(id: string, ownerId: string): Promise<GarmentDetailResponse> {
    const garment = await garmentRepository.findById(id);

    if (!garment) {
      throw new AppError('NOT_FOUND', 404, 'Pakaian tidak ditemukan.');
    }

    if (garment.owner_id !== ownerId) {
      throw new AppError('FORBIDDEN', 403, 'Akses ditolak. Anda bukan pemilik dari pakaian ini.');
    }

    const recommendation = recommendRoute({
      condition: garment.condition,
      fiber_class: garment.fiber_class,
      composition_source: garment.composition_source,
      verified: !!garment.verified_at,
    });

    let photoUrl: string | null = null;
    let labelPhotoUrl: string | null = null;

    if (garment.photo_path) {
      photoUrl = await garmentRepository.createSignedPhotoUrl(garment.photo_path, 3600);
    }
    if (garment.label_photo_path) {
      labelPhotoUrl = await garmentRepository.createSignedPhotoUrl(garment.label_photo_path, 3600);
    }

    return {
      ...garment,
      photo_url: photoUrl,
      label_photo_url: labelPhotoUrl,
      recommendation,
    };
  }

  async updateGarment(
    id: string,
    ownerId: string,
    input: UpdateGarmentInput,
  ): Promise<GarmentDetailResponse> {
    const existing = await garmentRepository.findById(id);

    if (!existing) {
      throw new AppError('NOT_FOUND', 404, 'Pakaian tidak ditemukan.');
    }

    if (existing.owner_id !== ownerId) {
      throw new AppError('FORBIDDEN', 403, 'Akses ditolak. Anda bukan pemilik dari pakaian ini.');
    }

    // Hanya boleh diedit jika status active atau listed (PRD FR-013)
    if (existing.status !== 'active' && existing.status !== 'listed') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        `Pakaian dengan status "${existing.status}" tidak dapat diubah.`,
      );
    }

    // 1. Update basic fields jika ada
    const basicUpdates: Parameters<typeof garmentRepository.updateBasic>[1] = {};
    if (input.name !== undefined) basicUpdates.name = input.name;
    if (input.category !== undefined) basicUpdates.category = input.category;
    if (input.size !== undefined) basicUpdates.size = input.size ?? null;
    if (input.color !== undefined) basicUpdates.color = input.color ?? null;
    if (input.condition !== undefined) basicUpdates.condition = input.condition;
    if (input.note !== undefined) basicUpdates.note = input.note ?? null;

    if (Object.keys(basicUpdates).length > 0) {
      await garmentRepository.updateBasic(id, basicUpdates);
    }

    // 2. Update komposisi jika ada
    if (input.composition_source !== undefined && input.fibers !== undefined) {
      const newFiberClass = classifyFiber(input.composition_source, input.fibers);
      await garmentRepository.updateComposition(
        id,
        ownerId,
        input.composition_source,
        newFiberClass,
        input.fibers,
      );
    }

    // 3. Kembalikan data terbaru
    return this.getGarmentById(id, ownerId);
  }

  async deleteGarment(id: string, ownerId: string): Promise<void> {
    const existing = await garmentRepository.findById(id);

    if (!existing) {
      throw new AppError('NOT_FOUND', 404, 'Pakaian tidak ditemukan.');
    }

    if (existing.owner_id !== ownerId) {
      throw new AppError('FORBIDDEN', 403, 'Akses ditolak. Anda bukan pemilik dari pakaian ini.');
    }

    // Hanya pakaian berstatus active yang boleh dihapus
    if (existing.status !== 'active') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        'Hanya pakaian dengan status aktif di lemari yang dapat dihapus.',
      );
    }

    await garmentRepository.softDelete(id);
  }

  async getPublicGarment(publicCode: string): Promise<PublicGarmentResponse> {
    const garment = await garmentRepository.findByPublicCode(publicCode);

    if (!garment) {
      throw new AppError('NOT_FOUND', 404, 'Kartu pakaian tidak ditemukan.');
    }

    const timeline = buildAnonymizedTimeline(garment.custody_events);

    const recommendation = recommendRoute({
      condition: garment.condition,
      fiber_class: garment.fiber_class,
      composition_source: garment.composition_source,
      verified: !!garment.verified_at,
    });

    let photoUrl: string | null = null;
    let labelPhotoUrl: string | null = null;

    if (garment.photo_path) {
      photoUrl = await garmentRepository.createSignedPhotoUrl(garment.photo_path, 3600);
    }
    if (garment.label_photo_path) {
      labelPhotoUrl = await garmentRepository.createSignedPhotoUrl(garment.label_photo_path, 3600);
    }

    return {
      public_code: garment.public_code,
      name: garment.name,
      category: garment.category,
      size: garment.size,
      color: garment.color,
      condition: garment.condition,
      composition_source: garment.composition_source,
      fiber_class: garment.fiber_class,
      is_verified: !!garment.verified_at,
      verified_at: garment.verified_at,
      status: garment.status,
      note: garment.note,
      photo_url: photoUrl,
      label_photo_url: labelPhotoUrl,
      created_at: garment.created_at,
      fibers: garment.fibers.map((f) => ({
        fiber_type: f.fiber_type,
        percentage: f.percentage,
      })),
      recommendation,
      active_listing: garment.active_listing ?? null,
      timeline,
    };
  }

  async uploadGarmentPhoto(
    id: string,
    ownerId: string,
    type: 'photo' | 'label_photo',
    file: { buffer: Buffer; mimeType: string },
  ): Promise<{ path: string; signed_url: string }> {
    const garment = await garmentRepository.findById(id);

    if (!garment) {
      throw new AppError('NOT_FOUND', 404, 'Pakaian tidak ditemukan.');
    }

    return processGarmentPhotoUpload(garment, ownerId, type, file);
  }
}

export const garmentService = new GarmentService();
