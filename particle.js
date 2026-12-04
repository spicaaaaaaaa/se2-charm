/* ============================================================
   ParticleText —— 原生 Canvas 版（移植自 React Bits）
   用于序章 CHARM 标题：文字采样为粒子，scan 入场，
   motion 高亮、指针排斥、click 重播、glow 光晕。
   颜色已适配本站清冷冰川设计系统。
   ============================================================ */
(function () {
  'use strict';

  const host = document.getElementById('charmParticles');
  if (!host) return;
  const canvas = host.querySelector('.particle-text__canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const layer = document.createElement('canvas');
  const layerCtx = layer.getContext('2d');
  const probe = document.createElement('canvas');
  probe.width = 1; probe.height = 1;
  const probeCtx = probe.getContext('2d', { willReadFrequently: true });
  if (!ctx || !layerCtx || !probeCtx) return;

  /* 配置：按提示词示例，颜色映射到本站 tokens */
  const settings = {
    text: 'CHARM',
    particleSize: 2,
    density: 4,
    color: '#26323a',            // ← --ink
    highlightColor: '#46ddef',   // 青色高亮，呼应冰川主题
    highlightMode: 'motion',
    shape: 'circle',
    intro: 'scan',
    scatter: 180,
    gatherDuration: 2500,
    stagger: 420,
    clickBurst: true,
    burstStrength: 1,
    pointerRepel: 36,
    repelRadius: 65,
    idleDrift: 0,
    trigger: 'click',
    fontSize: 'clamp(4rem, 15vw, 11rem)',
    fontWeight: 500,
    fontFamily: 'inherit',
    glow: true
  };

  /* 常量 */
  const INHERIT = /^(currentcolor|inherit)$/i;
  const TONES = 12, FADES = 8, HEAT_RANGE = 36, HEAT_DEADZONE = 3;
  const TAU = Math.PI * 2, REST_ANGLE = -Math.PI / 4;
  const BURST_SPRING = 18, BURST_DAMPING = 7.5;
  const SCAN_FADE = [0, 0.12, 0.42, 0.78, 1, 0.78, 0.42, 0.12, 0];
  const FADE_FLOOR = { gather: 0, rain: 0.55, spiral: 0.45, scan: 0.35 };

  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const easeInFall = t => Math.pow(t, 1.7);
  const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const fadeAlpha = level => 0.35 + (0.65 * level) / (FADES - 1);
  const wrapHalfTurn = a => (((a % Math.PI) + Math.PI * 1.5) % Math.PI) - Math.PI / 2;

  /* 状态 */
  let particles = [], raf = 0, sampleFrame = 0, buildId = 0;
  let introPending = true, sampledKey = '', sampledText = '';
  let gathering = false, gatherStart = 0, introMode = 'gather', bursting = false;
  let width = 0, height = 0, dpr = 1, last = 0, visible = true, alive = true;
  let colorKey = '', palette = [], glowColor = '#000', accent = { r: 0, g: 0, b: 0 };
  const bounds = { left: 0, right: 0, top: 0, bottom: 0 };
  const swirl = { x: 0, y: 0, aspect: 1 };
  const scan = { from: 0, to: 0, top: 0, bottom: 0, duration: 1 };
  const buckets = Array.from({ length: TONES * FADES }, () => []);
  const pointer = { active: false, x: 0, y: 0, smoothX: 0, smoothY: 0 };

  const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reducedMotion = !!(motionQuery && motionQuery.matches);

  const family = s => (!s.fontFamily || s.fontFamily === 'inherit')
    ? (window.getComputedStyle(host).fontFamily || 'sans-serif')
    : s.fontFamily;
  const layoutKey = s => [s.text, s.fontSize, s.fontWeight, family(s), s.density].join('|');
  const sizeKey = () => {
    const r = host.getBoundingClientRect();
    return `${Math.floor(r.width)}x${Math.floor(r.height)}@${Math.min(window.devicePixelRatio || 1, 2)}`;
  };
  let requestedSize = '';

  const resolveFontSize = (value, container, fontWeight, fontFamily) => {
    if (typeof value === 'number') return value;
    const p = document.createElement('span');
    p.textContent = 'M';
    p.style.position = 'absolute';
    p.style.visibility = 'hidden';
    p.style.pointerEvents = 'none';
    p.style.fontSize = value;
    p.style.fontWeight = String(fontWeight);
    p.style.fontFamily = fontFamily;
    container.appendChild(p);
    const size = parseFloat(window.getComputedStyle(p).fontSize) || 96;
    p.remove();
    return size;
  };

  const waitForFonts = async font => {
    if (!('fonts' in document)) return;
    try { await document.fonts.load(font); } catch (_) {}
    await document.fonts.ready;
  };

  const toRgb = value => {
    probeCtx.clearRect(0, 0, 1, 1);
    probeCtx.fillStyle = '#000000';
    probeCtx.fillStyle = value;
    probeCtx.fillRect(0, 0, 1, 1);
    const d = probeCtx.getImageData(0, 0, 1, 1).data;
    return { r: d[0], g: d[1], b: d[2] };
  };

  const ensureColors = () => {
    const s = settings;
    const current = window.getComputedStyle(host).color || '#000000';
    const pick = v => (!v || INHERIT.test(String(v).trim()) ? current : v);
    const base = pick(s.color), hi = pick(s.highlightColor);
    const key = `${base}|${hi}`;
    if (key === colorKey) return;
    colorKey = key;
    const from = toRgb(base);
    accent = toRgb(hi);
    glowColor = `rgb(${accent.r}, ${accent.g}, ${accent.b})`;
    palette = Array.from({ length: TONES }, (_, i) => {
      const t = i / (TONES - 1);
      return `rgb(${Math.round(from.r + (accent.r - from.r) * t)}, ${Math.round(from.g + (accent.g - from.g) * t)}, ${Math.round(from.b + (accent.b - from.b) * t)})`;
    });
  };

  const travelTime = particle => {
    if (reducedMotion) return 1;
    if (introMode === 'scan') return settings.gatherDuration * 0.4;
    if (introMode === 'rain') return settings.gatherDuration * (0.45 + particle.depth * 0.3);
    return settings.gatherDuration;
  };

  const startIntro = initial => {
    const s = settings;
    if (!particles.length) return;
    introMode = s.intro;
    const spread = reducedMotion ? 0 : s.scatter;
    const tall = Math.max(1, bounds.bottom - bounds.top);
    swirl.x = (bounds.left + bounds.right) / 2;
    swirl.y = (bounds.top + bounds.bottom) / 2;
    swirl.aspect = clamp(width / Math.max(1, height), 1, 2.5);
    scan.from = bounds.left - 24;
    scan.to = bounds.right + 24;
    scan.top = bounds.top - tall * 0.3;
    scan.bottom = bounds.bottom + tall * 0.3;
    scan.duration = Math.max(200, s.gatherDuration * 0.8);
    let reach = 1;

    if (introMode === 'spiral') {
      for (const p of particles) {
        const dx = p.targetX - swirl.x, dy = (p.targetY - swirl.y) * swirl.aspect;
        p.radius = Math.hypot(dx, dy);
        p.heading = Math.atan2(dy, dx);
        reach = Math.max(reach, p.radius);
      }
    }

    for (const p of particles) {
      let delay = p.seed * s.stagger, startX, startY;
      if (introMode === 'rain') {
        startX = p.targetX + (p.depth - 0.9) * 16;
        startY = -12 - p.depth * 30 - p.seed * height * 0.22;
        delay = p.seed * s.stagger * 1.3;
      } else if (introMode === 'spiral') {
        p.startRadius = p.radius * (1.04 + p.depth * 0.22) + spread * 0.3 * p.seed;
        p.swirl = (1.5 + 2.6 * (1 - p.radius / reach)) * (0.85 + p.seed * 0.3);
        const a = p.heading + p.swirl;
        startX = swirl.x + Math.cos(a) * p.startRadius;
        startY = swirl.y + (Math.sin(a) * p.startRadius) / swirl.aspect;
        delay = p.seed * s.stagger;
      } else if (introMode === 'scan') {
        const along = (p.targetX - scan.from) / Math.max(1, scan.to - scan.from);
        startX = p.targetX + 3 + p.seed * 8;
        startY = scan.top + ((p.seed * 7.31 + p.depth * 3.7) % 1) * (scan.bottom - scan.top);
        delay = along * scan.duration + p.seed * s.stagger * 0.15;
      } else {
        const a = p.seed * TAU, dist = spread * (0.35 + p.depth * 0.75);
        startX = p.targetX + Math.cos(a) * dist + (p.seed - 0.5) * spread * 0.45;
        startY = p.targetY + Math.sin(a) * dist + (p.depth - 0.9) * spread * 0.45;
      }
      p.startX = startX; p.startY = startY;
      p.delay = reducedMotion ? 0 : delay;
      if (initial) { p.x = startX; p.y = startY; }
    }
    gatherStart = performance.now();
    gathering = true;
    wake();
  };

  const burst = (x, y) => {
    const s = settings;
    if (!particles.length) return;
    const strength = Math.max(0, Number(s.burstStrength) || 0);
    if (!strength) return;
    const radius = 90 + 70 * Math.sqrt(strength) + s.repelRadius * 0.25;
    for (const p of particles) {
      const dx = p.x - x, dy = p.y - y, dist = Math.hypot(dx, dy);
      if (dist > radius) continue;
      const falloff = 1 - dist / radius;
      const power = 950 * strength * (0.2 + 0.8 * falloff * falloff) * (0.65 + p.depth * 0.45);
      const a = Math.atan2(dy, dx) + (p.seed - 0.5) * 0.9;
      p.vx += Math.cos(a) * power; p.vy += Math.sin(a) * power;
    }
    bursting = true;
    wake();
  };

  const drawGroup = (target, group, base, shape) => {
    target.beginPath();
    if (shape === 'line') {
      for (const p of group) {
        const dx = Math.cos(p.angle) * p.length * 0.5, dy = Math.sin(p.angle) * p.length * 0.5;
        target.moveTo(p.x - dx, p.y - dy);
        target.lineTo(p.x + dx, p.y + dy);
      }
      target.stroke();
      return;
    }
    const square = shape === 'square';
    for (const p of group) {
      const size = square ? base : Math.max(0.6, base * (0.75 + p.weight * 0.45));
      if (square || size <= 2.1) {
        target.rect(p.x - size / 2, p.y - size / 2, size, size);
      } else {
        target.moveTo(p.x + size / 2, p.y);
        target.arc(p.x, p.y, size / 2, 0, TAU);
      }
    }
    target.fill();
  };

  const drawScan = (now, s) => {
    const progress = (now - gatherStart) / scan.duration;
    if (introMode !== 'scan' || progress < 0 || progress > 1.3 || reducedMotion) return false;
    const x = scan.from + (scan.to - scan.from) * clamp(progress, 0, 1);
    const alpha = clamp(progress / 0.08, 0, 1) * clamp((1.3 - progress) / 0.3, 0, 1);
    const g = ctx.createLinearGradient(0, scan.top, 0, scan.bottom);
    SCAN_FADE.forEach((level, i) => g.addColorStop(i / (SCAN_FADE.length - 1), `rgba(${accent.r}, ${accent.g}, ${accent.b}, ${level})`));
    ctx.globalAlpha = alpha * 0.85;
    ctx.fillStyle = g;
    if (s.glow) { ctx.shadowColor = glowColor; ctx.shadowBlur = 8 * dpr; }
    ctx.fillRect(x - 0.75, scan.top, 1.5, scan.bottom - scan.top);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    ctx.globalAlpha = 1;
    return true;
  };

  const step = now => {
    const s = settings;
    const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 1 / 60;
    last = now;
    ensureColors();

    const frames = Math.max(dt * 60, 0.001);
    const follow = reducedMotion ? 1 : 1 - Math.pow(0.78, frames);
    const chase = 1 - Math.pow(0.82, frames);
    const turn = 1 - Math.pow(0.72, frames);
    pointer.smoothX += (pointer.x - pointer.smoothX) * chase;
    pointer.smoothY += (pointer.y - pointer.smoothY) * chase;

    const repel = pointer.active && !reducedMotion && s.pointerRepel > 0 && s.repelRadius > 0;
    const drift = !reducedMotion && s.idleDrift > 0;
    const motionHeat = s.highlightMode !== 'gradient';
    const lines = s.shape === 'line';
    const floor = gathering ? (FADE_FLOOR[introMode] ?? 0) : 0;
    const time = now * 0.001;
    const sizeBase = Math.max(0.1, Number(s.particleSize) || 0);
    const restLength = Math.max(2, sizeBase * 0.8 + Math.max(2, Math.floor(Number(s.density) || 0)) * 0.7);
    let complete = true, moving = false, settling = false;

    for (const b of buckets) b.length = 0;

    for (const p of particles) {
      let baseX = p.targetX, baseY = p.targetY, progress = 1, hidden = false;

      if (gathering) {
        const local = (now - gatherStart - p.delay) / Math.max(1, travelTime(p));
        progress = clamp(local, 0, 1);
        if (introMode === 'scan' && local < 0) hidden = true;
        if (introMode === 'spiral') {
          const eased = easeInOutCubic(progress);
          const radius = p.startRadius + (p.radius - p.startRadius) * eased;
          const angle = p.heading + p.swirl * (1 - eased);
          baseX = swirl.x + Math.cos(angle) * radius;
          baseY = swirl.y + (Math.sin(angle) * radius) / swirl.aspect;
        } else {
          const eased = introMode === 'rain' ? easeInFall(progress) : easeOutCubic(progress);
          baseX = p.startX + (p.targetX - p.startX) * eased;
          baseY = p.startY + (p.targetY - p.startY) * eased;
        }
        if (progress < 1) complete = false;
      } else if (drift) {
        baseX += Math.sin(time * 0.9 + p.seed * 10) * s.idleDrift * p.depth;
        baseY += Math.cos(time * 0.75 + p.depth * 10) * s.idleDrift * p.depth;
      }

      if (bursting) {
        p.vx += (-BURST_SPRING * p.ox - BURST_DAMPING * p.vx) * dt;
        p.vy += (-BURST_SPRING * p.oy - BURST_DAMPING * p.vy) * dt;
        p.ox += p.vx * dt; p.oy += p.vy * dt;
        if (Math.abs(p.ox) + Math.abs(p.oy) > 0.05 || Math.abs(p.vx) + Math.abs(p.vy) > 1) settling = true;
        else { p.ox = 0; p.oy = 0; p.vx = 0; p.vy = 0; }
        baseX += p.ox; baseY += p.oy;
      }

      if (repel) {
        const dx = baseX - pointer.smoothX, dy = baseY - pointer.smoothY, dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < s.repelRadius) {
          const force = Math.pow(1 - dist / s.repelRadius, 2) * s.pointerRepel;
          baseX += (dx / dist) * force; baseY += (dy / dist) * force;
        }
      }

      const moveX = (baseX - p.x) * follow, moveY = (baseY - p.y) * follow;
      p.x += moveX; p.y += moveY;
      if (Math.abs(moveX) + Math.abs(moveY) > 0.02) moving = true;

      if (lines) {
        const speed = Math.hypot(moveX, moveY) / frames;
        const aim = speed > 0.3 ? Math.atan2(moveY, moveX) : REST_ANGLE;
        const offset = wrapHalfTurn(aim - p.angle);
        p.angle += offset * turn;
        if (Math.abs(offset) > 0.01) moving = true;
        p.length = restLength + Math.min(restLength * 4, speed * 1.6);
      }

      if (hidden) continue;

      const heat = motionHeat
        ? clamp((Math.hypot(p.x - p.targetX, p.y - p.targetY) - HEAT_DEADZONE) / HEAT_RANGE, 0, 1)
        : p.tone;
      const tone = Math.round(heat * (TONES - 1));
      const fade = Math.round((floor + (1 - floor) * progress) * (FADES - 1));
      buckets[fade * TONES + tone].push(p);
    }

    if (gathering && complete) gathering = false;
    if (bursting && !settling) bursting = false;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const strokeWidth = Math.max(1, sizeBase * 0.65);
    if (lines) { ctx.lineWidth = strokeWidth; ctx.lineCap = 'round'; }

    if (s.glow) {
      layerCtx.setTransform(1, 0, 0, 1, 0, 0);
      layerCtx.clearRect(0, 0, layer.width, layer.height);
      layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layerCtx.fillStyle = glowColor; layerCtx.strokeStyle = glowColor;
      layerCtx.lineWidth = strokeWidth; layerCtx.lineCap = 'round';
      let lit = false;
      for (let fade = 0; fade < FADES; fade++) {
        for (let tone = 1; tone < TONES; tone++) {
          const g = buckets[fade * TONES + tone];
          if (!g.length) continue;
          layerCtx.globalAlpha = (tone / (TONES - 1)) * fadeAlpha(fade);
          drawGroup(layerCtx, g, sizeBase, s.shape);
          lit = true;
        }
      }
      layerCtx.globalAlpha = 1;
      if (lit) {
        ctx.shadowColor = glowColor; ctx.shadowBlur = (3 + sizeBase * 1.5) * dpr;
        ctx.drawImage(layer, 0, 0, width, height);
        ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
      }
    }

    for (let fade = 0; fade < FADES; fade++) {
      ctx.globalAlpha = fadeAlpha(fade);
      for (let tone = 0; tone < TONES; tone++) {
        const g = buckets[fade * TONES + tone];
        if (!g.length) continue;
        if (lines) ctx.strokeStyle = palette[tone]; else ctx.fillStyle = palette[tone];
        drawGroup(ctx, g, sizeBase, s.shape);
      }
    }
    ctx.globalAlpha = 1;

    const scanning = drawScan(now, s);
    return gathering || moving || repel || drift || bursting || scanning;
  };

  const frame = now => {
    raf = 0;
    if (!alive) return;
    const key = layoutKey(settings);
    if (key !== sampledKey) { queueSample(settings.text !== sampledText); sampledKey = key; sampledText = settings.text; }
    const busy = step(now);
    if (busy && visible && alive) raf = requestAnimationFrame(frame);
  };

  function wake() {
    if (raf || !visible || !alive) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  const sampleText = async () => {
    const s = settings;
    const currentBuild = ++buildId;
    const rect = host.getBoundingClientRect();
    const nextWidth = Math.floor(rect.width), nextHeight = Math.floor(rect.height);
    requestedSize = sizeKey();
    sampledKey = layoutKey(s);
    sampledText = s.text;
    if (nextWidth <= 0 || nextHeight <= 0) return;

    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    const resolvedFamily = family(s);
    let resolvedSize = resolveFontSize(s.fontSize, host, s.fontWeight, resolvedFamily);
    let font = `${s.fontWeight} ${resolvedSize}px ${resolvedFamily}`;

    await waitForFonts(font);
    if (currentBuild !== buildId || !alive) return;

    const offscreen = document.createElement('canvas');
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return;

    const content = String(s.text || ' ');
    const maxTextWidth = nextWidth * 0.98;
    offCtx.font = font;
    let metrics = offCtx.measureText(content);
    const measuredWidth = Math.max(1, metrics.width);
    if (measuredWidth > maxTextWidth) {
      resolvedSize = Math.max(18, resolvedSize * (maxTextWidth / measuredWidth));
      font = `${s.fontWeight} ${resolvedSize}px ${resolvedFamily}`;
      await waitForFonts(font);
      if (currentBuild !== buildId || !alive) return;
      offCtx.font = font;
      metrics = offCtx.measureText(content);
    }

    const left = Math.ceil(metrics.actualBoundingBoxLeft || 0);
    const right = Math.ceil(metrics.actualBoundingBoxRight || metrics.width);
    const ascent = Math.ceil(metrics.actualBoundingBoxAscent || resolvedSize * 0.78);
    const descent = Math.ceil(metrics.actualBoundingBoxDescent || resolvedSize * 0.22);
    const padding = Math.max(12, Math.ceil(resolvedSize * 0.08));
    const textWidth = Math.max(1, left + right);
    const textHeight = Math.max(1, ascent + descent);

    offscreen.width = textWidth + padding * 2;
    offscreen.height = textHeight + padding * 2;
    offCtx.clearRect(0, 0, offscreen.width, offscreen.height);
    offCtx.font = font;
    offCtx.textAlign = 'left';
    offCtx.textBaseline = 'alphabetic';
    offCtx.fillStyle = '#ffffff';
    offCtx.fillText(content, padding - left, padding + ascent);

    const imageData = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
    const sampleStep = Math.max(2, Math.floor(s.density));
    // 先按离屏像素收集原始墨迹点，再以真实墨迹左边缘为基准整体左对齐，
    // 这样不同字形（左侧 bearing 不同）都能稳定贴合容器左缘。
    const raw = [];
    let inkMinX = Infinity;
    for (let y = 0; y < offscreen.height; y += sampleStep) {
      for (let x = 0; x < offscreen.width; x += sampleStep) {
        const alpha = imageData.data[(y * offscreen.width + x) * 4 + 3];
        if (alpha > 40) {
          raw.push({ x, y, alpha: alpha / 255 });
          if (x < inkMinX) inkMinX = x;
        }
      }
    }
    const leftInset = 2;
    const alignX = (Number.isFinite(inkMinX) ? inkMinX : 0);
    const targets = raw.map((t) => ({
      x: t.x - alignX + leftInset,
      y: nextHeight / 2 - offscreen.height / 2 + t.y,
      alpha: t.alpha
    }));

    const maxParticles = Math.max(900, Math.min(5200, Math.floor((nextWidth * nextHeight) / 90)));
    const stride = Math.max(1, Math.ceil(targets.length / maxParticles));
    const selected = targets.filter((_, i) => i % stride === 0);
    const intro = introPending && !reducedMotion;
    introPending = false;

    width = nextWidth; height = nextHeight; dpr = nextDpr;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    layer.width = canvas.width; layer.height = canvas.height;

    bounds.left = Infinity; bounds.right = -Infinity; bounds.top = Infinity; bounds.bottom = -Infinity;
    for (const t of selected) {
      bounds.left = Math.min(bounds.left, t.x); bounds.right = Math.max(bounds.right, t.x);
      bounds.top = Math.min(bounds.top, t.y); bounds.bottom = Math.max(bounds.bottom, t.y);
    }
    if (!selected.length) {
      bounds.left = bounds.right = width / 2;
      bounds.top = bounds.bottom = height / 2;
    }

    particles = selected.map((t, i) => {
      const seed = ((i * 9301 + 49297) % 233280) / 233280;
      const depth = 0.45 + (((i * 233 + 97) % 1000) / 1000) * 0.9;
      return {
        x: t.x, y: t.y, startX: t.x, startY: t.y, targetX: t.x, targetY: t.y,
        weight: t.alpha, tone: clamp(t.x / Math.max(1, width) + (seed - 0.5) * 0.35, 0, 1),
        seed, depth, delay: 0, ox: 0, oy: 0, vx: 0, vy: 0,
        angle: REST_ANGLE, length: 0, radius: 0, heading: 0, startRadius: 0, swirl: 0
      };
    });
    bursting = false;

    if (!pointer.active) {
      pointer.x = width / 2; pointer.y = height / 2;
      pointer.smoothX = pointer.x; pointer.smoothY = pointer.y;
    }

    if (intro) startIntro(true);
    else gathering = false;

    step(performance.now());
    wake();
  };

  function queueSample(intro) {
    if (intro) introPending = true;
    if (sampleFrame) cancelAnimationFrame(sampleFrame);
    sampleFrame = requestAnimationFrame(() => { sampleFrame = 0; sampleText(); });
  }

  const locate = e => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
  };
  const handlePointerMove = e => {
    locate(e);
    if (!pointer.active) { pointer.smoothX = pointer.x; pointer.smoothY = pointer.y; }
    pointer.active = true;
    wake();
  };
  const handlePointerLeave = () => { pointer.active = false; wake(); };
  const handlePointerEnter = e => {
    handlePointerMove(e);
    if (settings.trigger === 'hover') startIntro(false);
  };
  const handlePointerDown = e => {
    if (settings.trigger === 'click' || !settings.clickBurst || reducedMotion) return;
    const r = canvas.getBoundingClientRect();
    burst(e.clientX - r.left, e.clientY - r.top);
  };
  const handleClick = () => { if (settings.trigger === 'click') startIntro(false); };
  const handleReduceMotionChange = e => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      gathering = false; bursting = false;
      particles.forEach(p => {
        p.x = p.targetX; p.y = p.targetY;
        p.ox = 0; p.oy = 0; p.vx = 0; p.vy = 0;
      });
    }
    wake();
  };

  if (motionQuery && motionQuery.addEventListener) motionQuery.addEventListener('change', handleReduceMotionChange);
  canvas.addEventListener('pointerenter', handlePointerEnter);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerleave', handlePointerLeave);
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('click', handleClick);

  const resizeObserver = new ResizeObserver(() => { if (sizeKey() !== requestedSize) queueSample(false); });
  resizeObserver.observe(host);

  const intersectionObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); });
  intersectionObserver.observe(host);

  const themeObserver = new MutationObserver(wake);
  for (const node of [document.documentElement, document.body]) {
    if (node) themeObserver.observe(node, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
  }
  const schemeQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  if (schemeQuery && schemeQuery.addEventListener) schemeQuery.addEventListener('change', wake);

  sampleText();
})();
