/**
 * 2D Raster Graphics, Pantanal Wetland Atmosphere & Kinetic Typography Engine
 */

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t) {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export class Raster2DEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;

    this.particles = Array.from({ length: 110 }, (_, i) => {
      const layer = i < 20 ? 2 : i < 65 ? 1 : 0;
      return {
        layer,
        x: Math.random(),
        y: Math.random(),
        r: layer === 2 ? 3.5 + Math.random() * 4.0 : layer === 1 ? 1.8 + Math.random() * 2.0 : 1.0 + Math.random() * 1.2,
        vx: (Math.random() - 0.5) * 0.025,
        vy: -0.015 - Math.random() * 0.03,
        alpha: layer === 2 ? 0.45 + Math.random() * 0.35 : 0.35 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      };
    });
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  createGlowTexture(THREE, inner = 'rgba(255,245,180,1)', outer = 'rgba(255,210,80,0)') {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.5, inner.replace(',1)', ',0.55)'));
    grad.addColorStop(1, outer);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  createGrassTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#3b6634';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(92, 138, 66, 0.25)' : 'rgba(38, 72, 34, 0.28)';
      g.beginPath();
      g.arc(Math.random() * 256, Math.random() * 256, 5 + Math.random() * 22, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  render({ sceneMeta, localTime, duration, globalTime, totalDuration, fadeAlpha, delta }) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    // 1. Topic-matched 2D atmospheric particles (pollen/mist, water mist, dusk fireflies)
    this._renderParticles(ctx, w, h, delta, sceneMeta.atmosphere || 'dust', globalTime);

    // 2. Subtle warm cinematic vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.38, w * 0.5, h * 0.5, w * 0.74);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6, 16, 10, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 3. Cinematic letterbox bars
    const barH = Math.round(h * 0.055);
    ctx.fillStyle = 'rgba(5, 13, 9, 0.86)';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);

    // 4. Opening Title (Scene 1) or Kinetic Chapter Title (Scenes 2–5)
    if (sceneMeta.index === 0 && localTime >= 0.3 && localTime <= 3.9) {
      this._renderOpeningTitle(ctx, w, h, localTime);
    } else if (localTime >= 0.35 && localTime <= 3.95) {
      this._renderKineticChapterTitle(ctx, w, h, barH, sceneMeta, localTime);
    }

    // 5. Animated Callout / Fact Card (3.5s – 9.7s)
    if (sceneMeta.callout && localTime >= 3.5 && localTime <= 9.8) {
      this._renderKineticCallout(ctx, w, h, barH, sceneMeta, localTime);
    }

    // 6. Closing Credits (Scene 5: 8.7s+)
    if (sceneMeta.index === 4 && localTime >= 8.7) {
      this._renderClosingTitle(ctx, w, h, localTime, duration);
    }

    // 7. Kinetic Word-Highlighted Subtitles
    if (sceneMeta.subtitle && localTime >= 1.3 && localTime <= duration - 0.8) {
      this._renderKineticSubtitle(ctx, w, h, barH, sceneMeta.subtitle, localTime, duration);
    }

    // 8. Bottom golden-emerald progress bar
    const prog = clamp01(globalTime / totalDuration);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, h - 3, w, 3);
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#ffd97d');
    grad.addColorStop(1, '#7ae582');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h - 3, w * prog, 3);

    // 9. Scene crossfade curtain
    if (fadeAlpha > 0.005) {
      ctx.fillStyle = `rgba(6, 15, 10, ${fadeAlpha})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  _renderOpeningTitle(ctx, w, h, localTime) {
    const enter = easeOutCubic((localTime - 0.35) / 0.85);
    const exit = 1 - easeOutCubic((localTime - 3.0) / 0.75);
    const alpha = clamp01(Math.min(enter, exit));
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = w * 0.5;
    const cy = h * 0.25;

    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.34);
    glow.addColorStop(0, 'rgba(10, 32, 18, 0.58)');
    glow.addColorStop(1, 'rgba(10, 32, 18, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - w * 0.36, cy - 90, w * 0.72, 180);

    const lineW = w * 0.34 * easeOutCubic((localTime - 0.5) / 0.7);
    const lineGrad = ctx.createLinearGradient(cx - lineW, cy + 16, cx + lineW, cy + 16);
    lineGrad.addColorStop(0, 'rgba(255,217,125,0)');
    lineGrad.addColorStop(0.5, 'rgba(255,217,125,0.95)');
    lineGrad.addColorStop(1, 'rgba(122,229,130,0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - lineW, cy + 16);
    ctx.lineTo(cx + lineW, cy + 16);
    ctx.stroke();

    const title = 'CAPYBARA TRONG TỰ NHIÊN';
    const fontSize = Math.round(h * 0.066);
    ctx.font = `800 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const tracking = 4 + (1 - enter) * 14;
    const chars = [...title];
    const widths = chars.map((ch) => ctx.measureText(ch).width + tracking);
    const totalW = widths.reduce((a, b) => a + b, 0) - tracking;
    let curX = cx - totalW / 2;

    chars.forEach((ch, idx) => {
      const charT = easeOutBack((localTime - 0.42 - idx * 0.028) / 0.45);
      const charAlpha = clamp01((localTime - 0.42 - idx * 0.028) / 0.28) * exit;
      const offsetY = (1 - charT) * 24;
      ctx.save();
      ctx.globalAlpha = charAlpha;
      ctx.shadowColor = 'rgba(255, 217, 125, 0.7)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ch, curX + widths[idx] / 2 - tracking / 2, cy - 14 + offsetY);
      ctx.restore();
      curX += widths[idx];
    });

    const subEnter = easeOutCubic((localTime - 1.05) / 0.6);
    ctx.save();
    ctx.globalAlpha = subEnter * exit * 0.92;
    ctx.font = `500 ${Math.round(h * 0.024)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('VÙNG ĐẦM LẦY PANTANAL  •  NAM MỸ', cx, cy + 40 + (1 - subEnter) * 14);
    ctx.restore();

    ctx.restore();
  }

  _renderKineticChapterTitle(ctx, w, h, barH, sceneMeta, localTime) {
    const enter = easeOutCubic((localTime - 0.4) / 0.65);
    const exit = 1 - easeOutCubic((localTime - 3.15) / 0.65);
    const alpha = clamp01(Math.min(enter, exit));
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = alpha;

    const onRight = sceneMeta.index % 2 === 1;
    const baseX = onRight ? w * 0.94 : w * 0.06;
    const baseY = barH + h * 0.14;
    const dir = onRight ? -1 : 1;

    const barHeight = 72 * easeOutCubic((localTime - 0.4) / 0.45);
    const barGrad = ctx.createLinearGradient(0, baseY - 36, 0, baseY + 36);
    barGrad.addColorStop(0, '#ffd97d');
    barGrad.addColorStop(1, '#7ae582');
    ctx.fillStyle = barGrad;
    ctx.shadowColor = '#ffd97d';
    ctx.shadowBlur = 14;
    ctx.fillRect(baseX, baseY - barHeight / 2, 4 * dir, barHeight);
    ctx.shadowBlur = 0;

    ctx.textAlign = onRight ? 'right' : 'left';
    ctx.font = `700 ${Math.round(h * 0.02)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = '#ffd97d';
    const eyebrowX = baseX + dir * (18 + (1 - enter) * 24);
    ctx.fillText(`CHƯƠNG 0${sceneMeta.index + 1}  •  PANTANAL`, eyebrowX, baseY - 12);

    const words = sceneMeta.title.split(' ');
    const titleSize = Math.round(h * 0.044);
    ctx.font = `800 ${titleSize}px "Segoe UI", system-ui, sans-serif`;

    if (onRight) {
      let curX = baseX - 18;
      for (let i = words.length - 1; i >= 0; i--) {
        const wT = easeOutBack((localTime - 0.55 - i * 0.09) / 0.5);
        const wA = clamp01((localTime - 0.55 - i * 0.09) / 0.3) * exit;
        ctx.save();
        ctx.globalAlpha = wA;
        ctx.shadowColor = 'rgba(0, 14, 8, 0.85)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(words[i], curX, baseY + 26 + (1 - wT) * 20);
        ctx.restore();
        curX -= ctx.measureText(words[i] + ' ').width;
      }
    } else {
      let curX = baseX + 18;
      words.forEach((word, i) => {
        const wT = easeOutBack((localTime - 0.55 - i * 0.09) / 0.5);
        const wA = clamp01((localTime - 0.55 - i * 0.09) / 0.3) * exit;
        ctx.save();
        ctx.globalAlpha = wA;
        ctx.shadowColor = 'rgba(0, 14, 8, 0.85)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(word, curX, baseY + 26 + (1 - wT) * 20);
        ctx.restore();
        curX += ctx.measureText(word + ' ').width;
      });
    }

    ctx.restore();
  }

  _renderKineticCallout(ctx, w, h, barH, sceneMeta, localTime) {
    const tIn = localTime - 3.55;
    const enter = easeOutCubic(tIn / 0.65);
    const exit = 1 - easeOutCubic((localTime - 9.05) / 0.65);
    const alpha = clamp01(Math.min(enter, exit));
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = alpha;

    const onLeft = sceneMeta.index % 2 === 1;
    const cardW = 330;
    const cardH = 108;
    const targetX = onLeft ? w * 0.045 : w - w * 0.045 - cardW;
    const slideOffset = (1 - enter) * (onLeft ? -40 : 40);
    const cardX = targetX + slideOffset;
    const cardY = barH + h * 0.055;

    const pulse = 0.5 + 0.5 * Math.sin(localTime * 6);
    const dotX = onLeft ? cardX + cardW + 16 : cardX - 16;
    const dotY = cardY + 24;
    ctx.strokeStyle = `rgba(255, 217, 125, ${0.4 + pulse * 0.5})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 6 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd97d';
    ctx.beginPath();
    ctx.arc(dotX, dotY, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.rect(cardX - 2, cardY - 2, (cardW + 4) * enter, cardH + 4);
    ctx.clip();

    ctx.fillStyle = 'rgba(10, 28, 18, 0.76)';
    ctx.strokeStyle = 'rgba(255, 217, 125, 0.5)';
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    // Metric badge
    const metricStr = String(sceneMeta.callout.metric || '');
    ctx.fillStyle = 'rgba(255, 217, 125, 0.18)';
    this._roundRect(ctx, cardX + cardW - 92, cardY + 12, 80, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd97d';
    ctx.font = `800 ${Math.round(h * 0.019)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(metricStr, cardX + cardW - 52, cardY + 30);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(h * 0.023)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(sceneMeta.callout.heading, cardX + 16, cardY + 30);

    ctx.fillStyle = '#a8e6b4';
    ctx.font = `italic ${Math.round(h * 0.017)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(sceneMeta.callout.sublabel, cardX + 16, cardY + 50);

    const factWords = sceneMeta.callout.fact.split(' ');
    const visibleCount = Math.floor(clamp01((tIn - 0.45) / 1.6) * factWords.length);
    const shownFact = factWords.slice(0, Math.max(1, visibleCount)).join(' ');
    ctx.fillStyle = '#e8f5ea';
    ctx.font = `400 ${Math.round(h * 0.0175)}px "Segoe UI", system-ui, sans-serif`;
    this._wrapText(ctx, shownFact, cardX + 16, cardY + 72, cardW - 32, 18);

    ctx.restore();
    ctx.restore();
  }

  _renderKineticSubtitle(ctx, w, h, barH, subtitle, localTime, duration) {
    const enter = easeOutCubic((localTime - 1.35) / 0.55);
    const exit = 1 - easeOutCubic((localTime - (duration - 1.4)) / 0.55);
    const alpha = clamp01(Math.min(enter, exit));
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = alpha;

    const subY = h - barH - h * 0.042;
    const scrim = ctx.createLinearGradient(0, subY - 48, 0, h - barH);
    scrim.addColorStop(0, 'rgba(6, 15, 10, 0)');
    scrim.addColorStop(1, 'rgba(6, 15, 10, 0.68)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, subY - 48, w, 48 + h * 0.045);

    const fontSize = Math.round(h * 0.027);
    ctx.font = `600 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.textBaseline = 'alphabetic';

    const words = subtitle.split(' ');
    const spaceW = ctx.measureText(' ').width;
    const wordWidths = words.map((wd) => ctx.measureText(wd).width);
    const totalW = wordWidths.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);
    let curX = (w - totalW) / 2;

    const speakProg = clamp01((localTime - 1.55) / (duration - 3.6));
    const activeIdx = speakProg * words.length;

    words.forEach((word, idx) => {
      const wAppear = easeOutCubic((localTime - 1.35 - idx * 0.04) / 0.35);
      const isHighlighted = idx <= activeIdx;
      const isCurrent = Math.abs(idx - activeIdx) < 1.1;

      ctx.save();
      ctx.globalAlpha = alpha * wAppear;
      ctx.shadowColor = isCurrent ? 'rgba(255, 217, 125, 0.85)' : 'rgba(0, 10, 6, 0.9)';
      ctx.shadowBlur = isCurrent ? 14 : 8;
      ctx.fillStyle = isCurrent ? '#ffd97d' : isHighlighted ? '#ffffff' : 'rgba(218, 238, 222, 0.78)';
      ctx.fillText(word, curX, subY + (1 - wAppear) * 10);
      ctx.restore();

      curX += wordWidths[idx] + spaceW;
    });

    ctx.restore();
  }

  _renderClosingTitle(ctx, w, h, localTime, duration) {
    const enter = easeOutCubic((localTime - 8.8) / 0.9);
    const exit = 1 - easeOutCubic((localTime - (duration - 0.65)) / 0.55);
    const alpha = clamp01(Math.min(enter, exit));
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = w * 0.5;
    const cy = h * 0.3;

    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(255, 217, 125, 0.8)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(h * 0.054)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText('BÌNH YÊN ĐẦM LẦY PANTANAL', cx, cy + (1 - enter) * 18);

    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `500 ${Math.round(h * 0.022)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText('Three.js • 2D Raster • Procedural Audio', cx, cy + 38 + (1 - enter) * 12);
    ctx.restore();
  }

  _renderParticles(ctx, w, h, delta, atmosphere, time) {
    const dt = Math.min(delta, 0.05);
    ctx.save();
    for (const p of this.particles) {
      p.y += p.vy * dt;
      p.x += (p.vx + Math.sin(time * 1.3 + p.phase) * 0.014) * dt;
      if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;

      const px = p.x * w;
      const py = p.y * h;

      if (atmosphere === 'fireflies') {
        const glowPulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(time * 3.5 + p.phase), 2);
        const rad = p.r * 2.6;
        const g = ctx.createRadialGradient(px, py, 0.5, px, py, rad);
        g.addColorStop(0, `rgba(255, 248, 165, ${p.alpha * glowPulse})`);
        g.addColorStop(0.5, `rgba(180, 255, 110, ${p.alpha * glowPulse * 0.45})`);
        g.addColorStop(1, 'rgba(180, 255, 110, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (atmosphere === 'bubbles') {
        ctx.strokeStyle = `rgba(195, 248, 255, ${p.alpha * 0.55})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Warm golden pollen / morning mist motes
        const rad = p.r * 1.8;
        const g = ctx.createRadialGradient(px, py, 0.5, px, py, rad);
        g.addColorStop(0, `rgba(255, 244, 200, ${p.alpha * 0.65})`);
        g.addColorStop(1, 'rgba(255, 230, 160, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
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
