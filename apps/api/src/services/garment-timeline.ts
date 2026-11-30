import type { CustodyEventRow } from '../repositories/garment-repository.js';
import type { RouteRecommendation } from '@trce/shared';

export interface AnonymizedCustodyEvent {
  id: number;
  event_type: string;
  actor_label: string;
  created_at: string;
  metadata: Record<string, unknown>;
}

export interface PublicGarmentResponse {
  public_code: string;
  name: string;
  category: string;
  size: string | null;
  color: string | null;
  condition: string;
  composition_source: string;
  fiber_class: string;
  is_verified: boolean;
  verified_at: string | null;
  status: string;
  note: string | null;
  photo_url?: string | null;
  label_photo_url?: string | null;
  created_at: string;
  fibers: Array<{
    fiber_type: string;
    percentage: number;
  }>;
  recommendation: RouteRecommendation;
  active_listing?: {
    id: string;
    type: 'swap' | 'donate';
    city: string;
    description: string | null;
    status: string;
  } | null;
  timeline: AnonymizedCustodyEvent[];
}

/**
 * Builds an anonymized custody timeline for public garment viewing (PRD FR-014, AGENTS §1).
 * Hides internal user IDs, access tokens, and sensitive metadata.
 */
export function buildAnonymizedTimeline(events: CustodyEventRow[]): AnonymizedCustodyEvent[] {
  const ownerAliases = new Map<string, string>();
  let ownerCounter = 1;

  return events.map((event) => {
    let actorLabel = 'Pengguna Trce';

    if (event.from_owner_id && !ownerAliases.has(event.from_owner_id)) {
      ownerAliases.set(
        event.from_owner_id,
        ownerCounter === 1 ? 'Pemilik Pertama' : `Pemilik Ke-${ownerCounter}`,
      );
      ownerCounter++;
    }

    if (event.to_owner_id && !ownerAliases.has(event.to_owner_id)) {
      ownerAliases.set(
        event.to_owner_id,
        ownerCounter === 1 ? 'Pemilik Pertama' : `Pemilik Ke-${ownerCounter}`,
      );
      ownerCounter++;
    }

    if (event.event_type === 'created') {
      actorLabel = ownerAliases.get(event.from_owner_id ?? '') || 'Pemilik Pertama';
    } else if (event.event_type === 'transferred') {
      const toAlias = ownerAliases.get(event.to_owner_id ?? '') || 'Pemilik Baru';
      actorLabel = `Diserahterimakan ke ${toAlias}`;
    } else if (event.event_type === 'dropped_off' || event.event_type === 'batched') {
      actorLabel = 'Operator Titik Kumpul Trce';
    } else if (event.event_type === 'batch_handed_over') {
      actorLabel = 'Mitra Daur Ulang / Daur Lanjut';
    } else if (event.actor_id && ownerAliases.has(event.actor_id)) {
      actorLabel = ownerAliases.get(event.actor_id) ?? 'Pemilik';
    }

    // Sanitasi metadata agar tidak ada ID atau kredensial internal
    const sanitizedMeta: Record<string, unknown> = {};
    if (typeof event.metadata === 'object' && event.metadata !== null) {
      for (const [key, val] of Object.entries(event.metadata as Record<string, unknown>)) {
        if (!key.includes('id') && !key.includes('token') && !key.includes('hash')) {
          sanitizedMeta[key] = val;
        }
      }
    }

    return {
      id: Number(event.id),
      event_type: event.event_type,
      actor_label: actorLabel,
      created_at: event.created_at,
      metadata: sanitizedMeta,
    };
  });
}
