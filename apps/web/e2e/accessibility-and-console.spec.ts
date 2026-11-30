import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import { E2E_FIXTURES } from './fixtures.js';

interface PageAuditResult {
  url: string;
  title: string;
  consoleErrors: string[];
  hydrationErrors: string[];
  accessibilityChecks: {
    hasH1: boolean;
    missingImageAlts: number;
    unlabeledButtons: number;
    unlabeledInputs: number;
    hasLangAttr: boolean;
  };
  axeViolations: {
    critical: string[];
    serious: string[];
    moderate: string[];
    minor: string[];
  };
}

const auditResults: PageAuditResult[] = [];

test.describe('Accessibility & Console Error Real Audit (R-207 / X6)', () => {
  const pagesToAudit = [
    { path: '/', name: 'Beranda (Landing Page)' },
    { path: '/explore', name: 'Jelajah Listing (/explore)' },
    { path: '/drop-points', name: 'Direktori Titik Kumpul (/drop-points)' },
    { path: '/login', name: 'Halaman Masuk (/login)' },
    { path: `/g/${E2E_FIXTURES.auditGarmentCode}`, name: 'Paspor Digital Pakaian (/g/[code])' },
  ];

  for (const p of pagesToAudit) {
    test(`Audit ${p.name}: zero console errors, axe WCAG tags and accessibility standards`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const hydrationErrors: string[] = [];

      page.on('console', (msg) => {
        const text = msg.text();
        if (msg.type() === 'error') {
          if (!text.includes('favicon.ico')) {
            consoleErrors.push(text);
          }
        }
        if (
          text.toLowerCase().includes('hydration') ||
          text.toLowerCase().includes('did not match')
        ) {
          hydrationErrors.push(text);
        }
      });

      page.on('pageerror', (err) => {
        consoleErrors.push(`Unhandled page error: ${err.message}`);
      });

      await page.goto(p.path, { waitUntil: 'networkidle' });

      // Verifikasi judul halaman
      const title = await page.title();
      expect(title.length).toBeGreaterThan(0);

      // Verifikasi DOM accessibility
      const hasH1 = (await page.locator('h1').count()) >= 1;
      expect(hasH1).toBe(true);

      const missingAlts = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        return imgs.filter((img) => !img.hasAttribute('alt')).length;
      });
      expect(missingAlts).toBe(0);

      const unlabeledButtons = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        return btns.filter((btn) => {
          const text = (btn.innerText || btn.textContent || '').trim();
          const ariaLabel = btn.getAttribute('aria-label');
          const ariaLabelledBy = btn.getAttribute('aria-labelledby');
          const title = btn.getAttribute('title');
          return !text && !ariaLabel && !ariaLabelledBy && !title;
        }).length;
      });
      expect(unlabeledButtons).toBe(0);

      const unlabeledInputs = await page.evaluate(() => {
        const inputs = Array.from(document.querySelectorAll('input:not([type="hidden"])'));
        return inputs.filter((input) => {
          const id = input.id;
          const hasLabel = id ? !!document.querySelector(`label[for="${id}"]`) : false;
          const ariaLabel = input.getAttribute('aria-label');
          const ariaLabelledBy = input.getAttribute('aria-labelledby');
          const placeholder = input.getAttribute('placeholder');
          return !hasLabel && !ariaLabel && !ariaLabelledBy && !placeholder;
        }).length;
      });
      expect(unlabeledInputs).toBe(0);

      const hasLang = await page.evaluate(() => {
        return !!document.documentElement.getAttribute('lang');
      });
      expect(hasLang).toBe(true);

      // Pastikan zero console errors & zero hydration mismatches
      expect(consoleErrors).toEqual([]);
      expect(hydrationErrors).toEqual([]);

      // Audit otomatis dengan axe-core (tag: wcag2a, wcag2aa, wcag21a, wcag21aa)
      const axeScan = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      const axeViolations = {
        critical: [] as string[],
        serious: [] as string[],
        moderate: [] as string[],
        minor: [] as string[],
      };

      for (const v of axeScan.violations) {
        const impact = (v.impact as 'critical' | 'serious' | 'moderate' | 'minor') || 'minor';
        if (axeViolations[impact]) {
          axeViolations[impact].push(`${v.id} (${v.nodes.length} nodes): ${v.description}`);
        }
      }

      // Assert: perbaiki semua critical dan serious violations
      expect(axeViolations.critical, `Critical axe a11y violations on ${p.path}`).toEqual([]);
      expect(axeViolations.serious, `Serious axe a11y violations on ${p.path}`).toEqual([]);

      auditResults.push({
        url: p.path,
        title,
        consoleErrors,
        hydrationErrors,
        accessibilityChecks: {
          hasH1,
          missingImageAlts: missingAlts,
          unlabeledButtons,
          unlabeledInputs,
          hasLangAttr: hasLang,
        },
        axeViolations,
      });
    });
  }

  test.afterAll(async () => {
    const reportPath = path.resolve(process.cwd(), '../../docs/axe-audit-results.json');
    fs.writeFileSync(reportPath, JSON.stringify(auditResults, null, 2), 'utf8');
  });
});
