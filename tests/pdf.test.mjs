import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, serveDist } from '../scripts/browser.mjs';
import { exportPdf } from '../scripts/export-pdf.mjs';
import { checkRoutes, ensureBuilt, getProjectsMeta, getSiteBase } from '../scripts/smoke-check.mjs';
import { groups } from '../src/data/groups.ts';
import { profile } from '../src/data/profile.ts';
import { ui } from '../src/i18n/ui.ts';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_PDF = path.join(ROOT_DIR, 'public', 'portfolio.pdf');
const DIST_PDF = path.join(DIST_DIR, 'portfolio.pdf');
const PROJECTS_DIR = path.join(ROOT_DIR, 'src', 'content', 'projects');

const A4_VIEWPORT = { width: 794, height: 1123 };
const MIN_PDF_BYTES = 10_000;

function unquoteYamlScalar(raw) {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function loadFeaturedProjectsVi(projectsDir) {
  return getProjectsMeta(projectsDir).map(({ id, code }) => {
    const content = fs.readFileSync(path.join(projectsDir, `${id}.yaml`), 'utf8');
    const titleBlockMatch = content.match(/^title:\s*\r?\n((?:[ \t]+.*\r?\n?)*)/m);
    const viMatch = titleBlockMatch?.[1].match(/^[ \t]+vi:\s*(.+)$/m);
    const titleVi = viMatch ? unquoteYamlScalar(viMatch[1]) : null;
    assert.ok(code, `Missing project code in ${id}.yaml`);
    assert.ok(titleVi, `Missing title.vi in ${id}.yaml`);
    return { id, code, titleVi };
  });
}

/**
 * Parses a PDF buffer and returns its verified page count from both the /Pages tree and /Page objects.
 */
export function countPdfPages(pdfBuffer) {
  assert.ok(Buffer.isBuffer(pdfBuffer), 'Expected a Buffer for PDF verification');
  const text = pdfBuffer.toString('latin1');
  if (!text.startsWith('%PDF-')) {
    throw new Error('Invalid PDF buffer: missing %PDF- header');
  }

  const pageTreeCounts = [];
  let leafPageCount = 0;

  for (const match of text.matchAll(/\d+\s+\d+\s+obj\b([\s\S]*?)\bendobj/g)) {
    const body = match[1];
    if (/\/Type\s*\/Pages\b/.test(body)) {
      const countMatch = body.match(/\/Count\s+(\d+)\b/);
      if (countMatch) {
        pageTreeCounts.push(Number(countMatch[1]));
      }
    } else if (/\/Type\s*\/Page\b(?!s)/.test(body)) {
      leafPageCount += 1;
    }
  }

  if (pageTreeCounts.length === 0) {
    throw new Error('Invalid PDF structure: missing /Type /Pages /Count entry');
  }

  const rootTreeCount = Math.max(...pageTreeCounts);
  if (rootTreeCount !== leafPageCount) {
    throw new Error(
      `Inconsistent PDF page count: /Pages /Count=${rootTreeCount} vs /Type /Page count=${leafPageCount}`,
    );
  }

  return leafPageCount;
}

/**
 * Asserts that a PDF buffer is valid, meets minimum size, and contains strictly 1 page.
 */
export function assertSinglePagePdf(pdfBuffer, label = 'PDF', { minBytes = MIN_PDF_BYTES } = {}) {
  assert.ok(
    pdfBuffer.length >= minBytes,
    `${label}: expected at least ${minBytes} bytes, got ${pdfBuffer.length}`,
  );
  const pages = countPdfPages(pdfBuffer);
  assert.equal(pages, 1, `${label}: expected strictly 1 page, got ${pages}`);
  return pages;
}

let projectsVi = [];
let siteBase = '';

before(() => {
  ensureBuilt(ROOT_DIR);
  siteBase = getSiteBase(ROOT_DIR);
  projectsVi = loadFeaturedProjectsVi(PROJECTS_DIR);
});

describe('PDF page-count verification helper', () => {
  it('detects strictly 2 pages and fails single-page assertion on a synthetic 2-page PDF', () => {
    const syntheticTwoPagePdf = Buffer.from(
      [
        '%PDF-1.4',
        '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
        '2 0 obj << /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >> endobj',
        '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj',
        '4 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj',
        '%%EOF',
      ].join('\n'),
      'latin1',
    );

    assert.equal(countPdfPages(syntheticTwoPagePdf), 2);
    assert.throws(
      () => assertSinglePagePdf(syntheticTwoPagePdf, 'synthetic.pdf', { minBytes: 1 }),
      /expected strictly 1 page, got 2/,
    );
  });

  it('rejects non-PDF buffers and inconsistent page trees', () => {
    assert.throws(() => countPdfPages(Buffer.from('not a pdf', 'latin1')), /missing %PDF- header/);

    const mismatchedPdf = Buffer.from(
      [
        '%PDF-1.4',
        '1 0 obj << /Type /Pages /Kids [2 0 R] /Count 2 >> endobj',
        '2 0 obj << /Type /Page /Parent 1 0 R >> endobj',
      ].join('\n'),
      'latin1',
    );
    assert.throws(() => countPdfPages(mismatchedPdf), /Inconsistent PDF page count/);
  });
});

describe('Print route (/print/) light-mode A4 layout & content', () => {
  it('renders all Vietnamese CV sections in light mode within 1 A4 page without overflow or errors', async () => {
    const server = await serveDist(DIST_DIR, siteBase);
    const browser = await launchBrowser();
    const consoleErrors = [];
    const pageErrors = [];

    try {
      const page = await browser.newPage({ viewport: A4_VIEWPORT });
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => {
        pageErrors.push(err instanceof Error ? err.message : String(err));
      });

      await page.emulateMedia({ media: 'print' });
      await page.goto(`${server.url}${siteBase}/print/`, { waitUntil: 'networkidle' });

      const snapshot = await page.evaluate(() => {
        const html = document.documentElement;
        const body = document.body;
        const h2s = [...document.querySelectorAll('h2')].map((el) => el.textContent?.trim() ?? '');
        const h3s = [...document.querySelectorAll('h3')].map((el) => el.textContent?.trim() ?? '');
        const skillsHeading = [...document.querySelectorAll('h2')].find(
          (el) => el.textContent?.trim() === 'Kỹ năng',
        );
        const skillsSummary = skillsHeading?.nextElementSibling?.textContent?.trim() ?? '';

        return {
          lang: html.lang,
          hasLightClass: html.classList.contains('light'),
          htmlBg: getComputedStyle(html).backgroundColor,
          bodyBg: getComputedStyle(body).backgroundColor,
          scrollWidth: html.scrollWidth,
          clientWidth: html.clientWidth,
          bodyScrollHeight: body.scrollHeight,
          bodyText: body.innerText,
          h2s,
          h3s,
          skillsSummary,
        };
      });

      assert.deepEqual(consoleErrors, [], `Console errors on /print/: ${consoleErrors.join('; ')}`);
      assert.deepEqual(pageErrors, [], `Page errors on /print/: ${pageErrors.join('; ')}`);

      assert.equal(snapshot.lang, 'vi');
      assert.equal(snapshot.hasLightClass, true, 'Expected <html class="light"> on /print/');
      assert.equal(snapshot.htmlBg, 'rgb(255, 255, 255)');
      assert.equal(snapshot.bodyBg, 'rgb(255, 255, 255)');

      assert.ok(
        snapshot.scrollWidth <= snapshot.clientWidth,
        `Horizontal overflow detected: scrollWidth=${snapshot.scrollWidth} > clientWidth=${snapshot.clientWidth}`,
      );
      assert.ok(
        snapshot.bodyScrollHeight <= A4_VIEWPORT.height,
        `Vertical A4 overflow detected: body.scrollHeight=${snapshot.bodyScrollHeight} > ${A4_VIEWPORT.height}`,
      );

      assert.deepEqual(
        snapshot.h2s,
        [ui.vi.featured, ui.vi.groups, ui.vi.skills],
        'Expected Vietnamese section headings on /print/',
      );

      for (const expectedText of [
        profile.name,
        profile.years,
        profile.email,
        profile.github.replace('https://', ''),
        profile.linkedin.replace(/^https?:\/\/(www\.)?/, ''),
        'lamloi1109.github.io/lamloi1109',
        ui.vi.privacy,
      ]) {
        assert.ok(
          snapshot.bodyText.includes(expectedText),
          `Missing expected text on /print/: "${expectedText}"`,
        );
      }
      assert.equal(
        /\{\{[^}]+\}\}/.test(snapshot.bodyText),
        false,
        'Found unreplaced {{...}} placeholder token on /print/',
      );

      assert.equal(projectsVi.length, 10, `Expected 10 featured projects, found ${projectsVi.length}`);
      for (const project of projectsVi) {
        assert.ok(
          snapshot.bodyText.includes(project.code),
          `Missing project code "${project.code}" on /print/`,
        );
        assert.ok(
          snapshot.h3s.includes(project.titleVi),
          `Missing project Vietnamese title "${project.titleVi}" on /print/`,
        );
      }

      assert.equal(groups.length, 4, `Expected 4 project groups, found ${groups.length}`);
      for (const group of groups) {
        assert.ok(
          snapshot.h3s.includes(group.title.vi),
          `Missing group Vietnamese title "${group.title.vi}" on /print/`,
        );
      }

      assert.ok(
        snapshot.skillsSummary.includes(' · '),
        `Expected skills summary list separated by " · ", got: "${snapshot.skillsSummary}"`,
      );
    } finally {
      await browser.close();
      await server.close();
    }
  });
});

describe('PDF export pipeline & static serving', () => {
  it('exports strictly 1-page matching PDFs to public/portfolio.pdf and dist/portfolio.pdf and serves /portfolio.pdf', async () => {
    const result = await exportPdf(ROOT_DIR);
    assert.equal(path.resolve(result.publicPdf), PUBLIC_PDF);
    assert.equal(path.resolve(result.distPdf), DIST_PDF);

    const publicBuffer = fs.readFileSync(PUBLIC_PDF);
    const distBuffer = fs.readFileSync(DIST_PDF);

    assertSinglePagePdf(publicBuffer, 'public/portfolio.pdf');
    assertSinglePagePdf(distBuffer, 'dist/portfolio.pdf');
    assert.equal(
      publicBuffer.equals(distBuffer),
      true,
      'Expected public/portfolio.pdf and dist/portfolio.pdf to be byte-identical',
    );

    const projectIds = projectsVi.map((project) => project.id);
    checkRoutes(DIST_DIR, projectIds);

    const server = await serveDist(DIST_DIR, siteBase);
    try {
      const response = await fetch(`${server.url}${siteBase}/portfolio.pdf`);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-type'), 'application/pdf');
      const servedBuffer = Buffer.from(await response.arrayBuffer());
      assertSinglePagePdf(servedBuffer, 'GET /portfolio.pdf');
      assert.equal(servedBuffer.equals(distBuffer), true);
    } finally {
      await server.close();
    }
  });
});
