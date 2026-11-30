import { logger } from './logger.js';

export interface AuditEventPayload {
  event:
    | 'garment_created'
    | 'garment_updated'
    | 'garment_deleted'
    | 'handover_intent_generated'
    | 'drop_off_completed'
    | 'batch_sealed'
    | 'batch_handed_over'
    | 'transfer_completed'
    | 'role_assigned';
  actorId?: string | null;
  garmentId?: string;
  dropPointId?: string;
  batchId?: string;
  details?: Record<string, unknown>;
}

/**
 * Layanan Observabilitas & Audit Terstruktur (T-208 · R-202 · D2).
 * Mencatat exception tidak tertangani dan event audit rantai kustodi sirkular ke stdout (JSON).
 * Catatan: Pengiriman envelope ke Sentry dihapus (D2) untuk transparansi;
 * agregasi log dilakukan oleh runtime/platform log drain (Railway/Vercel).
 */
export class ObservabilityService {
  /**
   * Menangkap dan mencatat exception yang tidak tertangani ke sistem log terstruktur.
   */
  captureException(err: unknown, context?: Record<string, unknown>): void {
    const errorMessage = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : undefined;

    logger.error('Centralized error captured', {
      error: errorMessage,
      stack,
      ...context,
    });
  }

  /**
   * Pencatatan log audit terstruktur untuk operasi rantai kustodi sirkular kritis.
   */
  logAuditEvent(payload: AuditEventPayload): void {
    logger.info(`[AUDIT] ${payload.event}`, {
      audit: true,
      timestamp: new Date().toISOString(),
      ...payload,
    });
  }
}

export const observability = new ObservabilityService();
