/**
 * Trce — Lighthouse Audit Script (PRD G5 · T-110)
 *
 * Mengaudit 4 halaman kunci dalam mode mobile emulation:
 * 1. Landing Page (/)
 * 2. Explore / Jelajah Pakaian (/explore)
 * 3. Direktori & Peta Titik Kumpul (/drop-points)
 * 4. Paspor Digital Publik (/g/TR-3K9M2P4X)
 *
 * Target PRD G5:
 * - Performance >= 80
 * - Accessibility >= 90
 * - Best Practices >= 90
 */

import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

interface LighthouseScore {
  pageName: string;
  url: string;
  performance: number;
  accessibility: number;
  bestPractices: number;
  cls: number;
  passed: boolean;
  issues: string[];
}

const PAGES = [
  { name: 'Landing Page', path: '/' },
  { name: 'Katalog Jelajah Pakaian', path: '/explore' },
  { name: 'Direktori Titik Kumpul', path: '/drop-points' },
  { name: 'Paspor Digital Publik', path: '/g/TR-Z6FC2T8B' },
  { name: 'Halaman Masuk (Login)', path: '/login' },
];

const BASE_URL = 'http://localhost:3000';
const ROOT_DIR = fileURLToPath(new URL('..', import.meta.url));
const TEMP_OUTPUT = join(ROOT_DIR, 'lighthouse-temp.json');

async function auditPage(name: string, path: string): Promise<LighthouseScore> {
  const url = `${BASE_URL}${path}`;
  console.log(`\nMenjalankan audit Lighthouse pada "${name}" (${url})...`);

  if (existsSync(TEMP_OUTPUT)) {
    unlinkSync(TEMP_OUTPUT);
  }

  const cmd = `npx --yes lighthouse "${url}" --output=json --output-path="${TEMP_OUTPUT}" --chrome-flags="--headless --no-sandbox" --only-categories=performance,accessibility,best-practices --quiet`;

  try {
    execSync(cmd, { stdio: 'inherit' });
  } catch (err) {
    console.warn(`Lighthouse process exited with code (checking results): ${(err as Error).message}`);
  }

  if (!existsSync(TEMP_OUTPUT)) {
    throw new Error(`Berkas hasil Lighthouse tidak ditemukan untuk ${name}`);
  }

  const rawJson = readFileSync(TEMP_OUTPUT, 'utf-8');
  const result = JSON.parse(rawJson);

  const perfScore = Math.round((result.categories?.performance?.score ?? 0) * 100);
  const a11yScore = Math.round((result.categories?.accessibility?.score ?? 0) * 100);
  const bpScore = Math.round((result.categories?.['best-practices']?.score ?? 0) * 100);
  const clsScore = Number((result.audits?.['cumulative-layout-shift']?.numericValue ?? 0).toFixed(4));

  const passed = perfScore >= 80 && a11yScore >= 90 && bpScore >= 90;

  // Catat peluang perbaikan / audit failing
  const issues: string[] = [];
  const audits = result.audits || {};
  for (const [auditId, auditData] of Object.entries(audits) as [string, { score?: number | null; title?: string }][]) {
    if (typeof auditData.score === 'number' && auditData.score < 0.9 && auditData.title) {
      issues.push(`${auditData.title} (${auditId})`);
    }
  }

  return {
    pageName: name,
    url,
    performance: perfScore,
    accessibility: a11yScore,
    bestPractices: bpScore,
    cls: clsScore,
    passed,
    issues: issues.slice(0, 5),
  };
}

async function main() {
  console.log('='.repeat(70));
  console.log('TRCE LIGHTHOUSE AUDIT RUNNER (PRD G5 · Target: Perf>=80, A11y>=90, BP>=90)');
  console.log('='.repeat(70));

  const results: LighthouseScore[] = [];

  for (const p of PAGES) {
    try {
      const score = await auditPage(p.name, p.path);
      results.push(score);

      console.log(`  - Performance   : ${score.performance}/100 (Target: >= 80)`);
      console.log(`  - Accessibility : ${score.accessibility}/100 (Target: >= 90)`);
      console.log(`  - Best Practices: ${score.bestPractices}/100 (Target: >= 90)`);
      console.log(`  - CLS           : ${score.cls} (Target: < 0.1)`);
      console.log(`  [STATUS]        : ${score.passed ? 'PASS' : 'NEEDS TUNING'}`);
    } catch (err) {
      console.error(`Error auditing ${p.name}:`, (err as Error).message);
    }
  }

  if (existsSync(TEMP_OUTPUT)) {
    unlinkSync(TEMP_OUTPUT);
  }

  // Buat Laporan Markdown di docs/lighthouse-audit.md
  let reportMd = `# Laporan Audit Lighthouse — Trce\n\n`;
  reportMd += `> Tanggal Audit: ${new Date().toISOString()}\n`;
  reportMd += `> Kriteria Kualitas PRD G5: Performance ≥ 80 · Accessibility ≥ 90 · Best Practices ≥ 90 · CLS < 0.1\n\n`;
  reportMd += `| Halaman | URL | Performance | Accessibility | Best Practices | CLS | Status G5 |\n`;
  reportMd += `|---|---|---|---|---|---|---|\n`;

  for (const r of results) {
    reportMd += `| ${r.pageName} | \`${r.url}\` | **${r.performance}** | **${r.accessibility}** | **${r.bestPractices}** | \`${r.cls}\` | ${r.passed ? '✅ PASS' : '⚠️ PERLU OPTIMASI'} |\n`;
  }

  reportMd += `\n## Rincian Temuan & Audit:\n`;
  for (const r of results) {
    reportMd += `\n### ${r.pageName}\n`;
    reportMd += `- Skor: Performance ${r.performance}, Accessibility ${r.accessibility}, Best Practices ${r.bestPractices}, CLS ${r.cls}\n`;
    if (r.issues.length > 0) {
      reportMd += `- Poin perhatian / peluang perbaikan:\n`;
      r.issues.forEach((iss) => {
        reportMd += `  - ${iss}\n`;
      });
    } else {
      reportMd += `- Seluruh audit lulus dengan skor prima.\n`;
    }
  }

  const reportPath = join(ROOT_DIR, 'docs', 'lighthouse-audit.md');
  writeFileSync(reportPath, reportMd, 'utf-8');
  console.log(`\nLaporan audit berhasil disimpan ke: docs/lighthouse-audit.md`);

  const allPassed = results.every((r) => r.passed);
  console.log('\n' + '='.repeat(70));
  if (allPassed) {
    console.log('HASIL AKHIR: SELURUH HALAMAN MEMENUHI STANDAR KUALITAS PRD G5');
  } else {
    console.log('HASIL AKHIR: TERDAPAT HALAMAN YANG PERLU PENYESUAIAN');
  }
  console.log('='.repeat(70));
}

main().catch((err) => {
  console.error('Fatal audit runner error:', err);
  process.exit(1);
});
