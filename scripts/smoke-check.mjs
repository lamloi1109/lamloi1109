import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_ALLOWED_PLACEHOLDERS = [];

export function normalizeBasePath(basePath = '') {
  if (!basePath || basePath === '/') return '';
  return `/${basePath.replace(/^\/+|\/+$/g, '')}`;
}

/**
 * Reads the configured Astro `base` path from astro.config.mjs, normalized without a trailing slash.
 */
export function getSiteBase(rootDir) {
  const configPath = path.join(rootDir, 'astro.config.mjs');
  if (!fs.existsSync(configPath)) return '';
  const content = fs.readFileSync(configPath, 'utf8');
  const match = content.match(/\bbase\s*:\s*['"]([^'"]+)['"]/);
  return match ? normalizeBasePath(match[1]) : '';
}

const LOCALES = [
  { locale: 'vi', htmlLang: 'vi', dirPrefix: '', hrefPrefix: '' },
  { locale: 'en', htmlLang: 'en', dirPrefix: 'en/', hrefPrefix: '/en' },
  { locale: 'zh', htmlLang: 'zh-Hant-TW', dirPrefix: 'zh/', hrefPrefix: '/zh' },
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveAllowedPlaceholders(options = {}) {
  if (options.strictPlaceholders || process.env.ALLOW_PROFILE_PLACEHOLDERS === 'false') {
    return [];
  }
  return options.allowedPlaceholders ?? DEFAULT_ALLOWED_PLACEHOLDERS;
}

let hasBuiltThisProcess = false;

/**
 * Builds the static Astro site inside rootDir using the local Astro CLI entrypoint.
 */
export function runBuild(rootDir) {
  const astroBin = path.join(rootDir, 'node_modules', 'astro', 'bin', 'astro.mjs');
  execFileSync(process.execPath, [astroBin, 'build'], {
    cwd: rootDir,
    stdio: 'pipe',
  });
  hasBuiltThisProcess = true;
}

/**
 * Ensures dist/ is built once in the current process (avoids redundant builds under --test-isolation=none).
 */
export function ensureBuilt(rootDir) {
  if (!hasBuiltThisProcess) {
    runBuild(rootDir);
  }
}

/**
 * Returns sorted project IDs and optional metadata codes derived from YAML files in projectsDir.
 */
export function getProjectsMeta(projectsDir) {
  return fs
    .readdirSync(projectsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(?:yaml|yml)$/i.test(entry.name))
    .map((entry) => {
      const id = entry.name.replace(/\.(?:yaml|yml)$/i, '');
      const content = fs.readFileSync(path.join(projectsDir, entry.name), 'utf8');
      const codeMatch = content.match(/^code:\s*["']?([^"'\r\n]+)["']?/m);
      return { id, code: codeMatch ? codeMatch[1].trim() : null };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Returns sorted project IDs derived from YAML filenames in projectsDir.
 */
export function getProjectIds(projectsDir) {
  return getProjectsMeta(projectsDir).map((project) => project.id);
}

/**
 * Recursively collects all HTML file paths relative to distDir using forward slashes.
 */
export function listHtmlFiles(distDir) {
  const results = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.html')) {
        results.push(path.relative(distDir, fullPath).replaceAll('\\', '/'));
      }
    }
  }
  walk(distDir);
  return results.sort();
}

/**
 * Verifies all expected locale, project, print, and static asset files exist in distDir.
 */
export function checkRoutes(distDir, projectIds) {
  const expectedHtmlPages = ['print/index.html'];

  for (const { dirPrefix } of LOCALES) {
    expectedHtmlPages.push(`${dirPrefix}index.html`);
    for (const id of projectIds) {
      expectedHtmlPages.push(`${dirPrefix}projects/${id}/index.html`);
    }
  }

  expectedHtmlPages.sort();
  const expectedAssets = ['portfolio.pdf', 'favicon.svg'];
  const missing = [...expectedHtmlPages, ...expectedAssets].filter(
    (rel) => !fs.existsSync(path.join(distDir, rel)),
  );

  if (missing.length > 0) {
    throw new Error(`Missing expected build outputs in dist/: ${missing.join(', ')}`);
  }

  return {
    checkedHtmlPages: expectedHtmlPages,
    checkedAssets: expectedAssets,
  };
}

function extractUrls(html) {
  const urls = [];
  for (const match of html.matchAll(/<(?:a|area|link)\b[^>]*\bhref=(?:"([^"]*)"|'([^']*)')/gi)) {
    urls.push({ attr: 'href', target: match[1] ?? match[2] ?? '' });
  }
  for (const match of html.matchAll(/<(?:script|img|source|iframe)\b[^>]*\bsrc=(?:"([^"]*)"|'([^']*)')/gi)) {
    urls.push({ attr: 'src', target: match[1] ?? match[2] ?? '' });
  }
  return urls;
}

function resolveDistFile(distDir, relHtmlFile, urlPath, basePath = '') {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(urlPath);
  } catch {
    return null;
  }

  let effectiveRootPath = decodedPath;
  if (decodedPath.startsWith('/')) {
    if (basePath) {
      if (decodedPath === basePath) {
        effectiveRootPath = '/';
      } else if (decodedPath.startsWith(`${basePath}/`)) {
        effectiveRootPath = decodedPath.slice(basePath.length);
      } else {
        return null;
      }
    }
  }

  const baseDir = path.dirname(path.join(distDir, relHtmlFile));
  const rawCandidate = effectiveRootPath.startsWith('/')
    ? path.join(distDir, effectiveRootPath.slice(1))
    : path.resolve(baseDir, effectiveRootPath);

  const normalizedDist = path.resolve(distDir);
  const resolvedCandidate = path.resolve(rawCandidate);
  if (
    resolvedCandidate !== normalizedDist &&
    !resolvedCandidate.startsWith(normalizedDist + path.sep)
  ) {
    return null;
  }

  const candidates = [
    resolvedCandidate,
    path.join(resolvedCandidate, 'index.html'),
    `${resolvedCandidate}.html`,
  ];

  for (const filePath of candidates) {
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      return filePath;
    }
  }
  return null;
}

function htmlHasId(html, fragmentId) {
  const escaped = escapeRegExp(fragmentId);
  return new RegExp(`\\bid=(["'])${escaped}\\1`).test(html);
}

/**
 * Verifies every internal link, fragment anchor, and referenced asset in distDir resolves.
 */
export function checkLinks(distDir, options = {}) {
  const htmlFiles = listHtmlFiles(distDir);
  const allowedPlaceholders = new Set(resolveAllowedPlaceholders(options));
  const basePath = normalizeBasePath(options.basePath);
  const htmlCache = new Map();
  const readCached = (filePath) => {
    if (!htmlCache.has(filePath)) {
      htmlCache.set(filePath, fs.readFileSync(filePath, 'utf8'));
    }
    return htmlCache.get(filePath);
  };

  const errors = [];
  let checkedCount = 0;

  for (const relFile of htmlFiles) {
    const fullFile = path.join(distDir, relFile);
    const html = readCached(fullFile);

    for (const { attr, target } of extractUrls(html)) {
      checkedCount++;
      const trimmed = target.trim();

      if (!trimmed) {
        errors.push(`${relFile}: empty ${attr}=""`);
        continue;
      }

      if (allowedPlaceholders.has(trimmed)) {
        continue;
      }

      if (/^mailto:/i.test(trimmed)) {
        const addr = trimmed.slice('mailto:'.length);
        if (!allowedPlaceholders.has(addr) && !addr.includes('@')) {
          errors.push(`${relFile}: invalid mailto target "${trimmed}"`);
        }
        continue;
      }

      if (/^(?:https?:|tel:|data:)/i.test(trimmed)) {
        continue;
      }

      const hashIndex = trimmed.indexOf('#');
      const pathPart = hashIndex === -1 ? trimmed : trimmed.slice(0, hashIndex);
      const fragmentPart = hashIndex === -1 ? '' : trimmed.slice(hashIndex + 1);

      const cleanPath = pathPart.split('?')[0];
      const targetFile = cleanPath
        ? resolveDistFile(distDir, relFile, cleanPath, basePath)
        : fullFile;

      if (!targetFile) {
        errors.push(`${relFile}: broken ${attr}="${trimmed}" (target not found in dist/)`);
        continue;
      }

      if (fragmentPart && targetFile.endsWith('.html')) {
        const targetHtml = readCached(targetFile);
        if (!htmlHasId(targetHtml, fragmentPart)) {
          errors.push(`${relFile}: broken fragment ${attr}="${trimmed}" (#${fragmentPart} not found)`);
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Broken links/assets detected:\n- ${errors.join('\n- ')}`);
  }

  return { checkedCount };
}

function parseRouteLocale(relFile) {
  if (relFile === 'print/index.html') {
    return { locale: 'vi', htmlLang: 'vi', routeSuffix: '/print/', isPrint: true, isHome: false };
  }
  const matchedLocale =
    LOCALES.find((entry) => entry.dirPrefix && relFile.startsWith(entry.dirPrefix)) ?? LOCALES[0];
  const rest = matchedLocale.dirPrefix ? relFile.slice(matchedLocale.dirPrefix.length) : relFile;
  const isHome = rest === 'index.html';
  const routeSuffix = isHome ? '/' : `/${rest.replace(/index\.html$/, '')}`;

  return {
    locale: matchedLocale.locale,
    htmlLang: matchedLocale.htmlLang,
    routeSuffix,
    isPrint: false,
    isHome,
  };
}

function getAttr(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)')`, 'i'));
  return match ? (match[1] ?? match[2] ?? '') : null;
}

/**
 * Verifies <html lang>, title, description, hreflang alternates, switcher links, PDF link, and project coverage.
 */
export function checkI18n(distDir, projectIds = [], projectCodes = [], options = {}) {
  const htmlFiles = listHtmlFiles(distDir);
  const basePath = normalizeBasePath(options.basePath);
  const errors = [];

  for (const relFile of htmlFiles) {
    const html = fs.readFileSync(path.join(distDir, relFile), 'utf8');
    const info = parseRouteLocale(relFile);

    const htmlTagMatch = html.match(/<html\b[^>]*>/i);
    const actualLang = htmlTagMatch ? getAttr(htmlTagMatch[0], 'lang') : null;
    if (actualLang !== info.htmlLang) {
      errors.push(`${relFile}: expected <html lang="${info.htmlLang}">, got ${JSON.stringify(actualLang)}`);
    }

    const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
    if (!titleMatch || !titleMatch[1].trim()) {
      errors.push(`${relFile}: missing or empty <title>`);
    }

    if (info.isPrint) {
      for (const code of projectCodes) {
        if (!html.includes(code)) {
          errors.push(`${relFile}: missing project code "${code}" on print page`);
        }
      }
      continue;
    }

    const descTags = html.match(/<meta\b[^>]*\bname=(?:"description"|'description')[^>]*>/gi) ?? [];
    const hasDesc = descTags.some((tag) => {
      const content = getAttr(tag, 'content');
      return Boolean(content && content.trim());
    });
    if (!hasDesc) {
      errors.push(`${relFile}: missing or empty <meta name="description">`);
    }

    const alternateLinks = (html.match(/<link\b[^>]*>/gi) ?? [])
      .filter((tag) => getAttr(tag, 'rel') === 'alternate')
      .map((tag) => ({ hreflang: getAttr(tag, 'hreflang'), href: getAttr(tag, 'href') }));

    const anchors = (html.match(/<a\b[^>]*>/gi) ?? []).map((tag) => ({
      lang: getAttr(tag, 'lang'),
      href: getAttr(tag, 'href'),
    }));

    for (const meta of LOCALES) {
      if (meta.locale === info.locale) continue;
      const expectedHref = `${basePath}${meta.hrefPrefix}${info.routeSuffix}`;

      if (!alternateLinks.some((link) => link.hreflang === meta.htmlLang && link.href === expectedHref)) {
        errors.push(`${relFile}: missing <link rel="alternate" hreflang="${meta.htmlLang}" href="${expectedHref}">`);
      }

      if (!anchors.some((link) => link.lang === meta.htmlLang && link.href === expectedHref)) {
        errors.push(`${relFile}: missing language switcher <a lang="${meta.htmlLang}" href="${expectedHref}">`);
      }
    }

    if (info.isHome) {
      const hrefPrefix = LOCALES.find((entry) => entry.locale === info.locale).hrefPrefix;
      const anchorHrefs = new Set(anchors.map((a) => a.href));
      const expectedPdfHref = `${basePath}/portfolio.pdf`;

      if (!anchorHrefs.has(expectedPdfHref)) {
        errors.push(`${relFile}: missing downloadable PDF link ${expectedPdfHref}`);
      }

      for (const id of projectIds) {
        const expectedProjectHref = `${basePath}${hrefPrefix}/projects/${id}/`;
        if (!anchorHrefs.has(expectedProjectHref)) {
          errors.push(`${relFile}: missing featured project link ${expectedProjectHref}`);
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`i18n metadata/coverage errors detected:\n- ${errors.join('\n- ')}`);
  }

  return { checkedHtmlPages: htmlFiles };
}

const DEFAULT_DISALLOWED_PATTERNS = [
  {
    label: 'private/loopback IPv4',
    regex: /\b(?:10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])|192\.168|127\.\d{1,3})\.\d{1,3}\.\d{1,3}\b/g,
  },
  {
    label: 'internal URL host',
    regex: /https?:\/\/(?:localhost|(?:[^"'\s<>]+\.)?(?:local|internal|corp|lan))(?::\d+)?/gi,
  },
  {
    label: 'local workstation path or private repo reference',
    regex: /\bSecondBrain\b|[A-Za-z]:\\(?:Users|2026)\\[^\s"'<>]*/gi,
  },
  {
    label: 'internal source marker',
    regex: /#[A-Za-z0-9_-]+-Loi\b/gi,
  },
];

function buildTermPatterns(options = {}) {
  const envTerms = (process.env.SMOKE_DISALLOWED_TERMS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const customTerms = [...(options.disallowedTerms ?? []), ...envTerms];

  return [
    ...DEFAULT_DISALLOWED_PATTERNS,
    ...customTerms.map((term) =>
      term instanceof RegExp
        ? {
            label: 'disallowed term',
            regex: new RegExp(term.source, term.flags.includes('g') ? term.flags : `${term.flags}g`),
          }
        : { label: 'disallowed term', regex: new RegExp(escapeRegExp(term), 'gi') },
    ),
  ];
}

/**
 * Verifies rendered HTML pages contain no leaked internal IPs/terms or unexpected placeholder tokens.
 */
export function checkAnonymization(distDir, options = {}) {
  const htmlFiles = listHtmlFiles(distDir);
  const allowedPlaceholders = new Set(resolveAllowedPlaceholders(options));
  const patterns = buildTermPatterns(options);
  const foundAllowlisted = new Set();
  const errors = [];

  for (const relFile of htmlFiles) {
    const html = fs.readFileSync(path.join(distDir, relFile), 'utf8');

    for (const { label, regex } of patterns) {
      regex.lastIndex = 0;
      for (const match of html.matchAll(regex)) {
        errors.push(`${relFile}: disallowed ${label} matched "${match[0]}"`);
      }
    }

    for (const match of html.matchAll(/\{\{[^}]+\}\}/g)) {
      const token = match[0];
      if (allowedPlaceholders.has(token)) {
        foundAllowlisted.add(token);
      } else {
        errors.push(`${relFile}: unexpected placeholder token "${token}"`);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Anonymization/placeholder violations detected:\n- ${errors.join('\n- ')}`);
  }

  return {
    foundAllowlistedPlaceholders: [...foundAllowlisted],
  };
}
