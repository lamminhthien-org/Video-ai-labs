/**
 * 2D Raster Graphics & Overlay Animation Engine
 * - Generates procedural 2D raster textures (snowflakes, ice, fur) for Three.js
 * - Renders 2D animated HUD, species fact cards, temperature gauge, cinematic bars,
 *   2D snow/bubble particles, and Vietnamese subtitles on the overlay canvas.
 */

export class Raster2DEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;

    // 2D foreground snow/bubble particles for depth
    this.particles = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 3.5,
      vx: -0.02 + Math.random() * 0.04,
      vy: 0.04 + Math.random() * 0.08,
      alpha: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  /**
   * Create a soft radial snowflake/glow raster texture for Three.js Points/Sprites
   */
  createSnowflakeTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.4, 'rgba(220,242,255,0.85)');
    grad.addColorStop(1, 'rgba(200,235,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);

    // Subtle 6-branch crystal arms
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 1.5;
    g.translate(32, 32);
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -20);
      g.stroke();
      g.rotate(Math.PI / 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Create a procedural raster ice surface texture with subtle cracks and frost
   */
  createIceTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#dceef8';
    g.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(180, 222, 245, ${0.08 + Math.random() * 0.14})`;
      g.beginPath();
      g.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 26, 0, Math.PI * 2);
      g.fill();
    }

    g.strokeStyle = 'rgba(130, 190, 225, 0.35)';
    g.lineWidth = 1;
    for (let i = 0; i < 18; i++) {
      g.beginPath();
      let x = Math.random() * 256;
      let y = Math.random() * 256;
      g.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (Math.random() - 0.5) * 60;
        y += (Math.random() - 0.5) * 60;
        g.lineTo(x, y);
      }
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Render the 2D animated overlay for the current frame
   */
  render({ sceneMeta, localTime, duration, globalTime, totalDuration, fadeAlpha, delta }) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    // 1. 2D Foreground atmospheric particles (snow or underwater bubbles)
    const isUnderwater = sceneMeta.id === 'scene3';
    this._renderParticles(ctx, w, h, delta, isUnderwater, globalTime);

    // 2. Subtle cinematic vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.35, w * 0.5, h * 0.5, w * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(3, 10, 22, 0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 3. Cinematic letterbox bars
    const barH = Math.round(h * 0.065);
    ctx.fillStyle = 'rgba(4, 9, 18, 0.82)';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);

    // 4. Top-left Scene Chapter Badge
    const slideIn = Math.min(1, localTime / 0.8);
    const easeOut = 1 - Math.pow(1 - slideIn, 3);
    const fadeOut = Math.min(1, (duration - localTime) / 0.7);
    const uiAlpha = Math.max(0, Math.min(easeOut, fadeOut));

    ctx.save();
    ctx.globalAlpha = uiAlpha;
    const padX = w * 0.032;
    const topY = barH + h * 0.035;

    ctx.translate((1 - easeOut) * -28, 0);
    // Pill background
    ctx.fillStyle = 'rgba(8, 22, 42, 0.65)';
    ctx.strokeStyle = 'rgba(126, 232, 250, 0.45)';
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, padX, topY, 310, 56, 12);
    ctx.fill();
    ctx.stroke();

    // Scene index dot
    ctx.fillStyle = '#7ee8fa';
    ctx.beginPath();
    ctx.arc(padX + 20, topY + 28, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7ee8fa';
    ctx.font = `600 ${Math.round(h * 0.017)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(`PHÂN CẢNH ${sceneMeta.index + 1} / 5`, padX + 34, topY + 22);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(h * 0.025)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(sceneMeta.title, padX + 34, topY + 44);
    ctx.restore();

    // 5. Top-right Species & Temperature 2D Raster Info Card
    if (sceneMeta.species) {
      ctx.save();
      ctx.globalAlpha = uiAlpha;
      const cardW = 290;
      const cardH = 92;
      const cardX = w - padX - cardW + (1 - easeOut) * 28;
      const cardY = topY;

      ctx.fillStyle = 'rgba(8, 22, 42, 0.68)';
      ctx.strokeStyle = 'rgba(128, 255, 219, 0.4)';
      ctx.lineWidth = 1.5;
      this._roundRect(ctx, cardX, cardY, cardW, cardH, 12);
      ctx.fill();
      ctx.stroke();

      // Temperature badge
      ctx.fillStyle = 'rgba(126, 232, 250, 0.16)';
      this._roundRect(ctx, cardX + cardW - 74, cardY + 12, 62, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#80ffdb';
      ctx.font = `700 ${Math.round(h * 0.019)}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(sceneMeta.species.temp, cardX + cardW - 64, cardY + 29);

      // Species name & latin
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(h * 0.023)}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(sceneMeta.species.name, cardX + 14, cardY + 28);

      ctx.fillStyle = '#9ccbe8';
      ctx.font = `italic ${Math.round(h * 0.017)}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(sceneMeta.species.latin, cardX + 14, cardY + 47);

      // Fact line (wrapped)
      ctx.fillStyle = '#d8eefb';
      ctx.font = `400 ${Math.round(h * 0.0175)}px "Segoe UI", system-ui, sans-serif`;
      this._wrapText(ctx, sceneMeta.species.fact, cardX + 14, cardY + 67, cardW - 28, 17);
      ctx.restore();
    }

    // 6. Bottom Subtitle Banner
    if (sceneMeta.subtitle) {
      ctx.save();
      ctx.globalAlpha = uiAlpha;
      const subFontSize = Math.round(h * 0.028);
      ctx.font = `600 ${subFontSize}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      const subY = h - barH - h * 0.042;
      const textW = Math.min(w * 0.82, ctx.measureText(sceneMeta.subtitle).width + 44);

      ctx.fillStyle = 'rgba(5, 14, 28, 0.72)';
      this._roundRect(ctx, (w - textW) / 2, subY - subFontSize - 6, textW, subFontSize + 20, 10);
      ctx.fill();

      ctx.fillStyle = '#f2faff';
      ctx.fillText(sceneMeta.subtitle, w / 2, subY);
      ctx.restore();
    }

    // 7. Bottom thin progress bar inside letterbox
    const prog = Math.max(0, Math.min(1, globalTime / totalDuration));
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, h - 4, w, 4);
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#7ee8fa');
    grad.addColorStop(1, '#80ffdb');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h - 4, w * prog, 4);

    // 8. Scene crossfade curtain
    if (fadeAlpha > 0.005) {
      ctx.fillStyle = `rgba(4, 10, 20, ${fadeAlpha})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  _renderParticles(ctx, w, h, delta, isUnderwater, time) {
    const dt = Math.min(delta, 0.05);
    ctx.save();
    for (const p of this.particles) {
      if (isUnderwater) {
        p.y -= p.vy * dt * 0.8;
        p.x += Math.sin(time * 2 + p.phase) * 0.008 * dt;
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        ctx.strokeStyle = `rgba(170, 238, 255, ${p.alpha * 0.8})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r * 1.3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(time + p.phase) * 0.015) * dt;
        if (p.y > 1.05) {
          p.y = -0.05;
          p.x = Math.random();
        }
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;
        ctx.fillStyle = `rgba(235, 248, 255, ${p.alpha * 0.65})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  _wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, curY);
        line = words[n] + ' ';
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), x, curY);
  }
}
