/* ==========================================================
   SE 2 Charm · 交互逻辑（原生 JS，无依赖）
   ========================================================== */
(function () {
  'use strict';
  const A = window.Art;
  const { SHELLS, ACCENTS, CATALOG, bud, budShell, sleeve, topper, strap, caseMarkup, thumb, tetherPath, face, BUD_D } = A;
  ACCENTS.gold = { name: '流金', hex: '#E2B13C', hidden: true };

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let UID = 0;

  $('#defs').innerHTML = A.DEFS;

  /* ---------------- 状态 ---------------- */
  const BASE_PRICE = 99, BASE_W = 3.8, W_LIMIT = 4.5;
  const KIND_NAME = { sleeve: '耳柄套', topper: '盒顶装饰', strap: '挂饰', tether: '防丢尾巴' };
  const S = { color: 'white', accent: 'coral', sleeve: 'none', topper: 'none', strap: 'none', tether: 'none', sound: true };
  const PRESETS = [
    { id: 'dopamine', name: '多巴胺', en: 'Dopamine', color: 'white', accent: 'coral', sleeve: 'jelly', topper: 'cat', strap: 'cord', tether: 'none' },
    { id: 'pearl', name: '珍珠', en: 'Pearl', color: 'purple', accent: 'pink', sleeve: 'pearl', topper: 'bear', strap: 'pearl', tether: 'none' },
    { id: 'seasalt', name: '海盐', en: 'Sea Salt', color: 'blue', accent: 'mint', sleeve: 'daisy', topper: 'cloud', strap: 'clip', tether: 'rope' },
    { id: 'midnight', name: '夜行', en: 'Midnight', color: 'black', accent: 'butter', sleeve: 'glow', topper: 'star', strap: 'clip', tether: 'rope' },
    { id: 'butter', name: '奶油', en: 'Butter', color: 'white', accent: 'lilac', sleeve: 'bow', topper: 'cloud', strap: 'cord', tether: 'none' }
  ];
  const item = (k, id) => CATALOG[k].find(i => i.id === (id == null ? S[k] : id));
  let userTouched = false;

  function applyTheme() {
    const sh = SHELLS[S.color], st = document.documentElement.style;
    st.setProperty('--c1', sh.c1); st.setProperty('--c2', sh.c2); st.setProperty('--c3', sh.c3);
    st.setProperty('--ink', sh.ink); st.setProperty('--face', sh.face);
    st.setProperty('--accent', ACCENTS[S.accent].hex);
  }

  /* ---------------- 音效 ---------------- */
  let actx;
  function blip(f, d, type, v) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; d = d || .09;
      o.frequency.setValueAtTime(f || 520, t); o.frequency.exponentialRampToValueAtTime((f || 520) * 1.55, t + d);
      g.gain.setValueAtTime(v || .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + .02);
    } catch (e) { /* 忽略 */ }
  }
  const sfx = {
    pop: () => { blip(540, .09, 'sine', .06); setTimeout(() => blip(820, .08, 'sine', .04), 70); },
    click: () => blip(380, .05, 'triangle', .04),
    open: () => { blip(300, .12, 'triangle', .05); setTimeout(() => blip(520, .14, 'sine', .04), 90); },
    ok: () => { blip(660, .1, 'sine', .05); setTimeout(() => blip(990, .16, 'sine', .05), 110); },
    low: () => { blip(260, .2, 'sine', .05); setTimeout(() => blip(200, .26, 'sine', .05), 160); }
  };
  $('#soundBtn').addEventListener('click', e => {
    S.sound = !S.sound; e.currentTarget.setAttribute('aria-pressed', S.sound); if (S.sound) sfx.click();
  });

  /* ---------------- 粒子 ---------------- */
  function burst(x, y, color, n) {
    if (reduce) return;
    const fx = $('#fx'); n = n || 12;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i'); el.className = 'spark';
      const size = 4 + Math.random() * 6;
      el.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${color || 'var(--accent)'};${Math.random() > .6 ? 'border-radius:2px;' : ''}`;
      fx.appendChild(el);
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 60;
      const an = el.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * d - 4}px,${Math.sin(a) * d - 4 + 20}px) rotate(${Math.random() * 360}deg) scale(0)`, opacity: 0 }
      ], { duration: 520 + Math.random() * 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      an.onfinish = () => el.remove();
    }
  }
  function burstAt(el, color, n) {
    if (!el) return; const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, color, n);
  }

  /* ---------------- 装饰槽 ---------------- */
  const DELAY = { sleeve: 0, topper: 140, strap: 280, tether: 80 };
  function pop(g, delay) {
    const c = g.querySelector('.charm'); if (!c || reduce) return;
    c.style.animationDelay = (delay || 0) + 'ms';
    c.classList.remove('pop'); void c.getBoundingClientRect(); c.classList.add('pop');
    c.addEventListener('animationend', function h(e) {
      if (e.target !== c) return; c.classList.remove('pop'); c.style.animationDelay = ''; c.removeEventListener('animationend', h);
    });
  }
  function paintSlots(root, patch, animate) {
    const has = k => patch == null || k in patch;
    if (has('sleeve')) $$('[data-slot="sleeve"]', root).forEach(g => { g.innerHTML = sleeve(S.sleeve); if (animate) pop(g, DELAY.sleeve); });
    if (has('topper')) {
      const t = topper(S.topper);
      $$('[data-slot="topper-back"]', root).forEach(g => { g.innerHTML = t.back; if (animate) pop(g, DELAY.topper); });
      $$('[data-slot="topper-front"]', root).forEach(g => { g.innerHTML = t.front; if (animate) pop(g, DELAY.topper); });
    }
    if (has('strap')) $$('[data-slot="strap"]', root).forEach(g => { g.innerHTML = strap(S.strap); if (animate) pop(g, DELAY.strap); });
    if (has('tether')) $$('[data-slot="tether"]', root).forEach(g => {
      const p = (g.dataset.p || '').split(',').map(Number);
      g.innerHTML = S.tether === 'rope' && p.length >= 4 ? tetherPath(p[0], p[1], p[2], p[3], 130) : '';
      if (animate) pop(g, DELAY.tether);
    });
  }

  const stages = [];
  const subs = [];
  function registerStage(root) { const st = { root }; stages.push(st); paintSlots(root, null, false); return st; }

  function setState(patch, opt) {
    opt = opt || {};
    const changed = {};
    Object.keys(patch).forEach(k => { if (S[k] !== patch[k]) { S[k] = patch[k]; changed[k] = 1; } });
    if (!Object.keys(changed).length) return;
    if (changed.color || changed.accent) applyTheme();
    stages.forEach(st => paintSlots(st.root, changed, !!opt.animate));
    subs.forEach(fn => fn(changed, opt));
  }

  /* ---------------- 电量灯带 ---------------- */
  const SEAM_COL = p => (p >= 60 ? '#2FD38C' : p >= 20 ? '#FFB020' : '#FF4D4D');
  function setSeam(root, pct) {
    $$('.seam', root).forEach(sm => {
      const rect = document.querySelector(`#cpSeam-${sm.dataset.uid} .seam-clip`);
      if (rect) rect.setAttribute('width', (6 + 272 * clamp(pct, 0, 100) / 100).toFixed(1));
      sm.style.setProperty('--seam', SEAM_COL(pct));
    });
  }
  function tween(from, to, dur, cb, done) {
    if (reduce) { cb(to); done && done(); return; }
    const t0 = performance.now();
    (function step(now) {
      const t = clamp((now - t0) / dur, 0, 1); cb(from + (to - from) * ease(t));
      if (t < 1) requestAnimationFrame(step); else done && done();
    })(t0);
  }

  /* ==========================================================
     HERO
     ========================================================== */
  const heroHost = $('#heroStage');
  let heroVisible = true, heroIdx = 0, autoOn = true;

  function buildHero() {
    const uid = 'h' + (++UID);
    let ticks = '';
    for (let i = 0; i < 72; i++) {
      const a = (i * 5) * Math.PI / 180, r1 = 430, r2 = i % 6 === 0 ? 418 : 424;
      ticks += `<line class="tick" x1="${(480 + r1 * Math.cos(a)).toFixed(1)}" y1="${(410 + r1 * Math.sin(a)).toFixed(1)}" x2="${(480 + r2 * Math.cos(a)).toFixed(1)}" y2="${(410 + r2 * Math.sin(a)).toFixed(1)}"/>`;
    }
    heroHost.innerHTML = `
    <svg viewBox="0 0 880 800" role="img" aria-label="可换装的 FreeBuds SE 2 与充电盒概念图">
      <g class="hero-rings"><circle cx="480" cy="410" r="430"/><circle cx="480" cy="410" r="330"/><circle cx="480" cy="410" r="230"/>${ticks}</g>
      <g class="par" style="--d:10"><g transform="translate(296 244) scale(1.3) rotate(-4 170 200)" class="clickable stage-auto" id="heroCase" data-cursor="开合">${caseMarkup(uid, { open: true, budsIn: true })}</g></g>
      <g class="par" style="--d:26"><g class="float-a"><g transform="translate(96 122) scale(1.3) rotate(-28 70 150)" id="heroBudL">${bud('L')}</g></g></g>
    </svg>
    <svg class="callouts" aria-hidden="true"></svg>
    <div class="callout" data-k="sleeve" data-side="t" style="left:2%;top:73%"><i>01</i><b></b><span></span></div>
    <div class="callout" data-k="topper" data-side="b" style="left:30%;top:0.5%"><i>02</i><b></b><span></span></div>
    <div class="callout" data-k="strap" data-side="r" style="left:15%;top:90%"><i>03</i><b></b><span></span></div>
    <div class="callout" data-k="seam" data-side="l" style="right:104px;top:31%;width:150px"><i>04</i><b>缝隙灯带</b><span>按一下，亮几段就是几成电</span></div>`;
    const root = heroHost;
    registerStage(root);
    setSeam(root, 80);
    $('.case', root).classList.add('open');
    $('#heroCase').addEventListener('click', () => {
      const c = $('.case', root); c.classList.toggle('open'); (c.classList.contains('open') ? sfx.open : sfx.click)();
      if (!c.classList.contains('open')) burstAt($('#heroCase'), 'var(--accent)', 6);
    });
    initCallouts();
  }

  function initCallouts() {
    const stage = heroHost, svg = $('.callouts', stage), NS = 'http://www.w3.org/2000/svg';
    const defs = [
      { k: 'sleeve', find: () => $('#heroBudL [data-slot="sleeve"] .charm', stage), anchor: r => [r.left + r.width * .5, r.top + r.height * .5] },
      { k: 'topper', find: () => $('.topper-back .charm', stage) || $('[data-slot="topper-front"] .charm', stage), anchor: r => [r.left + r.width * .22, r.top + r.height * .3] },
      { k: 'strap', find: () => $('[data-slot="strap"] .charm', stage), anchor: r => [r.left + r.width * .5, r.top + r.height * .5] },
      { k: 'seam', find: () => $('.seam', stage), anchor: r => [r.right - 10, r.top + r.height / 2] }
    ];
    defs.forEach(d => {
      d.path = document.createElementNS(NS, 'path'); d.dot = document.createElementNS(NS, 'circle'); d.dot.setAttribute('r', 3.2);
      svg.appendChild(d.path); svg.appendChild(d.dot); d.label = $(`.callout[data-k="${d.k}"]`, stage);
    });
    function frame() {
      if (heroVisible && stage.classList.contains('ready')) {
        const sr = stage.getBoundingClientRect();
        defs.forEach(d => {
          const el = d.find();
          if (!el) { d.path.classList.add('off'); d.dot.classList.add('off'); d.label.classList.add('off'); return; }
          d.path.classList.remove('off'); d.dot.classList.remove('off'); d.label.classList.remove('off');
          const r = el.getBoundingClientRect(); if (!r.width) return;
          const [ax0, ay0] = d.anchor(r), ax = ax0 - sr.left, ay = ay0 - sr.top;
          const lr = d.label.getBoundingClientRect(), side = d.label.dataset.side;
          let ex, ey, p;
          if (side === 't') { ex = lr.left - sr.left + lr.width / 2; ey = lr.top - sr.top - 4; p = `M${ax} ${ay} H${ex} V${ey}`; }
          else if (side === 'b') { ex = lr.left - sr.left + lr.width / 2; ey = lr.bottom - sr.top + 4; p = `M${ax} ${ay} H${ex} V${ey}`; }
          else if (side === 'r') { ex = lr.right - sr.left + 6; ey = lr.top - sr.top + lr.height / 2; p = `M${ax} ${ay} V${ey} H${ex}`; }
          else { ex = lr.left - sr.left - 6; ey = lr.top - sr.top + lr.height / 2; p = `M${ax} ${ay} V${ey} H${ex}`; }
          d.path.setAttribute('d', p); d.dot.setAttribute('cx', ax); d.dot.setAttribute('cy', ay);
        });
      }
      requestAnimationFrame(frame);
    }
    frame();
  }
  function refreshHeroLabels() {
    ['sleeve', 'topper', 'strap'].forEach(k => {
      const l = $(`.callout[data-k="${k}"]`, heroHost), it = item(k);
      $('b', l).textContent = KIND_NAME[k] + ' · ' + it.name; $('span', l).textContent = it.id === 'none' ? '' : it.note;
    });
  }

  /* 预设 */
  function applyPreset(p, source) {
    if (source !== 'auto') { autoOn = false; userTouched = true; }
    setState({ color: p.color, accent: p.accent, sleeve: p.sleeve, topper: p.topper, strap: p.strap, tether: p.tether }, { animate: true });
    sfx.pop();
    setTimeout(() => burstAt($('#heroBudL [data-slot="sleeve"] .charm', heroHost) || $('#heroBudL', heroHost), ACCENTS[p.accent].hex, 10), 500);
  }
  function buildHeroPresets() {
    const host = $('#heroPresets');
    host.innerHTML = PRESETS.map(p => `<button class="hp" data-id="${p.id}" style="--c:${ACCENTS[p.accent].hex}"><i></i>${p.name}</button>`).join('');
    host.addEventListener('click', e => { const b = e.target.closest('.hp'); if (b) { const i = PRESETS.findIndex(p => p.id === b.dataset.id); heroIdx = i; applyPreset(PRESETS[i], 'user'); } });
  }
  setInterval(() => {
    if (!autoOn || !heroVisible || document.hidden || reduce) return;
    heroIdx = (heroIdx + 1) % PRESETS.length; applyPreset(PRESETS[heroIdx], 'auto');
  }, 5600);

  /* ==========================================================
     02 · Charm Lab
     ========================================================== */
  const labHost = $('#labStage');
  let activeKind = 'sleeve';

  function buildLab() {
    const uid = 'l' + (++UID), sc = 1.25;
    const lb = [60 + (140 - 73) * sc, 70 + 272 * sc].map(v => +v.toFixed(1)), rb = [250 + 73 * sc, 70 + 272 * sc].map(v => +v.toFixed(1));
    labHost.insertAdjacentHTML('afterbegin', `
    <svg viewBox="0 0 1000 640" role="img" aria-label="搭配预览舞台">
      <ellipse class="target-ring" data-want="sleeve tether" cx="205" cy="290" rx="210" ry="270"/>
      <ellipse class="target-ring" data-want="topper strap" cx="700" cy="300" rx="260" ry="290"/>
      <g class="par" style="--d:10">
        <g data-slot="tether" data-p="${lb[0]},${lb[1]},${rb[0]},${rb[1]}"></g>
        <g transform="translate(60 70) scale(1.25)">${bud('L')}</g>
        <g transform="translate(250 70) scale(1.25)">${bud('R')}</g>
      </g>
      <g class="par" style="--d:7"><g transform="translate(500 120) scale(1.15)" class="clickable" id="labCase" data-cursor="开合">${caseMarkup(uid, { open: false })}</g></g>
    </svg>`);
    registerStage(labHost);
    setSeam(labHost, 80);
    $('.case', labHost).parentNode.classList.add('stage-auto');
    $('#labCase').addEventListener('click', () => {
      const c = $('.case', labHost); c.classList.toggle('open'); (c.classList.contains('open') ? sfx.open : sfx.click)();
    });

    /* 配色 */
    $('#colorChips').innerHTML = Object.keys(SHELLS).map(k => `<button class="chip" data-k="${k}" style="--c:${SHELLS[k].c2}" aria-label="${SHELLS[k].name}" title="${SHELLS[k].name}"></button>`).join('');
    $('#colorChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; userTouched = autoOn = false; setState({ color: b.dataset.k }); sfx.click(); });
    /* 主色 */
    $('#accentSw').innerHTML = Object.keys(ACCENTS).filter(k => !ACCENTS[k].hidden).map(k => `<button class="sw" data-k="${k}" style="--c:${ACCENTS[k].hex}" aria-label="${ACCENTS[k].name}" title="${ACCENTS[k].name}"></button>`).join('');
    $('#accentSw').addEventListener('click', e => { const b = e.target.closest('.sw'); if (!b) return; userTouched = autoOn = false; setState({ accent: b.dataset.k }); sfx.click(); burstAt(b, ACCENTS[b.dataset.k].hex, 8); });
    /* 预设 */
    $('#presetList').innerHTML = PRESETS.map(p => `<button class="preset" data-id="${p.id}" style="--c:${ACCENTS[p.accent].hex}"><i></i><span>${p.name}<small>${p.en}</small></span></button>`).join('');
    $('#presetList').addEventListener('click', e => { const b = e.target.closest('.preset'); if (b) applyPreset(PRESETS.find(p => p.id === b.dataset.id), 'user'); });
    $('#shuffleBtn').addEventListener('click', shuffle);
    /* 标签页 */
    const tabs = [['sleeve', '耳柄套', '耳机'], ['topper', '盒顶装饰', '盒子'], ['strap', '挂饰', '盒子'], ['tether', '防丢尾巴', '耳机']];
    $('#tabs').innerHTML = tabs.map(t => `<button class="tab${t[0] === activeKind ? ' on' : ''}" role="tab" data-k="${t[0]}">${t[1]}<small>${t[2]}</small></button>`).join('');
    $('#tabs').addEventListener('click', e => { const b = e.target.closest('.tab'); if (!b) return; activeKind = b.dataset.k; $$('.tab').forEach(x => x.classList.toggle('on', x === b)); renderTray(); sfx.click(); });
    renderTray();
  }

  function shuffle() {
    userTouched = autoOn = false;
    const pick = k => { const l = CATALOG[k].filter(i => i.id !== 'none'); return Math.random() < .12 ? 'none' : l[Math.floor(Math.random() * l.length)].id; };
    const colors = Object.keys(SHELLS), acc = Object.keys(ACCENTS).filter(k => !ACCENTS[k].hidden);
    const p = { color: colors[Math.floor(Math.random() * colors.length)], accent: acc[Math.floor(Math.random() * acc.length)], sleeve: pick('sleeve'), topper: pick('topper'), strap: pick('strap'), tether: Math.random() < .4 ? 'rope' : 'none' };
    setState(p, { animate: true });
    sfx.pop(); const b = $('#shuffleBtn'); b.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }], { duration: 320 });
  }

  function slotEl(kind) {
    const s = kind === 'topper' ? '[data-slot="topper-back"] .charm, [data-slot="topper-front"] .charm' : `[data-slot="${kind}"] .charm`;
    return $(s, labHost);
  }
  function applyItem(kind, id) {
    userTouched = autoOn = false;
    setState({ [kind]: id }, { animate: true });
    if (id !== 'none') { sfx.pop(); setTimeout(() => burstAt(slotEl(kind) || labHost, ACCENTS[S.accent].hex, 12), 260); } else sfx.click();
    if (kind === 'topper' || kind === 'strap') { /* 盒子装饰展示开盖效果 */ }
  }

  function renderTray() {
    const tray = $('#tray'), list = CATALOG[activeKind];
    tray.innerHTML = list.map(it => `<button class="tile${S[activeKind] === it.id ? ' on' : ''}" data-id="${it.id}" data-cursor="${it.id === 'none' ? '点击' : '拖我'}" aria-label="${it.name}">${thumb(activeKind, it.id)}<b>${it.name}</b><span>${it.price ? '¥' + it.price.toFixed(1) : '不装饰'}</span></button>`).join('');
    $$('.tile', tray).forEach(t => bindTile(t, activeKind, t.dataset.id));
    const cur = item(activeKind);
    $('#trayNote').textContent = cur.id === 'none' ? (activeKind === 'tether' ? '防丢尾巴：磁吸断开式细绳，连接两只耳机，被勾住会自动脱开。' : '选择一件装饰，或直接拖到舞台上。') : `${cur.name} · ${cur.note}${cur.w ? ' · 单耳 +' + cur.w + 'g' : ' · 不戴在耳朵上，不影响佩戴重量'}`;
  }

  function bindTile(tile, kind, id) {
    tile.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.pointerType === 'touch') return;
      const sx = e.clientX, sy = e.clientY; let ghost = null, dragging = false;
      const move = ev => {
        if (!dragging && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) {
          dragging = true; tile.classList.add('grab'); labHost.classList.add('dragging');
          $$('.target-ring', labHost).forEach(r => r.classList.toggle('want', r.dataset.want.split(' ').includes(kind)));
          ghost = document.createElement('div'); ghost.className = 'drag-ghost'; ghost.innerHTML = thumb(kind, id); document.body.appendChild(ghost);
          $('.reticle').classList.add('drag');
        }
        if (dragging) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; }
      };
      const up = ev => {
        window.removeEventListener('pointermove', move);
        if (dragging) {
          tile.classList.remove('grab'); labHost.classList.remove('dragging'); ghost.remove(); $('.reticle').classList.remove('drag');
          const r = labHost.getBoundingClientRect();
          if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) applyItem(kind, id);
          tile._skip = true; setTimeout(() => (tile._skip = false), 0);
        }
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up, { once: true });
    });
    tile.addEventListener('click', () => { if (tile._skip) return; applyItem(kind, id); });
  }

  /* 汇总 */
  const priceNow = { v: BASE_PRICE };
  function totals() {
    let price = BASE_PRICE, w = BASE_W;
    ['sleeve', 'topper', 'strap', 'tether'].forEach(k => { const it = item(k); price += it.price; w += it.w; });
    return { price: +price.toFixed(1), w: +w.toFixed(1) };
  }
  function refreshSummary() {
    const t = totals();
    tween(priceNow.v, t.price, 450, v => { $('#sumPrice').textContent = Number.isInteger(+v.toFixed(1)) ? Math.round(v) : v.toFixed(1); priceNow.v = v; });
    $('#sumList').innerHTML = ['sleeve', 'topper', 'strap', 'tether'].map(k => { const it = item(k); return `<li class="${it.id === 'none' ? 'zero' : ''}"><span>${KIND_NAME[k]}</span><b>${it.id === 'none' ? '—' : it.name + ' ¥' + it.price}</b></li>`; }).join('');
    $('#sumW').textContent = t.w.toFixed(1) + ' g';
    const f = clamp((t.w - BASE_W) / (W_LIMIT - BASE_W), 0, 1) * 100;
    const mf = $('#meterFill'); mf.style.width = f + '%'; mf.style.background = f > 85 ? 'var(--orange)' : 'var(--green)';
    $('#meterState').textContent = t.w <= W_LIMIT ? '舒适区' : '偏重';
    $('#pillPrice').textContent = '¥' + (Number.isInteger(t.price) ? t.price : t.price.toFixed(1));
    $('#pillW').textContent = '单耳 ' + t.w.toFixed(1) + 'g';
  }
  function refreshChips() {
    $$('#colorChips .chip').forEach(c => c.classList.toggle('on', c.dataset.k === S.color));
    $$('#accentSw .sw').forEach(c => c.classList.toggle('on', c.dataset.k === S.accent));
    const cur = PRESETS.find(p => ['color', 'accent', 'sleeve', 'topper', 'strap', 'tether'].every(k => p[k] === S[k]));
    $$('#presetList .preset').forEach(b => b.classList.toggle('on', !!cur && b.dataset.id === cur.id));
    $$('#heroPresets .hp').forEach(b => b.classList.toggle('on', !!cur && b.dataset.id === cur.id));
  }
  subs.push(ch => { refreshSummary(); refreshChips(); renderTray(); refreshHeroLabels(); });

  /* ==========================================================
     01 · 设计 / 产品诊断
     ========================================================== */
  const PROBLEMS = [
    { n: '01', t: '高性价比', d: '本体不涨价，装饰 ¥9.9 起。零花钱就能换一整个季节的心情。', pin: [83.8, 52.8], pl: '¥99 级本体', go: '#specs' },
    { n: '02', t: '设备切换', d: '切换不该是一次设置，而是看得见的动作——弹窗里的小盒子会转头看向新设备。', pin: [20.8, 62.5], pl: '手机 ⇄ 平板', go: '#popups' },
    { n: '03', t: '防丢', d: '显眼的颜色、夜里会发光、被勾住会脱开的防丢尾巴。三层保险，不增加佩戴负担。', pin: [14.8, 40.1], pl: '耳柄 · 最易掉落', go: '#lost' },
    { n: '04', t: '佩戴', d: '装饰只出现在耳柄外侧；耳包、出声口、麦克风孔一律不动，外观却能被一眼认出。', pin: [26.2, 33.5], pl: '耳柄外侧装饰区', go: '#comfort' },
    { n: '05', t: '电量可见', d: '盒盖缝隙变成五段灯带，不用掏手机，一眼知道还剩多少。', pin: [25, 86.8], pl: '单颗 LED → 灯带', go: '#power' },
    { n: '06', t: '弹窗再设计', d: '配对成功、设备切换、低电量，三个时刻三种表情，小盒子替你说话。', pin: [48.1, 41.4], pl: '系统弹窗', go: '#popups' }
  ];
  function buildAudit() {
    $('#cards').innerHTML = PROBLEMS.map((p, i) => `<button class="pcard" data-i="${i}" data-cursor="前往"><span class="n">${p.n}</span><h3>${p.t}</h3><p>${p.d}</p><span class="go">查看方案 →</span></button>`).join('');
    $('#pins').innerHTML = PROBLEMS.map((p, i) => `<span class="pin" data-i="${i}" style="left:${p.pin[0]}%;top:${p.pin[1]}%"><em>${p.n} ${p.pl}</em></span>`).join('');
    let cur = -1, hover = false, vis = false;
    const set = i => { cur = i; $$('.pcard').forEach((c, j) => c.classList.toggle('on', j === i)); $$('.pin').forEach((c, j) => c.classList.toggle('on', j === i)); };
    $$('.pcard').forEach((c, i) => {
      c.addEventListener('pointerenter', () => { hover = true; set(i); });
      c.addEventListener('focus', () => { hover = true; set(i); });
      c.addEventListener('pointerleave', () => { hover = false; });
      c.addEventListener('click', () => { sfx.click(); document.querySelector(PROBLEMS[i].go).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });
    });
    new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { threshold: .3 }).observe($('#audit'));
    setInterval(() => { if (!vis || hover) return; set((cur + 1) % PROBLEMS.length); }, 2800);
    set(0);
  }

  /* ==========================================================
     03 · 舒适 / 结构（滚动驱动）
     ========================================================== */
  const cm = { host: $('#comfortStage'), sec: $('#comfort') };
  function buildComfort() {
    const s = 1.7, ox = 30, oy = 40, P = (x, y) => [ox + s * x, oy + s * y];
    const h = P(125, 50), snd = P(30, 62), mic = P(68, 240), stemR = P(91, 176), stemBot = P(72, 262), grv = P(90, 164);
    cm.host.innerHTML = `
    <svg viewBox="0 0 800 780" preserveAspectRatio="xMidYMid meet" role="img" aria-label="耳机装饰区与禁区示意、装饰套爆炸图">
      <defs><clipPath id="cpHead"><rect x="0" y="0" width="140" height="118"/></clipPath><clipPath id="cpStem"><rect x="0" y="132" width="140" height="132"/></clipPath></defs>
      <g id="cmBud" transform="translate(${ox} ${oy}) scale(${s})">
        ${budShell()}
        <path class="zone-hatch" d="${BUD_D}" fill="url(#pHatch)" clip-path="url(#cpHead)"/>
        <path class="zone-hatch" d="${BUD_D}" fill="none" stroke="#F4793E" stroke-width="1.2" clip-path="url(#cpHead)"/>
        <path class="zone-ok" d="${BUD_D}" fill="#3A6B5A" fill-opacity=".2" stroke="#3A6B5A" stroke-width="1.2" stroke-dasharray="4 3" clip-path="url(#cpStem)"/>
        <g class="z-groove" fill="none" stroke="#F4793E" stroke-width=".9"><path d="M51 163 Q71 170 91 163"/><path d="M51 189 Q71 196 90 189"/></g>
        <circle cx="68" cy="240" r="5" fill="none" stroke="#F4793E" stroke-width="1" class="z-label"/>
        <g id="cmBand" transform="translate(72 176)"></g><g id="cmDecor" transform="translate(72 176)"></g>
      </g>
      <g class="dim">
        <g class="z-label l0"><path d="M${h[0] + 10} ${h[1]} H470"/><circle cx="${h[0] + 10}" cy="${h[1]}" r="3" fill="#F4793E"/>
          <text x="482" y="${h[1] - 2}">贴耳禁区 · NO-CHARM ZONE</text><text class="gray" x="482" y="${h[1] + 16}">耳包 · 贴耳面 · 出声口：0 改动</text>
          <path d="M${snd[0] - 4} ${snd[1] + 2} H10" opacity="0"/>
          <path d="M${mic[0] + 12} ${mic[1]} H470"/><circle cx="${mic[0] + 8}" cy="${mic[1]}" r="3" fill="#F4793E"/>
          <text x="482" y="${mic[1] - 2}">拾音孔 · 避让</text><text class="gray" x="482" y="${mic[1] + 16}">装饰带终止于孔位上方</text></g>
        <g class="z-label l1"><path d="M${stemR[0] + 10} ${stemR[1]} H470" stroke="#3A6B5A"/><circle cx="${stemR[0] + 10}" cy="${stemR[1]}" r="3" fill="#3A6B5A"/>
          <text x="482" y="${stemR[1] - 2}" style="fill:#3A6B5A">装饰区 · CHARM ZONE</text><text class="gray" x="482" y="${stemR[1] + 16}">耳柄下段外侧 · 设计值 约 Ø8 × 12 mm</text></g>
        <g class="z-label l2" id="cmL2">
          <path id="cmAxis" d="M${P(72, 176)[0]} ${P(72, 176)[1]} L${P(72 + 190, 176 + 78)[0]} ${P(72 + 190, 176 + 78)[1]}" stroke-dasharray="3 4"/>
          <text id="t1" x="0" y="0">① 装饰件 · CHARM</text><text id="t2" x="0" y="0">② 硅胶卡扣套 · CLIP SLEEVE</text>
          <text x="${grv[0] + 80}" y="${grv[1] - 40}">③ 耳柄浅槽 0.3 mm</text><path d="M${grv[0] + 4} ${grv[1] - 6} L${grv[0] + 74} ${grv[1] - 44}"/><circle cx="${grv[0] + 4}" cy="${grv[1] - 6}" r="3" fill="#F4793E"/>
          <text x="${stemBot[0] + 90}" y="${stemBot[1] + 62}">④ 耳柄本体 · 原机不变</text><path d="M${stemBot[0] + 8} ${stemBot[1] + 42} L${stemBot[0] + 84} ${stemBot[1] + 58}"/><circle cx="${stemBot[0] + 8}" cy="${stemBot[1] + 42}" r="3" fill="#F4793E"/>
        </g>
      </g>
    </svg>`;
    renderParts();
    cm.p = -1; cm.e = -1;
    updateComfort();
  }
  function renderParts() {
    const id = S.sleeve === 'none' ? 'jelly' : S.sleeve, p = A.sleeveParts(id); if (!p || !$('#cmBand')) return;
    $('#cmBand').innerHTML = p.band; $('#cmDecor').innerHTML = p.decor;
  }
  function updateComfort() {
    const r = cm.sec.getBoundingClientRect(), total = r.height - innerHeight, p = clamp(-r.top / total, 0, 1);
    if (Math.abs(p - cm.p) < .0008) return; cm.p = p;
    const step = p < .22 ? 0 : p < .45 ? 1 : 2, e = ease(clamp((p - .46) / .36, 0, 1));
    $$('#steps li').forEach((li, i) => li.classList.toggle('on', i === step));
    const q = (sel, o) => $$(sel, cm.host).forEach(el => (el.style.opacity = o));
    q('.zone-hatch', step === 0 ? 1 : step === 1 ? .28 : .1);
    q('.zone-ok', step === 0 ? 0 : step === 1 ? 1 : Math.max(.15, 1 - e));
    q('.l0', step === 0 ? 1 : 0); q('.l1', step === 1 ? 1 : 0); q('.l2', step === 2 ? clamp(e * 1.6 - .2, 0, 1) : 0);
    q('.z-groove', step === 0 ? 0 : step === 1 ? .5 : 1);
    q('.z-label:not(.l0):not(.l1):not(.l2)', step === 0 ? 1 : 0);
    const band = $('#cmBand'), decor = $('#cmDecor');
    if (band) {
      band.setAttribute('transform', `translate(${72 + 98 * e} ${176 + 40 * e}) scale(${1 + .5 * e})`);
      decor.setAttribute('transform', `translate(${72 + 196 * e} ${176 + 80 * e}) scale(${1 + .55 * e})`);
      const s = 1.7, ox = 30, oy = 40;
      const t1 = $('#t1'), t2 = $('#t2');
      t1.setAttribute('x', ox + s * (72 + 196) - 40); t1.setAttribute('y', oy + s * (176 + 80) + 88);
      t2.setAttribute('x', ox + s * (72 + 98) - 70); t2.setAttribute('y', oy + s * (176 + 40) - 66);
      const axis = $('#cmAxis'); axis.style.opacity = clamp(e * 2, 0, 1);
    }
  }

  /* ==========================================================
     04 · 防丢
     ========================================================== */
  function buildLost() {
    const dots = (seed) => { let s = '', r = seed; for (let i = 0; i < 26; i++) { r = (r * 9301 + 49297) % 233280; const x = r / 233280 * 300; r = (r * 9301 + 49297) % 233280; const y = 300 + r / 233280 * 100; s += `<circle class="floor-dot" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2 + (r % 5)).toFixed(0)}"/>`; } return s; };
    const floor = seed => `<rect class="floor-a" x="-20" y="300" width="340" height="110"/><rect class="floor-b" x="-20" y="300" width="340" height="14"/>${dots(seed)}<line class="gnd-line" x1="-20" x2="320" y1="300" y2="300" stroke="#C9C8C3"/>`;
    const ear = `<path d="M118 70 C106 40 142 22 160 42 C172 56 164 72 156 82 C150 90 146 98 138 98" fill="none" stroke="#C5C4BF" stroke-width="3" stroke-linecap="round"/><path d="M134 54 C142 52 148 60 144 68" fill="none" stroke="#C5C4BF" stroke-width="2" stroke-linecap="round"/><text x="150" y="18" text-anchor="middle" font-size="9" letter-spacing="1.5" fill="#9a9a95" font-family="Helvetica Neue,Arial">EAR</text>`;
    const budT = 'translate(106 66) scale(.62)';
    const cards = [
      { n: '01', t: '原装耳机', d: '白色耳机掉在浅色地面——能找到，但要找很久。', svg: `${floor(7)}${ear}<g class="bud-fall" id="f1"><g transform="${budT}"><g class="bud-body">${budShell()}</g></g></g><circle class="scan" id="scan1" cx="170" cy="330" r="30"/>`, res: 'r1', cls: 'bad' },
      { n: '02', t: '彩色 / 夜光耳柄套', d: '一圈亮色，让它在地上自己“说话”。关灯后夜光圈继续发亮。', svg: `${floor(21)}${ear}<g class="bud-fall" id="f2"><g transform="${budT}"><g class="bud-body">${budShell()}</g><g class="sleeve-live" transform="translate(72 176)">${sleeve('jelly')}</g></g></g><g id="pings" transform="translate(179 340)"><circle class="ping" r="14"/><circle class="ping" r="14"/><circle class="ping" r="14"/></g>`, res: 'r2', cls: 'good' },
      { n: '03', t: '防丢小尾巴', d: '磁吸断开式细绳连接两只耳机。掉下来，也只是晃一晃。', svg: `${floor(5)}${ear}<g class="pend" id="f3"><line class="cord" x1="150" y1="44" x2="150" y2="180" stroke="var(--accent)" stroke-width="2.6" stroke-dasharray="1 0" style="stroke:var(--accent);transform-origin:150px 44px;transform:scaleY(.1);transition:transform .5s cubic-bezier(.5,0,1,.6)"/><circle cx="150" cy="44" r="5" fill="#fff" stroke="var(--accent)" stroke-width="2"/><g class="pend-drop"><g transform="${budT}"><g class="bud-body">${budShell()}</g></g></g></g>`, res: 'r3', cls: 'good' }
    ];
    $('#lostGrid').innerHTML = cards.map(c => `<article class="lost-card"><div class="lost-head"><span class="n">${c.n}</span><h3>${c.t}</h3><p>${c.d}</p></div><svg viewBox="0 0 300 400" role="img" aria-label="${c.t}掉落演示">${c.svg}</svg><div class="lost-res"><span id="${c.res}l">等待松手…</span><b id="${c.res}">—</b></div></article>`).join('');
    let timers = [];
    const clear = () => { timers.forEach(clearTimeout); timers.forEach(clearInterval); timers = []; };
    function reset() {
      clear();
      $$('#lostGrid .go').forEach(e => e.classList.remove('go'));
      const cord = $('#f3 .cord'); cord.style.transform = 'scaleY(.1)';
      [['r1', '等待松手…', '—'], ['r2', '等待松手…', '—'], ['r3', '等待松手…', '—']].forEach(a => { $('#' + a[0] + 'l').textContent = a[1]; const b = $('#' + a[0]); b.textContent = a[2]; b.className = ''; });
    }
    function drop() {
      reset(); void document.body.offsetHeight; sfx.click();
      ['#f1', '#f2'].forEach(s => $(s).classList.add('go'));
      $('#f3').classList.add('go'); $('#f3 .pend-drop').classList.add('go'); $('#f3 .cord').style.transform = 'scaleY(1)';
      $('#scan1').classList.add('go'); $$('#pings .ping').forEach(p => p.classList.add('go'));
      const setRes = (id, label, val, cls) => { $('#' + id + 'l').textContent = label; const b = $('#' + id); b.textContent = val; b.className = cls || ''; };
      setRes('r1', '松手后寻找…', '00:00'); setRes('r2', '松手后寻找…', '00:00'); setRes('r3', '松手后…', '…');
      timers.push(setTimeout(() => sfx.low(), 500), setTimeout(() => { setRes('r3', '被尾巴接住 · 没有落地', '0 s', 'good'); sfx.ok(); burstAt($('#f3 .pend-drop'), 'var(--accent)', 10); }, 620));
      timers.push(setTimeout(() => sfx.click(), 700));
      timers.push(setTimeout(() => {
        const t0 = performance.now(), iv = setInterval(() => {
          const t = clamp((performance.now() - t0) / 2600, 0, 1), sec = Math.round(t * 38);
          $('#r1').textContent = '00:' + String(sec).padStart(2, '0');
          if (t >= 1) { clearInterval(iv); setRes('r1', '示意：翻遍了才找到', '38 s', 'bad'); }
        }, 60); timers.push(iv);
        setRes('r2', '一眼就看到 · 示意', '2 s', 'good'); sfx.ok(); burstAt($('#f2'), 'var(--accent)', 14);
      }, 1750));
    }
    $('#dropBtn').addEventListener('click', drop);
    $('#resetDrop').addEventListener('click', () => { reset(); sfx.click(); });
    $('#nightSw').addEventListener('change', e => { $('#lost').classList.toggle('night', e.target.checked); sfx.click(); });
  }

  /* ==========================================================
     05 · 电量
     ========================================================== */
  const pw = { uid: 'p' + (++UID), pct: 80, charging: false, timer: null, host: $('#powerStage') };
  function buildPower() {
    pw.host.innerHTML = `<svg viewBox="-30 -125 400 440" role="img" aria-label="带缝隙灯带的充电盒">
      <g id="pwCase" class="clickable" data-cursor="按一下">${caseMarkup(pw.uid, { open: false })}</g></svg>`;
    registerStage(pw.host); setPower(80, false);
    $('#pwCase').addEventListener('click', press);
    const range = $('#pwRange');
    range.addEventListener('input', () => { setPower(+range.value, false); });
    $('#pwChips').innerHTML = [100, 70, 40, 15, 5].map(v => `<button class="pchip" data-v="${v}">${v}%</button>`).join('');
    $('#pwChips').addEventListener('click', e => { const b = e.target.closest('.pchip'); if (!b) return; stopCharge(); setPower(+b.dataset.v, true); sfx.click(); });
    $('#pwPress').addEventListener('click', press);
    $('#pwOpen').addEventListener('click', e => { const c = $('.case', pw.host), on = c.classList.toggle('open'); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.querySelector('span').textContent = on ? '关盖' : '开盖'; (on ? sfx.open : sfx.click)(); });
    $('#pwCharge').addEventListener('click', e => { pw.charging ? stopCharge() : startCharge(); });
  }
  function setPower(p, anim) {
    const from = pw.pct; p = clamp(Math.round(p), 0, 100);
    const apply = v => {
      pw.pct = v; setSeam(pw.host, v);
      $('#pwPct').textContent = Math.round(v); $('#pwHours').textContent = '≈ ' + Math.round(v * .4) + ' 小时可听';
      $('#pwRange').value = Math.round(v); $('#pwRange').style.setProperty('--p', Math.round(v) + '%');
      const col = SEAM_COL(v);
      $$('#newBar i').forEach((i, idx) => { i.classList.toggle('on', v > idx * 20); i.style.setProperty('--c', col); });
      $('#newBar').classList.toggle('low', v < 20);
      const led = $$('#oldLed i')[0]; led.classList.toggle('on', true); led.style.setProperty('--c', v >= 20 ? '#2FD38C' : '#FF4D4D');
      $$('.pchip').forEach(c => c.classList.toggle('on', +c.dataset.v === Math.round(v)));
      const ld = $('.led', pw.host); if (ld) ld.setAttribute('fill', pw.charging ? '#FFB020' : '#3DDC84');
    };
    if (anim) tween(from, p, 700, apply); else apply(p);
    $('.case', pw.host).classList.toggle('lowbat', p < 20);
  }
  function press() {
    sfx.click(); const target = pw.pct; stopCharge();
    tween(0, target, 900, v => { setSeam(pw.host, v); });
    for (let i = 0; i < 5; i++) if (target > i * 20) setTimeout(() => blip(420 + i * 90, .07, 'sine', .04), 180 * i + 100);
  }
  function startCharge() {
    if (pw.pct >= 100) setPower(8, false);
    pw.charging = true; $('#pwCharge').setAttribute('aria-pressed', 'true'); $('#pwCharge span').textContent = '充电中…'; sfx.open();
    pw.timer = setInterval(() => { if (pw.pct >= 100) { stopCharge(); sfx.ok(); burstAt($('.case', pw.host), '#2FD38C', 16); return; } setPower(pw.pct + 1, false); }, 90);
  }
  function stopCharge() {
    pw.charging = false; clearInterval(pw.timer); $('#pwCharge').setAttribute('aria-pressed', 'false'); $('#pwCharge span').textContent = '充电中';
    const ld = $('.led', pw.host); if (ld) ld.setAttribute('fill', '#3DDC84');
  }

  /* ==========================================================
     06 · 弹窗
     ========================================================== */
  const POPS = [
    { id: 'pair', n: '01', t: '蓝牙配对成功', d: '开盖即连。盒子睁眼、耳机弹出，三个电量并排一眼看清。', pts: ['盒盖打开 = 连接动作的开始', '左 / 右 / 盒 三处电量并排', '主按钮只有一个：完成'] },
    { id: 'switch', n: '02', t: '设备切换成功', d: '耳机像小球一样跳到新设备，歌不断，0 秒断点。', pts: ['看得见的“跳”：从哪来、到哪去', '盒子的眼睛转向新设备', '显示正在续播的内容'] },
    { id: 'low', n: '03', t: '低电量提醒', d: '不是警告，而是“有点困了”。用液面和表情替代红色感叹号。', pts: ['电量用液面表达，直觉可读', '低于 20% 才出现，不打扰', '主操作：放回充电盒'] }
  ];
  const pp = { i: 0, mode: 'new', auto: true, visible: false, timer: null };
  function miniCase(expr, o) {
    const uid = 'm' + (++UID);
    return { uid, html: `<svg viewBox="${o.vb || '-10 -40 360 370'}" aria-hidden="true">${caseMarkup(uid, Object.assign({ face: expr }, o))}</svg>` };
  }
  function mountMini(root, battery) {
    paintSlots(root, { topper: 1, sleeve: 1 }, false);
    $$('[data-slot="topper-front"]', root).forEach(g => (g.innerHTML = ''));
    setSeam(root, battery);
  }
  const devIcon = {
    phone: '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M10.5 18.5h3" stroke-linecap="round"/></svg>',
    tab: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.6"/><path d="M10.5 17h3" stroke-linecap="round"/></svg>'
  };
  function popHTML(id, mode) {
    if (mode === 'old') {
      if (id === 'pair') return `<div class="pop-old"><i></i><div><b>FreeBuds SE 2</b><span>已连接</span></div></div>`;
      if (id === 'switch') return `<div class="pop-old"><i></i><div><b>已切换到“平板”</b><span>耳机已连接到该设备</span></div></div>`;
      return `<div class="pop-dim"></div><div class="pop-old center"><b>电量不足</b><span>右耳电量低于 20%，请及时充电。</span><button>好</button></div>`;
    }
    if (id === 'pair') {
      const m = miniCase('happy', { budsIn: true, vb: '-10 -190 360 520' });
      return `<div class="pop pop-pair"><div class="mascot" style="width:158px"><span class="ring"></span><span class="ring"></span>${m.html}</div>
        <h4>连上了</h4><p class="p-sub">SE 2 Charm · 已与“我的手机”配对</p>
        <div class="p-bats"><div class="p-bat">左耳<b>92%</b><i><s style="--w:92%"></s></i></div><div class="p-bat">右耳<b>90%</b><i><s style="--w:90%"></s></i></div><div class="p-bat">充电盒<b>80%</b><i><s style="--w:80%"></s></i></div></div>
        <button class="p-btn">完成</button></div>`;
    }
    if (id === 'switch') {
      const m = miniCase('swap', { vb: '0 10 340 310' });
      return `<div class="pop pop-switch">
        <div class="sw-row"><div class="dev from">${devIcon.phone}</div><div class="sw-line"></div><div class="sw-bud" style="width:20px;height:42px;margin-top:-21px"><svg viewBox="0 0 140 290">${bud('R')}</svg></div><div class="dev to">${devIcon.tab}</div></div>
        <div style="display:flex;gap:12px;align-items:center"><div class="mascot" style="width:62px;flex:none">${m.html}</div><div><div class="sw-title">已切换到“平板”</div><div class="sw-sub"><span class="wave-bars"><i></i><i></i><i></i><i></i></span>《晚风》续播中</div></div></div></div>`;
    }
    const m = miniCase('sleepy', { water: .14, vb: '-10 -40 360 370' });
    return `<div class="pop-dim"></div><div class="pop pop-low"><div class="mascot">${m.html}</div>
      <h4>有点困了</h4><p class="p-sub">右耳只剩 12% · 还能听约 40 分钟</p>
      <button class="p-btn">放回充电盒</button><button class="p-link">稍后提醒</button></div>`;
  }
  function showPop(i) {
    pp.i = i; const p = POPS[i], layer = $('#popLayer');
    layer.innerHTML = popHTML(p.id, pp.mode);
    if (pp.mode === 'new') {
      const st = { root: layer }; mountMini(layer, p.id === 'low' ? 12 : 80);
      if (p.id === 'pair') { const c = $('.case', layer); setTimeout(() => c.classList.add('open'), 420); setTimeout(sfx.ok, 600); }
      if (p.id === 'switch') setTimeout(sfx.open, 650);
      if (p.id === 'low') { $('.case', layer).classList.add('lowbat'); setTimeout(sfx.low, 300); }
    } else sfx.click();
    $$('.pitem').forEach((b, j) => { b.classList.toggle('on', j === i); const bar = $('.bar', b); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; });
    $$('#popDots i').forEach((d, j) => d.classList.toggle('on', j === i));
  }
  function buildPopups() {
    $('#popList').innerHTML = POPS.map((p, i) => `<button class="pitem" data-i="${i}" data-cursor="播放" style="--dur:5.6s"><span class="n">${p.n}</span><h3>${p.t}</h3><p>${p.d}</p><ul>${p.pts.map(x => `<li>${x}</li>`).join('')}</ul><i class="bar"></i></button>`).join('');
    $('#popDots').innerHTML = POPS.map(() => '<i></i>').join('');
    $('#popList').addEventListener('click', e => { const b = e.target.closest('.pitem'); if (!b) return; pp.auto = false; showPop(+b.dataset.i); $$('.pitem .bar').forEach(x => (x.style.display = 'none')); });
    $('#popMode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pp.mode = b.dataset.mode; $$('#popMode button').forEach(x => x.classList.toggle('on', x === b)); showPop(pp.i); });
    const d = new Date(), hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    $('#clock').textContent = hh; $('#lockTime').textContent = hh;
    $('#lockDate').textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 星期' + '日一二三四五六'[d.getDay()];
    new IntersectionObserver(es => {
      pp.visible = es[0].isIntersecting;
      if (pp.visible && !pp.started) { pp.started = true; showPop(0); }
    }, { threshold: .35 }).observe($('#phone'));
    setInterval(() => { if (!pp.visible || !pp.auto || document.hidden) return; showPop((pp.i + 1) % POPS.length); }, 5600);
    subs.push(ch => { if (pp.started && (ch.color || ch.accent || ch.topper || ch.sleeve) && pp.mode === 'new') { const l = $('#popLayer'); mountMini(l, POPS[pp.i].id === 'low' ? 12 : 80); } });
  }

  /* ==========================================================
     07 · 规格 / 价格 / 盲盒
     ========================================================== */
  function buildSpecs() {
    const base = [['型号', 'FreeBuds SE 2'], ['佩戴方式', '半入耳式'], ['单耳重量', '3.8 g（±0.2）'], ['充电盒重量', '约 33 g'], ['发声单元', '10 mm 动圈'], ['蓝牙', '5.3'], ['续航', '单次 9 h · 含盒 40 h'], ['防护', '耳机 IP54（防尘 / 防水溅）'], ['充电接口', 'USB-C'], ['通话', '双麦 · 通话降噪'], ['配色', '陶瓷白 · 海岛蓝 · 香芋紫 · 曜石黑'], ['参考到手价', '约 ¥99（概念基准）']];
    $('#specBase').innerHTML = base.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('');
    const charm = [['耳柄套 · 单耳增重', '+0.3 ~ +0.5 g', '含防丢尾巴合计 ≤ +0.7 g'], ['安装方式', '硅胶卡扣 + 0.3 mm 浅槽', '无磁铁 · 无胶水 · 徒手更换'], ['避让区域', '出声口 / 麦克风孔 / 贴耳面', '0 改动'], ['盒顶装饰', '磁吸卡槽', '随盒盖开合'], ['电量灯带', '盒盖缝隙 · 5 段 × 20%', '绿 / 琥珀 / 红，低电量呼吸'], ['挂孔', '盒体左下角', '登山扣 / 彩绳 / 珍珠链通用'], ['防丢尾巴', '磁吸断开式细绳', '被勾住自动脱开'], ['单件装饰', '¥9.9 起', '概念定价'], ['Starter Kit', '¥29.9', '耳柄套 + 盒顶 + 挂饰'], ['盲盒', '¥12.9', '3% 隐藏款']];
    $('#specCharm').innerHTML = charm.map(r => `<tr><th>${r[0]}</th><td>${r[1]}<em>${r[2]}</em></td></tr>`).join('');
    const kit = [['sleeve', 'jelly', '果冻圈 × 1 对'], ['topper', 'cloud', '云朵盒顶 × 1'], ['strap', 'clip', '登山扣 × 1']];
    $('#kitItems').innerHTML = kit.map(k => `<div class="kit-item">${thumb(k[0], k[1])}<b>${item(k[0], k[1]).name}</b><span>${k[2]}</span></div>`).join('') + `<div class="kit-item plus"><div><b>20+</b><span>更多款式陆续上新</span></div></div>`;
  }

  function buildBox() {
    const host = $('#boxStage');
    host.innerHTML = `<div class="mystery" id="mystery" data-cursor="拆开" role="button" tabindex="0" aria-label="拆盲盒">
      <svg viewBox="0 0 220 240"><ellipse cx="110" cy="222" rx="80" ry="9" fill="#000" opacity=".12"/>
        <rect x="30" y="96" width="160" height="124" rx="16" style="fill:var(--accent)"/><rect x="30" y="96" width="160" height="124" rx="16" fill="url(#gGlossV)"/>
        <text x="110" y="180" text-anchor="middle" font-size="64" font-weight="700" fill="#fff" fill-opacity=".92" font-family="Helvetica Neue,Arial">?</text>
        <g class="lid"><rect x="20" y="62" width="180" height="46" rx="14" fill="#161616"/><rect x="20" y="62" width="180" height="46" rx="14" fill="url(#gGlossV)" opacity=".25"/><rect x="100" y="62" width="20" height="46" style="fill:var(--accent)"/><text x="110" y="92" text-anchor="middle" font-size="11" letter-spacing="3" fill="#fff" font-family="Helvetica Neue,Arial" font-weight="700" style="display:none">CHARM</text></g>
      </svg></div>
      <div class="reveal-card" id="revCard"></div>`;
    const m = $('#mystery'), card = $('#revCard');
    let busy = false, last = null;
    function roll() {
      const r = Math.random(), ssr = r < .03, rare = r < .28;
      const kinds = ['sleeve', 'topper', 'strap'], k = kinds[Math.floor(Math.random() * 3)];
      let pool = CATALOG[k].filter(i => i.id !== 'none');
      if (ssr) pool = pool.filter(i => ['pearl', 'bow', 'cat', 'clip'].includes(i.id)).length ? pool.filter(i => ['pearl', 'bow', 'cat', 'clip'].includes(i.id)) : pool;
      const it = pool[Math.floor(Math.random() * pool.length)];
      const acc = ssr ? 'gold' : Object.keys(ACCENTS).filter(a => !ACCENTS[a].hidden)[Math.floor(Math.random() * 5)];
      return { k, it, acc, rar: ssr ? 'SSR · 隐藏款' : rare ? 'R · 稀有' : 'N · 日常', ssr };
    }
    function open() {
      if (busy) return; busy = true; sfx.click();
      card.classList.remove('show', 'ssr'); m.classList.remove('open'); m.classList.add('shake');
      setTimeout(() => {
        m.classList.remove('shake'); m.classList.add('open'); last = roll(); sfx.pop();
        const hex = ACCENTS[last.acc].hex;
        card.style.setProperty('--accent', hex); card.classList.toggle('ssr', last.ssr);
        card.innerHTML = `<div class="rar ${last.ssr ? 'ssr' : ''}">${last.rar}</div>${thumb(last.k, last.it.id)}<h4>${last.it.name}</h4><p>${KIND_NAME[last.k]} · ${ACCENTS[last.acc].name}</p><button class="btn primary" id="wearIt"><span>穿上它</span></button><button class="btn ghost" id="again"><span>再开一个</span></button>`;
        setTimeout(() => card.classList.add('show'), 220);
        const r = m.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 80, hex, last.ssr ? 30 : 18);
        if (last.ssr) setTimeout(() => { burst(r.left + r.width / 2, r.top + 40, '#E2B13C', 26); sfx.ok(); }, 300);
        $('#wearIt').addEventListener('click', () => {
          userTouched = autoOn = false; setState({ [last.k]: last.it.id, accent: last.acc }, { animate: true });
          document.getElementById('lab').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); sfx.ok();
        });
        $('#again').addEventListener('click', () => { card.classList.remove('show'); m.classList.remove('open'); busy = false; setTimeout(open, 350); });
        busy = false;
      }, 720);
    }
    m.addEventListener('click', open); m.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    $('#boxBtn').addEventListener('click', open);
  }

  /* ==========================================================
     通用：滚动、光标、视差、入场
     ========================================================== */
  function buildMarquee() {
    const names = []; ['sleeve', 'topper', 'strap', 'tether'].forEach(k => CATALOG[k].forEach(i => { if (i.id !== 'none') names.push(i.name + ' ' + i.en); }));
    const one = '<span>' + names.join('</span><span>') + '</span>';
    $('#marquee').innerHTML = one + one;
  }
  function initScroll() {
    const bar = $('.progress i'), nav = $('#nav'), pill = $('#buildPill');
    const links = $$('.nav-links a'), secs = links.map(a => $(a.getAttribute('href')));
    let ticking = false;
    function on() {
      const h = document.documentElement, sc = h.scrollTop / (h.scrollHeight - innerHeight);
      bar.style.transform = `scaleY(${clamp(sc, 0, 1)})`;
      nav.classList.toggle('solid', h.scrollTop > 40);
      pill.classList.toggle('show', h.scrollTop > innerHeight * .8);
      let cur = -1; secs.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top < innerHeight * .45) cur = i; });
      links.forEach((a, i) => a.classList.toggle('on', i === cur));
      updateComfort(); ticking = false;
    }
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(on); } }, { passive: true });
    addEventListener('resize', on); on();
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
    $$('.reveal').forEach(el => io.observe(el));
    new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; }, { threshold: 0 }).observe($('.hero'));
  }
  function initCursor() {
    if (!fine) return;
    const r = $('.reticle'), lab = $('span', r); let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y;
    document.documentElement.classList.add('has-reticle');
    addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY; r.classList.add('on');
      const t = e.target.closest && e.target.closest('a,button,.tile,.clickable,input,label,.pcard,.pitem,[data-cursor]');
      r.classList.toggle('hot', !!t);
      lab.textContent = t ? (t.dataset.cursor || (t.tagName === 'A' ? '前往' : t.tagName === 'INPUT' ? '拖动' : '点击')) : '';
    });
    document.addEventListener('pointerleave', () => r.classList.remove('on'));
    (function loop() { x += (tx - x) * .28; y += (ty - y) * .28; r.style.transform = `translate3d(${x}px,${y}px,0)`; requestAnimationFrame(loop); })();
  }
  function initParallax() {
    const bind = (trigger, host) => {
      trigger.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); host.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5) * 2); host.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5) * 2); });
      trigger.addEventListener('pointerleave', () => { host.style.setProperty('--px', 0); host.style.setProperty('--py', 0); });
    };
    bind($('.hero'), heroHost); bind(labHost, labHost);
  }

  /* ---------------- 启动 ---------------- */
  applyTheme();
  buildHero(); buildHeroPresets(); buildLab(); buildAudit(); buildComfort(); buildLost(); buildPower(); buildPopups(); buildSpecs(); buildBox(); buildMarquee();
  subs.push(ch => { if (ch.sleeve) renderParts(); });
  refreshSummary(); refreshChips(); refreshHeroLabels();
  initScroll(); initCursor(); initParallax();

  /* 开场：先是素颜耳机，随后装饰依次“落”上去 */
  setTimeout(() => { applyPreset(PRESETS[0], 'auto'); setTimeout(() => heroHost.classList.add('ready'), 900); }, reduce ? 0 : 900);
  /* 小彩蛋：在耳机上敲出“Charm” */
  window.addEventListener('keydown', e => { if (e.key === 'r' && e.altKey) shuffle(); });
})();
