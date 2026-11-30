import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEMO_USERS, getAdminPassword } from './seed-demo.js';

describe('R-105: Admin Demo Credentials Security', () => {
  const originalEnv = process.env.DEMO_ADMIN_PASSWORD;

  beforeEach(() => {
    delete process.env.DEMO_ADMIN_PASSWORD;
  });

  afterEach(() => {
    if (originalEnv !== undefined) {
      process.env.DEMO_ADMIN_PASSWORD = originalEnv;
    } else {
      delete process.env.DEMO_ADMIN_PASSWORD;
    }
  });

  it('throws an error if DEMO_ADMIN_PASSWORD is not set when accessing admin password', () => {
    delete process.env.DEMO_ADMIN_PASSWORD;
    const adminUser = DEMO_USERS.find((u) => u.role === 'admin');
    expect(adminUser).toBeDefined();

    expect(() => adminUser?.password).toThrowError(/DEMO_ADMIN_PASSWORD/);
    expect(() => getAdminPassword()).toThrowError(/DEMO_ADMIN_PASSWORD/);
  });

  it('throws an error if DEMO_ADMIN_PASSWORD is empty or whitespace', () => {
    process.env.DEMO_ADMIN_PASSWORD = '   ';
    const adminUser = DEMO_USERS.find((u) => u.role === 'admin');
    expect(adminUser).toBeDefined();

    expect(() => adminUser?.password).toThrowError(/DEMO_ADMIN_PASSWORD/);
    expect(() => getAdminPassword()).toThrowError(/DEMO_ADMIN_PASSWORD/);
  });

  it('returns the configured password when DEMO_ADMIN_PASSWORD is set', () => {
    process.env.DEMO_ADMIN_PASSWORD = 'SuperSecurePassword2026!';
    const adminUser = DEMO_USERS.find((u) => u.role === 'admin');
    expect(adminUser).toBeDefined();

    expect(adminUser?.password).toBe('SuperSecurePassword2026!');
    expect(getAdminPassword()).toBe('SuperSecurePassword2026!');
  });
});
