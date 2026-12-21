#!/usr/bin/env node
/**
 * Render the Capybara in the Wild HTML video directly to .webm WITH AUDIO & ENGLISH VOICEOVER
 * Usage:
 *   node scripts/export-webm.mjs [--duration 60] [--out output/capybara-in-the-wild.webm] [--no-voiceover]
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { generateWetlandSoundtrackWav } from '../src/engine/soundtrack_pcm.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function getArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

const durationSec = Number(getArg('--duration', '60'));
const width = Number(getArg('--width', '1280'));
const height = Number(getArg('--height', '720'));
const outPath = path.resolve(rootDir, getArg('--out', 'output/capybara-in-the-wild.webm'));
const enableVoiceover = !process.argv.includes('--no-voiceover');

const NARRATIONS = [
  { startMs: 1600, text: 'Khi ánh bình minh vàng rực lan tỏa khắp đầm lầy Pantanal, gia đình chuột lang nước capybara vui vẻ dạo bước bên bờ sông mờ sương.' },
  { startMs: 13600, text: 'Nhờ đôi chân có màng và đôi mắt nằm cao trên đầu, đàn capybara bơi lội uyển chuyển giữa làn nước ngọc bích mát lành.' },
  { startMs: 25600, text: 'Được mệnh danh là người bạn hiền hòa nhất tự nhiên, chú capybara thảnh thơi đón những chú chim rực rỡ đậu ngay trên lưng mình.' },
  { startMs: 37600, text: 'Trong khu bảo tồn nhiệt đới chung này, capybara ung dung gặm cỏ ngay cạnh cá sấu caiman phơi nắng dưới hàng cọ đung đưa.' },
  { startMs: 49600, text: 'Khi hoàng hôn buông xuống mặt sông, cả đàn capybara quây quần bên nhau giữa bầu trời lung linh ánh đom đóm.' },
];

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
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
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

function generateVoiceoverClips(tempDir) {
  if (!enableVoiceover || process.platform !== 'darwin') return [];
  const clips = [];
  for (let i = 0; i < NARRATIONS.length; i++) {
    const item = NARRATIONS[i];
    if (item.startMs >= durationSec * 1000) break;
    const aiffPath = path.join(tempDir, `vo_${i}.aiff`);
    try {
      execFileSync('say', ['-v', 'Linh', '-r', '175', '-o', aiffPath, item.text], { stdio: 'pipe' });
      clips.push({ path: aiffPath, startMs: item.startMs });
    } catch {
      return [];
    }
  }
  return clips;
}

async function main() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('❌ Playwright not installed. Run: npm install && npx playwright install chromium');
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

    await page.addStyleTag({
      content: `
        html, body { margin: 0 !important; padding: 0 !important; width: 100vw !important; height: 100vh !important; background: #000 !important; overflow: hidden !important; }
        #controls, header, footer { display: none !important; }
        #stage-wrapper {
          position: fixed !important;
          inset: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          max-width: none !important;
          max-height: none !important;
          margin: 0 !important;
          padding: 0 !important;
          border: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
        }
      `,
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      if (typeof window.__modelsReady === 'function') {
        await window.__modelsReady();
      }
    });
    await page.click('#btn-start');

    const startMs = Date.now();
    const totalMs = durationSec * 1000;
    while (Date.now() - startMs < totalMs) {
      const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
      process.stdout.write(`\r⏳ Recording: ${elapsed}s / ${durationSec}s`);
      await new Promise((r) => setTimeout(r, 500));
    }
    process.stdout.write('\n');

    const video = page.video();
    await context.close();
    const recordedPath = await video.path();

    console.log('🔊 Synthesizing Pantanal wetland soundtrack...');
    const wavPath = path.join(tempVideoDir, 'soundtrack.wav');
    const wavBuffer = generateWetlandSoundtrackWav(durationSec, 12, 44100);
    fs.writeFileSync(wavPath, wavBuffer);

    const voClips = generateVoiceoverClips(tempVideoDir);

    console.log(
      voClips.length > 0
        ? `🎙️  Muxing video + wetland soundtrack + ${voClips.length} voiceover clips...`
        : '🎞️  Muxing video + soundtrack into WebM...'
    );

    const ffmpegArgs = ['-y', '-i', recordedPath, '-i', wavPath];
    if (voClips.length > 0) {
      voClips.forEach((c) => ffmpegArgs.push('-i', c.path));
      const filterParts = ['[1:a]volume=0.68[bg]'];
      const mixLabels = ['[bg]'];
      voClips.forEach((c, idx) => {
        const inIdx = idx + 2;
        filterParts.push(`[${inIdx}:a]adelay=${c.startMs}|${c.startMs},volume=1.35[vo${idx}]`);
        mixLabels.push(`[vo${idx}]`);
      });
      filterParts.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0[aout]`);
      ffmpegArgs.push(
        '-filter_complex', filterParts.join(';'),
        '-map', '0:v:0',
        '-map', '[aout]',
        '-c:v', 'copy',
        '-c:a', 'libopus',
        '-b:a', '128k',
        '-shortest',
        outPath
      );
    } else {
      ffmpegArgs.push('-c:v', 'copy', '-c:a', 'libopus', '-b:a', '128k', '-shortest', outPath);
    }

    execFileSync('ffmpeg', ffmpegArgs, { stdio: 'pipe' });

    fs.rmSync(tempVideoDir, { recursive: true, force: true });
    console.log(`✅ Exported WebM successfully: ${outPath}`);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('❌ Export failed:', err);
  process.exit(1);
});
