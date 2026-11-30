import { createHash, timingSafeEqual } from 'node:crypto';
import {
  BATCH_STATUS_LABELS,
  CATEGORY_LABELS,
  classifyFiber,
  CONDITION_LABELS,
  FIBER_CLASS_LABELS,
  FIBER_TYPE_LABELS,
  ROUTE_LABELS,
  type BatchStatus,
  type CompositionSource,
  type FiberClass,
  type RouteType,
  type SubmitDropOffInput,
} from '@trce/shared';
import { AppError } from '../lib/errors.js';
import { observability } from '../lib/observability.js';
import {
  collectorRepository,
  type BatchDetail,
  type BatchRow,
  type BatchSummaryItem,
} from '../repositories/collector-repository.js';

export function verifyTokenHash(token: string, storedHash: string, pepper: string): boolean {
  const computedHash = createHash('sha256').update(token + pepper).digest('hex');
  const bufA = Buffer.from(computedHash, 'hex');
  const bufB = Buffer.from(storedHash, 'hex');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export interface VerifiedDropOffPayload {
  composition_source: CompositionSource;
  fiber_class: FiberClass;
  fibers: Array<{ fiber_type: string; percentage: number }>;
}

export function resolveDropOffVerification(
  garment: { composition_source: CompositionSource; fiber_class: FiberClass },
  input: SubmitDropOffInput,
): { finalSource: CompositionSource; finalFiberClass: FiberClass; verifiedPayload: VerifiedDropOffPayload | null } {
  const isUntrustedInitial =
    garment.composition_source === 'estimated' || garment.composition_source === 'unknown';

  if (isUntrustedInitial && (!input.composition_source || !input.verified_fibers)) {
    throw new AppError(
      'BAD_REQUEST',
      400,
      'Verifikasi komposisi bahan wajib dilakukan oleh petugas titik kumpul karena data awal pakaian belum diverifikasi (sumber perkiraan/tidak diketahui).',
    );
  }

  let finalFiberClass = garment.fiber_class;
  let finalSource = garment.composition_source;
  let verifiedPayload: VerifiedDropOffPayload | null = null;

  if (input.composition_source && input.verified_fibers) {
    finalSource = input.composition_source;
    finalFiberClass = classifyFiber(input.composition_source, input.verified_fibers);
    verifiedPayload = {
      composition_source: input.composition_source,
      fiber_class: finalFiberClass,
      fibers: input.verified_fibers.map((f) => ({
        fiber_type: f.fiber_type,
        percentage: f.percentage,
      })),
    };
  }

  return { finalSource, finalFiberClass, verifiedPayload };
}

export function formatBatchManifestCsv(batch: BatchDetail): { csv: string; filename: string } {
  const routeLabel = ROUTE_LABELS[batch.route as RouteType]?.title || batch.route;
  const statusLabel = BATCH_STATUS_LABELS[batch.status as BatchStatus] || batch.status;

  const escapeCsv = (str: string | null | undefined): string => {
    if (str === null || str === undefined) return '""';
    const s = String(str).replace(/"/g, '""');
    return `"${s}"`;
  };

  const lines: string[] = [
    `# MANIFEST BATCH SIRKULAR TRCE`,
    `# ID Batch: ${batch.id}`,
    `# Titik Kumpul: ${batch.drop_point.name} (${batch.drop_point.city})`,
    `# Rute Sirkular: ${routeLabel}`,
    `# Status Batch: ${statusLabel}`,
    `# Tanggal Dibuat: ${batch.created_at}`,
    `# Disegel Pada: ${batch.sealed_at || '-'}`,
    `# Mitra Daur Ulang: ${batch.recipient_name || '-'}`,
    `# Total Pakaian: ${batch.items.length}`,
    ``,
    [
      'Kode Publik',
      'Nama Pakaian',
      'Kategori',
      'Kondisi',
      'Komposisi Serat',
      'Kelas Serat',
      'Status Verifikasi',
      'Tanggal Ditambahkan',
    ].join(','),
  ];

  for (const item of batch.items) {
    const g = item.garment;
    const categoryLabel = CATEGORY_LABELS[g.category] || g.category;
    const conditionLabel = CONDITION_LABELS[g.condition] || g.condition;
    const fiberClassLabel = FIBER_CLASS_LABELS[g.fiber_class]?.title || g.fiber_class;
    const verificationLabel = g.verified_at ? 'Terverifikasi Petugas' : 'Belum Diverifikasi';

    const compositionStr =
      g.fibers && g.fibers.length > 0
        ? g.fibers
            .map((f) => `${f.percentage}% ${FIBER_TYPE_LABELS[f.fiber_type] || f.fiber_type}`)
            .join(', ')
        : 'Tidak Diketahui';

    const row = [
      escapeCsv(g.public_code),
      escapeCsv(g.name),
      escapeCsv(categoryLabel),
      escapeCsv(conditionLabel),
      escapeCsv(compositionStr),
      escapeCsv(fiberClassLabel),
      escapeCsv(verificationLabel),
      escapeCsv(item.added_at),
    ].join(',');

    lines.push(row);
  }

  // Prepend UTF-8 BOM so Excel opens with proper encoding
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const filename = `manifest-${batch.id.slice(0, 8)}-${batch.route}.csv`;

  return { csv: csvContent, filename };
}

export class CollectorManifestService {
  async getBatches(options: {
    drop_point_id?: string;
    status?: BatchStatus;
    limit?: number;
  }): Promise<{ items: BatchSummaryItem[] }> {
    const items = await collectorRepository.findBatches(options);
    return { items };
  }

  async getBatchById(batchId: string): Promise<BatchDetail> {
    const batch = await collectorRepository.findBatchById(batchId);
    if (!batch) {
      throw new AppError('NOT_FOUND', 404, 'Batch tidak ditemukan.');
    }
    return batch;
  }

  async sealBatch(
    batchId: string,
    collectorId: string,
    isAdmin: boolean,
    recipientName?: string,
  ): Promise<BatchRow> {
    const batch = await collectorRepository.findBatchById(batchId);
    if (!batch) {
      throw new AppError('NOT_FOUND', 404, 'Batch tidak ditemukan.');
    }

    if (!isAdmin && batch.drop_point.operator_id && batch.drop_point.operator_id !== collectorId) {
      throw new AppError(
        'FORBIDDEN',
        403,
        'Akses ditolak. Anda bukan petugas pengelola titik kumpul ini.',
      );
    }

    if (batch.status !== 'open') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        `Batch tidak dapat disegel karena saat ini berstatus "${batch.status}". Hanya batch "open" yang dapat disegel.`,
      );
    }

    if (batch.items.length === 0) {
      throw new AppError(
        'BAD_REQUEST',
        400,
        'Batch masih kosong dan tidak dapat disegel. Minimal harus berisi 1 pakaian.',
      );
    }

    const sealedBatch = await collectorRepository.sealBatch(batchId, recipientName);

    observability.logAuditEvent({
      event: 'batch_sealed',
      actorId: collectorId,
      batchId,
      dropPointId: batch.drop_point_id,
      details: { recipientName, itemCount: batch.items.length },
    });

    return sealedBatch;
  }

  async handoverBatch(
    batchId: string,
    collectorId: string,
    isAdmin: boolean,
    recipientName: string,
  ): Promise<BatchRow> {
    const batch = await collectorRepository.findBatchById(batchId);
    if (!batch) {
      throw new AppError('NOT_FOUND', 404, 'Batch tidak ditemukan.');
    }

    if (!isAdmin && batch.drop_point.operator_id && batch.drop_point.operator_id !== collectorId) {
      throw new AppError(
        'FORBIDDEN',
        403,
        'Akses ditolak. Anda bukan petugas pengelola titik kumpul ini.',
      );
    }

    if (batch.status !== 'sealed') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        `Batch harus berstatus "sealed" (disegel) sebelum dapat diserahkan ke mitra daur ulang (status saat ini: "${batch.status}").`,
      );
    }

    if (batch.items.length === 0) {
      throw new AppError(
        'BAD_REQUEST',
        400,
        'Batch tidak memiliki pakaian untuk diserahkan.',
      );
    }

    const garmentIds = batch.items.map((i) => i.garment_id);
    const handedOverBatch = await collectorRepository.handoverBatch(
      batchId,
      recipientName,
      garmentIds,
      batch.drop_point_id,
      batch.route,
    );

    observability.logAuditEvent({
      event: 'batch_handed_over',
      actorId: collectorId,
      batchId,
      dropPointId: batch.drop_point_id,
      details: { recipientName, itemCount: garmentIds.length },
    });

    return handedOverBatch;
  }

  async generateBatchCsv(batchId: string): Promise<{ csv: string; filename: string }> {
    const batch = await this.getBatchById(batchId);
    return formatBatchManifestCsv(batch);
  }
}

export const collectorManifestService = new CollectorManifestService();
