import {
  recommendRoute,
  ROUTE_LABELS,
  type BatchStatus,
  type DropPointItem,
  type InspectDropOffInput,
  type RouteRecommendation,
  type RouteType,
  type SubmitDropOffInput,
} from '@trce/shared';
import { AppError } from '../lib/errors.js';
import { env } from '../env.js';
import { observability } from '../lib/observability.js';
import {
  collectorRepository,
  type BatchDetail,
  type BatchRow,
  type BatchSummaryItem,
} from '../repositories/collector-repository.js';
import type { DropPointRow } from '../repositories/drop-point-repository.js';
import type { GarmentFiberRow, GarmentRow } from '../repositories/garment-repository.js';
import {
  collectorManifestService,
  resolveDropOffVerification,
  verifyTokenHash,
} from './collector-manifest.js';

export interface InspectDropOffResponse {
  garment: GarmentRow & {
    fibers: GarmentFiberRow[];
  };
  drop_point: DropPointRow;
  recommendation: RouteRecommendation;
}

export interface DropOffResultResponse {
  success: boolean;
  garment_id: string;
  batch_id: string | null;
  route: RouteType;
  route_label: string;
}

export class CollectorService {
  async getOperatorDropPoints(collectorId: string): Promise<DropPointItem[]> {
    const rows = await collectorRepository.findOperatorDropPoints(collectorId);
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type,
      address: r.address,
      city: r.city,
      latitude: r.latitude,
      longitude: r.longitude,
      accepted_routes: r.accepted_routes as RouteType[],
      opening_hours: r.opening_hours,
      contact: r.contact,
      is_active: r.is_active,
      is_verified: r.is_verified,
    }));
  }

  async inspectDropOff(
    collectorId: string,
    isAdmin: boolean,
    input: InspectDropOffInput,
  ): Promise<InspectDropOffResponse> {
    // 1. Validasi titik kumpul & hak pengelola operator (FR-031)
    const dropPoint = await collectorRepository.findDropPointById(input.drop_point_id);
    if (!dropPoint || !dropPoint.is_active) {
      throw new AppError('NOT_FOUND', 404, 'Titik kumpul tidak ditemukan atau sedang tidak aktif.');
    }

    if (dropPoint.operator_id && dropPoint.operator_id !== collectorId && !isAdmin) {
      throw new AppError(
        'FORBIDDEN',
        403,
        'Akses ditolak. Anda bukan petugas pengelola dari titik kumpul ini.',
      );
    }

    // 2. Ambil pakaian berdasarkan public_code
    const garment = await collectorRepository.findGarmentByPublicCode(input.public_code);
    if (!garment) {
      throw new AppError(
        'NOT_FOUND',
        404,
        `Pakaian dengan kode publik "${input.public_code}" tidak ditemukan.`,
      );
    }

    // 3. Cek status pakaian
    if (garment.status === 'at_drop_point' || garment.status === 'handed_over') {
      throw new AppError(
        'ALREADY_AT_DROP_POINT',
        409,
        'Pakaian ini sudah berada di titik kumpul atau telah diserahkan ke fasilitas daur ulang.',
      );
    }

    if (garment.status !== 'active' && garment.status !== 'listed') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        `Pakaian dengan status "${garment.status}" tidak dapat diterima di titik kumpul.`,
      );
    }

    // 4. Cek token serah-terima aktif
    const intent = await collectorRepository.findActiveIntentByGarmentId(garment.id);
    if (!intent) {
      throw new AppError(
        'NOT_FOUND',
        404,
        'Tidak ada kode serah-terima aktif untuk pakaian ini. Silakan minta pemilik pakaian untuk membuat kode serah-terima di aplikasi.',
      );
    }

    if (intent.attempts >= 5) {
      throw new AppError(
        'TOO_MANY_ATTEMPTS',
        429,
        'Kode serah-terima telah hangus karena melebihi batas 5 kali percobaan salah. Silakan minta pemilik membuat kode baru.',
      );
    }

    const isExpired = new Date(intent.expires_at).getTime() < Date.now();
    if (isExpired) {
      throw new AppError(
        'TOKEN_EXPIRED',
        410,
        'Kode serah-terima telah kedaluwarsa (masa berlaku 24 jam). Silakan minta pemilik membuat kode baru.',
      );
    }

    const matches = verifyTokenHash(input.token, intent.token_hash, env.HANDOVER_TOKEN_PEPPER);
    if (!matches) {
      const newAttempts = intent.attempts + 1;
      const markUsed = newAttempts >= 5;
      await collectorRepository.updateIntentAttempts(intent.id, newAttempts, markUsed);

      if (markUsed) {
        throw new AppError(
          'TOO_MANY_ATTEMPTS',
          429,
          'Kode serah-terima telah hangus karena melebihi batas 5 kali percobaan salah. Silakan minta pemilik membuat kode baru.',
        );
      }

      const remaining = 5 - newAttempts;
      throw new AppError(
        'INVALID_TOKEN',
        400,
        `Kode serah-terima tidak cocok. Sisa kesempatan: ${remaining} kali percobaan.`,
      );
    }

    const recommendation = recommendRoute({
      condition: garment.condition,
      fiber_class: garment.fiber_class,
      composition_source: garment.composition_source,
      verified: !!garment.verified_at,
    });

    return {
      garment,
      drop_point: dropPoint,
      recommendation,
    };
  }

  async processDropOff(
    collectorId: string,
    isAdmin: boolean,
    input: SubmitDropOffInput,
  ): Promise<DropOffResultResponse> {
    // 1. Verifikasi inspeksi (operator, status, dan kecocokan token)
    const { garment, drop_point } = await this.inspectDropOff(collectorId, isAdmin, {
      public_code: input.public_code,
      token: input.token,
      drop_point_id: input.drop_point_id,
    });

    // 2. Evaluasi verifikasi komposisi (FR-032 / T-032)
    const {
      finalSource,
      finalFiberClass,
      verifiedPayload: finalVerifiedPayload,
    } = resolveDropOffVerification(garment, input);

    // 3. Hitung ulang rute akhir masa pakai berdasarkan komposisi terverifikasi
    const finalRecommendation = recommendRoute({
      condition: garment.condition,
      fiber_class: finalFiberClass,
      composition_source: finalSource,
      verified: true, // Saat di-drop off oleh collector, status verifikasi terpenuhi
    });

    // 4. Validasi titik kumpul menerima rute final (FR-031)
    const acceptedRoutes = drop_point.accepted_routes as RouteType[];
    if (!acceptedRoutes.includes(finalRecommendation.route)) {
      const routeLabel =
        ROUTE_LABELS[finalRecommendation.route]?.title || finalRecommendation.route;
      throw new AppError(
        'ROUTE_NOT_ACCEPTED',
        422,
        `Titik kumpul "${drop_point.name}" tidak menerima rute hasil verifikasi "${routeLabel}". Silakan arahkan ke titik kumpul lain yang menerima rute ini.`,
      );
    }

    // 5. Eksekusi RPC atomik fn_drop_off (FR-031–033)
    const result = await collectorRepository.executeDropOff({
      garment_id: garment.id,
      drop_point_id: drop_point.id,
      collector_id: collectorId,
      route: finalRecommendation.route,
      verified: finalVerifiedPayload,
    });

    observability.logAuditEvent({
      event: 'drop_off_completed',
      actorId: collectorId,
      garmentId: garment.id,
      dropPointId: drop_point.id,
      batchId: result.batch_id ?? undefined,
      details: { route: finalRecommendation.route },
    });

    return {
      success: true,
      garment_id: result.garment_id,
      batch_id: result.batch_id,
      route: finalRecommendation.route,
      route_label: ROUTE_LABELS[finalRecommendation.route]?.title || finalRecommendation.route,
    };
  }

  // Delegated batch & manifest operations (collector-manifest.ts)
  async getBatches(options: {
    drop_point_id?: string;
    status?: BatchStatus;
    limit?: number;
  }): Promise<{ items: BatchSummaryItem[] }> {
    return collectorManifestService.getBatches(options);
  }

  async getBatchById(batchId: string): Promise<BatchDetail> {
    return collectorManifestService.getBatchById(batchId);
  }

  async sealBatch(
    batchId: string,
    collectorId: string,
    isAdmin: boolean,
    recipientName?: string,
  ): Promise<BatchRow> {
    return collectorManifestService.sealBatch(batchId, collectorId, isAdmin, recipientName);
  }

  async handoverBatch(
    batchId: string,
    collectorId: string,
    isAdmin: boolean,
    recipientName: string,
  ): Promise<BatchRow> {
    return collectorManifestService.handoverBatch(batchId, collectorId, isAdmin, recipientName);
  }

  async generateBatchCsv(batchId: string): Promise<{ csv: string; filename: string }> {
    return collectorManifestService.generateBatchCsv(batchId);
  }
}

export const collectorService = new CollectorService();
