import { describe, expect, it, vi } from 'vitest';
import { dropPointRepository } from './drop-point-repository.js';
import { supabaseAdmin } from '../lib/supabase.js';
import { logger } from '../lib/logger.js';

describe('DropPointRepository.findNearbySpatial (T-203 · R-203 · D4)', () => {
  it('logs warning with error code (no PII) and returns null when PostGIS RPC returns error', async () => {
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const rpcSpy = vi.spyOn(supabaseAdmin, 'rpc').mockResolvedValueOnce({
      data: null,
      error: {
        code: '42883',
        message: 'function fn_nearby_drop_points does not exist',
        details: '',
        hint: '',
      },
      count: null,
      status: 400,
      statusText: 'Bad Request',
    } as never);

    const result = await dropPointRepository.findNearbySpatial({
      latitude: -6.2088,
      longitude: 106.8456,
      radiusKm: 25,
    });

    expect(result).toBeNull();
    expect(warnSpy).toHaveBeenCalled();
    const [msg, meta] = warnSpy.mock.calls[0] ?? [];
    expect(msg).toContain('fallback ke Haversine');
    expect(meta).toEqual({ errorCode: '42883' });
    // Verify no PII (no coordinates or query strings logged)
    expect(meta).not.toHaveProperty('latitude');
    expect(meta).not.toHaveProperty('longitude');

    warnSpy.mockRestore();
    rpcSpy.mockRestore();
  });

  it('logs warning with error code (no PII) and returns null when PostGIS RPC throws exception', async () => {
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const rpcSpy = vi.spyOn(supabaseAdmin, 'rpc').mockRejectedValueOnce(new Error('Network failure'));

    const result = await dropPointRepository.findNearbySpatial({
      latitude: -6.2088,
      longitude: 106.8456,
    });

    expect(result).toBeNull();
    expect(warnSpy).toHaveBeenCalled();
    const [msg, meta] = warnSpy.mock.calls[0] ?? [];
    expect(msg).toContain('fallback ke Haversine');
    expect(meta).toEqual({ errorCode: 'Error' });

    warnSpy.mockRestore();
    rpcSpy.mockRestore();
  });

  it('returns data correctly when PostGIS RPC succeeds', async () => {
    const mockData = [
      {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Drop Point Alpha',
        distance_km: 3.5,
      },
    ];
    const rpcSpy = vi.spyOn(supabaseAdmin, 'rpc').mockResolvedValueOnce({
      data: mockData,
      error: null,
      count: 1,
      status: 200,
      statusText: 'OK',
    } as never);

    const result = await dropPointRepository.findNearbySpatial({
      latitude: -6.2088,
      longitude: 106.8456,
    });

    expect(result).toEqual(mockData);

    rpcSpy.mockRestore();
  });
});
