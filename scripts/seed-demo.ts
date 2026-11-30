import * as fs from 'node:fs';
import * as path from 'node:path';
import { assertSafeSeedTarget } from './seed/seed-guard.js';

// Entity modules (F3-5)
import {
  DEMO_USERS,
  getAdminPassword,
  generateProfilesSQL,
} from './seed/seed-profiles.js';

import {
  OPERATOR_DROP_POINT_ID,
  SECOND_DROP_POINT_ID,
  generateDropPointsOperatorSQL,
} from './seed/seed-drop-points.js';

import {
  DEMO_BATCHES,
  generateBatchesSQL,
} from './seed/seed-batches.js';

import {
  DEMO_GARMENTS,
  validateAllGarments,
  generateGarmentsSQL,
  type SeedGarment,
} from './seed/seed-garments.js';

import {
  DEMO_EXCHANGE_REQUEST,
  DEMO_HANDOVER_TOKEN,
  DEMO_PEPPER,
  DEMO_TOKEN_HASH,
  generateListingsSQL,
} from './seed/seed-listings.js';

// Re-export for backwards compatibility and tests (seed-demo.test.ts)
export {
  DEMO_USERS,
  getAdminPassword,
  OPERATOR_DROP_POINT_ID,
  SECOND_DROP_POINT_ID,
  DEMO_BATCHES,
  DEMO_GARMENTS,
  validateAllGarments,
  DEMO_EXCHANGE_REQUEST,
  DEMO_HANDOVER_TOKEN,
  DEMO_PEPPER,
  DEMO_TOKEN_HASH,
};
export type { SeedGarment };

export function generateSeedSQL(): string {
  // If attempting to execute live seeding, assert safe seed target guard (7g)
  if (process.env.RUN_DB_SEED === '1') {
    assertSafeSeedTarget();
  }

  const emailToUserId = new Map(DEMO_USERS.map((u) => [u.email, u.id]));
  const collectorUserId = emailToUserId.get('collector@trce.demo') || '';

  const sqlLines: string[] = [
    '-- ==============================================================================',
    '-- Trce — Demo Seed Script (Fase 7 · T-070 · PRD G8)',
    '-- ==============================================================================',
    'BEGIN;',
    generateProfilesSQL(),
    generateDropPointsOperatorSQL(collectorUserId),
    generateBatchesSQL(collectorUserId),
    generateGarmentsSQL(emailToUserId),
    generateListingsSQL(DEMO_GARMENTS, emailToUserId),
    'COMMIT;',
  ];

  return sqlLines.join('\n');
}

export function run(): void {
  // Enforce DB seed safety target guard if running live seed (7g)
  if (process.env.RUN_DB_SEED === '1') {
    assertSafeSeedTarget();
  }

  console.log('--- Validasi Semua Pakaian Demo ---');
  validateAllGarments();

  console.log('\n--- Menghasilkan Script SQL Demo ---');
  const sql = generateSeedSQL();

  const outPath = path.resolve(import.meta.dirname, '..', 'supabase', 'seed-demo.sql');
  fs.writeFileSync(outPath, sql, 'utf-8');
  console.log(`✓ Berhasil menulis file SQL seed demo ke: ${outPath}`);
  console.log(`  Ukuran: ${(sql.length / 1024).toFixed(1)} KB`);
  console.log(`  Total akun demo: ${DEMO_USERS.length}`);
  console.log(`  Total pakaian: ${DEMO_GARMENTS.length}`);
  console.log(`  Total batch: ${DEMO_BATCHES.length}`);
  console.log(`  Token serah-terima demo: ${DEMO_HANDOVER_TOKEN} (Public Code: TR-X4DA9R1D)`);
}

if (process.argv[1] && process.argv[1].endsWith('seed-demo.ts')) {
  run();
}
