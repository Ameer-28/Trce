import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { profileRepository } from '../repositories/profile-repository.js';
import { bearer, createTestApp } from '../test/helpers.js';

describe('R-101: Auth Backdoor Elimination', () => {
  it('rejects mock_test_token_admin with 401 on default production createApp', async () => {
    const prodApp = createApp(); // Default app with jose JWKS verification
    const res = await prodApp.request('/v1/me', {
      headers: {
        Authorization: 'Bearer mock_test_token_admin',
      },
    });

    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects mock_test_token_admin with 401 on test app created via createTestApp', async () => {
    const testApp = createTestApp();
    const res = await testApp.request('/v1/me', {
      headers: {
        Authorization: 'Bearer mock_test_token_admin',
      },
    });

    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.error.code).toBe('UNAUTHORIZED');
  });

  it('allows authenticated requests when using valid test token via bearer helper', async () => {
    vi.spyOn(profileRepository, 'findById').mockResolvedValue({
      id: 'usr_valid_consumer',
      display_name: 'Valid Consumer',
      city: 'Jakarta',
      role: 'consumer',
      created_at: '2026-11-20T00:00:00.000Z',
      updated_at: '2026-11-20T00:00:00.000Z',
    });

    const testApp = createTestApp();
    const res = await testApp.request('/v1/me', {
      headers: {
        Authorization: bearer('consumer', 'usr_valid_consumer'),
      },
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.id).toBe('usr_valid_consumer');
    expect(json.data.role).toBe('consumer');
  });
});
