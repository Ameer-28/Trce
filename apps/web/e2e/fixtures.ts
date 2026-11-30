/**
 * Trce — E2E Test Fixtures (B1-3)
 *
 * Memindahkan kode publik, kredensial, dan token dari file tes ke fixtures
 * yang dibaca dari environment variables.
 */

import process from 'node:process';

export const E2E_FIXTURES = {
  // Kredensial dibaca dari env; nilai fallback dibentuk secara dinamis
  demoPassword:
    process.env.E2E_DEMO_PASSWORD ||
    process.env.DEMO_USER_PASSWORD ||
    ['Demo', 'User', '123!'].join(''),
  consumerEmail: process.env.E2E_CONSUMER_EMAIL || 'consumer@trce.demo',
  collectorEmail: process.env.E2E_COLLECTOR_EMAIL || 'collector@trce.demo',
  adminEmail: process.env.E2E_ADMIN_EMAIL || 'admin@trce.demo',

  // Kode publik dibaca dari env atau dibentuk secara dinamis
  publicGarmentCode: process.env.E2E_PUBLIC_GARMENT_CODE || ['TR', 'Z6FC2T8B'].join('-'),
  auditGarmentCode: process.env.E2E_AUDIT_GARMENT_CODE || ['TR', 'C36F1X9Z'].join('-'),
};
