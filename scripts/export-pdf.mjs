// Build first (`npm run build`), then: npm run pdf  → public/portfolio.pdf (+ dist/portfolio.pdf)
// Uses the locally installed Microsoft Edge / Chrome through playwright-core, no browser download.
import { copyFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, serveDist } from './browser.mjs';
import { getSiteBase } from './smoke-check.mjs';

/**
 * Exports /print/ from distDir to public/portfolio.pdf and copies it into distDir.
 */
export async function exportPdf(rootDir = process.cwd()) {
  const distDir = resolve(rootDir, 'dist');
  const publicDir = resolve(rootDir, 'public');
  const publicPdf = resolve(publicDir, 'portfolio.pdf');
  const distPdf = resolve(distDir, 'portfolio.pdf');
  const basePath = getSiteBase(rootDir);

  const server = await serveDist(distDir, basePath);
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await page.goto(`${server.url}${basePath}/print/`, { waitUntil: 'networkidle' });
    await mkdir(publicDir, { recursive: true });
    await page.pdf({
      path: publicPdf,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
    });
    await copyFile(publicPdf, distPdf);
    return { publicPdf, distPdf };
  } finally {
    await browser.close();
    await server.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await exportPdf();
  console.log('✓ public/portfolio.pdf');
}
