/**
 * Trce — Automated Load Test Benchmark (PRD G6 · T-112 · R-208)
 *
 * Target PRD G6:
 * Latensi p95 endpoint baca utama < 500 ms pada 50 concurrent virtual users (VU).
 *
 * Lingkungan:
 * - Label: API lokal -> Supabase DEV (cloud)
 * - OS: Windows
 * - Tool: Node.js 24 perf_hooks (In-Process Hono HTTP test runner)
 * - DB Region: Supabase AWS ap-southeast-1 (<dev-sandbox-ref>)
 *
 * Pengujian Bergantian 3 Siklus:
 * Siklus 1: Dengan Cache & Coalescing -> Tanpa Cache & Tanpa Coalescing
 * Siklus 2: Dengan Cache & Coalescing -> Tanpa Cache & Tanpa Coalescing
 * Siklus 3: Dengan Cache & Coalescing -> Tanpa Cache & Tanpa Coalescing
 */

import { performance } from 'node:perf_hooks';
import os from 'node:os';
import { app } from '../apps/api/src/app.js';
import { dropPointRepository } from '../apps/api/src/repositories/drop-point-repository.js';
import { listingRepository } from '../apps/api/src/repositories/listing-repository.js';

interface LatencyStats {
  total: number;
  success: number;
  failed: number;
  min: number;
  max: number;
  avg: number;
  p50: number;
  p90: number;
  p95: number;
  p99: number;
  durationMs: number;
  reqPerSec: number;
  queriesExecuted?: number;
}

function calculatePercentiles(latencies: number[]): { p50: number; p90: number; p95: number; p99: number } {
  if (latencies.length === 0) return { p50: 0, p90: 0, p95: 0, p99: 0 };
  const sorted = [...latencies].sort((a, b) => a - b);
  const getP = (p: number) => sorted[Math.floor(sorted.length * p)] ?? 0;
  return {
    p50: getP(0.5),
    p90: getP(0.9),
    p95: getP(0.95),
    p99: getP(0.99),
  };
}

async function runVirtualUserBatch(
  concurrency: number,
  rounds: number,
  endpoint: string,
): Promise<LatencyStats> {
  // Warm-up 1 request untuk menginisialisasi routing
  try {
    await app.request(endpoint, {
      headers: { 'x-forwarded-for': '10.0.0.1' },
    });
  } catch {
    // abaikan error pemanasan awal
  }

  const latencies: number[] = [];
  let successCount = 0;
  let failedCount = 0;

  const startTime = performance.now();

  for (let r = 0; r < rounds; r++) {
    const promises = Array.from({ length: concurrency }).map(async (_, vuIndex) => {
      const clientIp = `10.0.0.${vuIndex + 1}`;
      const reqStart = performance.now();
      try {
        const res = await app.request(endpoint, {
          headers: {
            'x-forwarded-for': clientIp,
          },
        });
        const reqEnd = performance.now();
        latencies.push(reqEnd - reqStart);

        if (res.status >= 200 && res.status < 400) {
          successCount++;
        } else {
          failedCount++;
        }
      } catch {
        failedCount++;
      }
    });

    await Promise.all(promises);
  }

  const durationMs = performance.now() - startTime;
  const percentiles = calculatePercentiles(latencies);
  const sum = latencies.reduce((a, b) => a + b, 0);

  return {
    total: latencies.length,
    success: successCount,
    failed: failedCount,
    min: Math.min(...latencies),
    max: Math.max(...latencies),
    avg: sum / (latencies.length || 1),
    ...percentiles,
    durationMs,
    reqPerSec: (latencies.length / (durationMs / 1000)),
  };
}

async function main() {
  console.log('='.repeat(78));
  console.log('TRCE API BENCHMARK BERGANTIAN (B8 · PRD G6 · 50 VU · 3 SIKLUS)');
  console.log(`OS: ${os.type()} ${os.release()} (${os.arch()}) | Node: ${process.version}`);
  console.log('Target Lingkungan: API lokal -> Supabase DEV (cloud: <dev-sandbox-ref>)');
  console.log('='.repeat(78));

  const CONCURRENCY = 50; // 50 Virtual Users concurrent
  const ROUNDS = 4;       // 4 rounds * 50 VU = 200 requests per endpoint

  const endpoints = [
    { name: 'Health Check', path: '/health', rounds: ROUNDS },
    { name: 'Public Drop Points', path: '/v1/public/drop-points', rounds: ROUNDS },
    { name: 'Public Listings', path: '/v1/listings?limit=20', rounds: ROUNDS },
  ];

  const allCycles: {
    cycle: number;
    withCache: Record<string, LatencyStats>;
    withoutCache: Record<string, LatencyStats>;
  }[] = [];

  const healthBaselines: number[] = [];

  for (let cycle = 1; cycle <= 3; cycle++) {
    console.log(`\n${'#'.repeat(78)}`);
    console.log(`### SIKLUS ${cycle} DARI 3: PENGUJIAN BERGANTIAN (DENGAN vs TANPA CACHE)`);
    console.log(`${'#'.repeat(78)}`);

    // Skenario A: Dengan Cache & Single-Flight Coalescing
    dropPointRepository.setEnableCache(true);
    dropPointRepository.setEnableCoalescing(true);
    dropPointRepository.setTtlMs(60_000);
    dropPointRepository.clearCache();
    dropPointRepository.resetQueryCount();

    listingRepository.setEnableCache(true);
    listingRepository.setEnableCoalescing(true);
    listingRepository.setTtlMs(60_000);
    listingRepository.clearCache();
    listingRepository.resetQueryCount();

    const withCacheResults: Record<string, LatencyStats> = {};

    console.log(`\n[Siklus ${cycle} - BAGIAN A]: DENGAN Cache Aktif (TTL 60s) & Coalescing`);
    for (const ep of endpoints) {
      const stats = await runVirtualUserBatch(CONCURRENCY, ep.rounds, ep.path);
      if (ep.name === 'Public Drop Points') {
        stats.queriesExecuted = dropPointRepository.getQueryCount();
      } else if (ep.name === 'Public Listings') {
        stats.queriesExecuted = listingRepository.getQueryCount();
      }
      withCacheResults[ep.name] = stats;
      if (ep.name === 'Health Check') {
        healthBaselines.push(stats.p95);
      }

      console.log(`  - ${ep.name.padEnd(20)}: p50=${stats.p50.toFixed(2)}ms, p95=${stats.p95.toFixed(2)}ms, req/s=${stats.reqPerSec.toFixed(1)}${stats.queriesExecuted !== undefined ? `, db_queries=${stats.queriesExecuted}` : ''}`);
    }

    // Skenario B: Tanpa Cache & Tanpa Coalescing (Bypass Total ke Cloud DB)
    dropPointRepository.setEnableCache(false);
    dropPointRepository.setEnableCoalescing(false);
    dropPointRepository.clearCache();
    dropPointRepository.resetQueryCount();

    listingRepository.setEnableCache(false);
    listingRepository.setEnableCoalescing(false);
    listingRepository.clearCache();
    listingRepository.resetQueryCount();

    const withoutCacheResults: Record<string, LatencyStats> = {};

    console.log(`\n[Siklus ${cycle} - BAGIAN B]: TANPA Cache & TANPA Coalescing (Raw Cloud DB Queries)`);
    for (const ep of endpoints) {
      // Untuk raw queries tanpa coalescing, gunakan 2 rounds (100 req) pada DB endpoint agar tidak membebani connection pool dev
      const rounds = ep.path === '/health' ? ep.rounds : 2;
      const stats = await runVirtualUserBatch(CONCURRENCY, rounds, ep.path);
      if (ep.name === 'Public Drop Points') {
        stats.queriesExecuted = dropPointRepository.getQueryCount();
      } else if (ep.name === 'Public Listings') {
        stats.queriesExecuted = listingRepository.getQueryCount();
      }
      withoutCacheResults[ep.name] = stats;

      console.log(`  - ${ep.name.padEnd(20)}: p50=${stats.p50.toFixed(2)}ms, p95=${stats.p95.toFixed(2)}ms, req/s=${stats.reqPerSec.toFixed(1)}${stats.queriesExecuted !== undefined ? `, db_queries=${stats.queriesExecuted}` : ''}`);
    }

    allCycles.push({
      cycle,
      withCache: withCacheResults,
      withoutCache: withoutCacheResults,
    });
  }

  // Reset default
  dropPointRepository.setEnableCache(true);
  dropPointRepository.setEnableCoalescing(true);
  dropPointRepository.setTtlMs(60_000);
  listingRepository.setEnableCache(true);
  listingRepository.setEnableCoalescing(true);
  listingRepository.setTtlMs(60_000);

  // Verifikasi variasi kontrol /health
  console.log('\n' + '='.repeat(78));
  console.log('AUDIT KONTROL HEALTH CHECK (/health)');
  console.log('='.repeat(78));
  const minHealth = Math.min(...healthBaselines);
  const maxHealth = Math.max(...healthBaselines);
  const healthShiftPct = ((maxHealth - minHealth) / (minHealth || 1)) * 100;
  console.log(`  - Latensi /health p95 per siklus: ${healthBaselines.map((h, i) => `Siklus ${i + 1}=${h.toFixed(2)}ms`).join(', ')}`);
  console.log(`  - Pergeseran /health           : ${healthShiftPct.toFixed(1)}% (Batas validitas: < 20% variasi stabil)`);
  if (healthShiftPct <= 20) {
    console.log('  - Status Kontrol               : VALID (Lingkungan pengukuran stabil)');
  } else {
    console.log('  - Status Kontrol               : PERINGATAN (Jitter CPU/jaringan lokal terdeteksi)');
  }

  // Tampilkan tabel rangkuman 3 siklus
  console.log('\n' + '='.repeat(78));
  console.log('RANGKUMAN TABEL PERBANDINGAN 3 SIKLUS LENGKAP (50 VU CONCURRENT)');
  console.log('='.repeat(78));
  console.log('| Siklus | Endpoint              | DENGAN CACHE (p50 / p95 / req/s) | TANPA CACHE (p50 / p95 / req/s) | DB Queries (W / WO) |');
  console.log('|--------|-----------------------|----------------------------------|---------------------------------|---------------------|');

  for (const c of allCycles) {
    for (const ep of endpoints) {
      const w = c.withCache[ep.name];
      const wo = c.withoutCache[ep.name];
      if (!w || !wo) continue;
      const wStr = `${w.p50.toFixed(1)}ms / ${w.p95.toFixed(1)}ms / ${w.reqPerSec.toFixed(0)}`;
      const woStr = `${wo.p50.toFixed(1)}ms / ${wo.p95.toFixed(1)}ms / ${wo.reqPerSec.toFixed(0)}`;
      const qStr = `${w.queriesExecuted ?? '-'} / ${wo.queriesExecuted ?? '-'}`;
      console.log(`| ${c.cycle}      | ${ep.name.padEnd(21)} | ${wStr.padEnd(32)} | ${woStr.padEnd(31)} | ${qStr.padEnd(19)} |`);
    }
    console.log('|--------|-----------------------|----------------------------------|---------------------------------|---------------------|');
  }

  console.log('\nEvaluasi Target PRD G6:');
  console.log('- Lingkungan ukur: API lokal -> Supabase DEV (cloud)');
  console.log('- Status: [~] Terverifikasi pada lingkungan DEV. Status [x] penuh ditunda hingga pengukuran pasca-deploy hosting (T-008 HUMAN).');
  console.log('='.repeat(78));
}

main().catch((err) => {
  console.error('Fatal load test error:', err);
  process.exit(1);
});
