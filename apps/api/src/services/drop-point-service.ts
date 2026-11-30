import { createHash, randomInt } from 'node:crypto';
import {
  calculateDistanceKm,
  recommendRoute,
  ROUTE_LABELS,
  type DropPointItem,
  type DropPointQueryInput,
  type RouteRecommendation,
  type RouteType,
} from '@trce/shared';
import { AppError } from '../lib/errors.js';
import { env } from '../env.js';
import { observability } from '../lib/observability.js';
import { garmentRepository, type GarmentWithFibers } from '../repositories/garment-repository.js';
import { dropPointRepository } from '../repositories/drop-point-repository.js';

export interface GarmentRouteResponse {
  garment: GarmentWithFibers;
  recommendation: RouteRecommendation;
  drop_points: DropPointItem[];
}

export interface HandoverIntentResponse {
  token: string;
  expires_at: string;
  garment: {
    id: string;
    public_code: string;
    name: string;
  };
  drop_point: {
    id: string;
    name: string;
    address: string | null;
    city: string;
  };
}

export class DropPointService {
  async getPublicDropPoints(query: DropPointQueryInput): Promise<{ items: DropPointItem[] }> {
    const hasLocation =
      typeof query.latitude === 'number' &&
      typeof query.longitude === 'number' &&
      !isNaN(query.latitude) &&
      !isNaN(query.longitude);

    // Coba pencarian PostGIS (T-203) bila koordinat pengguna tersedia
    if (hasLocation) {
      const spatialResults = await dropPointRepository.findNearbySpatial({
        latitude: query.latitude!,
        longitude: query.longitude!,
        route: query.route,
        city: query.city,
        limit: query.limit,
      });

      if (spatialResults) {
        return {
          items: spatialResults.map((row) => ({
            id: row.id,
            name: row.name,
            type: row.type,
            address: row.address,
            city: row.city,
            latitude: row.latitude,
            longitude: row.longitude,
            accepted_routes: row.accepted_routes as RouteType[],
            opening_hours: row.opening_hours,
            contact: row.contact,
            is_active: row.is_active,
            is_verified: row.is_verified,
            distance_km: row.distance_km,
          })),
        };
      }
    }

    const rows = await dropPointRepository.findActive({
      route: query.route,
      city: query.city,
    });

    let items: DropPointItem[] = rows.map((row) => {
      let distanceKm: number | undefined;
      if (hasLocation) {
        const rawDist = calculateDistanceKm(
          { latitude: query.latitude!, longitude: query.longitude! },
          { latitude: row.latitude, longitude: row.longitude },
        );
        distanceKm = Math.round(rawDist * 10) / 10;
      }

      return {
        id: row.id,
        name: row.name,
        type: row.type,
        address: row.address,
        city: row.city,
        latitude: row.latitude,
        longitude: row.longitude,
        accepted_routes: row.accepted_routes as RouteType[],
        opening_hours: row.opening_hours,
        contact: row.contact,
        is_active: row.is_active,
        is_verified: row.is_verified,
        distance_km: distanceKm,
      };
    });

    if (hasLocation) {
      items.sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity));
    } else {
      items.sort((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name));
    }

    const limit = query.limit || 20;
    if (items.length > limit) {
      items = items.slice(0, limit);
    }

    return { items };
  }

  async getGarmentRoute(
    garmentId: string,
    ownerId: string,
    location?: { latitude?: number; longitude?: number; city?: string },
  ): Promise<GarmentRouteResponse> {
    const garment = await garmentRepository.findById(garmentId);

    // Guard: hanya pemilik yang dapat melihat (PRD FR-013: 404 jika bukan pemilik untuk mencegah probing)
    if (!garment || garment.owner_id !== ownerId) {
      throw new AppError('NOT_FOUND', 404, 'Pakaian tidak ditemukan.');
    }

    const recommendation = recommendRoute({
      condition: garment.condition,
      fiber_class: garment.fiber_class,
      composition_source: garment.composition_source,
      verified: !!garment.verified_at,
    });

    // Cari titik kumpul yang menerima rute ini
    const { items: dropPoints } = await this.getPublicDropPoints({
      route: recommendation.route,
      latitude: location?.latitude,
      longitude: location?.longitude,
      city: location?.city,
      limit: 50,
    });

    return {
      garment,
      recommendation,
      drop_points: dropPoints,
    };
  }

  async createHandoverIntent(
    garmentId: string,
    ownerId: string,
    dropPointId: string,
  ): Promise<HandoverIntentResponse> {
    const garment = await garmentRepository.findById(garmentId);

    if (!garment || garment.owner_id !== ownerId) {
      throw new AppError('NOT_FOUND', 404, 'Pakaian tidak ditemukan.');
    }

    // Status pakaian harus active atau listed untuk dapat diserahkan ke titik kumpul
    if (garment.status !== 'active' && garment.status !== 'listed') {
      throw new AppError(
        'BAD_REQUEST',
        400,
        `Pakaian dengan status "${garment.status}" tidak dapat diserahkan ke titik kumpul.`,
      );
    }

    const dropPoint = await dropPointRepository.findById(dropPointId);
    if (!dropPoint || !dropPoint.is_active) {
      throw new AppError('NOT_FOUND', 404, 'Titik kumpul tidak ditemukan atau sedang tidak aktif.');
    }

    const recommendation = recommendRoute({
      condition: garment.condition,
      fiber_class: garment.fiber_class,
      composition_source: garment.composition_source,
      verified: !!garment.verified_at,
    });

    const acceptedRoutes = dropPoint.accepted_routes as RouteType[];
    if (!acceptedRoutes.includes(recommendation.route)) {
      const routeTitle = ROUTE_LABELS[recommendation.route]?.title ?? recommendation.route;
      throw new AppError(
        'ROUTE_NOT_ACCEPTED',
        422,
        `Titik kumpul "${dropPoint.name}" tidak menerima rute "${routeTitle}". Silakan pilih titik kumpul lain yang sesuai.`,
      );
    }

    // 1. Buat token 6 digit acak yang aman secara kriptografi
    const token = randomInt(100000, 1000000).toString();

    // 2. Hash token dengan SHA-256 + PEPPER rahasia
    const tokenHash = createHash('sha256')
      .update(token + env.HANDOVER_TOKEN_PEPPER)
      .digest('hex');

    // 3. TTL 24 jam (FR-030)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    // 4. Simpan intent & custody event
    await dropPointRepository.createHandoverIntent({
      garment_id: garment.id,
      owner_id: ownerId,
      drop_point_id: dropPoint.id,
      token_hash: tokenHash,
      expires_at: expiresAt,
      metadata: {
        route: recommendation.route,
        drop_point_name: dropPoint.name,
      },
    });

    observability.logAuditEvent({
      event: 'handover_intent_generated',
      actorId: ownerId,
      garmentId: garment.id,
      dropPointId: dropPoint.id,
      details: {
        route: recommendation.route,
        drop_point_name: dropPoint.name,
      },
    });

    return {
      token, // DITAMPILKAN HANYA SEKALI PADA RESPONS INI (FR-030)
      expires_at: expiresAt,
      garment: {
        id: garment.id,
        public_code: garment.public_code,
        name: garment.name,
      },
      drop_point: {
        id: dropPoint.id,
        name: dropPoint.name,
        address: dropPoint.address,
        city: dropPoint.city,
      },
    };
  }
}

export const dropPointService = new DropPointService();
