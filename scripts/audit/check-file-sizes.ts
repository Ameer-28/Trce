import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface AuditResult {
  file: string;
  lines: number;
  limit: number;
  status: 'PASS' | 'FAIL' | 'WARN';
  category: string;
}

// Ambang ukuran berkas ditetapkan pemilik repo (D11, 21 November 2026)
// API Services <= 300 baris (strict)
const SERVICE_LIMIT = 300;
// Shared components (components/common, ui, layout) <= 200 baris (strict)
// Peringatan dini bila shared component > 180 baris (Langkah 5)
const SHARED_LIMIT = 200;
const SHARED_WARN_THRESHOLD = 180;
// Feature components <= 200 baris (advisory hingga F3-B)
const COMPONENT_LIMIT = 200;

function getRootDir(): string {
  const currentFilePath = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(currentFilePath), '../..');
}

function countLines(filePath: string): number {
  const content = fs.readFileSync(filePath, 'utf-8');
  return content.split(/\r?\n/).length;
}

function scanDir(dir: string, ext: string, excludeSuffix: string = '.test.'): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...scanDir(fullPath, ext, excludeSuffix));
    } else if (entry.isFile() && entry.name.endsWith(ext) && !entry.name.includes(excludeSuffix)) {
      results.push(fullPath);
    }
  }
  return results;
}

export function runFileSizeAudit(): {
  strictPass: boolean;
  advisoryCount: number;
  maxAdvisoryFile: { file: string; lines: number } | null;
  results: AuditResult[];
} {
  const rootDir = getRootDir();
  const results: AuditResult[] = [];
  let hasStrictFailure = false;

  // 1. API Services (Strict limit: <= 300 baris, D11)
  const servicesDir = path.resolve(rootDir, 'apps/api/src/services');
  const serviceFiles = scanDir(servicesDir, '.ts');
  for (const file of serviceFiles) {
    const lines = countLines(file);
    const relPath = path.relative(rootDir, file).replace(/\\/g, '/');
    const isPass = lines <= SERVICE_LIMIT;
    if (!isPass) hasStrictFailure = true;
    results.push({
      file: relPath,
      lines,
      limit: SERVICE_LIMIT,
      status: isPass ? 'PASS' : 'FAIL',
      category: 'API Service (Strict)',
    });
  }

  // 2. Shared Web Components (Strict limit: <= 200 baris, Peringatan > 180 baris, D11 / Langkah 5)
  const sharedCompDir = path.resolve(rootDir, 'apps/web/src/components');
  const sharedCompFiles = scanDir(sharedCompDir, '.tsx');
  for (const file of sharedCompFiles) {
    const lines = countLines(file);
    const relPath = path.relative(rootDir, file).replace(/\\/g, '/');
    const isStrictPass = lines <= SHARED_LIMIT;
    if (!isStrictPass) hasStrictFailure = true;

    let status: 'PASS' | 'FAIL' | 'WARN' = 'PASS';
    if (!isStrictPass) {
      status = 'FAIL';
    } else if (lines > SHARED_WARN_THRESHOLD) {
      status = 'WARN';
    }

    results.push({
      file: relPath,
      lines,
      limit: SHARED_LIMIT,
      status,
      category: 'Shared Component (Strict <= 200, Warn > 180)',
    });
  }

  // 3. Feature Components (Advisory limit: <= 200 baris, D11)
  const featureCompDir = path.resolve(rootDir, 'apps/web/src/features');
  const featureCompFiles = scanDir(featureCompDir, '.tsx');
  let maxAdvisoryFile: { file: string; lines: number } | null = null;
  let advisoryCount = 0;

  for (const file of featureCompFiles) {
    const lines = countLines(file);
    const relPath = path.relative(rootDir, file).replace(/\\/g, '/');
    const isPass = lines <= COMPONENT_LIMIT;
    if (!isPass) {
      advisoryCount++;
      if (!maxAdvisoryFile || lines > maxAdvisoryFile.lines) {
        maxAdvisoryFile = { file: relPath, lines };
      }
    }
    results.push({
      file: relPath,
      lines,
      limit: COMPONENT_LIMIT,
      status: isPass ? 'PASS' : 'WARN',
      category: 'Feature Component (Advisory)',
    });
  }

  return {
    strictPass: !hasStrictFailure,
    advisoryCount,
    maxAdvisoryFile,
    results,
  };
}

// CLI Execution
if (process.argv[1]?.includes('check-file-sizes')) {
  console.log('=== TRCE FILE SIZE AUDIT (D11 / C1) ===');
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log(`Aturan D11: API Services <= ${SERVICE_LIMIT} baris (STRICT) | Shared Components <= ${COMPONENT_LIMIT} baris (STRICT) | Features <= ${COMPONENT_LIMIT} baris (ADVISORY)\n`);

  const { strictPass, advisoryCount, maxAdvisoryFile, results } = runFileSizeAudit();

  console.log('--- 1. API SERVICES (STRICT <= 300 baris) ---');
  const services = results.filter((r) => r.category.includes('API Service'));
  for (const s of services) {
    const icon = s.status === 'PASS' ? '✅' : '❌';
    console.log(`  ${icon} [${s.status}] ${s.lines.toString().padStart(4)} / ${s.limit} baris: ${s.file}`);
  }

  console.log('\n--- 2. SHARED WEB COMPONENTS (STRICT <= 200 baris, PERINGATAN > 180 baris) ---');
  const shared = results.filter((r) => r.category.includes('Shared Component'));
  for (const s of shared) {
    const icon = s.status === 'PASS' ? '✅' : s.status === 'WARN' ? '⚠️ ' : '❌';
    console.log(`  ${icon} [${s.status}] ${s.lines.toString().padStart(4)} / ${s.limit} baris: ${s.file}`);
  }

  console.log('\n--- 3. FEATURE WEB COMPONENTS (ADVISORY target <= 200 baris) ---');
  const features = results.filter((r) => r.category.includes('Feature Component'));
  const warnedFeatures = features.filter((r) => r.status === 'WARN');
  console.log(`  Total berkas fitur: ${features.length}`);
  console.log(`  Sesuai target (<= 200 baris): ${features.length - warnedFeatures.length}`);
  console.log(`  Di atas batas advisory (> 200 baris): ${warnedFeatures.length}`);
  if (warnedFeatures.length > 0) {
    for (const w of warnedFeatures) {
      console.log(`    ⚠️  [ADVISORY] ${w.lines.toString().padStart(4)} baris: ${w.file}`);
    }
  }

  console.log('\n==========================================');
  console.log(`RINGKASAN STRICT:   ${strictPass ? 'PASS (Semua service <= 300 baris & shared component <= 200 baris)' : 'FAIL'}`);
  console.log(`RINGKASAN ADVISORY: ${advisoryCount} file di atas batas (terbesar: ${maxAdvisoryFile?.file ?? '-'}, ${maxAdvisoryFile?.lines ?? 0} baris)`);
  console.log('==========================================');

  if (strictPass) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}
