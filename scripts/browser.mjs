import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { normalizeBasePath } from './smoke-check.mjs';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
};

/**
 * Starts an ephemeral static HTTP server serving distDir on 127.0.0.1, optionally mounted at basePath.
 */
export async function serveDist(distDir, basePath = '') {
  const root = path.resolve(distDir);
  const normalizedBase = normalizeBasePath(basePath);
  const server = createServer(async (req, res) => {
    const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
    let relPath;
    try {
      relPath = decodeURIComponent(reqUrl.pathname);
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }

    if (normalizedBase) {
      if (relPath === normalizedBase) {
        relPath = '/';
      } else if (relPath.startsWith(`${normalizedBase}/`)) {
        relPath = relPath.slice(normalizedBase.length);
      } else {
        res.writeHead(404);
        res.end();
        return;
      }
    }

    if (relPath.endsWith('/')) relPath += 'index.html';
    const candidate = path.resolve(root, relPath.replace(/^\/+/, ''));
    if (candidate !== root && !candidate.startsWith(root + path.sep)) {
      res.writeHead(403);
      res.end();
      return;
    }

    let filePath = candidate;
    try {
      const stat = await fs.stat(filePath);
      if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
      const body = await fs.readFile(filePath);
      res.writeHead(200, {
        'content-type': MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream',
      });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

/**
 * Launches a local Chromium-based browser via playwright-core without requiring downloads.
 */
export async function launchBrowser() {
  const envChannel = process.env.BROWSER_CHANNEL?.trim();
  const envExecutable = process.env.CHROMIUM_PATH?.trim() || process.env.CHROME_PATH?.trim();

  const attempts = [];
  if (envExecutable) attempts.push({ executablePath: envExecutable });
  if (envChannel) attempts.push({ channel: envChannel });

  if (attempts.length === 0) {
    if (process.platform === 'win32') {
      attempts.push({ channel: 'msedge' }, { channel: 'chrome' }, {});
    } else {
      attempts.push(
        { channel: 'chrome' },
        { channel: 'msedge' },
        { executablePath: '/usr/bin/google-chrome' },
        { executablePath: '/usr/bin/chromium' },
        { executablePath: '/usr/bin/chromium-browser' },
        {},
      );
    }
  }

  const errors = [];
  for (const opts of attempts) {
    try {
      return await chromium.launch(opts);
    } catch (err) {
      errors.push(`${JSON.stringify(opts)}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  throw new Error(`Failed to launch Chromium/Edge/Chrome browser:\n- ${errors.join('\n- ')}`);
}
