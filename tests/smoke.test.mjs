import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  checkAnonymization,
  checkI18n,
  checkLinks,
  checkRoutes,
  ensureBuilt,
  getProjectsMeta,
  getSiteBase,
} from '../scripts/smoke-check.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PROJECTS_DIR = path.join(ROOT_DIR, 'src', 'content', 'projects');

const tempDirs = [];

function createTempRoot() {
  const tempDir = fs.mkdtempSync(path.join(ROOT_DIR, '.tmp-smoke-'));
  tempDirs.push(tempDir);
  return tempDir;
}

function makeTempDir(files = {}) {
  const tempDir = createTempRoot();
  for (const [relPath, content] of Object.entries(files)) {
    const target = path.join(tempDir, relPath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
  }
  return tempDir;
}

function makeTempCopy(sourceDir) {
  const tempDir = createTempRoot();
  fs.cpSync(sourceDir, tempDir, { recursive: true });
  return tempDir;
}

function cleanupTempRoots() {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
  for (const entry of fs.readdirSync(ROOT_DIR, { withFileTypes: true })) {
    if (entry.isDirectory() && entry.name.startsWith('.tmp-smoke-')) {
      fs.rmSync(path.join(ROOT_DIR, entry.name), { recursive: true, force: true });
    }
  }
}

function assertDiagnostic(fn, ...expectedSubstrings) {
  assert.throws(
    fn,
    (err) =>
      err instanceof Error &&
      expectedSubstrings.every((substring) => err.message.includes(substring)),
  );
}

let projectIds = [];
let projectCodes = [];
let expectedHtmlCount = 0;
let siteBase = '';

before(() => {
  cleanupTempRoots();
  ensureBuilt(ROOT_DIR);
  siteBase = getSiteBase(ROOT_DIR);
  const meta = getProjectsMeta(PROJECTS_DIR);
  projectIds = meta.map((project) => project.id);
  projectCodes = meta.map((project) => project.code).filter(Boolean);
  expectedHtmlCount = 4 + projectIds.length * 3;
});

after(() => {
  cleanupTempRoots();
});

describe('Seam 1: Build & route completeness', () => {
  it('builds all locale roots, print route, static assets, and all project pages per locale', () => {
    assert.ok(projectIds.length > 0, 'Expected at least 1 project YAML');
    const result = checkRoutes(DIST_DIR, projectIds);
    assert.equal(result.checkedHtmlPages.length, expectedHtmlCount);
  });

  it('fails with diagnostic when an expected route is missing', () => {
    const tempDist = makeTempCopy(DIST_DIR);
    fs.rmSync(path.join(tempDist, 'zh', 'projects', 'qr-traceability', 'index.html'));
    assertDiagnostic(() => checkRoutes(tempDist, projectIds), 'zh/projects/qr-traceability/index.html');
  });
});

describe('Seam 2: Internal links, fragments & assets', () => {
  it('resolves all internal navigation, project, switcher, PDF, asset, and fragment links in dist/', () => {
    const result = checkLinks(DIST_DIR, { basePath: siteBase });
    assert.ok(result.checkedCount > 100, `Expected >100 checked links, got ${result.checkedCount}`);
  });

  it('fails with clear diagnostic when an internal link or fragment anchor is broken', () => {
    const badRouteDist = makeTempDir({
      'index.html': '<!DOCTYPE html><html lang="vi"><head></head><body><a href="/projects/does-not-exist/">Broken</a></body></html>',
    });
    assertDiagnostic(() => checkLinks(badRouteDist), 'index.html', '/projects/does-not-exist/');

    const badAnchorDist = makeTempDir({
      'index.html': '<!DOCTYPE html><html lang="vi"><head></head><body><a href="/en/#missing-anchor">Broken anchor</a></body></html>',
      'en/index.html': '<!DOCTYPE html><html lang="en"><head></head><body><section id="featured"></section></body></html>',
    });
    assertDiagnostic(() => checkLinks(badAnchorDist), 'index.html', '#missing-anchor');
  });
});

describe('Seam 3: i18n metadata, language switchers & project coverage', () => {
  it('validates html lang, hreflang alternates, switcher links, PDF links, and full project coverage including print', () => {
    const result = checkI18n(DIST_DIR, projectIds, projectCodes, { basePath: siteBase });
    assert.equal(result.checkedHtmlPages.length, expectedHtmlCount);
  });

  it('fails with diagnostic when html lang, hreflang, PDF link, or print/home project coverage is missing', () => {
    const badLangDist = makeTempDir({
      'zh/index.html': '<!DOCTYPE html><html lang="zh"><head><title>Test</title><meta name="description" content="Desc"><link rel="alternate" hreflang="vi" href="/"><link rel="alternate" hreflang="en" href="/en/"></head><body><a href="/portfolio.pdf">PDF</a><a href="/" lang="vi">VI</a><a href="/en/" lang="en">EN</a></body></html>',
    });
    assertDiagnostic(() => checkI18n(badLangDist, []), 'zh/index.html', 'zh-Hant-TW');

    const missingHreflangDist = makeTempDir({
      'en/index.html': '<!DOCTYPE html><html lang="en"><head><title>Test</title><meta name="description" content="Desc"><link rel="alternate" hreflang="vi" href="/"></head><body><a href="/portfolio.pdf">PDF</a><a href="/" lang="vi">VI</a></body></html>',
    });
    assertDiagnostic(() => checkI18n(missingHreflangDist, []), 'en/index.html', 'zh-Hant-TW');

    const missingProjectAndPdfDist = makeTempDir({
      'index.html': '<!DOCTYPE html><html lang="vi"><head><title>Test</title><meta name="description" content="Desc"><link rel="alternate" hreflang="en" href="/en/"><link rel="alternate" hreflang="zh-Hant-TW" href="/zh/"></head><body><a href="/en/" lang="en">EN</a><a href="/zh/" lang="zh-Hant-TW">中文</a></body></html>',
    });
    assertDiagnostic(
      () => checkI18n(missingProjectAndPdfDist, ['qr-traceability']),
      'index.html',
      '/portfolio.pdf',
      '/projects/qr-traceability/',
    );

    const missingPrintProjectDist = makeTempDir({
      'print/index.html': '<!DOCTYPE html><html lang="vi"><head><title>Print</title></head><body><h3>Group</h3></body></html>',
    });
    assertDiagnostic(
      () => checkI18n(missingPrintProjectDist, [], ['QR-TRACE']),
      'print/index.html',
      'QR-TRACE',
    );
  });
});

describe('Seam 4: Anonymization & placeholder guardrails', () => {
  it('passes dist/ with zero remaining placeholders and no sensitive patterns', () => {
    const result = checkAnonymization(DIST_DIR);
    assert.deepEqual(result.foundAllowlistedPlaceholders, []);
  });

  it('fails with clear diagnostic for disallowed IPs, internal markers, custom terms, remaining profile placeholders, or strict mode', () => {
    const leakedIpDist = makeTempDir({
      'projects/hr-eval/index.html': '<!DOCTYPE html><html><body>Connect to 192.168.10.25</body></html>',
    });
    assertDiagnostic(() => checkAnonymization(leakedIpDist), 'projects/hr-eval/index.html', '192.168.10.25');

    const leakedMarkerDist = makeTempDir({
      'projects/tv-dashboard/index.html': '<!DOCTYPE html><html><body>#CR104-Loi</body></html>',
    });
    assertDiagnostic(() => checkAnonymization(leakedMarkerDist), 'projects/tv-dashboard/index.html', '#CR104-Loi');

    const leakedTermDist = makeTempDir({
      'en/index.html': '<!DOCTYPE html><html><body>Built at AcmeBatteryCorp</body></html>',
    });
    assertDiagnostic(
      () => checkAnonymization(leakedTermDist, { disallowedTerms: ['AcmeBatteryCorp'] }),
      'en/index.html',
      'AcmeBatteryCorp',
    );

    const unexpectedTokenDist = makeTempDir({
      'zh/index.html': '<!DOCTYPE html><html><body>Hello {{TODO_METRIC}}</body></html>',
    });
    assertDiagnostic(() => checkAnonymization(unexpectedTokenDist), 'zh/index.html', '{{TODO_METRIC}}');

    const strictDist = makeTempDir({
      'index.html': '<!DOCTYPE html><html><body>{{EMAIL}}</body></html>',
    });
    assertDiagnostic(
      () => checkAnonymization(strictDist),
      'index.html',
      '{{EMAIL}}',
    );
  });
});
