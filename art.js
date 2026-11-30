/* ==========================================================
   SE 2 Charm · 矢量产品与装饰件（全部为内联 SVG）
   坐标系：
   - 耳机 bud：局部 140 x 290，耳柄中心约 (72,176)
   - 充电盒 case：局部 340 x 340，盒体 y 40~300，盒盖缝 y=118
   ========================================================== */
(function (w) {
  'use strict';

  /* ---------- 配色 ---------- */
  const SHELLS = {
    white:  { name: '陶瓷白', c1: '#FFFFFF', c2: '#F1F1EF', c3: '#D3D4D7', ink: '#8D8E93', face: '#2B2B2B' },
    blue:   { name: '海岛蓝', c1: '#E4EFFC', c2: '#BCD4F2', c3: '#8DAFDC', ink: '#5F7FAB', face: '#2B3A55' },
    purple: { name: '香芋紫', c1: '#EEE8F9', c2: '#D6C9EB', c3: '#AE9BCE', ink: '#7F6CA3', face: '#3A2F55' },
    black:  { name: '曜石黑', c1: '#5A5D64', c2: '#36383D', c3: '#1E1F23', ink: '#8C8F97', face: '#F2F2F0' }
  };
  const ACCENTS = {
    coral:  { name: '珊瑚橘', hex: '#FF7A45' },
    mint:   { name: '薄荷绿', hex: '#4FD1A5' },
    lilac:  { name: '鸢尾紫', hex: '#9A86FF' },
    butter: { name: '奶油黄', hex: '#FFCF4D' },
    pink:   { name: '蜜桃粉', hex: '#FF8FB1' }
  };

  /* ---------- 装饰目录（价格/重量为概念设定） ---------- */
  const CATALOG = {
    sleeve: [
      { id: 'none',  name: '无', en: 'None', price: 0, w: 0 },
      { id: 'jelly', name: '果冻圈', en: 'Jelly', price: 12.9, w: 0.3, note: '半透明硅胶，软糯 Q 弹' },
      { id: 'glow',  name: '夜光圈', en: 'Glow', price: 15.9, w: 0.3, note: '蓄光材料，掉在黑处也会发亮' },
      { id: 'pearl', name: '珍珠环', en: 'Pearl', price: 19.9, w: 0.5, note: '树脂珍珠串，通勤也精致' },
      { id: 'bow',   name: '蝴蝶结', en: 'Bow', price: 14.9, w: 0.4, note: '缎面质感，轻到忘记它在' },
      { id: 'daisy', name: '小雏菊', en: 'Daisy', price: 14.9, w: 0.4, note: '立体软胶花，春天随身带' }
    ],
    topper: [
      { id: 'none',  name: '无', en: 'None', price: 0, w: 0 },
      { id: 'cat',   name: '猫耳盒顶', en: 'Cat Ears', price: 16.9, w: 0, note: '磁吸卡槽，开盖时跟着盒盖一起抬起' },
      { id: 'bear',  name: '熊耳盒顶', en: 'Bear Ears', price: 16.9, w: 0, note: '圆润软胶，防刮又可爱' },
      { id: 'cloud', name: '云朵盒顶', en: 'Cloud', price: 12.9, w: 0, note: '带小表情，弹窗里的它就是这一只' },
      { id: 'star',  name: '星星贴纸', en: 'Stickers', price: 9.9, w: 0, note: '可撕可换的亮面贴纸' }
    ],
    strap: [
      { id: 'none',  name: '无', en: 'None', price: 0, w: 0 },
      { id: 'pearl', name: '珍珠链', en: 'Pearl Chain', price: 19.9, w: 0, note: '短链，挂包挂钥匙都好看' },
      { id: 'cord',  name: '彩绳毛球', en: 'Pom Cord', price: 12.9, w: 0, note: '一眼就能在包底找到' },
      { id: 'clip',  name: '登山扣', en: 'Carabiner', price: 9.9, w: 0, note: '一扣挂包，防丢兜底' }
    ],
    tether: [
      { id: 'none', name: '无', en: 'None', price: 0, w: 0 },
      { id: 'rope', name: '防丢尾巴', en: 'Tether', price: 12.9, w: 0.2, note: '磁吸断开式细绳，被勾住会自动脱开' }
    ]
  };

  /* ---------- 工具 ---------- */
  function star(cx, cy, R, r, n) {
    n = n || 5;
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const rad = i % 2 ? r : R;
      p.push((cx + rad * Math.cos(a)).toFixed(2) + ',' + (cy + rad * Math.sin(a)).toFixed(2));
    }
    return p.join(' ');
  }
  const FILL_A = 'style="fill:var(--accent)"';
  const STROKE_A = 'style="stroke:var(--accent)"';

  /* ---------- 全局渐变 / 滤镜 ---------- */
  const DEFS = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="gShell" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" style="stop-color:var(--c1)"/><stop offset=".55" style="stop-color:var(--c2)"/><stop offset="1" style="stop-color:var(--c3)"/>
  </linearGradient>
  <linearGradient id="gLidIn" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" style="stop-color:var(--c3)"/><stop offset="1" style="stop-color:var(--c2)"/>
  </linearGradient>
  <linearGradient id="gInner" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#26272b"/><stop offset="1" stop-color="#3b3d43"/>
  </linearGradient>
  <linearGradient id="gGlossV" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="gShade" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/>
  </linearGradient>
  <linearGradient id="gSheenH" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="gMetal" cx=".35" cy=".3" r=".8">
    <stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#C9CCD2"/><stop offset="1" stop-color="#7B7F88"/>
  </radialGradient>
  <radialGradient id="gPearl" cx=".35" cy=".3" r=".8">
    <stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#F4EEF2"/><stop offset="1" stop-color="#C9BFC7"/>
  </radialGradient>
  <filter id="fGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="fSoft" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>
  <pattern id="pHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <line x1="0" y1="0" x2="0" y2="7" stroke="#F4793E" stroke-width="1.2" stroke-opacity=".85"/>
  </pattern>
</defs></svg>`;

  /* ---------- 耳机 ---------- */
  const BUD_D = 'M70 6 C100 4 126 22 126 54 C126 80 112 98 97 106 Q92 110 92 120 C90 160 88 220 84 270 C83 287 63 287 62 270 C58 220 52 160 50 120 Q50 110 45 105 C22 97 10 78 12 52 C14 24 40 8 70 6Z';

  function budShell() {
    return `
    <path d="${BUD_D}" fill="url(#gShell)"/>
    <path d="${BUD_D}" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="1"/>
    <path d="M28 42 C26 28 40 16 58 13" stroke="#fff" stroke-opacity=".8" stroke-width="5" stroke-linecap="round" fill="none"/>
    <path d="M60 128 C58 170 58 212 63 256" stroke="#fff" stroke-opacity=".5" stroke-width="3.4" stroke-linecap="round" fill="none"/>
    <path d="M86 128 C85 170 84 215 80 256" stroke="#000" stroke-opacity=".07" stroke-width="5" stroke-linecap="round" fill="none"/>
    <path d="M34 40 C28 52 32 70 46 78" stroke="#141414" stroke-width="5.5" stroke-linecap="round" fill="none"/>
    <circle cx="73" cy="272" r="8" fill="url(#gMetal)"/><circle cx="73" cy="272" r="3.2" fill="#3a3c41"/>
    <circle cx="68" cy="240" r="1.6" fill="#000" fill-opacity=".35"/>`;
  }

  /* side: 'L' | 'R' ; 内含耳柄套插槽 */
  function bud(side) {
    const flip = side === 'L' ? 'transform="translate(140 0) scale(-1 1)"' : '';
    const lx = side === 'L' ? 68 : 72;
    return `<g class="bud" data-side="${side}">
      <g ${flip}>${budShell()}<g class="slot" data-slot="sleeve" transform="translate(72 176)"></g></g>
      <g style="fill:var(--ink);stroke:var(--ink)"><circle cx="${lx}" cy="214" r="5.2" fill="none" stroke-opacity=".55" stroke-width=".8"/>
      <text x="${lx}" y="216.6" font-size="6.6" text-anchor="middle" fill-opacity=".7" stroke="none" font-family="Helvetica Neue,Arial,sans-serif">${side}</text></g>
    </g>`;
  }

  /* ---------- 耳柄套（以 (0,0) 为耳柄中心） ---------- */
  function sleeveParts(id) {
    switch (id) {
      case 'jelly':
        return {
          band: `<rect x="-23" y="-15" width="46" height="30" rx="14" ${FILL_A}/>`,
          decor: `<rect x="-23" y="-15" width="46" height="30" rx="14" fill="url(#gGlossV)"/>
                  <path d="M-16 -7.5 Q-15 -11.5 -7 -12" stroke="#fff" stroke-opacity=".9" stroke-width="2.4" stroke-linecap="round" fill="none"/>
                  <path d="M-20 7 Q0 15 20 7" stroke="#000" stroke-opacity=".14" stroke-width="3" stroke-linecap="round" fill="none"/>`
        };
      case 'glow':
        return {
          band: `<rect x="-23" y="-15" width="46" height="30" rx="14" fill="#B5F7D3"/>`,
          decor: `<rect x="-23" y="-15" width="46" height="30" rx="14" fill="url(#gGlossV)"/>
                  <rect x="-18" y="-10" width="36" height="20" rx="10" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.2"/>
                  <path d="M-20 7 Q0 15 20 7" stroke="#2c8f62" stroke-opacity=".2" stroke-width="3" stroke-linecap="round" fill="none"/>`
        };
      case 'pearl': {
        let p = '';
        [-17.6, 17.6, -8.8, 8.8, 0].forEach(function (x) {
          const y = -1 + 4 * (1 - Math.pow(x / 22, 2));
          p += `<circle cx="${x}" cy="${y.toFixed(2)}" r="5.5" fill="url(#gPearl)" stroke="#000" stroke-opacity=".12" stroke-width=".6"/>
                <circle cx="${(x - 1.7).toFixed(2)}" cy="${(y - 1.9).toFixed(2)}" r="1.3" fill="#fff"/>`;
        });
        return {
          band: `<path d="M-22 -1 Q0 7 22 -1" ${STROKE_A} stroke-width="2.8" fill="none" stroke-linecap="round"/>`,
          decor: p
        };
      }
      case 'bow': {
        const loop = 'M0 0 C-6 -16 -28 -17 -28 -2 C-28 13 -8 12 0 0Z';
        return {
          band: `<rect x="-21" y="-5" width="42" height="10" rx="5" ${FILL_A}/>`,
          decor: `<g>
            <path d="M-2 5 L-14 22 L-6 19.5 L-1.5 24Z" ${FILL_A} stroke="#000" stroke-opacity=".12" stroke-width=".8" stroke-linejoin="round"/>
            <path d="M2 5 L14 22 L6 19.5 L1.5 24Z" ${FILL_A} stroke="#000" stroke-opacity=".12" stroke-width=".8" stroke-linejoin="round"/>
            <path d="${loop}" ${FILL_A} stroke="#000" stroke-opacity=".14" stroke-width=".8"/>
            <path d="${loop}" transform="scale(-1 1)" ${FILL_A} stroke="#000" stroke-opacity=".14" stroke-width=".8"/>
            <path d="${loop}" fill="url(#gGlossV)" opacity=".6"/><path d="${loop}" transform="scale(-1 1)" fill="url(#gGlossV)" opacity=".6"/>
            <path d="M-6 -2 Q-16 -6 -22 -3 M6 -2 Q16 -6 22 -3" stroke="#000" stroke-opacity=".14" stroke-width="1" fill="none" stroke-linecap="round"/>
            <rect x="-5.5" y="-7" width="11" height="14" rx="4.5" ${FILL_A} stroke="#000" stroke-opacity=".18" stroke-width=".8"/>
            <rect x="-5.5" y="-7" width="11" height="14" rx="4.5" fill="#fff" opacity=".22"/></g>`
        };
      }
      case 'daisy': {
        let pet = '';
        for (let i = 0; i < 8; i++) {
          pet += `<ellipse cx="0" cy="-6.6" rx="3.9" ry="6.4" fill="#fff" stroke="#000" stroke-opacity=".12" stroke-width=".7" transform="rotate(${i * 45})"/>`;
        }
        let pet2 = '';
        for (let i = 0; i < 6; i++) {
          pet2 += `<ellipse cx="0" cy="-4.4" rx="2.6" ry="4.3" fill="#fff" stroke="#000" stroke-opacity=".12" stroke-width=".6" transform="rotate(${i * 60})"/>`;
        }
        return {
          band: `<rect x="-22" y="-6" width="44" height="12" rx="6" ${FILL_A}/>`,
          decor: `<g transform="translate(-13 5)">${pet2}<circle r="3" fill="#FFC83D"/></g>
                  <g transform="translate(8 -2)">${pet}<circle r="4.6" fill="#FFC83D"/><circle cx="-1.3" cy="-1.5" r="1.3" fill="#fff" opacity=".8"/></g>`
        };
      }
      default:
        return null;
    }
  }
  function sleeve(id) {
    const p = sleeveParts(id);
    if (!p) return '';
    return `<g class="charm ${id === 'glow' ? 'glowy' : ''}">${p.band}${p.decor}</g>`;
  }

  /* ---------- 盒顶装饰（盒体坐标） ---------- */
  function topper(id) {
    switch (id) {
      case 'cat': {
        const ear = `<path d="M68 58 L72 8 L124 50Z" ${FILL_A} ${STROKE_A} stroke-width="12" stroke-linejoin="round"/>
                     <path d="M79 44 L81 22 L99 41Z" fill="#fff" fill-opacity=".6" stroke="#fff" stroke-opacity=".6" stroke-width="6" stroke-linejoin="round"/>`;
        return { back: `<g class="charm">${ear}<g transform="translate(340 0) scale(-1 1)">${ear}</g></g>`, front: '' };
      }
      case 'bear': {
        const ear = `<circle cx="84" cy="50" r="28" ${FILL_A}/><circle cx="84" cy="50" r="14" fill="#fff" fill-opacity=".55"/>`;
        return { back: `<g class="charm">${ear}<g transform="translate(340 0) scale(-1 1)">${ear}</g></g>`, front: '' };
      }
      case 'cloud':
        return {
          back: `<g class="charm" transform="translate(170 0)">
            <g ${FILL_A}><circle cx="-36" cy="36" r="22"/><circle cx="0" cy="16" r="30"/><circle cx="37" cy="36" r="22"/><rect x="-36" y="34" width="73" height="24"/></g>
            <path d="M-20 4 Q-8 -6 8 -6" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round" fill="none"/>
            <circle cx="-10" cy="28" r="2.8" fill="#2B2B2B"/><circle cx="10" cy="28" r="2.8" fill="#2B2B2B"/>
            <path d="M-4 33 Q0 37 4 33" stroke="#2B2B2B" stroke-width="2" fill="none" stroke-linecap="round"/>
            <circle cx="-19" cy="33" r="4" fill="#fff" fill-opacity=".5"/><circle cx="19" cy="33" r="4" fill="#fff" fill-opacity=".5"/></g>`,
          front: ''
        };
      case 'star':
        return {
          back: '',
          front: `<g class="charm">
            <polygon points="${star(90, 84, 17, 7.4)}" ${FILL_A} stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
            <polygon points="${star(252, 70, 11, 4.8)}" fill="#fff" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" style="stroke:var(--accent)"/>
            <polygon points="${star(228, 98, 7, 3.1)}" ${FILL_A} stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
            <circle cx="58" cy="102" r="3.6" ${FILL_A}/><circle cx="270" cy="96" r="2.6" fill="#fff" stroke="#000" stroke-opacity=".12"/></g>`
        };
      default:
        return { back: '', front: '' };
    }
  }

  /* ---------- 挂饰（以挂孔 (0,0) 为原点向下） ---------- */
  function strap(id) {
    let inner = '';
    if (id === 'pearl') {
      let pts = [], pearls = '';
      for (let i = 0; i < 7; i++) {
        const x = 5 * Math.sin(i * 0.95), y = 14 + i * 11.5;
        pts.push([x, y]);
      }
      const d = 'M0 6 ' + pts.map(function (p) { return 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
      pts.forEach(function (p, i) {
        const r = i === 6 ? 8.4 : 5.2;
        const y = i === 6 ? p[1] + 4 : p[1];
        pearls += `<circle cx="${p[0].toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="url(#gPearl)" stroke="#000" stroke-opacity=".12" stroke-width=".6"/>
                   <circle cx="${(p[0] - r * 0.3).toFixed(1)}" cy="${(y - r * 0.34).toFixed(1)}" r="${(r * 0.24).toFixed(1)}" fill="#fff"/>`;
      });
      inner = `<path d="${d}" stroke="#C9A24A" stroke-width="1.2" fill="none"/>${pearls}
               <polygon points="${star(0, 96, 7, 3.1)}" ${FILL_A}/>`;
    } else if (id === 'cord') {
      inner = `<path d="M0 6 C-12 28 13 48 0 70" ${STROKE_A} stroke-width="3.6" fill="none" stroke-linecap="round"/>
               <path d="M0 6 C-12 28 13 48 0 70" stroke="#fff" stroke-opacity=".75" stroke-width="3.6" fill="none" stroke-dasharray="2.4 5.6"/>
               <circle cx="0" cy="84" r="15" ${FILL_A}/>
               <circle cx="0" cy="84" r="13" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-dasharray="1.6 3"/>
               <circle cx="-4.5" cy="79" r="4.5" fill="#fff" fill-opacity=".4"/>`;
    } else if (id === 'clip') {
      inner = `<path d="M-7.5 9 H7.5 A7 7 0 0 1 7.5 23 H-7.5 A7 7 0 0 1 -7.5 9Z" fill="none" stroke="url(#gMetal)" stroke-width="3.6"/>
               <path d="M-8 20 L-3 23" stroke="#7B7F88" stroke-width="1.4"/>
               <path d="M0 29 V38" stroke="#9EA2AB" stroke-width="2"/>
               <rect x="-10" y="38" width="20" height="26" rx="6" ${FILL_A}/>
               <rect x="-10" y="38" width="20" height="26" rx="6" fill="url(#gGlossV)"/>
               <circle cx="0" cy="46" r="2.6" fill="#fff" fill-opacity=".85"/>
               <path d="M-4 54 H4 M-4 58 H2" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>`;
    } else {
      return '';
    }
    return `<g class="charm"><g class="swing">${inner}</g></g>`;
  }

  /* ---------- 充电盒 ---------- */
  const BODY = 'M90 40 H250 C300 40 320 70 320 120 V220 C320 275 295 300 240 300 H100 C45 300 20 275 20 220 V120 C20 70 40 40 90 40Z';
  const SEAM = 'M36 118 H304';

  function seam(uid) {
    return `<g class="seam" data-uid="${uid}">
      <path d="${SEAM}" stroke="#000" stroke-opacity=".14" stroke-width="1.2" fill="none"/>
      <g class="seam-light">
        <path d="${SEAM}" pathLength="100" stroke="#000" stroke-opacity=".08" stroke-width="3.8" stroke-dasharray="18.4 2" fill="none"/>
        <g clip-path="url(#cpSeam-${uid})">
          <path d="${SEAM}" pathLength="100" stroke-width="8" stroke-dasharray="18.4 2" fill="none" filter="url(#fGlow)" opacity=".75" style="stroke:var(--seam)"/>
          <path d="${SEAM}" pathLength="100" stroke-width="3.8" stroke-dasharray="18.4 2" fill="none" style="stroke:var(--seam)"/>
        </g>
      </g></g>`;
  }

  function face(expr) {
    const ink = 'style="stroke:var(--face)"';
    const fill = 'style="fill:var(--face)"';
    if (expr === 'sleepy') {
      return `<g class="face sleepy">
        <path d="M120 86 H138 M202 86 H220" ${ink} stroke-width="4.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="170" cy="101" rx="5.5" ry="3.6" ${fill}/>
        <g class="zz" ${fill} font-family="Helvetica Neue,Arial" font-weight="700" font-style="italic"><text x="236" y="70" font-size="17">z</text><text x="252" y="56" font-size="12">z</text></g>
        <circle cx="106" cy="98" r="7" fill="#FF7A7A" fill-opacity=".35"/><circle cx="234" cy="98" r="7" fill="#FF7A7A" fill-opacity=".35"/></g>`;
    }
    if (expr === 'swap') {
      return `<g class="face swap">
        <circle cx="130" cy="86" r="10" fill="#fff" stroke="#000" stroke-opacity=".15"/><circle cx="210" cy="86" r="10" fill="#fff" stroke="#000" stroke-opacity=".15"/>
        <g class="pupils"><circle cx="130" cy="86" r="5" fill="#2B2B2B"/><circle cx="210" cy="86" r="5" fill="#2B2B2B"/></g>
        <path d="M158 102 Q170 110 182 102" ${ink} stroke-width="3.6" stroke-linecap="round" fill="none"/></g>`;
    }
    return `<g class="face happy">
      <path d="M120 90 Q130 76 140 90 M200 90 Q210 76 220 90" ${ink} stroke-width="4.4" stroke-linecap="round" fill="none"/>
      <path d="M156 98 Q170 114 184 98" ${ink} stroke-width="4" stroke-linecap="round" fill="none"/>
      <circle cx="106" cy="98" r="7" fill="#FF7A7A" fill-opacity=".38"/><circle cx="234" cy="98" r="7" fill="#FF7A7A" fill-opacity=".38"/></g>`;
  }

  /* o: { open, budsIn, face, uid } */
  function caseMarkup(uid, o) {
    o = o || {};
    const cls = o.open ? ' open' : '';
    return `
    <defs>
      <clipPath id="cpTop-${uid}"><rect x="0" y="-10" width="340" height="128"/></clipPath>
      <clipPath id="cpBase-${uid}"><rect x="0" y="118" width="340" height="200"/></clipPath>
      <clipPath id="cpSeam-${uid}"><rect class="seam-clip" x="30" y="100" width="278" height="36"/></clipPath>
      <clipPath id="cpBodyW-${uid}"><path d="${BODY}"/></clipPath>
    </defs>
    <ellipse cx="170" cy="314" rx="140" ry="13" fill="#000" opacity=".17" filter="url(#fSoft)"/>
    <g class="case${cls}" data-uid="${uid}">
      <g class="topper-back lid-ride" data-slot="topper-back"></g>
      <g class="lid-back">
        <path d="M20 240 V120 C20 70 40 40 90 40 H250 C300 40 320 70 320 120 V240Z" transform="translate(170 0) scale(.9 1) translate(-170 0)" fill="url(#gLidIn)"/>
        <path d="M44 240 V122 C44 84 60 62 96 62 H244 C280 62 296 84 296 122 V240Z" transform="translate(170 0) scale(.9 1) translate(-170 0)" fill="#000" fill-opacity=".07"/>
        <path d="M70 52 C90 44 130 43 160 44" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round" fill="none"/>
      </g>
      <g class="cavity">
        <ellipse cx="170" cy="118" rx="146" ry="17" fill="url(#gInner)"/>
        <ellipse cx="170" cy="118" rx="146" ry="17" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.5"/>
      </g>
      ${o.budsIn ? `<g class="buds-in"><g transform="translate(132 -142)">${bud('R')}</g></g>` : ''}
      <g class="base">
        <g clip-path="url(#cpBase-${uid})">
          <path d="${BODY}" fill="url(#gShell)"/>
          <path d="${BODY}" fill="url(#gShade)"/>
          <path d="M34 150 C30 214 46 268 84 286" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round" fill="none"/>
          <path d="M310 160 C312 220 296 266 262 288" stroke="#000" stroke-opacity=".05" stroke-width="10" stroke-linecap="round" fill="none"/>
          <path d="${BODY}" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="1"/>
        </g>
        <path d="M24 118 H316" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>
      </g>
      ${o.water != null ? `<g clip-path="url(#cpBodyW-${uid})"><g clip-path="url(#cpBase-${uid})"><g transform="translate(0 ${(300 - o.water * 182).toFixed(1)})"><path class="water" d="M-120 0 Q-90 -9 -60 0 T0 0 T60 0 T120 0 T180 0 T240 0 T300 0 T360 0 T420 0 V220 H-120Z" style="fill:var(--accent)" fill-opacity=".55"/></g></g></g>` : ''}
      <g class="lid-front">
        <g clip-path="url(#cpTop-${uid})">
          <path d="${BODY}" fill="url(#gShell)"/>
          <path d="M48 76 C66 54 110 50 150 52" stroke="#fff" stroke-opacity=".7" stroke-width="6" stroke-linecap="round" fill="none"/>
          <path d="${BODY}" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="1"/>
        </g>
        <g data-slot="topper-front"></g>
        ${o.face ? face(o.face) : ''}
      </g>
      ${seam(uid)}
      <text x="170" y="190" text-anchor="middle" font-size="25" font-weight="500" letter-spacing="2.6" font-family="Helvetica Neue,Arial,sans-serif" style="fill:var(--ink)" fill-opacity=".78">HUAWEI</text>
      <g class="led-wrap"><circle cx="170" cy="272" r="9" fill="#3DDC84" opacity=".3" filter="url(#fGlow)"/><circle class="led" cx="170" cy="272" r="3.4" fill="#3DDC84"/></g>
      <g class="strap-anchor" transform="translate(52 280)">
        <g data-slot="strap"></g>
        <rect x="-5" y="-4" width="10" height="8" rx="4" fill="#000" fill-opacity=".18"/>
        <circle r="6" fill="none" stroke="url(#gMetal)" stroke-width="2.2"/>
      </g>
    </g>`;
  }

  /* ---------- 缩略图 ---------- */
  function thumb(kind, id) {
    if (id === 'none') {
      return `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="17" fill="none" stroke="#9A9A9A" stroke-width="1.4" stroke-dasharray="3 4"/><path d="M30 50 L50 30" stroke="#9A9A9A" stroke-width="1.4"/></svg>`;
    }
    if (kind === 'sleeve') {
      const p = sleeveParts(id);
      return `<svg viewBox="-40 -32 80 64" aria-hidden="true"><rect x="-17" y="-40" width="34" height="80" rx="12" fill="url(#gShell)" stroke="#000" stroke-opacity=".1"/>${p.band}${p.decor}</svg>`;
    }
    if (kind === 'topper') {
      const t = topper(id);
      return `<svg viewBox="6 -34 328 160" aria-hidden="true">${t.back}<path d="${BODY}" fill="url(#gShell)" stroke="#000" stroke-opacity=".1"/>${t.front}<path d="M24 118 H316" stroke="#000" stroke-opacity=".14"/></svg>`;
    }
    if (kind === 'strap') {
      return `<svg viewBox="-36 -8 72 112" aria-hidden="true"><circle r="6" fill="none" stroke="url(#gMetal)" stroke-width="2.2"/>${strap(id)}</svg>`;
    }
    if (kind === 'tether') {
      return `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M14 18 C16 70 64 70 66 18" ${STROKE_A} stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="40" cy="58" r="4" fill="url(#gPearl)" stroke="#000" stroke-opacity=".15"/>
        <rect x="8" y="10" width="12" height="16" rx="5" fill="url(#gShell)" stroke="#000" stroke-opacity=".15"/><rect x="60" y="10" width="12" height="16" rx="5" fill="url(#gShell)" stroke="#000" stroke-opacity=".15"/></svg>`;
    }
    return '';
  }

  /* ---------- 防丢尾巴（两点之间的细绳） ---------- */
  function tetherPath(x1, y1, x2, y2, sag) {
    sag = sag == null ? 140 : sag;
    const d = `M${x1} ${y1} C${x1 + 6} ${y1 + sag}, ${x2 - 6} ${y2 + sag}, ${x2} ${y2}`;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag * 0.75;
    return `<g class="charm"><path d="${d}" ${STROKE_A} stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <path d="${d}" stroke="#fff" stroke-opacity=".55" stroke-width="3.2" fill="none" stroke-dasharray="2 6"/>
      <circle cx="${mx}" cy="${my}" r="5.4" fill="url(#gPearl)" stroke="#000" stroke-opacity=".15"/>
      <rect x="${mx - 11}" y="${my - 20}" width="22" height="8" rx="4" fill="#2A2B2F" opacity=".85"/></g>`;
  }

  w.Art = { SHELLS, ACCENTS, CATALOG, DEFS, BODY, BUD_D, bud, budShell, sleeve, sleeveParts, topper, strap, caseMarkup, seam, face, thumb, tetherPath, star };
})(window);
