import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { launchBrowser, serveDist } from '../scripts/browser.mjs';
import { ensureBuilt, getProjectsMeta, getSiteBase } from '../scripts/smoke-check.mjs';
import { asset, basePath, href, htmlLang, langLabel, langs, ui } from '../src/i18n/ui.ts';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PROJECTS_DIR = path.join(ROOT_DIR, 'src', 'content', 'projects');

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 375, height: 812 },
];

const SAMPLE_PROJECT_ID = 'hr-eval';
const SAMPLE_TAGS = ['ERP', 'Web', 'AI'];

let server;
let browser;
let baseUrl = '';
let projectIds = [];

before(async () => {
  ensureBuilt(ROOT_DIR);
  assert.equal(basePath, getSiteBase(ROOT_DIR), 'Expected ui.ts basePath to match astro.config.mjs base');
  projectIds = getProjectsMeta(PROJECTS_DIR).map((project) => project.id);
  server = await serveDist(DIST_DIR, basePath);
  baseUrl = server.url;
  browser = await launchBrowser();
});

after(async () => {
  if (browser) await browser.close();
  if (server) await server.close();
});

async function withPage(viewport, fn) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err instanceof Error ? err.message : String(err));
  });

  try {
    await fn(page);
    assert.deepEqual(consoleErrors, [], `Unexpected console errors on ${viewport.name}`);
    assert.deepEqual(pageErrors, [], `Unexpected uncaught page errors on ${viewport.name}`);
  } finally {
    await context.close();
  }
}

async function getThemeState(page) {
  return page.evaluate(() => {
    const html = document.documentElement;
    const style = getComputedStyle(html);
    return {
      isLightClass: html.classList.contains('light'),
      colorScheme: style.colorScheme,
      backgroundColor: style.backgroundColor,
      storedTheme: localStorage.getItem('theme'),
    };
  });
}

function assertDarkTheme(state, { allowNullStorage = false } = {}) {
  assert.equal(state.isLightClass, false, 'Expected dark mode (no .light class)');
  assert.equal(state.colorScheme, 'dark', 'Expected computed color-scheme: dark');
  assert.equal(state.backgroundColor, 'rgb(13, 15, 17)', 'Expected dark background #0d0f11');
  if (allowNullStorage) {
    assert.ok(
      state.storedTheme === null || state.storedTheme === 'dark',
      `Expected null or "dark" in localStorage, got ${JSON.stringify(state.storedTheme)}`,
    );
  } else {
    assert.equal(state.storedTheme, 'dark', 'Expected localStorage theme === "dark"');
  }
}

function assertLightTheme(state) {
  assert.equal(state.isLightClass, true, 'Expected light mode (.light class present)');
  assert.equal(state.colorScheme, 'light', 'Expected computed color-scheme: light');
  assert.equal(state.backgroundColor, 'rgb(244, 243, 239)', 'Expected light background #f4f3ef');
  assert.equal(state.storedTheme, 'light', 'Expected localStorage theme === "light"');
}

async function clickAndWaitForNavigation(page, selector) {
  await Promise.all([
    page.waitForURL((url) => url.origin === baseUrl),
    page.locator(selector).click(),
  ]);
  await page.waitForLoadState('domcontentloaded');
}

async function assertFilterState(page, expectedTag, totalProjects) {
  const state = await page.evaluate((tag) => {
    const buttons = [...document.querySelectorAll('#filters button.filter')].map((btn) => ({
      tag: btn.dataset.tag ?? '',
      hasBorderAccent: btn.classList.contains('border-accent'),
      hasTextAccent: btn.classList.contains('text-accent'),
      hasBorderLine: btn.classList.contains('border-line'),
      hasTextMuted: btn.classList.contains('text-muted'),
    }));

    const cards = [...document.querySelectorAll('.project')].map((el) => {
      const style = getComputedStyle(el);
      const tags = (el.dataset.tags ?? '').split('|').filter(Boolean);
      return {
        href: el.getAttribute('href'),
        tags,
        hiddenProp: el.hidden,
        display: style.display,
        isVisible: el.offsetParent !== null && style.display !== 'none' && !el.hidden,
        matchesTag: !tag || tags.includes(tag),
      };
    });

    return { buttons, cards };
  }, expectedTag);

  assert.equal(state.cards.length, totalProjects, `Expected ${totalProjects} project cards`);

  const activeButtons = state.buttons.filter((b) => b.tag === expectedTag);
  assert.equal(activeButtons.length, 1, `Expected filter button for tag "${expectedTag}"`);

  for (const btn of state.buttons) {
    if (btn.tag === expectedTag) {
      assert.equal(btn.hasBorderAccent, true, `Active button "${btn.tag}" missing border-accent`);
      assert.equal(btn.hasTextAccent, true, `Active button "${btn.tag}" missing text-accent`);
      assert.equal(btn.hasBorderLine, false, `Active button "${btn.tag}" should not have border-line`);
      assert.equal(btn.hasTextMuted, false, `Active button "${btn.tag}" should not have text-muted`);
    } else {
      assert.equal(btn.hasBorderLine, true, `Inactive button "${btn.tag}" missing border-line`);
      assert.equal(btn.hasTextMuted, true, `Inactive button "${btn.tag}" missing text-muted`);
      assert.equal(btn.hasBorderAccent, false, `Inactive button "${btn.tag}" should not have border-accent`);
      assert.equal(btn.hasTextAccent, false, `Inactive button "${btn.tag}" should not have text-accent`);
    }
  }

  let visibleCount = 0;
  for (const card of state.cards) {
    if (card.matchesTag) {
      visibleCount++;
      assert.equal(card.hiddenProp, false, `Matching card ${card.href} should not be hidden`);
      assert.notEqual(card.display, 'none', `Matching card ${card.href} should not have display: none`);
      assert.equal(card.isVisible, true, `Matching card ${card.href} should be visible`);
    } else {
      assert.equal(card.hiddenProp, true, `Non-matching card ${card.href} should have hidden=true`);
      assert.equal(card.display, 'none', `Non-matching card ${card.href} should have display: none`);
      assert.equal(card.isVisible, false, `Non-matching card ${card.href} should not be visible`);
    }
  }

  if (expectedTag) {
    assert.ok(
      visibleCount > 0 && visibleCount < totalProjects,
      `Expected strict subset of projects for tag "${expectedTag}", got ${visibleCount}/${totalProjects}`,
    );
  } else {
    assert.equal(visibleCount, totalProjects, 'Expected all projects visible when "All" filter is active');
  }
}

async function assertHomeLocaleUI(page, lang, viewport) {
  const s = ui[lang];
  const expectedPath = href(lang, '/');
  assert.equal(new URL(page.url()).pathname, expectedPath);
  assert.equal(await page.getAttribute('html', 'lang'), htmlLang[lang]);

  const actual = await page.evaluate(({ prefix, pdfHref }) => {
    const h2Texts = [...document.querySelectorAll('main h2')].map((el) => el.textContent?.trim());
    const allFilterText = document.querySelector('#filters button.filter[data-tag=""]')?.textContent?.trim();
    const pdfText = document.querySelector(`a[href="${pdfHref}"]`)?.textContent?.trim();
    const heroFeaturedText = document.querySelector('a[href="#featured"]')?.textContent?.trim();
    const themeAria = document.getElementById('theme')?.getAttribute('aria-label');
    const privacyText = document.querySelector('footer p')?.textContent?.trim();
    const navTexts = [
      document.querySelector(`header nav a[href="${prefix}#featured"]`)?.textContent?.trim(),
      document.querySelector(`header nav a[href="${prefix}#skills"]`)?.textContent?.trim(),
      document.querySelector(`header nav a[href="${prefix}#contact"]`)?.textContent?.trim(),
    ];
    const switchers = [...document.querySelectorAll('header a[lang]')].map((a) => ({
      lang: a.getAttribute('lang'),
      href: a.getAttribute('href'),
      text: a.textContent?.trim(),
    }));
    return {
      h2Texts,
      allFilterText,
      pdfText,
      heroFeaturedText,
      themeAria,
      privacyText,
      navTexts,
      switchers,
    };
  }, { prefix: expectedPath, pdfHref: asset('/portfolio.pdf') });

  assert.deepEqual(actual.h2Texts, [
    `01 / ${s.featured}`,
    `02 / ${s.groups}`,
    `03 / ${s.skills}`,
    `04 / ${s.contact}`,
  ]);
  assert.equal(actual.allFilterText, s.all);
  assert.equal(actual.pdfText, s.pdf);
  assert.equal(actual.heroFeaturedText, `${s.featured} ↓`);
  assert.equal(actual.themeAria, s.theme);
  assert.equal(actual.privacyText, s.privacy);

  if (viewport.width >= 640) {
    assert.deepEqual(actual.navTexts, [s.featured, s.skills, s.contact]);
  }

  const expectedOthers = langs
    .filter((l) => l !== lang)
    .map((o) => ({
      lang: htmlLang[o],
      href: href(o, '/'),
      text: langLabel[o],
    }));
  assert.deepEqual(actual.switchers, expectedOthers);
}

async function assertProjectLocaleUI(page, lang, projectId) {
  const s = ui[lang];
  const expectedPath = href(lang, `/projects/${projectId}/`);
  assert.equal(new URL(page.url()).pathname, expectedPath);
  assert.equal(await page.getAttribute('html', 'lang'), htmlLang[lang]);

  const actual = await page.evaluate((homeHref) => {
    const backText = document.querySelector(`article > a[href="${homeHref}"]`)?.textContent?.trim();
    const sectionHeadings = [...document.querySelectorAll('article h2')].map((el) => el.textContent?.trim());
    const articleText = document.querySelector('article')?.textContent ?? '';
    const themeAria = document.getElementById('theme')?.getAttribute('aria-label');
    const privacyText = document.querySelector('footer p')?.textContent?.trim();
    const switchers = [...document.querySelectorAll('header a[lang]')].map((a) => ({
      lang: a.getAttribute('lang'),
      href: a.getAttribute('href'),
      text: a.textContent?.trim(),
    }));
    return {
      backText,
      sectionHeadings,
      articleText,
      themeAria,
      privacyText,
      switchers,
    };
  }, href(lang));

  assert.equal(actual.backText, s.back);
  assert.deepEqual(actual.sectionHeadings, [
    s.context,
    s.problem,
    s.solution,
    s.architecture,
    s.results,
    s.role,
    s.stack,
  ]);
  assert.ok(actual.articleText.includes(s.mockNote), `Expected mockup note "${s.mockNote}" on ${expectedPath}`);
  assert.equal(actual.themeAria, s.theme);
  assert.equal(actual.privacyText, s.privacy);

  const expectedOthers = langs
    .filter((l) => l !== lang)
    .map((o) => ({
      lang: htmlLang[o],
      href: href(o, `/projects/${projectId}/`),
      text: langLabel[o],
    }));
  assert.deepEqual(actual.switchers, expectedOthers);
}

async function assertLayoutSanity(page, { checkFilters = false } = {}) {
  const layout = await page.evaluate((shouldCheckFilters) => {
    const overflowX = document.documentElement.scrollWidth - window.innerWidth;
    const collectBoxes = (selector) =>
      [...document.querySelectorAll(selector)].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          label: el.id || el.dataset.tag || el.getAttribute('lang') || el.textContent?.trim() || selector,
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        };
      });

    const headerControls = collectBoxes('header a[lang], #theme');
    const filterButtons = shouldCheckFilters ? collectBoxes('#filters button.filter') : [];
    return {
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      overflowX,
      headerControls,
      filterButtons,
    };
  }, checkFilters);

  assert.ok(
    layout.overflowX <= 0,
    `Horizontal overflow detected: scrollWidth=${layout.scrollWidth} > innerWidth=${layout.innerWidth}`,
  );

  for (const group of [layout.headerControls, layout.filterButtons]) {
    for (const box of group) {
      assert.ok(box.width > 0 && box.height > 0, `Control "${box.label}" has zero size`);
      assert.ok(
        box.left >= -0.5 && box.right <= layout.innerWidth + 0.5,
        `Control "${box.label}" clipped horizontally (${box.left}..${box.right} vs ${layout.innerWidth})`,
      );
    }
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        assert.ok(
          !(overlapX > 1 && overlapY > 1),
          `Controls "${a.label}" and "${b.label}" overlap (${overlapX}x${overlapY}px)`,
        );
      }
    }
  }
}

for (const viewport of VIEWPORTS) {
  describe(`E2E (${viewport.name} ${viewport.width}x${viewport.height})`, () => {
    it('toggles dark/light theme and persists across reloads and page navigation', async () => {
      await withPage(viewport, async (page) => {
        await page.goto(`${baseUrl}${href('vi', '/')}`, { waitUntil: 'domcontentloaded' });
        assertDarkTheme(await getThemeState(page), { allowNullStorage: true });

        await page.locator('#theme').click();
        assertLightTheme(await getThemeState(page));

        await page.reload({ waitUntil: 'domcontentloaded' });
        assertLightTheme(await getThemeState(page));

        const projectPath = href('vi', `/projects/${SAMPLE_PROJECT_ID}/`);
        await clickAndWaitForNavigation(page, `a.project[href="${projectPath}"]`);
        assert.equal(new URL(page.url()).pathname, projectPath);
        assertLightTheme(await getThemeState(page));

        await page.locator('#theme').click();
        assertDarkTheme(await getThemeState(page));

        await clickAndWaitForNavigation(page, `article > a[href="${href('vi', '/')}"]`);
        assert.equal(new URL(page.url()).pathname, href('vi', '/'));
        assertDarkTheme(await getThemeState(page));
      });
    });

    it('filters featured projects by tag and resets via "All" in all 3 locales', async () => {
      await withPage(viewport, async (page) => {
        for (const lang of langs) {
          await page.goto(`${baseUrl}${href(lang, '/')}`, { waitUntil: 'domcontentloaded' });
          await assertFilterState(page, '', projectIds.length);

          for (const tag of SAMPLE_TAGS) {
            await page.locator(`#filters button.filter[data-tag="${tag}"]`).click();
            await assertFilterState(page, tag, projectIds.length);
          }

          await page.locator('#filters button.filter[data-tag=""]').click();
          await assertFilterState(page, '', projectIds.length);

          if (viewport.name === 'mobile') {
            await assertLayoutSanity(page, { checkFilters: true });
          }
        }
      });
    });

    it('switches locales from home page with matching URL, html lang, and translated UI', async () => {
      await withPage(viewport, async (page) => {
        await page.goto(`${baseUrl}${href('vi', '/')}`, { waitUntil: 'domcontentloaded' });
        await assertHomeLocaleUI(page, 'vi', viewport);

        const transitions = ['en', 'zh', 'vi', 'zh', 'en', 'vi'];
        for (const targetLang of transitions) {
          await clickAndWaitForNavigation(page, `header a[lang="${htmlLang[targetLang]}"]`);
          await assertHomeLocaleUI(page, targetLang, viewport);
        }
      });
    });

    it('switches locales from project detail page with matching URL, html lang, and translated UI', async () => {
      await withPage(viewport, async (page) => {
        await page.goto(`${baseUrl}${href('vi', `/projects/${SAMPLE_PROJECT_ID}/`)}`, { waitUntil: 'domcontentloaded' });
        await assertProjectLocaleUI(page, 'vi', SAMPLE_PROJECT_ID);

        for (const targetLang of ['en', 'zh', 'vi']) {
          await clickAndWaitForNavigation(page, `header a[lang="${htmlLang[targetLang]}"]`);
          await assertProjectLocaleUI(page, targetLang, SAMPLE_PROJECT_ID);
          if (viewport.name === 'mobile') {
            await assertLayoutSanity(page, { checkFilters: false });
          }
        }
      });
    });
  });
}
