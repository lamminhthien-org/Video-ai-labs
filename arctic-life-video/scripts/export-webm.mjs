#!/usr/bin/env node
/**
 * Render the HTML Three.js + 2D Raster video directly to a .webm file
 * using a local static server + headless Chromium (Playwright).
 *
 * Usage:
 *   node scripts/export-webm.mjs [--duration 60] [--out output/cuoc-song-bac-cuc.webm] [--width 1280] [--height 720]
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Parse CLI arguments
function getArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

const durationSec = Number(getArg('--duration', '60'));
const width = Number(getArg('--width', '1280'));
const height = Number(getArg('--height', '720'));
const outPath = path.resolve(rootDir, getArg('--out', 'output/cuoc-song-bac-cuc.webm'));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webm': 'video/webm',
};

function startStaticServer(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fullPath = path.join(dir, relPath);

      if (!fullPath.startsWith(dir) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }

      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

async function main() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('❌ Playwright chưa được cài đặt.');
    console.error('👉 Chạy lệnh sau trong thư mục arctic-life-video/:');
    console.error('   npm install && npx playwright install chromium');
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tempVideoDir = path.join(path.dirname(outPath), '.tmp-webm');
  fs.mkdirSync(tempVideoDir, { recursive: true });

  const { server, url } = await startStaticServer(rootDir);
  console.log(`🌐 Local server started at ${url}`);
  console.log(`🎬 Recording ${durationSec}s at ${width}x${height} -> ${outPath}`);

  let browser;
  try {
    browser = await playwright.chromium.launch({
      headless: true,
      args: [
        '--use-gl=angle',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--autoplay-policy=no-user-gesture-required',
      ],
    });

    const context = await browser.newContext({
      viewport: { width, height },
      recordVideo: {
        dir: tempVideoDir,
        size: { width, height },
      },
    });

    const page = await context.newPage();

    // Hide playback controls so the exported video is pure fullscreen 16:9 stage
    await page.addStyleTag({
      content: `
        body { margin: 0; padding: 0; background: #000; overflow: hidden; }
        #controls { display: none !important; }
        #stage-wrapper {
          width: 100vw !important;
          height: 100vh !important;
          border-radius: 0 !important;
          box-shadow: none !important;
        }
      `,
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.click('#btn-start');

    const startMs = Date.now();
    const totalMs = durationSec * 1000;
    while (Date.now() - startMs < totalMs) {
      const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
      process.stdout.write(`\r⏳ Đang ghi hình: ${elapsed}s / ${durationSec}s`);
      await new Promise((r) => setTimeout(r, 500));
    }
    process.stdout.write('\n');

    const video = page.video();
    await context.close();
    const recordedPath = await video.path();

    fs.copyFileSync(recordedPath, outPath);
    fs.rmSync(tempVideoDir, { recursive: true, force: true });
    console.log(`✅ Đã xuất video WebM thành công: ${outPath}`);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('❌ Lỗi khi xuất WebM:', err);
  process.exit(1);
});
