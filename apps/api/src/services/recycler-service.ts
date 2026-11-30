import {
  BATCH_STATUS_LABELS,
  CATEGORY_LABELS,
  CONDITION_LABELS,
  FIBER_CLASS_LABELS,
  FIBER_TYPE_LABELS,
  ROUTE_LABELS,
  type BatchStatus,
  type RecyclerBatchDetail,
  type RecyclerBatchSummaryItem,
  type RecyclerManifestQuery,
  type RouteType,
} from '@trce/shared';
import { AppError } from '../lib/errors.js';
import { recyclerRepository, type RecyclerRepository } from '../repositories/recycler-repository.js';
import type { AuthUser } from '../middleware/auth.js';

export class RecyclerService {
  constructor(private readonly repo: RecyclerRepository = recyclerRepository) {}

  private async resolveAllowedDropPointIds(user?: AuthUser): Promise<string[] | undefined> {
    if (!user || user.profile.role === 'admin') {
      return undefined; // admin sees all
    }
    return this.repo.findOperatorDropPointIds(user.id);
  }

  async getRecyclerManifests(
    query: RecyclerManifestQuery,
    user?: AuthUser,
  ): Promise<RecyclerBatchSummaryItem[]> {
    const allowedDropPointIds = await this.resolveAllowedDropPointIds(user);
    const rows = await this.repo.findRecyclerBatches({
      ...query,
      dropPointIds: allowedDropPointIds,
    });

    return rows.map((r) => ({
      id: r.id,
      drop_point_id: r.drop_point_id,
      route: r.route as RouteType,
      status: r.status as BatchStatus,
      recipient_name: r.recipient_name,
      sealed_at: r.sealed_at,
      handed_over_at: r.handed_over_at,
      created_at: r.created_at,
      total_items: r.total_items,
      drop_point: {
        id: r.drop_point.id,
        name: r.drop_point.name,
        city: r.drop_point.city,
        address: r.drop_point.address,
        contact: null,
      },
    }));
  }

  async getRecyclerManifestDetail(batchId: string, user?: AuthUser): Promise<RecyclerBatchDetail> {
    const allowedDropPointIds = await this.resolveAllowedDropPointIds(user);
    const batch = await this.repo.findRecyclerBatchById(batchId, allowedDropPointIds);
    if (!batch) {
      throw new AppError(
        'NOT_FOUND',
        404,
        'Manifest batch tidak ditemukan atau batch belum berstatus disegel/diserahkan.',
      );
    }

    const totalItems = batch.items.length;
    let pureCount = 0;
    const fiberSums: Record<string, number> = {};

    for (const item of batch.items) {
      const g = item.garment;
      if (batch.route === 'recycle_cellulose' && g.fiber_class === 'cellulose_pure') {
        pureCount++;
      } else if (batch.route === 'recycle_synthetic' && g.fiber_class === 'synthetic_pure') {
        pureCount++;
      } else if (g.fiber_class === 'cellulose_pure' || g.fiber_class === 'synthetic_pure' || g.fiber_class === 'other_pure') {
        pureCount++;
      }

      if (g.fibers && g.fibers.length > 0) {
        for (const f of g.fibers) {
          fiberSums[f.fiber_type] = (fiberSums[f.fiber_type] || 0) + f.percentage;
        }
      }
    }

    const purityPercentage = totalItems > 0 ? Math.round((pureCount / totalItems) * 100) : 100;
    const allVerified = totalItems > 0 ? batch.items.every((i) => i.garment.verified_at !== null) : false;

    const fibersBreakdown = Object.entries(fiberSums)
      .map(([fiberType, sumPercentage]) => ({
        fiber_type: fiberType,
        percentage: totalItems > 0 ? Math.round(sumPercentage / totalItems) : 0,
      }))
      .sort((a, b) => b.percentage - a.percentage);

    const sanitizedItems = batch.items.map((item) => {
      const g = item.garment;
      return {
        garment_id: g.id,
        public_code: g.public_code,
        name: g.name,
        category: g.category,
        condition: g.condition,
        fiber_class: g.fiber_class,
        composition_source: g.composition_source,
        verified_at: g.verified_at,
        added_at: item.added_at,
        fibers: g.fibers.map((f) => ({
          fiber_type: f.fiber_type,
          percentage: f.percentage,
        })),
      };
    });

    return {
      id: batch.id,
      route: batch.route as RouteType,
      status: batch.status as BatchStatus,
      recipient_name: batch.recipient_name,
      sealed_at: batch.sealed_at,
      handed_over_at: batch.handed_over_at,
      created_at: batch.created_at,
      drop_point: {
        id: batch.drop_point.id,
        name: batch.drop_point.name,
        city: batch.drop_point.city,
        address: batch.drop_point.address,
        contact: null,
      },
      aggregate: {
        total_items: totalItems,
        purity_percentage: purityPercentage,
        all_verified: allVerified,
        fibers_breakdown: fibersBreakdown,
      },
      items: sanitizedItems,
    };
  }

  async generateRecyclerManifestCsv(
    batchId: string,
    user?: AuthUser,
  ): Promise<{ csv: string; filename: string }> {
    const detail = await this.getRecyclerManifestDetail(batchId, user);
    const routeLabel = ROUTE_LABELS[detail.route]?.title || detail.route;
    const statusLabel = BATCH_STATUS_LABELS[detail.status] || detail.status;

    const escapeCsv = (str: string | null | undefined): string => {
      if (str === null || str === undefined) return '""';
      const s = String(str).replace(/"/g, '""');
      return `"${s}"`;
    };

    const lines: string[] = [
      `# MANIFEST INBOUND DAUR ULANG TEKSTIL TRCE`,
      `# ID Batch: ${detail.id}`,
      `# Mitra Daur Ulang: ${detail.recipient_name || 'Umum'}`,
      `# Titik Kumpul Asal: ${detail.drop_point.name} (${detail.drop_point.city})`,
      `# Rute Sirkular: ${routeLabel}`,
      `# Status: ${statusLabel}`,
      `# Tingkat Kemurnian Serat: ${detail.aggregate.purity_percentage}%`,
      `# Status Verifikasi Fisik: ${detail.aggregate.all_verified ? '100% Terverifikasi' : 'Parsial'}`,
      `# Total Pakaian: ${detail.items.length}`,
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

    for (const item of detail.items) {
      const categoryLabel = CATEGORY_LABELS[item.category] || item.category;
      const conditionLabel = CONDITION_LABELS[item.condition] || item.condition;
      const fiberClassLabel = FIBER_CLASS_LABELS[item.fiber_class]?.title || item.fiber_class;
      const verificationLabel = item.verified_at ? 'Terverifikasi' : 'Belum Terverifikasi';

      const compositionStr =
        item.fibers && item.fibers.length > 0
          ? item.fibers.map((f) => `${f.percentage}% ${FIBER_TYPE_LABELS[f.fiber_type] || f.fiber_type}`).join(', ')
          : 'Tidak Diketahui';

      const row = [
        escapeCsv(item.public_code),
        escapeCsv(item.name),
        escapeCsv(categoryLabel),
        escapeCsv(conditionLabel),
        escapeCsv(compositionStr),
        escapeCsv(fiberClassLabel),
        escapeCsv(verificationLabel),
        escapeCsv(item.added_at),
      ].join(',');

      lines.push(row);
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const safeRecipient = (detail.recipient_name || 'Recycler').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `Manifest-${safeRecipient}-${detail.id.slice(0, 8)}.csv`;

    return { csv: csvContent, filename };
  }
}

export const recyclerService = new RecyclerService();
