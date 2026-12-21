/**
 * 2D Raster Graphics, Multi-Layer Snow & Kinetic Typography Engine
 * - Procedural 2D raster textures (snowflakes, ice) for Three.js
 * - Dense 3-layer 2D falling snow (bokeh, crystals, wind streaks) & underwater bubbles
 * - Dynamic Kinetic Typography:
 *   * Opening Documentary Title & Closing Credits
 *   * Staggered word/letter Scene Title reveals with expanding accent lines
 *   * Animated Species Callout with counting temperature & staggered fact reveal
 *   * Kinetic word-highlighted subtitles (no static corner clutter!)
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

    // 3-layer 2D snow / underwater bubble system (165 particles)
    this.particles = Array.from({ length: 165 }, (_, i) => {
      const layer = i < 25 ? 2 : i < 95 ? 1 : 0; // 2=foreground bokeh, 1=mid crystal, 0=far fine
      return {
        layer,
        x: Math.random(),
        y: Math.random(),
        r: layer === 2 ? 4.2 + Math.random() * 4.8 : layer === 1 ? 2.0 + Math.random() * 2.4 : 1.0 + Math.random() * 1.4,
        vx: (layer === 2 ? -0.055 : layer === 1 ? -0.035 : -0.02) + (Math.random() - 0.5) * 0.025,
        vy: layer === 2 ? 0.14 + Math.random() * 0.09 : layer === 1 ? 0.085 + Math.random() * 0.06 : 0.045 + Math.random() * 0.04,
        alpha: layer === 2 ? 0.42 + Math.random() * 0.32 : layer === 1 ? 0.6 + Math.random() * 0.35 : 0.35 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 1.6,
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

  /**
   * Soft radial snowflake/glow raster texture for Three.js Points/Sprites
   */
  createSnowflakeTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(225,245,255,0.9)');
    grad.addColorStop(1, 'rgba(200,235,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);

    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 1.8;
    g.translate(32, 32);
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -22);
      g.stroke();
      g.rotate(Math.PI / 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Procedural raster ice surface texture with subtle cracks and frost
   */
  createIceTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#e2f2fc';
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

    // 1. Multi-layer 2D snow or underwater bubbles
    const isUnderwater = sceneMeta.id === 'scene3';
    this._renderParticles(ctx, w, h, delta, isUnderwater, globalTime, sceneMeta.id);

    // 2. Subtle cinematic vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.38, w * 0.5, h * 0.5, w * 0.74);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(3, 10, 22, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 3. Cinematic letterbox bars
    const barH = Math.round(h * 0.055);
    ctx.fillStyle = 'rgba(4, 9, 18, 0.85)';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);

    // 4. Opening Documentary Title (Scene 1: 0.35s – 3.7s) OR Dynamic Scene Chapter Title (Scenes 2-5: 0.4s – 3.8s)
    if (sceneMeta.index === 0 && localTime >= 0.3 && localTime <= 3.9) {
      this._renderOpeningTitle(ctx, w, h, localTime);
    } else if (localTime >= 0.35 && localTime <= 3.95) {
      this._renderKineticChapterTitle(ctx, w, h, barH, sceneMeta, localTime);
    }

    // 5. Animated Species Callout (3.6s – 9.6s) — dynamic reveal, counting temp, staggered fact
    if (sceneMeta.species && localTime >= 3.5 && localTime <= 9.8) {
      this._renderKineticSpeciesCallout(ctx, w, h, barH, sceneMeta, localTime);
    }

    // 6. Scene 5 Closing Credits / Outro (8.8s – 11.7s)
    if (sceneMeta.index === 4 && localTime >= 8.7) {
      this._renderClosingTitle(ctx, w, h, localTime, duration);
    }

    // 7. Kinetic Word-Highlighted Subtitles (1.4s – 11.1s)
    if (sceneMeta.subtitle && localTime >= 1.3 && localTime <= duration - 0.8) {
      this._renderKineticSubtitle(ctx, w, h, barH, sceneMeta.subtitle, localTime, duration);
    }

    // 8. Thin glowing progress bar at bottom edge
    const prog = clamp01(globalTime / totalDuration);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, h - 3, w, 3);
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#7ee8fa');
    grad.addColorStop(1, '#80ffdb');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h - 3, w * prog, 3);

    // 9. Smooth scene crossfade curtain
    if (fadeAlpha > 0.005) {
      ctx.fillStyle = `rgba(4, 10, 20, ${fadeAlpha})`;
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

    // Soft glow backdrop behind title
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.32);
    glow.addColorStop(0, 'rgba(6, 22, 46, 0.58)');
    glow.addColorStop(1, 'rgba(6, 22, 46, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - w * 0.35, cy - 90, w * 0.7, 180);

    // Expanding horizontal frost line
    const lineW = w * 0.34 * easeOutCubic((localTime - 0.5) / 0.7);
    const lineGrad = ctx.createLinearGradient(cx - lineW, cy + 16, cx + lineW, cy + 16);
    lineGrad.addColorStop(0, 'rgba(126,232,250,0)');
    lineGrad.addColorStop(0.5, 'rgba(128,255,219,0.95)');
    lineGrad.addColorStop(1, 'rgba(126,232,250,0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - lineW, cy + 16);
    ctx.lineTo(cx + lineW, cy + 16);
    ctx.stroke();

    // Staggered letter-by-letter kinetic reveal
    const title = 'CUỘC SỐNG BẮC CỰC';
    const fontSize = Math.round(h * 0.068);
    ctx.font = `800 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const tracking = 4 + (1 - enter) * 14;
    const chars = [...title];
    const widths = chars.map((ch) => ctx.measureText(ch).width + tracking);
    const totalW = widths.reduce((a, b) => a + b, 0) - tracking;
    let curX = cx - totalW / 2;

    chars.forEach((ch, idx) => {
      const charT = easeOutBack((localTime - 0.42 - idx * 0.032) / 0.45);
      const charAlpha = clamp01((localTime - 0.42 - idx * 0.032) / 0.28) * exit;
      const offsetY = (1 - charT) * 24;
      ctx.save();
      ctx.globalAlpha = charAlpha;
      ctx.shadowColor = 'rgba(126, 232, 250, 0.75)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ch, curX + widths[idx] / 2 - tracking / 2, cy - 14 + offsetY);
      ctx.restore();
      curX += widths[idx];
    });

    // Subtitle tagline sliding up
    const subEnter = easeOutCubic((localTime - 1.05) / 0.6);
    ctx.save();
    ctx.globalAlpha = subEnter * exit * 0.92;
    ctx.font = `500 ${Math.round(h * 0.025)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = '#b9f3ff';
    ctx.fillText('HÀNH TRÌNH KHÁM PHÁ VÙNG ĐẤT BĂNG GIÁ', cx, cy + 40 + (1 - subEnter) * 14);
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

    // Position dynamically alternates left/right by scene so it never feels stuck in one corner
    const onRight = sceneMeta.index % 2 === 1;
    const baseX = onRight ? w * 0.94 : w * 0.06;
    const baseY = barH + h * 0.14;
    const dir = onRight ? -1 : 1;

    // Animated glowing vertical bar
    const barHeight = 72 * easeOutCubic((localTime - 0.4) / 0.45);
    const barGrad = ctx.createLinearGradient(0, baseY - 36, 0, baseY + 36);
    barGrad.addColorStop(0, '#7ee8fa');
    barGrad.addColorStop(1, '#80ffdb');
    ctx.fillStyle = barGrad;
    ctx.shadowColor = '#7ee8fa';
    ctx.shadowBlur = 14;
    ctx.fillRect(baseX, baseY - barHeight / 2, 4 * dir, barHeight);
    ctx.shadowBlur = 0;

    // Chapter index eyebrow
    ctx.textAlign = onRight ? 'right' : 'left';
    ctx.font = `700 ${Math.round(h * 0.02)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = '#80ffdb';
    const eyebrowX = baseX + dir * (18 + (1 - enter) * 24);
    ctx.fillText(`CHƯƠNG 0${sceneMeta.index + 1}  •  BẮC CỰC`, eyebrowX, baseY - 12);

    // Staggered word-by-word title entrance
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
        ctx.shadowColor = 'rgba(0, 12, 28, 0.85)';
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
        ctx.shadowColor = 'rgba(0, 12, 28, 0.85)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(word, curX, baseY + 26 + (1 - wT) * 20);
        ctx.restore();
        curX += ctx.measureText(word + ' ').width;
      });
    }

    ctx.restore();
  }

  _renderKineticSpeciesCallout(ctx, w, h, barH, sceneMeta, localTime) {
    const tIn = localTime - 3.55;
    const enter = easeOutCubic(tIn / 0.65);
    const exit = 1 - easeOutCubic((localTime - 9.05) / 0.65);
    const alpha = clamp01(Math.min(enter, exit));
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Alternate side from chapter title
    const onLeft = sceneMeta.index % 2 === 1;
    const cardW = 318;
    const cardH = 104;
    const targetX = onLeft ? w * 0.045 : w - w * 0.045 - cardW;
    const slideOffset = (1 - enter) * (onLeft ? -40 : 40);
    const cardX = targetX + slideOffset;
    const cardY = barH + h * 0.055;

    // Animated glowing reticle dot + connector line
    const pulse = 0.5 + 0.5 * Math.sin(localTime * 6);
    const dotX = onLeft ? cardX + cardW + 16 : cardX - 16;
    const dotY = cardY + 24;
    ctx.strokeStyle = `rgba(128, 255, 219, ${0.4 + pulse * 0.5})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 6 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#80ffdb';
    ctx.beginPath();
    ctx.arc(dotX, dotY, 3, 0, Math.PI * 2);
    ctx.fill();

    // Frosted glass panel with animated clip reveal
    ctx.save();
    ctx.beginPath();
    ctx.rect(cardX - 2, cardY - 2, (cardW + 4) * enter, cardH + 4);
    ctx.clip();

    ctx.fillStyle = 'rgba(7, 20, 38, 0.72)';
    ctx.strokeStyle = 'rgba(128, 255, 219, 0.5)';
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    // Animated counting temperature badge
    const targetTemp = parseFloat(sceneMeta.species.temp) || -25;
    const tempProg = easeOutCubic((tIn - 0.15) / 1.1);
    const curTemp = (targetTemp * tempProg).toFixed(String(sceneMeta.species.temp).includes('.') ? 1 : 0);

    ctx.fillStyle = 'rgba(126, 232, 250, 0.18)';
    this._roundRect(ctx, cardX + cardW - 82, cardY + 12, 70, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#80ffdb';
    ctx.font = `800 ${Math.round(h * 0.02)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`${curTemp}°C`, cardX + cardW - 47, cardY + 30);

    // Species name & latin
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(h * 0.024)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(sceneMeta.species.name, cardX + 16, cardY + 30);

    ctx.fillStyle = '#9cd4f2';
    ctx.font = `italic ${Math.round(h * 0.0175)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(sceneMeta.species.latin, cardX + 16, cardY + 50);

    // Staggered fact text reveal (typewriter-like word progress)
    const factWords = sceneMeta.species.fact.split(' ');
    const visibleCount = Math.floor(clamp01((tIn - 0.45) / 1.6) * factWords.length);
    const shownFact = factWords.slice(0, Math.max(1, visibleCount)).join(' ');
    ctx.fillStyle = '#e4f5ff';
    ctx.font = `400 ${Math.round(h * 0.018)}px "Segoe UI", system-ui, sans-serif`;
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
    // Soft bottom gradient scrim instead of clunky box
    const scrim = ctx.createLinearGradient(0, subY - 48, 0, h - barH);
    scrim.addColorStop(0, 'rgba(3, 10, 22, 0)');
    scrim.addColorStop(1, 'rgba(3, 10, 22, 0.62)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, subY - 48, w, 48 + h * 0.045);

    const fontSize = Math.round(h * 0.029);
    ctx.font = `600 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.textBaseline = 'alphabetic';

    const words = subtitle.split(' ');
    const spaceW = ctx.measureText(' ').width;
    const wordWidths = words.map((wd) => ctx.measureText(wd).width);
    const totalW = wordWidths.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);
    let curX = (w - totalW) / 2;

    // Active-word highlight wave across the subtitle duration
    const speakProg = clamp01((localTime - 1.55) / (duration - 3.6));
    const activeIdx = speakProg * words.length;

    words.forEach((word, idx) => {
      const wAppear = easeOutCubic((localTime - 1.35 - idx * 0.045) / 0.35);
      const isHighlighted = idx <= activeIdx;
      const isCurrent = Math.abs(idx - activeIdx) < 1.1;

      ctx.save();
      ctx.globalAlpha = alpha * wAppear;
      ctx.shadowColor = isCurrent ? 'rgba(126, 232, 250, 0.85)' : 'rgba(0, 8, 20, 0.9)';
      ctx.shadowBlur = isCurrent ? 14 : 8;
      ctx.fillStyle = isCurrent ? '#80ffdb' : isHighlighted ? '#ffffff' : 'rgba(210, 232, 248, 0.78)';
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
    ctx.shadowColor = 'rgba(128, 255, 219, 0.8)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(h * 0.056)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText('BẮC CỰC — VẺ ĐẸP VĨNH CỬU', cx, cy + (1 - enter) * 18);

    ctx.shadowBlur = 8;
    ctx.fillStyle = '#9fffe0';
    ctx.font = `500 ${Math.round(h * 0.023)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText('Three.js • 2D Raster • Procedural Audio', cx, cy + 38 + (1 - enter) * 12);
    ctx.restore();
  }

  _renderParticles(ctx, w, h, delta, isUnderwater, time, sceneId) {
    const dt = Math.min(delta, 0.05);
    // Stronger wind drift in tundra (scene2)
    const windMult = sceneId === 'scene2' ? 2.1 : sceneId === 'scene1' ? 1.25 : 1.0;

    ctx.save();
    for (const p of this.particles) {
      if (isUnderwater) {
        p.y -= p.vy * dt * 0.65;
        p.x += Math.sin(time * 2.2 + p.phase) * 0.012 * dt;
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        const px = p.x * w;
        const py = p.y * h;
        ctx.strokeStyle = `rgba(180, 242, 255, ${p.alpha * 0.72})`;
        ctx.lineWidth = p.layer === 2 ? 1.6 : 1.0;
        ctx.beginPath();
        ctx.arc(px, py, p.r * 1.15, 0, Math.PI * 2);
        ctx.stroke();
        // Specular highlight dot on bubble
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * 0.6})`;
        ctx.beginPath();
        ctx.arc(px - p.r * 0.35, py - p.r * 0.35, Math.max(0.8, p.r * 0.25), 0, Math.PI * 2);
        ctx.fill();
      } else {
        p.y += p.vy * dt;
        p.x += (p.vx * windMult + Math.sin(time * 1.4 + p.phase) * 0.022) * dt;
        p.rot += p.rotSpeed * dt;
        if (p.y > 1.06) {
          p.y = -0.05;
          p.x = Math.random();
        }
        if (p.x < -0.06) p.x = 1.06;
        if (p.x > 1.06) p.x = -0.06;

        const px = p.x * w;
        const py = p.y * h;

        if (p.layer === 2) {
          // Foreground soft bokeh snowflake
          const grad = ctx.createRadialGradient(px, py, 0.5, px, py, p.r * 1.8);
          grad.addColorStop(0, `rgba(255, 255, 255, ${p.alpha})`);
          grad.addColorStop(0.5, `rgba(225, 245, 255, ${p.alpha * 0.55})`);
          grad.addColorStop(1, 'rgba(210, 240, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, p.r * 1.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.layer === 1) {
          // Midground crisp crystal flake
          ctx.fillStyle = `rgba(245, 252, 255, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Far fine snow dust
          ctx.fillStyle = `rgba(230, 244, 255, ${p.alpha * 0.75})`;
          ctx.fillRect(px, py, p.r * 1.3, p.r * 1.3);
        }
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
