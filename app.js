/* ============================================================
   FreeBuds SE2 · Charm Collection
   滚动叙事（9 场景） + 液态玻璃 + 功能页交互
   ============================================================ */
(function () {
  'use strict';

  /* ==========================================================
     0. LIQUID GLASS —— 在首次绘制前生成折射贴图并注入 SVG filter
        移植自 transitions.dev「Liquid Glass Sheet」(React TSX)
        makeGlassMap + GlassFilter 的折射 / 色散 / 液态扰动逻辑
        ========================================================== */
  function makeGlassMap(W, H, R, depth) {
    const cap = W * H < 150000 ? 280 : 128;
    const k = Math.min(1, cap / Math.max(W, H));
    const w = Math.max(8, Math.round(W * k));
    const h = Math.max(8, Math.round(H * k));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    const img = ctx.createImageData(w, h);
    const hw = w / 2, hh = h / 2;
    const r = Math.min(R * k, hw - 1, hh - 1);
    const bezel = Math.max(3, (4 + (depth / 100) * Math.min(w, h) * 0.42) * k);
    const sdf = (x, y) => {
      const dx = Math.abs(x) - hw + r, dy = Math.abs(y) - hh + r;
      return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - r;
    };
    const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const px = x + 0.5 - hw, py = y + 0.5 - hh;
        const d = sdf(px, py);
        const i = (y * w + x) * 4;
        let rr = 128, gg = 128;
        if (d <= 0.5) {
          const rim = 1 - Math.min(1, Math.max(0, -d) / bezel);
          const f = smooth(Math.pow(rim, 0.72));
          const ddx = sdf(px + 1, py) - sdf(px - 1, py);
          const ddy = sdf(px, py + 1) - sdf(px, py - 1);
          const len = Math.hypot(ddx, ddy) || 1;
          const face = 0.18 * (1 - f);
          const mx = (ddx / len) * f + (px / hw) * face;
          const my = (ddy / len) * f + (py / hh) * face;
          const inv = Math.hypot(mx, my) > 0 ? 1 : 0;
          rr = Math.max(0, Math.min(255, Math.round(128 + mx * 127 * inv)));
          gg = Math.max(0, Math.min(255, Math.round(128 + my * 127 * inv)));
        }
        img.data[i] = rr; img.data[i + 1] = gg; img.data[i + 2] = 128; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL('image/png');
  }

  function buildGlassFilter(cfg) {
    const { id, w, h, r, depth, refraction, dispersion, liquidity } = cfg;
    const map = makeGlassMap(w, h, r, depth);
    const scale = (refraction / 100) * 0.36;
    const split = scale * (dispersion / 100) * 0.4;
    const liq = (liquidity / 100) * 0.06;
    const m = liq > 0.002 ? 'mapW' : 'map';
    let inner = '';
    if (map) {
      inner += `<feImage href="${map}" xlink:href="${map}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map"/>`;
      if (liq > 0.002) {
        inner += `<feTurbulence type="fractalNoise" baseFrequency="0.012 0.016" numOctaves="1" seed="7" result="noise"/>`;
        inner += `<feDisplacementMap in="map" in2="noise" scale="${liq}" xChannelSelector="R" yChannelSelector="G" result="mapW"/>`;
      }
      if (dispersion > 2) {
        inner += `<feDisplacementMap in="SourceGraphic" in2="${m}" scale="${Math.max(0, scale - split)}" xChannelSelector="R" yChannelSelector="G" result="dR"/>`;
        inner += `<feColorMatrix in="dR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="cR"/>`;
        inner += `<feDisplacementMap in="SourceGraphic" in2="${m}" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="dG"/>`;
        inner += `<feColorMatrix in="dG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="cG"/>`;
        inner += `<feDisplacementMap in="SourceGraphic" in2="${m}" scale="${scale + split * 1.15}" xChannelSelector="R" yChannelSelector="G" result="dB"/>`;
        inner += `<feColorMatrix in="dB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cB"/>`;
        inner += `<feComposite in="cR" in2="cG" operator="arithmetic" k2="1" k3="1" result="rg"/>`;
        inner += `<feComposite in="rg" in2="cB" operator="arithmetic" k2="1" k3="1"/>`;
      } else {
        inner += `<feDisplacementMap in="SourceGraphic" in2="${m}" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>`;
      }
    }
    return `<svg class="lg-defs" aria-hidden="true" focusable="false" width="0" height="0"><filter id="${id}" x="-0.08" y="-0.08" width="1.16" height="1.16" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">${inner}</filter></svg>`;
  }

  (function initLiquidGlass() {
    const host = document.createElement('div');
    host.innerHTML =
      buildGlassFilter({ id: 'lg-refract', w: 304, h: 244, r: 28, depth: 30, refraction: 78, dispersion: 42, liquidity: 6 }) +
      buildGlassFilter({ id: 'lg-refract-btn', w: 132, h: 44, r: 22, depth: 26, refraction: 60, dispersion: 30, liquidity: 4 });
    document.body.insertBefore(host, document.body.firstChild);
  })();

  /* ==========================================================
     1. 滚动叙事
        ========================================================== */
  const scrolly   = document.getElementById('scrolly');
  const stage     = document.getElementById('stage');
  const scenes    = Array.from(document.querySelectorAll('.scene'));
  const dots      = Array.from(document.querySelectorAll('[data-dot]'));
  const navs      = Array.from(document.querySelectorAll('[data-nav]'));
  const railFill  = document.getElementById('railFill');
  const railNum   = document.getElementById('railNum');
  const ambients  = Array.from(document.querySelectorAll('.orb'));
  const COUNT     = scenes.length; // 9 场景

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let currentIndex = -1;
  let ticking = false;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const smooth = (t) => t * t * (3 - 2 * t);

  function setTrackHeight() {
    scrolly.style.height = (COUNT * 100) + 'vh';
  }

  function update() {
    ticking = false;
    const vh = window.innerHeight;
    const scrollTop = window.scrollY - scrolly.offsetTop;
    const pos = clamp(scrollTop / vh, 0, COUNT - 1);
    const active = Math.round(pos);

    scenes.forEach((scene, i) => {
      const d = pos - i;
      const ad = Math.abs(d);
      const visible = ad < 1.05;
      scene.classList.toggle('is-active', visible);
      if (reduceMotion) {
        scene.style.opacity = d === 0 ? 1 : 0;
        scene.style.transform = 'none';
        scene.style.filter = 'none';
        scene.style.pointerEvents = ad < 0.5 ? 'auto' : 'none';
        return;
      }
      let opacity = clamp(1 - ad * 1.15, 0, 1);
      let scale, ty;
      if (d > 0) {
        scale = 1 + smooth(clamp(d, 0, 1)) * 0.28;
        ty = -smooth(clamp(d, 0, 1)) * 70;
      } else {
        scale = 1 - smooth(clamp(-d, 0, 1)) * 0.16;
        ty = smooth(clamp(-d, 0, 1)) * 70;
      }
      const blur = clamp(ad * 5, 0, 6);
      scene.style.opacity = opacity.toFixed(3);
      scene.style.transform = `translateY(${ty.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      scene.style.filter = blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : 'none';
      scene.style.pointerEvents = ad < 0.5 ? 'auto' : 'none';
    });

    const accentHue = 190 + Math.sin(pos * 0.7) * 12;
    ambients[0] && (ambients[0].style.background = `hsl(${accentHue},32%,84%)`);
    ambients[1] && (ambients[1].style.background = `hsl(${accentHue + 8},26%,87%)`);

    railFill.style.height = ((pos / (COUNT - 1)) * 100).toFixed(1) + '%';
    railNum.textContent = String(clamp(active, 0, COUNT - 1)).padStart(2, '0');

    if (active !== currentIndex) {
      currentIndex = active;
      dots.forEach((el) => el.classList.toggle('active', +el.dataset.dot === active));
      navs.forEach((el) => el.classList.toggle('active', +el.dataset.nav === active));
    }
  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
    scheduleSnap();
  }

  /* ---- 滚动吸附：滚动停止后自动对齐到最近场景，避免停在过渡中间态
          用 rAF 自行驱动补间，避免原生 smooth 在部分环境不推进、且不受
          全局 scroll-behavior:smooth 干扰；用户再次滚轮可随时打断。 ---- */
  const SNAP_EPS  = 0.05;   // 距整数场景超过该比例才吸附
  const SNAP_DELAY = 140;   // 滚动停止后触发
  const SNAP_DUR  = 440;    // 补间时长
  let snapTimer = null;
  let snapRAF = 0;
  let snapping = false;
  let snapSuppressUntil = 0; // 程序化跳转期间抑制吸附，避免把跳转拉回

  function detailOpen() {
    return !!document.querySelector('.atlas-detail.is-open');
  }

  function suppressSnap(ms) {
    clearTimeout(snapTimer);
    snapSuppressUntil = Date.now() + ms;
  }

  function cancelSnap() {
    if (snapRAF) { cancelAnimationFrame(snapRAF); snapRAF = 0; }
    snapping = false;
  }

  function animateTo(target) {
    cancelSnap();
    const start = window.scrollY;
    const dist = target - start;
    if (Math.abs(dist) < 2) return;
    snapping = true;
    const t0 = performance.now();
    const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    (function step(now) {
      const k = clamp((now - t0) / SNAP_DUR, 0, 1);
      // 必须显式 instant：否则被全局 scroll-behavior:smooth 劫持，每帧重新动画
      window.scrollTo({ top: start + dist * ease(k), behavior: 'instant' });
      if (k < 1) {
        snapRAF = requestAnimationFrame(step);
      } else {
        snapRAF = 0; snapping = false;
      }
    })(t0);
  }

  function maybeSnap() {
    if (reduceMotion || snapping || detailOpen() || Date.now() < snapSuppressUntil) return;
    const vh = window.innerHeight;
    const pos = clamp((window.scrollY - scrolly.offsetTop) / vh, 0, COUNT - 1);
    const target = Math.round(pos);
    if (Math.abs(pos - target) < SNAP_EPS) return;
    animateTo(scrolly.offsetTop + target * vh);
  }

  function scheduleSnap() {
    clearTimeout(snapTimer);
    snapTimer = setTimeout(maybeSnap, SNAP_DELAY);
  }

  // 用户主动滚轮/触摸时立即取消正在进行的吸附补间
  window.addEventListener('wheel', cancelSnap, { passive: true });
  window.addEventListener('touchstart', cancelSnap, { passive: true });

  function onPointerMove(e) {
    if (reduceMotion) return;
    const scene = scenes[currentIndex];
    if (!scene) return;
    const main = scene.querySelector('.intro-image-wrap, .visual-main');
    if (!main) return;
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    const dx = (e.clientX - cx) / cx, dy = (e.clientY - cy) / cy;
    main.style.transform = `translate(${(dx * -12).toFixed(1)}px, ${(dy * -12).toFixed(1)}px)`;
  }
  function resetParallax() {
    scenes.forEach((s) => {
      const main = s.querySelector('.intro-image-wrap, .visual-main');
      if (main) main.style.transform = '';
    });
  }

  setTrackHeight();
  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { setTrackHeight(); onScroll(); });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('mouseleave', resetParallax);

  document.querySelectorAll('a[href^="#scene-"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      cancelSnap(); // 导航优先：中止进行中的吸附补间
      suppressSnap(reduceMotion ? 60 : 1100); // 平滑跳转期间抑制吸附
      const i = +target.dataset.index;
      const y = scrolly.offsetTop + i * window.innerHeight;
      window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ==========================================================
     1.5 序章图片 3D 翻转卡片
         桌面：悬浮停留 → 翻到背面；点击 → 翻回正面
         触屏：点击切换正反面
        ========================================================== */
  (function initFlipCard() {
    const scene = document.getElementById('flipScene');
    const card  = document.getElementById('flipCard');
    if (!scene || !card) return;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let timer = null;
    let flipped = false;
    let suppressUntil = 0; // 点击翻回后短时间抑制 hover 再次触发

    const visual = scene.closest('.intro-visual');
    const setFlip = (on) => {
      flipped = on;
      card.classList.toggle('is-flipped', on);
      visual && visual.classList.toggle('is-flipped', on);
    };

    if (canHover) {
      scene.addEventListener('pointerenter', () => {
        if (flipped || Date.now() < suppressUntil) return;
        clearTimeout(timer);
        timer = setTimeout(() => setFlip(true), 480); // 停留 480ms 后翻转
      });
      scene.addEventListener('pointerleave', () => clearTimeout(timer));
      scene.addEventListener('click', () => {
        clearTimeout(timer);
        if (flipped) { setFlip(false); suppressUntil = Date.now() + 900; }
      });
    } else {
      // 触屏：点击切换
      scene.addEventListener('click', () => setFlip(!flipped));
    }
  })();

  /* ==========================================================
     2. 通用拖动伪 3D（结构台 + 搭配预览台）
        ========================================================== */
  function bindDragRotate(el, target) {
    if (!el || !target) return;
    let dragging = false, lastX = 0, lastY = 0, rotY = 0, rotX = 0;
    const setT = () => {
      target.style.setProperty('--ry', rotY.toFixed(2) + 'deg');
      target.style.setProperty('--rx', clamp(rotX, -32, 32).toFixed(2) + 'deg');
    };
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      target.classList.add('is-dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.45;
      rotX = clamp(rotX - (e.clientY - lastY) * 0.28, -32, 32);
      lastX = e.clientX; lastY = e.clientY;
      setT();
      if (angleEl) angleEl.textContent = 'ROT ' + (((rotY % 360) + 360) % 360).toFixed(1) + '°';
    });
    const end = () => { dragging = false; target.classList.remove('is-dragging'); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('pointerleave', end);
    let angleEl = el.querySelector('.stage-angle');
  }

  /* ==========================================================
     3. 05 结构 / 爆炸图（四色 + 2D拖拽 + 开盖 + 耳机链 + 细节热点 + 功能2D动画）
        ========================================================== */
  const structureStage = document.getElementById('structureStage');
  const capsuleWrap    = document.getElementById('capsuleWrap');
  const stageHint      = document.getElementById('stageHint');
  if (structureStage && capsuleWrap) {
    // 素材路径：四色闭合壳 / 开盖图 / 爆炸分层 / 细节图
    const COLOR = {
      purple: { closed:'assets/case_purple_closed.web.png', open:'assets/case_purple_open.web.png', ex:'purple', name:'香芋紫 LILAC' },
      blue:   { closed:'assets/case_blue_closed.web.png',   open:'assets/case_blue_open.web.png',   ex:'blue',   name:'海岛蓝 BLUE' },
      white:  { closed:'assets/case_white_closed.web.png',  open:'assets/case_white_open.web.png',  ex:'white',  name:'陶瓷白 WHITE' },
      black:  { closed:'assets/case_black_closed.web.png',  open:'assets/case_black_open.web.png',  ex:'black',  name:'曜石黑 BLACK' }
    };
    // 细节信息（4个部位）
    const PARTS = {
      lid:      { idx:'01 / 04', name:'烟熏透明上盖', en:'SMOKED TRANSPARENT COVER', desc:'高透烟熏 PC 上盖，柔光折射，内部结构若隐若现。' },
      hinge:    { idx:'02 / 04', name:'精密转轴结构', en:'PRECISION HINGE', desc:'金属质感转轴，开合顺滑耐用，细节处见真章。' },
      led:      { idx:'03 / 04', name:'状态指示灯开窗', en:'STATUS-LIGHT WINDOW', desc:'柔和光带勾勒开窗，电量状态一目了然。' },
      lanyard:  { idx:'04 / 04', name:'快拆挂扣 / 挂绳', en:'DETACHABLE CARABINER', desc:'快拆挂扣搭配织带挂绳，随行便携，自由焕新。' }
    };
    // 各色热点微调（蓝壳构图偏高，单独偏移）
    const HOT_OFFSET = {
      purple:{x:0,y:0}, blue:{x:0,y:-4}, white:{x:-2,y:2}, black:{x:0,y:0}
    };
    const st = { color:'purple', mode:'exploded', exploded:true, opened:true, detail:false };

    const solid     = document.getElementById('capsuleSolid');
    const openImg   = document.getElementById('capsuleOpen');
    const chainImg  = document.getElementById('capsuleChain');
    const exLayers  = Array.from(capsuleWrap.querySelectorAll('.ex-fulllayer'));
    const colorName = document.getElementById('structColorName');
    const noteEls   = Array.from(structureStage.querySelectorAll('.ex-note'));
    const hotspots  = document.getElementById('detailHotspots');
    const hotBtns   = Array.from(structureStage.querySelectorAll('.hotspot'));
    const animDemo  = document.getElementById('animDemo');
    const animTitle = document.getElementById('animDemoTitle');
    const animCap   = document.getElementById('animDemoCaption');
    const detailPopup = document.getElementById('detailPopup');
    const detailToggle= document.getElementById('detailToggle');
    const detailImg = document.getElementById('detailImg');
    const detailIdx = document.getElementById('detailIdx');
    const detailName= document.getElementById('detailName');
    const detailEn  = document.getElementById('detailEn');
    const detailDesc= document.getElementById('detailDesc');
    let activePart = 'lid';

    function applyColor() {
      const c = COLOR[st.color];
      if (solid) solid.src = c.closed;
      if (openImg) openImg.src = c.open;
      exLayers.forEach((img) => {
        const layer = img.dataset.layer;
        img.src = `assets/explode_${c.ex}_${layer}_full.png`;
      });
      if (colorName) colorName.textContent = c.name;
      if (chainImg) chainImg.src = `assets/chain_worn_${st.color}.web.png`;
      // 热点位置随颜色微调
      const off = HOT_OFFSET[st.color] || {x:0,y:0};
      const BASEPOS = { lid:[42,20], hinge:[72,44], led:[36,84], lanyard:[85,68] };
      hotBtns.forEach((b) => {
        const p = BASEPOS[b.dataset.part];
        if (p) { b.style.setProperty('--hx',(p[0]+off.x)+'%'); b.style.setProperty('--hy',(p[1]+off.y)+'%'); }
      });
      // 细节面板若开着，切换当前颜色的细节图
      if (detailPopup && detailPopup.classList.contains('is-open')) showPart(activePart, false);
    }

    function applyState() {
      capsuleWrap.setAttribute('data-mode', st.mode);
      capsuleWrap.setAttribute('data-exploded', String(st.exploded));
      capsuleWrap.setAttribute('data-opened', String(st.opened));
      noteEls.forEach((n) => { n.style.visibility = (st.mode === 'exploded' && st.exploded) ? 'visible' : 'hidden'; });
      // 热点只在闭合/开盖态 + 细节模式开启时可用
      const canDetail = st.detail && (st.mode === 'exploded' ? !st.exploded : (st.mode === 'open'));
      structureStage.classList.toggle('is-detail', !!canDetail);
      if (hotspots) hotspots.setAttribute('aria-hidden', String(!canDetail));
      if (stageHint) {
        if (st.mode === 'exploded') stageHint.textContent = st.exploded ? '点击收拢 · 拖动平移' : '点击展开 · 拖动平移';
        else if (st.mode === 'open') stageHint.textContent = st.opened ? '点击合盖 · 拖动平移' : '点击开盖 · 拖动平移';
        else stageHint.textContent = '耳机链挂饰 · 拖动平移';
      }
    }

    // —— 四色切换 ——
    document.querySelectorAll('.color-dot[data-color]').forEach((dot) => {
      dot.addEventListener('click', () => {
        st.color = dot.dataset.color;
        document.querySelectorAll('.color-dot[data-color]').forEach((d) => {
          const on = d === dot;
          d.classList.toggle('is-active', on);
          d.setAttribute('aria-pressed', String(on));
        });
        applyColor();
      });
    });

    // —— 模式切换 ——
    const NOTES = {
      exploded: '点击产品展开 / 收拢结构；拖动可平移查看；开启「查看细节」后点击热点查看细节。',
      open: '点击产品开合舱盖，查看透明盖下的耳机；开启「查看细节」可点击热点。',
      chain: '新款多股流苏链自然挂于耳机盒挂扣，银珠与坠饰随步摇曳；拖动可平移查看。'
    };
    const structNote = document.getElementById('structNote');
    document.querySelectorAll('.tool-btn[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        capsuleWrap.classList.add('is-switching');
        st.mode = btn.dataset.view;
        document.querySelectorAll('.tool-btn[data-view]').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        if (structNote) structNote.textContent = NOTES[st.mode] || NOTES.exploded;
        applyState();
        requestAnimationFrame(() => requestAnimationFrame(() => capsuleWrap.classList.remove('is-switching')));
      });
    });

    // —— 点击产品 toggle ——
    function toggleProduct() {
      if (st.mode === 'exploded') st.exploded = !st.exploded;
      else if (st.mode === 'open') st.opened = !st.opened;
      else return;
      applyState();
    }
    capsuleWrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleProduct(); }
    });

    // —— 2D 平面拖拽（轻微平移，松手回弹）——
    let dragging = false, dragMoved = false, lastX = 0, lastY = 0, tx = 0, ty = 0;
    const setT = () => {
      capsuleWrap.style.setProperty('--tx', clamp(tx,-26,26).toFixed(1) + 'px');
      capsuleWrap.style.setProperty('--ty', clamp(ty,-20,20).toFixed(1) + 'px');
    };
    structureStage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.hotspot') || e.target.closest('.anim-demo')) return;
      dragging = true; dragMoved = false; lastX = e.clientX; lastY = e.clientY;
      capsuleWrap.classList.add('is-dragging');
    });
    structureStage.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 2) dragMoved = true;
      tx = clamp(tx + dx*0.5, -26, 26);
      ty = clamp(ty + dy*0.5, -20, 20);
      lastX = e.clientX; lastY = e.clientY; setT();
    });
    const endDrag = (e) => {
      if (!dragging) return;
      const wasDrag = dragMoved;
      dragging = false;
      capsuleWrap.classList.remove('is-dragging');
      tx = 0; ty = 0; setT(); // 松手回弹到中心
      if (!wasDrag && e && e.target && (capsuleWrap === e.target || capsuleWrap.contains(e.target))) {
        toggleProduct();
      }
    };
    structureStage.addEventListener('pointerup', endDrag);
    structureStage.addEventListener('pointercancel', endDrag);
    structureStage.addEventListener('pointerleave', endDrag);

    // —— 细节模式开关 ——
    if (detailToggle) {
      detailToggle.addEventListener('click', () => {
        st.detail = !st.detail;
        detailToggle.setAttribute('aria-pressed', String(st.detail));
        if (!st.detail && detailPopup) { detailPopup.classList.remove('is-open'); detailPopup.setAttribute('aria-hidden','true'); }
        applyState();
      });
    }
    // 显示某部位细节图
    function showPart(part, openPanel=true) {
      activePart = part;
      const info = PARTS[part];
      if (!info) return;
      if (detailImg) detailImg.src = `assets/detail/${st.color}_${part}.png`;
      if (detailIdx) detailIdx.textContent = info.idx;
      if (detailName) detailName.textContent = info.name;
      if (detailEn) detailEn.textContent = info.en;
      if (detailDesc) detailDesc.textContent = info.desc;
      if (openPanel && detailPopup) {
        detailPopup.classList.add('is-open');
        detailPopup.setAttribute('aria-hidden','false');
      }
    }
    hotBtns.forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        showPart(b.dataset.part);
      });
    });
    if (document.getElementById('detailClose')) {
      document.getElementById('detailClose').addEventListener('click', () => {
        detailPopup.classList.remove('is-open');
        detailPopup.setAttribute('aria-hidden','true');
      });
    }

    // —— 功能按钮 → 右下角 2D 动画演示 + 卡片高亮 ——
    const FN_META = {
      lid:    { title:'MAGNETIC LID', cap:'磁吸舱盖 · 优雅开合' },
      led:    { title:'LED ARRAY',    cap:'五格呼吸灯 · 依次点亮' },
      charge: { title:'WIRELESS',     cap:'无线充电 · 磁吸对位' },
      charm:  { title:'CHARMS',       cap:'外置耳挂 · 自由焕新' }
    };
    document.querySelectorAll('.anim-card[data-fn]').forEach((card) => {
      card.addEventListener('click', () => {
        const fn = card.dataset.fn;
        document.querySelectorAll('.anim-card[data-fn]').forEach((c) => c.classList.remove('is-playing'));
        void card.offsetWidth;
        card.classList.add('is-playing');
        clearTimeout(card._t);
        card._t = setTimeout(() => card.classList.remove('is-playing'), 1400);
        // 右下角演示区
        if (animDemo) {
          animDemo.setAttribute('data-fn', fn);
          animDemo.classList.add('is-active');
          animDemo.classList.remove('replay'); void animDemo.offsetWidth; animDemo.classList.add('replay');
          if (animTitle) animTitle.textContent = (FN_META[fn]||{}).title || 'LIVE DEMO';
          if (animCap) animCap.textContent = (FN_META[fn]||{}).cap || 'FEATURE IN MOTION';
        }
      });
    });

    applyColor();
    applyState();
  }
  /* ==========================================================
     4. 06 搭配 / 衣橱
        ========================================================== */
  const CASE_PRICE  = 19.9;   // 耳机保护壳
  const CHARM_PRICE = 29.9;   // 耳挂配饰（统一价）
  const CHAIN_PRICE = 12.9;   // 流苏耳机链
  const BUNDLE_PRICE = 49.9;  // 三件组合到手价
  const DUO_PRICE   = 49.8;   // 壳 + 耳挂 两件组合价（19.9 + 29.9）
  const CASE_IMG = {
    white: 'assets/case_white_closed.web.png',
    black: 'assets/case_black_closed.web.png',
    purple: 'assets/case_purple_closed.web.png',
    blue: 'assets/case_blue_closed.web.png'
  };
  // 耳机壳 + 流苏链合体图（加链时替换左侧耳机壳展示）
  const CHAIN_IMG = {
    white: 'assets/chain_worn_white.web.png',
    black: 'assets/chain_worn_black.web.png',
    purple: 'assets/chain_worn_purple.web.png',
    blue: 'assets/chain_worn_blue.web.png'
  };
  const CASE_NAME = {
    white: '陶瓷白 WHITE', black: '曜石黑 BLACK',
    purple: '香芋紫 PURPLE', blue: '海岛蓝 BLUE'
  };
  const COLOR_EN = { white: 'WHITE', black: 'BLACK', purple: 'PURPLE', blue: 'BLUE' };
  const state = { color: 'blue', charm: 'order', chain: true, price: 29.9 };
  const STORE_KEY = 'freebuds-charm-wardrobe';

  const el = (id) => document.getElementById(id);
  const previewCase = el('previewCase'), previewHook = el('previewHook');
  const previewCaption = el('previewCaption'), colorName = el('colorName');
  const charmName = el('charmName'), charmLine = el('charmLine'), charmPrice = el('charmPrice');
  const chainName = el('chainName'), chainRow = el('chainRow'), chainPrice = el('chainPrice'), sumLabel = el('sumLabel');
  const totalPrice = el('totalPrice'), floatingPrice = el('floatingPrice');
  const saveBtn = el('saveBtn'), wardrobeGrid = el('wardrobeGrid'), wardrobeCount = el('wardrobeCount');
  const wardrobeEmpty = el('wardrobeEmpty');
  const animFrames = new WeakMap();

  function animateNum(node, to, prefix) {
    if (!node) return;
    const prev = animFrames.get(node);
    if (prev) cancelAnimationFrame(prev);
    const from = parseFloat(node.textContent.replace(/[^\d.]/g, '')) || 0;
    const fmt = (v) => (Number.isInteger(to) ? Math.round(v) : Math.round(v * 10) / 10);
    if (reduceMotion) { node.textContent = prefix + fmt(to); return; }
    const start = performance.now(), duration = 480;
    const tick = (now) => {
      const p = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      node.textContent = prefix + fmt(from + (to - from) * eased);
      if (p < 1) animFrames.set(node, requestAnimationFrame(tick));
    };
    animFrames.set(node, requestAnimationFrame(tick));
  }

  function charmBtn(charm) { return document.querySelector(`.charm-option[data-charm="${charm}"]`); }
  // 左侧耳机壳展示图：加链时显示"壳+链"合体图，否则显示纯壳
  function caseSrc() { return (state.chain ? CHAIN_IMG : CASE_IMG)[state.color]; }
  function applyCase(nextChain) {
    if (typeof nextChain === 'boolean') state.chain = nextChain;
    if (previewCase) previewCase.classList.toggle('has-chain', state.chain);
    swapImg(previewCase, caseSrc());
  }
  function syncView() {
    const cb = charmBtn(state.charm);
    const cnEn = cb ? cb.dataset.en.toUpperCase() : 'ORDER';
    if (previewHook) previewHook.setAttribute('data-charm', state.charm);
    if (previewCaption) previewCaption.textContent = COLOR_EN[state.color] + ' / ' + cnEn;
    if (colorName) colorName.textContent = CASE_NAME[state.color];
    if (charmName) charmName.textContent = (cb ? cb.dataset.cn : '秩序') + ' ' + cnEn;
    if (charmLine) charmLine.textContent = cb ? cb.dataset.cn : '秩序';
    if (charmPrice) charmPrice.textContent = '¥ ' + CHARM_PRICE.toFixed(1);
    // 价格：加链=三件组合 49.9；不加链=壳+耳挂两件 49.8
    const finalPrice = state.chain ? BUNDLE_PRICE : DUO_PRICE;
    if (chainName) chainName.textContent = state.chain ? '已加上 ON' : '未加上 OFF';
    if (chainRow) chainRow.style.display = state.chain ? '' : 'none';
    if (chainPrice) chainPrice.textContent = '¥ ' + CHAIN_PRICE.toFixed(1);
    if (sumLabel) sumLabel.textContent = state.chain ? '三件组合到手价' : '两件组合到手价';
    animateNum(totalPrice, finalPrice, '¥ ');
    animateNum(floatingPrice, finalPrice, '');
  }

  // 预览台：统一旋转状态（换款时归位到基准角度，保证各款式展示角度一致）
  const configPreview = el('configPreview'), previewProduct = el('previewProduct');
  const rot = { y: 0, x: 0 };
  const BASE_ROT = { y: -8, x: 2 }; // 基准展示角度：轻微侧转，立体但正面清晰
  const applyRot = () => {
    if (!previewProduct) return;
    previewProduct.style.setProperty('--ry', rot.y.toFixed(2) + 'deg');
    previewProduct.style.setProperty('--rx', clamp(rot.x, -22, 22).toFixed(2) + 'deg');
  };
  const resetRot = () => { rot.y = BASE_ROT.y; rot.x = BASE_ROT.x; applyRot(); };
  if (previewProduct) { rot.y = BASE_ROT.y; rot.x = BASE_ROT.x; applyRot(); }

  // 3D 换款：旧款旋出让位 → 换图 → 新款从侧面旋入 + 高光扫过
  const swapTimers = new WeakMap();
  function swapImg(wrap, src) {
    if (!wrap) return;
    const img = wrap.tagName === 'IMG' ? wrap : wrap.querySelector('img');
    if (!img) return;
    clearTimeout(swapTimers.get(wrap));
    if (reduceMotion || img.getAttribute('src') === src) { img.src = src; return; }
    const slot = wrap.parentElement;
    wrap.classList.remove('is-entering');
    wrap.classList.add('is-leaving');
    slot && slot.classList.remove('is-entering');
    swapTimers.set(wrap, setTimeout(() => {
      img.src = src;
      wrap.classList.remove('is-leaving');
      resetRot(); // 换款归位：所有款式统一基准角度
      void wrap.offsetWidth; // 强制 reflow 重启动画
      wrap.classList.add('is-entering');
      slot && slot.classList.add('is-entering');
      swapTimers.set(wrap, setTimeout(() => {
        wrap.classList.remove('is-entering');
        slot && slot.classList.remove('is-entering');
      }, 700));
    }, 230));
  }

  // 预览台拖动伪 3D
  if (configPreview && previewProduct) {
    let dragging = false, lastX = 0, lastY = 0;
    configPreview.addEventListener('pointerdown', (e) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      try { configPreview.setPointerCapture(e.pointerId); } catch (_) {}
      previewProduct.classList.add('is-dragging');
    });
    configPreview.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      rot.y += (e.clientX - lastX) * 0.4;
      rot.x = clamp(rot.x - (e.clientY - lastY) * 0.2, -22, 22);
      lastX = e.clientX; lastY = e.clientY; applyRot();
    });
    const end = () => { dragging = false; previewProduct.classList.remove('is-dragging'); };
    configPreview.addEventListener('pointerup', end);
    configPreview.addEventListener('pointercancel', end);
    configPreview.addEventListener('pointerleave', end);
  }

  document.querySelectorAll('.swatch[data-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.color = btn.dataset.color;
      document.querySelectorAll('.swatch[data-color]').forEach((b) => b.classList.toggle('is-active', b === btn));
      applyCase();
      syncView();
    });
  });

  document.querySelectorAll('.charm-option[data-charm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.charm = btn.dataset.charm;
      state.price = Number(btn.dataset.price) || 0;
      document.querySelectorAll('.charm-option[data-charm]').forEach((b) => {
        const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on));
      });
      swapImg(previewHook, btn.dataset.img);
      syncView();
    });
  });

  // 流苏耳机链：加 / 不加
  document.querySelectorAll('.chain-option[data-chain]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const on = btn.dataset.chain === 'on';
      state.chain = on;
      document.querySelectorAll('.chain-option[data-chain]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      applyCase(on);
      syncView();
    });
  });

  /* 衣橱：localStorage 保存 / 恢复 / 删除 */
  function loadWardrobe() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; }
    catch (_) { return []; }
  }
  function persistWardrobe(list) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch (_) {}
  }
  function renderWardrobe() {
    if (!wardrobeGrid) return;
    const list = loadWardrobe();
    wardrobeGrid.querySelectorAll('.wardrobe-card').forEach((n) => n.remove());
    if (wardrobeEmpty) wardrobeEmpty.style.display = list.length ? 'none' : '';
    if (wardrobeCount) wardrobeCount.textContent = list.length + ' / 12';
    list.forEach((item, idx) => {
      const cb = charmBtn(item.charm);
      const card = document.createElement('div');
      card.className = 'wardrobe-card';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.title = '点击恢复这套搭配';
      const label = (COLOR_EN[item.color] || '') + ' / ' + ((cb && cb.dataset.en) || item.charm).toUpperCase();
      card.innerHTML =
        '<button class="mini-del" aria-label="删除这套搭配">×</button>' +
        '<div class="mini-visual"><img class="mini-case" src="' + (CASE_IMG[item.color] || CASE_IMG.blue) + '" alt="">' +
        '<img class="mini-hook" src="' + ((cb && cb.dataset.img) || '') + '" alt=""></div>' +
        '<span class="mini-label">' + label + '</span>' +
        '<span class="mini-price">¥ ' + (item.chain === false ? DUO_PRICE : BUNDLE_PRICE).toFixed(1) + '</span>';
      card.addEventListener('click', (e) => {
        if (e.target.closest('.mini-del')) { e.stopPropagation(); removeAt(idx); return; }
        restore(item, card);
      });
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') restore(item, card); });
      wardrobeGrid.appendChild(card);
    });
  }
  function restore(item, card) {
    state.color = item.color; state.charm = item.charm; state.price = item.price || 0;
    const chainOn = item.chain !== false;
    state.chain = chainOn;
    document.querySelectorAll('.swatch[data-color]').forEach((b) => b.classList.toggle('is-active', b.dataset.color === item.color));
    document.querySelectorAll('.charm-option[data-charm]').forEach((b) => b.classList.toggle('is-active', b.dataset.charm === item.charm));
    document.querySelectorAll('.chain-option[data-chain]').forEach((b) => {
      const active = (b.dataset.chain === 'on') === chainOn;
      b.classList.toggle('is-active', active); b.setAttribute('aria-pressed', String(active));
    });
    if (previewCase) previewCase.classList.toggle('has-chain', chainOn);
    swapImg(previewCase, (chainOn ? CHAIN_IMG : CASE_IMG)[item.color]);
    const cb = charmBtn(item.charm); if (cb) swapImg(previewHook, cb.dataset.img);
    syncView();
    if (card) { card.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' }); }
    const scene = document.getElementById('scene-4');
    if (scene) {
      suppressSnap(reduceMotion ? 60 : 1100);
      scene.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }
  function removeAt(idx) {
    const list = loadWardrobe();
    list.splice(idx, 1); persistWardrobe(list); renderWardrobe();
  }
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      const list = loadWardrobe();
      const dup = list.some((x) => x.color === state.color && x.charm === state.charm && (x.chain !== false) === state.chain);
      if (!dup && list.length < 12) {
        list.push({ color: state.color, charm: state.charm, chain: state.chain, price: state.price });
        persistWardrobe(list); renderWardrobe();
      }
      saveBtn.classList.add('is-saved');
      const label = saveBtn.querySelector('.save-btn__label');
      if (label) label.textContent = dup ? '这套搭配已在衣橱中' : '已保存到衣橱 ✓';
      setTimeout(() => {
        saveBtn.classList.remove('is-saved');
        if (label) label.textContent = '保存这套搭配到衣橱';
      }, 1600);
    });
  }
  renderWardrobe();
  // 初始化：默认带链，左侧耳机壳显示为"壳+链"合体图
  if (previewCase) { previewCase.classList.add('has-chain'); const img = previewCase.querySelector('img'); if (img) img.src = caseSrc(); }
  syncView();

  /* ==========================================================
     5. 04 功能卡片：点击展开详情（手风琴 + 进入内容动画）
        ========================================================== */
  (function initFnCards() {
    const deck = el('fnDeck');
    if (!deck) return;
    const cards = Array.from(deck.querySelectorAll('.fn-card'));
    let openKey = null;

    function setOpen(card) {
      const key = card ? card.dataset.fn : null;
      const willOpen = key && key !== openKey;
      openKey = willOpen ? key : null;
      deck.classList.toggle('is-focused', !!openKey);
      cards.forEach((c) => {
        const on = c === card && willOpen;
        c.classList.toggle('is-open', on);
        c.setAttribute('aria-expanded', on ? 'true' : 'false');
        const detail = c.querySelector('.fn-detail');
        if (detail) detail.setAttribute('aria-hidden', on ? 'false' : 'true');
        if (on) playDetailIn(c);
      });
    }

    // 详情逐条浮现：用 WAAPI，规避 headless 下 CSS transition 不推进的问题
    function playDetailIn(card) {
      if (reduceMotion || !card.animate) return;
      const items = card.querySelectorAll('.fn-detail__item');
      items.forEach((item, i) => {
        item.getAnimations().forEach((a) => a.cancel());
        // 只做位移点缀，可见性完全交给 CSS（.is-open 即时 opacity:1），
        // 避免 headless 下动画卡在起始帧导致文字不可见
        item.animate(
          [
            { transform: 'translateY(9px)' },
            { transform: 'translateY(0)' }
          ],
          { duration: 360, delay: i * 55, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'none' }
        );
      });
    }

    cards.forEach((card) => {
      card.addEventListener('click', (e) => {
        // 详情列表 / 弹窗演示区内的点击不触发卡片收起
        if (e.target.closest('.fn-detail__list, .fn-pop-demo')) return;
        setOpen(card);
      });
      card.addEventListener('keydown', (e) => {
        if (e.target.closest('.fn-pop-demo')) return;
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          setOpen(card);
        }
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openKey) setOpen(null);
    });
  })();

  /* ==========================================================
     5b. 功能页 · 创意弹窗交互演示（点击选项切换动画）
         ========================================================== */
  (function initFnPopDemo() {
    const tabs = Array.from(document.querySelectorAll('.fn-pop-tab'));
    const stage = document.getElementById('fnPopStage');
    if (!tabs.length || !stage) return;

    const mascot = (extra) => `
      <div class="fn-pop__mascot">
        <span class="fn-pop__case"><i class="fn-pop__eye"></i><i class="fn-pop__eye"></i><i class="fn-pop__mouth"></i>${extra || ''}</span>
        <span class="fn-pop__ring"></span><span class="fn-pop__ring"></span>
      </div>`;

    const devIco = {
      phone: '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M10.5 18.5h3" stroke-linecap="round"/></svg>',
      tab: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.6"/><path d="M10.5 17h3" stroke-linecap="round"/></svg>'
    };

    const MARKUP = {
      pair: `
        ${mascot()}
        <h4>连上了</h4>
        <p class="fn-pop__sub">SE 2 Charm · 已与「我的手机」配对</p>
        <div class="fn-pop__bats">
          <div><span>左耳</span><i><s style="--w:92%"></s></i><b>92%</b></div>
          <div><span>右耳</span><i><s style="--w:90%"></s></i><b>90%</b></div>
          <div><span>充电盒</span><i><s style="--w:80%"></s></i><b>80%</b></div>
        </div>`,
      switch: `
        <div class="fn-pop__switch">
          <div class="fn-pop__swrow">
            <span class="fn-pop__dev">${devIco.phone}</span>
            <span class="fn-pop__swline"></span>
            <span class="fn-pop__dev">${devIco.tab}</span>
          </div>
          <div class="fn-pop__now"><span class="fn-pop__eq"><i></i><i></i><i></i><i></i></span>《晚风》续播 · 0 秒断点</div>
        </div>
        ${mascot()}
        <h4>已切换到「平板」</h4>
        <p class="fn-pop__sub">音乐不断，盒子的眼睛转向新设备。</p>`,
      low: `
        ${mascot('<span class="fn-pop__liquid"></span>')}
        <h4>有点困了</h4>
        <p class="fn-pop__sub">右耳只剩 12% · 还能听约 40 分钟</p>
        <div class="fn-pop__bats">
          <div><span>右耳</span><i><s style="--w:12%"></s></i><b>12%</b></div>
        </div>`,
      drop: `
        ${mascot()}
        <h4>耳机疑似跌落</h4>
        <p class="fn-pop__sub">别慌，最后连接位置已为你记录。</p>
        <span class="fn-pop__alert"><i>!</i> 已标记掉落地点</span>`,
      rest: `
        ${mascot('<span class="fn-pop__moon">☾</span>')}
        <h4>该休息一下了</h4>
        <p class="fn-pop__sub">已连续佩戴 2 小时，摘下让耳朵透透气。</p>`
    };

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function render(type) {
      // 每次重建节点，再用 WAAPI 播放入场（规避 headless 下 CSS animation 卡首帧）
      stage.innerHTML = `<div class="fn-pop fn-pop--${type}">${MARKUP[type] || MARKUP.pair}</div>`;
      if (reduce) return;
      const pop = stage.querySelector('.fn-pop');
      if (pop && pop.animate) {
        pop.getAnimations().forEach((a) => a.cancel());
        pop.animate(
          [
            { opacity: 0, transform: 'translateY(14px) scale(.96)' },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }
        );
      }
      // 电量条填充动画
      stage.querySelectorAll('.fn-pop__bats s').forEach((s, i) => {
        const w = s.style.getPropertyValue('--w');
        if (!w || !s.animate) return;
        s.style.width = '0';
        s.animate(
          [{ width: '0%' }, { width: w }],
          { duration: 900, delay: 340 + i * 70, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
        ).onfinish = () => { s.style.width = w; };
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', (e) => {
        e.stopPropagation();
        tabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        render(tab.dataset.pop);
      });
      // 键盘操作时阻止冒泡到卡片，避免触发展开/收起
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') e.stopPropagation();
      });
    });
  })();

  /* ==========================================================
     6. 让关键显示板也接入液态玻璃折射滤镜
        ========================================================== */
  function enhanceGlassPanels() {
    document.querySelectorAll(
      '.structure-stage, .config-preview, .wardrobe, .anim-card, .config-group, .config-total, .price-float, .intro-glass'
    ).forEach((node) => node.classList.add('lg-refract'));
  }
  enhanceGlassPanels();

  /* ==========================================================
     7. 01 款式图鉴：展开/收起 + 拖拽/滑动 + 点击卡片进入款式详情
        ========================================================== */
  const atlasShell  = el('atlasShell');
  const atlasToggle = el('atlasToggle');
  const atlasDeck   = el('atlasDeck');
  const atlasViewport = el('atlasViewport');
  const atlasTrack  = el('atlasTrack');
  const atlasDots   = el('atlasDots');
  const atlasPrev   = el('atlasPrev');
  const atlasNext   = el('atlasNext');
  const atlasCards  = Array.from(document.querySelectorAll('.atlas-card'));
  const atlasDetail = el('atlasDetail');
  const detailPanels = Array.from(document.querySelectorAll('.atlas-detail__panel'));
  const detailPos   = el('atlasDetailPos');

  if (atlasShell && atlasToggle && atlasViewport && atlasCards.length) {
    /* ----------------------------------------------------------
       环形旋转木马（CircularCarousel 原生转译）
       - 卡片外观/内容不变，仅把横向滚动改为绕 Y 轴的 3D 环形旋转
       - 状态机：angle 当前角度 / target 目标角度 / velocity 角速度
       - drift 自动漂移、拖拽甩动、弹簧归位、hover 暂停、点击聚焦
       ---------------------------------------------------------- */
    let aIndex = 0; // 当前正对镜头的一款
    let dragging = false, dragStartX = 0, dragMoved = 0, dragStartAngle = 0;
    let suppressClick = false; // 拖拽后抑制误触发的 click

    const COUNT_C = atlasCards.length;
    const STEP = 360 / COUNT_C;             // 每款间隔角度
    const RADIUS = 300;                     // 环半径（与 .atlas-track translateZ(-300px) 对应）
    const SPRING = 118;                     // 弹簧刚度
    const DAMPING = 2 * Math.sqrt(SPRING);  // 临界阻尼
    const DRIFT_SPEED = 7;                  // drift 角速度（度/秒）
    const SETTLE_SPEED = 9;
    const TO_RAD = Math.PI / 180;

    const state = {
      angle: 0, target: null, velocity: 0,
      last: 0, raf: 0, visible: false,
      hover: false, drag: false,
      yaw: 0, pitch: 0, pointerX: 0, pointerY: 0, pointerIn: false
    };

    const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
    const nearestAngle = (a) => Math.round(a / STEP) * STEP;

    // 生成指示点
    atlasCards.forEach((card, i) => {
      const dot = document.createElement('button');
      dot.className = 'atlas-dot' + (i === aIndex ? ' is-active' : '');
      dot.type = 'button';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', card.dataset.cn || ('款式 ' + (i + 1)));
      dot.setAttribute('aria-selected', i === aIndex ? 'true' : 'false');
      dot.addEventListener('click', () => scrollToCard(i));
      atlasDots && atlasDots.appendChild(dot);
    });
    const dots = Array.from(atlasDots ? atlasDots.children : []);

    // 转到第 i 款：把最近等价角度设为目标，由弹簧平滑归位
    function scrollToCard(i) {
      aIndex = ((i % COUNT_C) + COUNT_C) % COUNT_C;
      const desired = -aIndex * STEP;
      // 选取与当前角度最接近的等价角度，避免绕远路
      state.target = desired + 360 * Math.round((state.angle - desired) / 360);
      state.velocity = 0;
      wake();
      syncActive();
    }

    function syncActive() {
      atlasCards.forEach((c, i) => c.classList.toggle('is-active', i === aIndex));
      dots.forEach((d, i) => {
        d.classList.toggle('is-active', i === aIndex);
        d.setAttribute('aria-selected', i === aIndex ? 'true' : 'false');
      });
    }

    // 每帧物理推进
    function advance(dt) {
      if (reduceMotion) { state.angle = state.target ?? state.angle; state.target = null; return; }
      const paused = state.hover || state.drag;
      if (state.drag) {
        // 拖拽中角度由指针直接控制，速度在 pointermove 里采样
      } else if (state.target !== null) {
        let remaining = dt;
        while (remaining > 0) {
          const h = Math.min(remaining, 1 / 240);
          const accel = SPRING * (state.target - state.angle) - DAMPING * state.velocity;
          state.velocity += accel * h;
          state.angle += state.velocity * h;
          remaining -= h;
        }
        if (Math.abs(state.target - state.angle) < 0.004 && Math.abs(state.velocity) < 0.03) {
          state.angle = state.target; state.velocity = 0; state.target = null;
        }
      } else {
        // 惯性衰减 + drift 巡航
        const cruise = paused ? 0 : DRIFT_SPEED;
        const tau = 0.18 + 0.6 * 1.5;
        state.velocity += (cruise - state.velocity) * (1 - Math.exp(-dt / tau));
        state.angle += state.velocity * dt;
        if (cruise === 0 && Math.abs(state.velocity) < SETTLE_SPEED) {
          state.target = nearestAngle(state.angle);
        }
      }
      // 指针视差
      const ease = 1 - Math.exp(-dt / 0.35);
      const aimYaw = state.pointerIn ? state.pointerX * 6 : 0;
      const aimPitch = state.pointerIn ? -state.pointerY * 4 : 0;
      state.yaw += (aimYaw - state.yaw) * ease;
      state.pitch += (aimPitch - state.pitch) * ease;
    }

    // 每帧渲染：环旋转 + 每卡就位 + 深度淡出
    function render() {
      const angle = state.angle;
      if (atlasTrack) {
        atlasTrack.style.transform = `translateZ(${-RADIUS}px) rotateX(${state.pitch}deg) rotateY(${angle + state.yaw}deg)`;
      }
      atlasCards.forEach((card, i) => {
        const base = i * STEP;
        card.style.transform = `rotateY(${base}deg) translateZ(${RADIUS}px)`;
        const world = wrap(base + angle);
        const facing = Math.cos(world * TO_RAD);
        // depthFade：转向侧后方时淡入背景色
        const fade = 0.62 * Math.pow((1 - facing) / 2, 1.25);
        card.style.setProperty('--cc-depth', fade.toFixed(3));
        card.style.zIndex = String(Math.round(facing * 100) + 100);
      });
      // 同步当前正对镜头的一款：弹簧飞行中用目标角度，避免指示点被中间态覆盖
      const refAngle = state.target !== null ? state.target : state.angle;
      const idx = ((Math.round(-refAngle / STEP) % COUNT_C) + COUNT_C) % COUNT_C;
      if (idx !== aIndex) { aIndex = idx; syncActive(); }
    }

    function frame(now) {
      state.raf = 0;
      const dt = state.last ? Math.min((now - state.last) / 1000, 0.05) : 1 / 60;
      state.last = now;
      advance(dt);
      render();
      // 非拖拽/非弹簧时仍需持续 drift，因此只要可见就保持 rAF
      if (state.visible && !document.hidden) state.raf = requestAnimationFrame(frame);
    }
    function wake() {
      if (!state.raf && state.visible && !document.hidden) {
        state.last = 0;
        state.raf = requestAnimationFrame(frame);
      }
    }
    function start() {
      state.visible = true; wake();
    }
    function stop() {
      state.visible = false;
      if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
      state.last = 0;
    }

    // 场景可见性：只在图鉴展开时跑动画
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting && atlasShell.classList.contains('is-open')) start();
          else stop();
        });
      }, { threshold: 0.15 }).observe(atlasShell);
    }

    function setOpen(on) {
      atlasShell.classList.toggle('is-open', on);
      atlasToggle.setAttribute('aria-expanded', String(on));
      atlasDeck && atlasDeck.setAttribute('aria-hidden', String(!on));
      const label = atlasToggle.querySelector('.atlas-toggle__label');
      if (label) label.textContent = on ? '收起款式图鉴' : '展开款式图鉴';
      if (on) {
        // 展开后对准当前款并启动环形动画
        setTimeout(() => {
          state.angle = -aIndex * STEP; state.velocity = 0; state.target = null;
          render(); start();
        }, reduceMotion ? 0 : 200);
      } else stop();
    }
    atlasToggle.addEventListener('click', () => setOpen(!atlasShell.classList.contains('is-open')));
    atlasPrev && atlasPrev.addEventListener('click', () => scrollToCard(aIndex - 1));
    atlasNext && atlasNext.addEventListener('click', () => scrollToCard(aIndex + 1));

    // 指针拖拽：水平位移映射为环形角度
    const perPixel = 180 / (Math.PI * RADIUS);
    let lastX = 0, lastT = 0;
    atlasViewport.addEventListener('pointerdown', (e) => {
      dragging = true; state.drag = true; dragMoved = 0;
      dragStartX = lastX = e.clientX;
      dragStartAngle = state.angle;
      lastT = performance.now();
      state.velocity = 0; state.target = null;
      atlasViewport.classList.add('is-dragging');
      wake();
    });
    atlasViewport.addEventListener('pointermove', (e) => {
      if (state.pointerIn) {
        const r = atlasViewport.getBoundingClientRect();
        state.pointerX = (e.clientX - r.left) / r.width * 2 - 1;
        state.pointerY = (e.clientY - r.top) / r.height * 2 - 1;
      }
      if (!dragging) return;
      const dx = e.clientX - dragStartX;
      dragMoved = Math.abs(dx);
      state.angle = dragStartAngle - dx * perPixel;
      const now = performance.now();
      const dtm = (now - lastT) / 1000;
      if (dtm > 0) state.velocity = -((e.clientX - lastX) * perPixel) / dtm;
      lastX = e.clientX; lastT = now;
      render();
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false; state.drag = false;
      atlasViewport.classList.remove('is-dragging');
      if (dragMoved > 6) {
        suppressClick = true;
        // 甩动惯性：速度衰减后吸附到最近卡片
        if (!reduceMotion) {
          state.target = nearestAngle(state.angle + state.velocity * 0.12);
          state.velocity *= 0.6;
        } else {
          state.target = nearestAngle(state.angle);
        }
        setTimeout(() => { suppressClick = false; }, 80);
      }
      wake();
    };
    atlasViewport.addEventListener('pointerup', endDrag);
    atlasViewport.addEventListener('pointercancel', endDrag);
    document.addEventListener('pointerup', endDrag);

    // hover 暂停 / 指针视差
    atlasViewport.addEventListener('pointerenter', () => { state.hover = true; state.pointerIn = true; wake(); });
    atlasViewport.addEventListener('pointerleave', () => { state.hover = false; state.pointerIn = false; });

    /* ---- 款式详情子页面：点击进入 / 返回 / 上下切换 / ESC ---- */
    let detailIndex = -1;
    // 详情打开期间拦截背景滚动：不动 body 布局（避免重排重置 scrollY），
    // 只允许详情内容自身滚动，到边界后阻止穿透。
    function blockBackdropScroll(e) {
      if (!atlasDetail || !atlasDetail.classList.contains('is-open')) return;
      const sc = atlasDetail.querySelector('.atlas-detail__scroll');
      if (sc && sc.contains(e.target)) {
        const d = e.type === 'wheel' ? e.deltaY : (e._touchDy || 0);
        const canScroll = d > 0
          ? (sc.scrollTop + sc.clientHeight < sc.scrollHeight - 1)
          : (sc.scrollTop > 1);
        if (canScroll) return; // 详情内还能滚，放行
      }
      e.preventDefault();
    }
    let touchStartY = 0;
    function onTouchStart(e) { touchStartY = e.touches[0] ? e.touches[0].clientY : 0; }
    function onTouchMove(e) {
      const cur = e.touches[0] ? e.touches[0].clientY : touchStartY;
      e._touchDy = touchStartY - cur; // 手指向上滑 => 内容向下滚 => deltaY>0
      blockBackdropScroll(e);
      touchStartY = cur;
    }
    function lockPage() {
      window.addEventListener('wheel', blockBackdropScroll, { passive: false, capture: true });
      window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
      window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    }
    function unlockPage() {
      window.removeEventListener('wheel', blockBackdropScroll, true);
      window.removeEventListener('touchstart', onTouchStart, true);
      window.removeEventListener('touchmove', onTouchMove, true);
    }
    function openDetail(key) {
      if (!atlasDetail || !detailPanels.length) return;
      let idx = detailPanels.findIndex(p => p.dataset.key === key);
      if (idx < 0) idx = 0;
      detailIndex = idx;
      stop(); // 详情覆盖期间暂停环形动画
      detailPanels.forEach((p, i) => p.classList.toggle('is-active', i === idx));
      if (detailPos) detailPos.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(detailPanels.length).padStart(2, '0');
      lockPage();
      atlasDetail.classList.add('is-open');
      atlasDetail.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-detail-open');
      const sc = atlasDetail.querySelector('.atlas-detail__scroll');
      if (sc) sc.scrollTop = 0;
      const back = el('atlasDetailBack');
      if (back) back.focus({ preventScroll: true });
    }
    function closeDetail() {
      if (!atlasDetail) return;
      atlasDetail.classList.remove('is-open');
      atlasDetail.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-detail-open');
      detailIndex = -1;
      unlockPage();
      if (atlasShell.classList.contains('is-open')) start(); // 返回图鉴后恢复环形动画
      const toggle = atlasToggle;
      if (toggle) toggle.focus({ preventScroll: true });
    }
    function stepDetail(dir) {
      if (detailIndex < 0) return;
      const n = detailPanels.length;
      const next = (detailIndex + dir + n) % n;
      detailIndex = next;
      detailPanels.forEach((p, i) => p.classList.toggle('is-active', i === next));
      if (detailPos) detailPos.textContent = String(next + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
      const sc = atlasDetail.querySelector('.atlas-detail__scroll');
      if (sc) sc.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    // 点击卡片进入（拖拽时不触发）
    atlasCards.forEach((card) => {
      card.addEventListener('click', () => {
        if (suppressClick || dragging) return;
        openDetail(card.dataset.key);
      });
    });
    const backBtn = el('atlasDetailBack');
    if (backBtn) backBtn.addEventListener('click', closeDetail);
    const prevBtn = el('atlasDetailPrev');
    if (prevBtn) prevBtn.addEventListener('click', () => stepDetail(-1));
    const nextBtn = el('atlasDetailNext');
    if (nextBtn) nextBtn.addEventListener('click', () => stepDetail(1));
    document.addEventListener('keydown', (e) => {
      if (!atlasDetail || !atlasDetail.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeDetail(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepDetail(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepDetail(-1); }
    });

    // 键盘方向键
    atlasViewport.setAttribute('tabindex', '0');
    atlasViewport.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); scrollToCard(aIndex + 1); }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); scrollToCard(aIndex - 1); }
    });

    syncActive();
    render(); // 初始就位：四卡按环形分布，而非堆叠在原点
  }

  /* ==========================================================
     8. 06 滚动照片墙 / DriftWall（原生转译 React Bits）
        ========================================================== */
  (function initDriftWall() {
    const wall = document.getElementById('driftWall');
    if (!wall) return;

    // items：全部替换为用户最新提供的 15 张模特 / 产品图（原画质，无透明底）
    const items = [
      { image:'assets/wall_01.png', title:'尖刺·侧影',   en:'SPIKE / PROFILE',     cutout:false },
      { image:'assets/wall_02.png', title:'星芒·蔚蓝',   en:'AZURE / STARBURST',   cutout:false },
      { image:'assets/wall_03.png', title:'粉晶·罗曼',   en:'ROSE / ROMANCE',      cutout:false },
      { image:'assets/wall_04.png', title:'曜黑·随行',   en:'OBSIDIAN / ON THE GO',cutout:false },
      { image:'assets/wall_05.png', title:'香芋·手持',   en:'LILAC / IN HAND',     cutout:false },
      { image:'assets/wall_06.png', title:'素白·静物',   en:'WHITE / STILL LIFE',  cutout:false },
      { image:'assets/wall_07.png', title:'海岛·蓝调',   en:'BLUE / TONE',         cutout:false },
      { image:'assets/wall_08.png', title:'焦糖·紫调',   en:'CARAMEL / LILAC',     cutout:false },
      { image:'assets/wall_09.png', title:'银辉·曜黑',   en:'SILVER / OBSIDIAN',   cutout:false },
      { image:'assets/wall_10.png', title:'冰蓝·流苏',   en:'ICE BLUE / TASSEL',   cutout:false },
      { image:'assets/wall_11.png', title:'紫藤·流苏',   en:'LILAC / TASSEL',      cutout:false },
      { image:'assets/wall_12.png', title:'雪白·流苏',   en:'WHITE / TASSEL',      cutout:false },
      { image:'assets/wall_13.png', title:'银藤·细节',   en:'SILVER / DETAIL',     cutout:false },
      { image:'assets/wall_14.png', title:'石墨·链饰',   en:'GRAPHITE / CHAIN',    cutout:false },
      { image:'assets/wall_15.png', title:'纯粹·解构',   en:'PURE / EXPLODED',     cutout:false }
    ];

    // props（与用户用法一致）
    const P = {
      tileW:200, tileH:132, gap:18, tilt:22, turn:22, perspective:850,
      depth:120, speed:72, direction:'up', variance:0.45, parallax:0.6,
      lift:64, fade:0.55, dim:0.65, radius:14, roll:0, pauseOnHover:false
    };

    const isMobile = () => window.innerWidth <= 760;
    const colsCount = () => isMobile() ? 3 : 5;

    // 生成列：把 items 轮转分配到各列，每列再复制一份实现无缝循环
    function build() {
      const n = colsCount();
      wall.style.perspective = P.perspective + 'px';
      const track = document.createElement('div');
      track.className = 'drift-wall__track';
      track.style.setProperty('--tilt', P.tilt + 'deg');
      const buckets = Array.from({length:n}, () => []);
      items.forEach((it, i) => buckets[i % n].push(it));
      // 每列保证至少 4 个瓦片填满视口，再复制一份实现无缝循环
      buckets.forEach((b) => {
        const copies = Math.max(2, Math.ceil(4 / b.length));
        const seq = [];
        for (let k=0;k<copies;k++) b.forEach((it)=>seq.push(it));
        b.length = 0; b.push(...seq);
      });

      buckets.forEach((bucket, ci) => {
        const col = document.createElement('div');
        col.className = 'drift-col';
        const set = document.createElement('div');
        set.className = 'drift-col__set';
        bucket.forEach((it, ti) => {
          const tile = document.createElement('div');
          tile.className = 'drift-tile' + (it.cutout ? ' drift-tile--cutout' : '');
          // variance：每个瓦片随机的旋转/深度扰动（确定性，用索引做种子）
          const seed = (ci*7 + ti*13) % 11 / 11;
          const vr = (seed - 0.5) * 2 * P.variance;
          const tz = Math.round((seed - 0.5) * 2 * P.depth * P.variance + ci*4 - n*2);
          const rx = (-P.tilt*0.35 + vr*P.tilt);
          const ry = (P.turn*0.3 + vr*P.turn*0.6) * (ci%2?1:-1);
          tile.style.setProperty('--tz', tz);
          tile.style.setProperty('--rx', rx.toFixed(1)+'deg');
          tile.style.setProperty('--ry', ry.toFixed(1)+'deg');
          tile.dataset.vr = vr.toFixed(3);
          const img = document.createElement('img');
          img.src = it.image; img.alt = it.title; img.loading = 'lazy';
          const zh = document.createElement('span'); zh.className='drift-tile__label'; zh.textContent=it.title;
          const en = document.createElement('span'); en.className='drift-tile__en'; en.textContent=it.en;
          tile.appendChild(img); tile.appendChild(zh); tile.appendChild(en);
          set.appendChild(tile);
        });
        col.appendChild(set);
        // 再复制一份 set，实现整列无缝循环
        const set2 = set.cloneNode(true);
        col.appendChild(set2);
        // CSS animation：向上漂移。距离 = 一个 set 的高度（含 gap），用 JS 精确设 px
        const dur = Math.max(10, (bucket.length*(P.tileH+P.gap)) / P.speed) * 2;
        col.dataset.dur = dur;
        col.style.animation = `driftUp ${dur}s linear infinite`;
        if (ci % 2 === 1) col.style.animationDelay = (-dur/2)+'s';
        track.appendChild(col);
      });

      // 注入 keyframes（用 -50% 因为列内是两份相同 set）
      if (!document.getElementById('driftKeyframes')) {
        const st = document.createElement('style');
        st.id = 'driftKeyframes';
        st.textContent = `@keyframes driftUp{from{transform:translateY(0)}to{transform:translateY(-50%)}}`;
        document.head.appendChild(st);
      }
      wall.innerHTML = '';
      wall.appendChild(track);
      return { track, cols: Array.from(track.querySelectorAll('.drift-col')) };
    }

    let ctx = build();

    // 场景激活时才跑 rAF（省性能）；按瓦片垂直位置更新 dim/fade
    let raf = 0, active = false;
    const scene = document.getElementById('scene-7');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { active = e.isIntersecting && e.intersectionRatio > 0.25; });
    }, { threshold:[0,0.25,0.6] });
    if (scene) io.observe(scene);

    function frame() {
      raf = requestAnimationFrame(frame);
      if (!active) return;
      const wr = wall.getBoundingClientRect();
      const mid = wr.top + wr.height/2;
      const half = wr.height/2;
      wall.querySelectorAll('.drift-tile').forEach((t) => {
        const r = t.getBoundingClientRect();
        const cy = r.top + r.height/2;
        const dist = Math.min(1, Math.abs(cy - mid)/half); // 0(中心)→1(边缘)
        // dim：边缘变暗到 overlayColor
        const d = (P.dim * Math.pow(dist, 1.35)).toFixed(3);
        t.style.setProperty('--dim', d);
        // fade：顶部/底部淡出
        const f = (1 - P.fade * Math.pow(dist, 1.6)).toFixed(3);
        t.style.opacity = f;
        // parallax：视差微移叠加在 --ry/--rx 上（鼠标由 pointermove 提供 --px/--py）
        const px = parseFloat(t.dataset.px||0), py = parseFloat(t.dataset.py||0);
      });
    }
    frame();

    // 鼠标视差：整列轻微旋转 + 瓦片按 parallax 微调
    wall.addEventListener('pointermove', (e) => {
      if (reduceMotion) return;
      const r = wall.getBoundingClientRect();
      const nx = (e.clientX - r.left)/r.width - 0.5;
      const ny = (e.clientY - r.top)/r.height - 0.5;
      if (ctx.track) ctx.track.style.setProperty('--turn-y', (nx*P.parallax*10).toFixed(1)+'deg');
      wall.querySelectorAll('.drift-tile').forEach((t) => {
        const vr = parseFloat(t.dataset.vr||0);
        const ry = (P.turn*0.3 + vr*P.turn*0.6) + nx*P.parallax*8;
        t.style.setProperty('--ry', ry.toFixed(1)+'deg');
      });
    }, { passive:true });
    wall.addEventListener('pointerleave', () => {
      if (ctx.track) ctx.track.style.setProperty('--turn-y','0deg');
    }, { passive:true });

    // 持续流动：指针停留在瓦片上时不再暂停（pauseOnHover 已关闭，任何残留 is-paused 也清除）
    wall.classList.remove('is-paused');

    // 点击瓦片：跳转到对应场景（用 title 映射），无对应则回到封面
    wall.addEventListener('click', (e) => {
      const tile = e.target.closest('.drift-tile');
      if (!tile) return;
      const label = tile.querySelector('.drift-tile__label');
      const map = {
        '尖刺·侧影':2,'星芒·蔚蓝':2,'粉晶·罗曼':2,'银藤·细节':2,
        '香芋·手持':4,'海岛·蓝调':4,'素白·静物':4,'曜黑·随行':4
      };
      const target = map[label?.textContent] || 0;
      const y = scrolly.offsetTop + target * window.innerHeight;
      window.scrollTo({ top:y, behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    // 响应式重建
    let lastCols = colsCount();
    window.addEventListener('resize', () => {
      const c = colsCount();
      if (c !== lastCols) { lastCols = c; ctx = build(); }
    });
  })();

  /* ==========================================================
     9. 01 产品影片：进入视野自动播放 + 音频同步 + 播完重播
        - 触发点：视频页顶端滑到视觉中心上方（滚动进度 pos≈0.55）
        - BGM 在视频音轨内，不静音同步播放；被浏览器自动播放策略
          拦截时先静音播放，并在首次用户手势/点击声音按钮后恢复声音
        - ended 显示重播按钮；下滑离开场景自动暂停，回来可再播
        - 不重新编码、不压缩画质，直接播放 assets/product_intro.mp4
        ========================================================== */
  (function initFilm() {
    const filmScene = document.getElementById('scene-1');
    const filmStage = filmScene && filmScene.querySelector('.film-stage');
    const video = document.getElementById('filmVideo');
    const replayBtn = document.getElementById('filmReplay');
    const soundBtn = document.getElementById('filmSound');
    const soundIcon = soundBtn && soundBtn.querySelector('.film-sound__icon');
    const soundLabel = soundBtn && soundBtn.querySelector('.film-sound__label');
    const scrollyEl = document.getElementById('scrolly');
    if (!filmScene || !filmStage || !video || !scrollyEl) return;

    const ENTER = 0.55;   // 进入触发点
    const LEAVE_LO = 0.4; // 向上离开阈值
    const LEAVE_HI = 1.7; // 向下离开阈值

    let started = false;    // 本次进入是否已触发播放
    let userMuted = false;  // 用户主动静音
    let audioUnlocked = false;
    let gen = 0;            // 代际标记：离开场景后作废未完成的 play promise
    const inZone = () => { const p = posOf(); return p >= ENTER && p < LEAVE_HI; };

    function posOf() {
      // 上限用场景总数，不能钳到 1，否则滚走后仍判定停留在视频页而无法暂停
      return Math.max(0, (window.scrollY - scrollyEl.offsetTop) / window.innerHeight);
    }

    function setSoundUI() {
      if (!soundBtn) return;
      const muted = video.muted;
      if (soundIcon) soundIcon.textContent = muted ? '×' : '♪';
      if (soundLabel) soundLabel.textContent = muted ? '声音关' : '声音开';
      soundBtn.setAttribute('aria-pressed', String(!muted));
    }

    // 统一收口：任何异步 play 完成后都校验代际与位置，已离开则强制暂停
    function settlePlay(myGen) {
      return () => {
        if (myGen !== gen || !started || !inZone()) {
          if (!video.paused) video.pause();
        }
      };
    }

    function tryPlay() {
      const myGen = gen;
      video.muted = userMuted; // 默认有声，追求 BGM 同步
      let p;
      try { p = video.play(); } catch (_) { p = null; }
      if (p && typeof p.then === 'function') {
        const done = settlePlay(myGen);
        p.then(done).catch(() => {
          // 自动播放策略拦截：先静音保证画面播放，等待用户手势解锁声音
          if (!userMuted) {
            video.muted = true;
            let p2;
            try { p2 = video.play(); } catch (_) { p2 = null; }
            if (p2 && typeof p2.then === 'function') { p2.then(settlePlay(myGen)).catch(settlePlay(myGen)); }
          } else {
            settlePlay(myGen)();
          }
        });
      }
      setSoundUI();
    }

    function updateFilm() {
      const pos = posOf();
      if (pos >= ENTER && pos < LEAVE_HI) {
        if (!started) {
          started = true;
          filmStage.classList.remove('is-ended');
          if (video.ended || (isFinite(video.duration) && video.currentTime >= video.duration - 0.12)) {
            try { video.currentTime = 0; } catch (_) {}
          }
          tryPlay();
        }
      } else if (started && (pos < LEAVE_LO || pos >= LEAVE_HI)) {
        started = false;
        gen++; // 作废此前所有 pending 的 play promise
        if (!video.paused) video.pause();
        filmStage.classList.remove('is-ended');
      }
    }

    // 同步读取当前 scrollY，避免 rAF 延迟在 programmatic scroll 下读到过时值
    window.addEventListener('scroll', updateFilm, { passive: true });
    window.addEventListener('resize', updateFilm, { passive: true });

    video.addEventListener('ended', () => filmStage.classList.add('is-ended'));

    if (replayBtn) {
      replayBtn.addEventListener('click', (e) => {
        e.preventDefault();
        filmStage.classList.remove('is-ended');
        try { video.currentTime = 0; } catch (_) {}
        tryPlay();
      });
    }

    if (soundBtn) {
      soundBtn.addEventListener('click', (e) => {
        e.preventDefault();
        userMuted = !userMuted;
        video.muted = userMuted;
        if (!userMuted) {
          audioUnlocked = true;
          const myGen = gen;
          try {
            const p = video.play();
            if (p && typeof p.then === 'function') { p.then(settlePlay(myGen)).catch(settlePlay(myGen)); }
          } catch (_) {}
        }
        setSoundUI();
      });
    }

    // 标题收起 / 展开：点击箭头切换，避免遮挡视频画面；键盘可达（button 原生）
    const filmCaption = document.getElementById('filmCaption');
    const captionToggle = document.getElementById('filmCaptionToggle');
    if (filmCaption && captionToggle) {
      const captionBody = document.getElementById('filmCaptionBody');
      captionToggle.addEventListener('click', (e) => {
        e.preventDefault();
        const collapsed = filmCaption.classList.toggle('is-collapsed');
        captionToggle.setAttribute('aria-expanded', String(!collapsed));
        captionToggle.setAttribute('aria-label', collapsed ? '展开标题' : '收起标题');
        // 展开即时到位（CSS 已设终态），确保任何环境都不卡在中间帧
        if (!collapsed && captionBody) captionBody.getAnimations().forEach((a) => a.cancel());
      });
    }

    // 首次真实手势：若因自动播放策略处于静音，恢复声音以保证 BGM 同步
    function unlockAudio() {
      if (audioUnlocked || userMuted || !video.muted) return;
      audioUnlocked = true;
      video.muted = false;
      setSoundUI();
    }
    window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
    window.addEventListener('keydown', unlockAudio, { once: true, capture: true });

    setSoundUI();
    updateFilm();
  })();
})();
