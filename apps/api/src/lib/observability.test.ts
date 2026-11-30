import { describe, expect, it, vi } from 'vitest';
import { ObservabilityService } from './observability.js';
import { logger } from './logger.js';

describe('ObservabilityService (T-208)', () => {
  it('captures unhandled exceptions and logs them with context', () => {
    const errorSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
    const obs = new ObservabilityService();

    obs.captureException(new Error('Database deadlocked'), {
      requestId: 'req_123',
      endpoint: '/v1/garments',
    });

    expect(errorSpy).toHaveBeenCalled();
    const callArgs = errorSpy.mock.calls[0];
    expect(callArgs?.[0]).toBe('Centralized error captured');
    expect(callArgs?.[1]?.error).toBe('Database deadlocked');
    expect(callArgs?.[1]?.requestId).toBe('req_123');

    errorSpy.mockRestore();
  });

  it('logs audit events for critical custody lifecycle', () => {
    const infoSpy = vi.spyOn(logger, 'info').mockImplementation(() => {});
    const obs = new ObservabilityService();

    obs.logAuditEvent({
      event: 'drop_off_completed',
      actorId: 'usr_col_1',
      garmentId: 'garm_123',
      dropPointId: 'dp_jkt_1',
      details: { verified_route: 'recycle_cellulose' },
    });

    expect(infoSpy).toHaveBeenCalled();
    const callArgs = infoSpy.mock.calls[0];
    expect(callArgs?.[0]).toBe('[AUDIT] drop_off_completed');
    expect(callArgs?.[1]?.audit).toBe(true);
    expect(callArgs?.[1]?.actorId).toBe('usr_col_1');

    infoSpy.mockRestore();
  });
});
