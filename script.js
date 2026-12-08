/* PIXORA Studio — interacciones del sitio */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (name, attrs = {}) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Menú móvil y año ---------- */
  const menuToggle = $('#menuToggle'), mainNav = $('#mainNav');
  const closeMenu = () => {
    mainNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false'); menuToggle.setAttribute('aria-label', 'Abrir menú'); menuToggle.textContent = '☰';
  };
  menuToggle?.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open)); menuToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); menuToggle.textContent = open ? '×' : '☰';
  });
  $$('a', mainNav).forEach(a => a.addEventListener('click', closeMenu));
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Barra de progreso y sección activa ---------- */
  const bar = $('#scrollProgress');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const navLinks = $$('a', mainNav);
  const targets = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    targets.forEach(t => spy.observe(t));
  }

  /* ---------- Interfaz real: cámara + zonas resaltadas ---------- */
  const IMG_W = 1592, IMG_H = 805;
  const view = $('#shotView'), stage = $('#shotStage'), layer = $('#spotLayer'), labelsBox = $('#shotLabels'), caption = $('#shotCaption');
  const tabs = $$('.showcase-tab');
  const nums = s => s ? s.split(';').map(r => r.split(',').map(Number)) : [];

  function buildSpots(spots) {
    layer.replaceChildren();
    if (!spots.length) return;
    const defs = svgEl('defs'), mask = svgEl('mask', { id: 'spotMask' });
    mask.append(svgEl('rect', { x: 0, y: 0, width: IMG_W, height: IMG_H, fill: '#fff' }));
    spots.forEach(([x, y, w, h]) => mask.append(svgEl('rect', { x, y, width: w, height: h, rx: 10, fill: '#000' })));
    defs.append(mask); layer.append(defs);
    layer.append(svgEl('rect', { class: 'spot-dim', x: 0, y: 0, width: IMG_W, height: IMG_H, mask: 'url(#spotMask)' }));
    spots.forEach(([x, y, w, h]) => layer.append(svgEl('rect', { class: 'spot-ring', x, y, width: w, height: h, rx: 10 })));
  }

  function applyTab(tab) {
    const [vx, vy, vw, vh] = nums(tab.dataset.view)[0];
    const spots = nums(tab.dataset.spots), names = (tab.dataset.labels || '').split('|').filter(Boolean);
    const W = view.clientWidth, H = view.clientHeight;
    const S = Math.min(IMG_W / vw, IMG_H / vh);
    let tx = (0.5 - (vx + vw / 2) / IMG_W * S) * W, ty = (0.5 - (vy + vh / 2) / IMG_H * S) * H;
    tx = Math.min(0, Math.max(W - W * S, tx)); ty = Math.min(0, Math.max(H - H * S, ty));
    stage.style.transform = `translate(${tx}px, ${ty}px) scale(${S})`;
    buildSpots(spots);
    labelsBox.replaceChildren();
    spots.forEach(([x, y, w, h], i) => {
      if (!names[i]) return;
      const chip = document.createElement('span'); chip.className = 'shot-label'; chip.textContent = names[i];
      chip.style.animationDelay = (0.35 + i * 0.12) + 's'; labelsBox.append(chip);
      const cw = chip.offsetWidth, chh = chip.offsetHeight;
      const sx = x / IMG_W * S * W + tx, sy = y / IMG_H * S * H + ty, sw = w / IMG_W * S * W;
      let left = sx, top = sy - chh - 10;
      if (sw < W * 0.5) {                  // zona estrecha: la etiqueta va al lado, hacia donde hay más espacio
        top = sy + 4;
        left = (sx + sw / 2 < W / 2) ? sx + sw + 12 : sx - cw - 12;
      } else if (top < 8) {                // zona ancha sin espacio arriba: dentro, bajo su borde
        top = sy + 10;
      }
      chip.style.left = Math.max(8, Math.min(W - cw - 8, left)) + 'px';
      chip.style.top = Math.max(8, Math.min(H - chh - 8, top)) + 'px';
    });
    caption.textContent = tab.dataset.caption;
  }

  let current = tabs[0];
  tabs.forEach(tab => tab.addEventListener('click', () => {
    tabs.forEach(t => { const on = t === tab; t.classList.toggle('active', on); t.setAttribute('aria-selected', String(on)); });
    current = tab; applyTab(tab);
  }));
  // Teclado: flechas entre pestañas
  $('.showcase-tabs')?.addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0 || !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    const n = tabs[(i + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); n.click();
  });
  if ('ResizeObserver' in window) new ResizeObserver(() => { stage.style.transition = 'none'; applyTab(current); requestAnimationFrame(() => stage.style.transition = ''); }).observe(view);
  applyTab(current);

  /* ---------- Demo de calco ---------- */
  const SPRITE = {"rows": ["......XXXX......", "....XXXXXXXX....", "...XXXXXXXXXX...", "..XXXXXXXXXXXX..", "..XXHHXXXXXXXX..", ".XXXHXXXXXXXXXX.", ".XXXXXXXXXXXXXX.", ".XXXEEXXXXEEXXX.", ".XXXEEXXXXEEXXX.", ".XXCCXXXXXXCCXX.", ".XXXXXXMMXXXXXX.", ".XXXXXXXXXXXXXX.", ".XXXXXXXXXXXXXX.", ".XXXXXXXXXXXXXX.", ".XXX.XXXXXX.XXX.", "..X...XXXX...X.."], "paths": ["M6.51 0.64 L6.74 0.59 L6.97 0.55 L7.21 0.52 L7.45 0.49 L7.70 0.48 L7.94 0.47 L8.18 0.47 L8.43 0.48 L8.67 0.50 L8.91 0.53 L9.14 0.57 L9.38 0.61 L9.61 0.67 L9.84 0.73 L10.06 0.79 L10.28 0.87 L10.49 0.95 L10.70 1.03 L10.90 1.13 L11.10 1.22 L11.29 1.33 L11.48 1.44 L11.66 1.55 L11.83 1.67 L12.00 1.79 L12.17 1.92 L12.33 2.06 L12.48 2.19 L12.63 2.34 L12.78 2.49 L12.92 2.64 L13.05 2.80 L13.18 2.97 L13.31 3.14 L13.43 3.31 L13.55 3.50 L13.66 3.68 L13.77 3.88 L13.87 4.08 L13.97 4.28 L14.07 4.49 L14.16 4.71 L14.24 4.93 L14.32 5.16 L14.40 5.40 L14.47 5.64 L14.54 5.89 L14.60 6.14 L14.65 6.40 L14.70 6.67 L14.75 6.94 L14.79 7.22 L14.82 7.50 L14.85 7.78 L14.88 8.07 L14.90 8.37 L14.92 8.66 L14.93 8.96 L14.94 9.26 L14.94 9.57 L14.95 9.87 L14.94 10.17 L14.94 10.47 L14.93 10.77 L14.92 11.07 L14.90 11.36 L14.88 11.65 L14.85 11.93 L14.82 12.21 L14.78 12.48 L14.74 12.74 L14.69 12.99 L14.63 13.23 L14.57 13.46 L14.50 13.68 L14.42 13.88 L14.34 14.07 L14.25 14.24 L14.15 14.39 L14.05 14.53 L13.94 14.65 L13.83 14.75 L13.71 14.84 L13.58 14.91 L13.46 14.96 L13.33 15.00 L13.19 15.02 L13.06 15.04 L12.92 15.04 L12.78 15.03 L12.64 15.02 L12.49 15.00 L12.35 14.99 L12.20 14.97 L12.06 14.95 L11.91 14.94 L11.76 14.93 L11.61 14.93 L11.45 14.94 L11.29 14.95 L11.13 14.98 L10.97 15.01 L10.80 15.04 L10.63 15.09 L10.45 15.13 L10.27 15.18 L10.08 15.24 L9.88 15.29 L9.68 15.35 L9.48 15.40 L9.27 15.44 L9.05 15.48 L8.84 15.52 L8.61 15.54 L8.39 15.56 L8.16 15.56 L7.94 15.56 L7.71 15.55 L7.49 15.53 L7.27 15.50 L7.05 15.46 L6.83 15.42 L6.62 15.37 L6.41 15.31 L6.21 15.26 L6.01 15.20 L5.82 15.14 L5.63 15.09 L5.45 15.04 L5.27 15.00 L5.10 14.96 L4.93 14.93 L4.76 14.91 L4.60 14.89 L4.44 14.88 L4.28 14.89 L4.12 14.89 L3.97 14.91 L3.82 14.92 L3.66 14.94 L3.51 14.96 L3.37 14.98 L3.22 15.00 L3.07 15.01 L2.93 15.01 L2.79 15.00 L2.65 14.97 L2.51 14.94 L2.38 14.89 L2.25 14.82 L2.12 14.74 L2.01 14.64 L1.89 14.52 L1.78 14.39 L1.68 14.24 L1.59 14.07 L1.50 13.88 L1.42 13.68 L1.35 13.47 L1.28 13.25 L1.22 13.01 L1.17 12.76 L1.12 12.50 L1.08 12.23 L1.05 11.96 L1.02 11.68 L0.99 11.39 L0.97 11.10 L0.96 10.80 L0.95 10.50 L0.94 10.20 L0.94 9.90 L0.94 9.60 L0.95 9.29 L0.96 8.99 L0.97 8.69 L0.99 8.39 L1.02 8.10 L1.04 7.80 L1.08 7.52 L1.12 7.23 L1.16 6.95 L1.21 6.68 L1.26 6.41 L1.32 6.14 L1.39 5.89 L1.46 5.64 L1.53 5.39 L1.62 5.15 L1.70 4.92 L1.80 4.69 L1.89 4.47 L1.99 4.26 L2.10 4.05 L2.21 3.84 L2.33 3.65 L2.45 3.46 L2.57 3.27 L2.70 3.09 L2.83 2.92 L2.97 2.75 L3.11 2.59 L3.26 2.44 L3.41 2.29 L3.57 2.14 L3.73 2.00 L3.89 1.87 L4.06 1.74 L4.24 1.61 L4.42 1.50 L4.61 1.38 L4.80 1.28 L4.99 1.18 L5.20 1.08 L5.40 0.99 L5.61 0.91 L5.83 0.83 L6.05 0.76 L6.28 0.69 L6.66 0.52", "M12.02 15.01 L11.87 15.00 L11.73 15.00 L11.58 15.01 L11.43 15.02 L11.27 15.04 L11.12 15.07 L10.95 15.10 L10.79 15.15 L10.62 15.19 L10.45 15.24 L10.27 15.29 L10.08 15.35 L9.89 15.40 L9.70 15.45 L9.49 15.50 L9.29 15.54 L9.07 15.58 L8.86 15.60 L8.64 15.62 L8.42 15.63 L8.19 15.63 L7.96 15.62 L7.74 15.60 L7.51 15.57 L7.29 15.53 L7.07 15.49 L6.85 15.43 L6.64 15.37 L6.43 15.31 L6.23 15.24 L6.03 15.18 L5.83 15.11 L5.64 15.05 L5.46 14.99 L5.28 14.94 L5.11 14.90 L4.94 14.86 L4.77 14.83 L4.61 14.81 L4.44 14.80 L4.29 14.80 L4.13 14.81 L3.98 14.82 L3.83 14.83 L3.68 14.85 L3.53 14.87 L3.38 14.89 L3.23 14.91 L3.09 14.92 L2.95 14.92 L2.81 14.92 L2.67 14.90 L2.54 14.87 L2.41 14.82 L2.28 14.76 L2.16 14.69 L2.04 14.59 L1.92 14.48 L1.82 14.35 L1.72 14.21 L1.62 14.05 L1.53 13.87 L1.45 13.68 L1.37 13.47 L1.31 13.25 L1.24 13.02 L1.19 12.78 L1.14 12.53 L1.09 12.26 L1.06 11.99 L1.02 11.72 L0.99 11.43 L0.97 11.15 L0.95 10.85 L0.94 10.56 L0.93 10.26 L0.92 9.96 L0.92 9.66 L0.92 9.36 L0.93 9.05 L0.94 8.75 L0.96 8.46 L0.98 8.16 L1.01 7.87 L1.04 7.58 L1.08 7.29 L1.12 7.01 L1.17 6.73 L1.22 6.46 L1.28 6.20 L1.35 5.93 L1.42 5.68 L1.50 5.43 L1.59 5.19 L1.68 4.95 L1.77 4.72 L1.87 4.50 L1.97 4.28 L2.08 4.07 L2.20 3.86 L2.31 3.66 L2.44 3.47 L2.56 3.28 L2.69 3.09 L2.83 2.92 L2.97 2.75 L3.11 2.58 L3.26 2.42 L3.41 2.27 L3.56 2.12 L3.72 1.97 L3.89 1.84 L4.06 1.70 L4.23 1.58 L4.41 1.46 L4.60 1.34 L4.79 1.23 L4.98 1.13 L5.18 1.03 L5.39 0.94 L5.60 0.85 L5.81 0.77 L6.03 0.70 L6.26 0.63 L6.49 0.58 L6.72 0.53 L6.96 0.49 L7.20 0.45 L7.44 0.43 L7.68 0.42 L7.93 0.41 L8.18 0.42 L8.42 0.43 L8.67 0.45 L8.91 0.48 L9.15 0.52 L9.39 0.57 L9.62 0.63 L9.85 0.69 L10.08 0.77 L10.30 0.85 L10.52 0.93 L10.73 1.02 L10.94 1.12 L11.14 1.23 L11.33 1.34 L11.52 1.45 L11.70 1.57 L11.88 1.70 L12.05 1.83 L12.21 1.96 L12.37 2.10 L12.53 2.25 L12.68 2.39 L12.82 2.55 L12.96 2.71 L13.09 2.87 L13.22 3.04 L13.34 3.22 L13.46 3.40 L13.57 3.58 L13.68 3.77 L13.79 3.96 L13.89 4.16 L13.99 4.37 L14.08 4.58 L14.16 4.79 L14.25 5.01 L14.32 5.24 L14.40 5.47 L14.47 5.71 L14.53 5.95 L14.59 6.20 L14.64 6.45 L14.69 6.71 L14.74 6.98 L14.78 7.25 L14.81 7.52 L14.84 7.80 L14.87 8.08 L14.89 8.36 L14.91 8.65 L14.92 8.94 L14.93 9.23 L14.94 9.53 L14.94 9.82 L14.94 10.11 L14.94 10.41 L14.93 10.70 L14.92 10.99 L14.90 11.28 L14.88 11.56 L14.85 11.84 L14.82 12.11 L14.78 12.38 L14.74 12.64 L14.68 12.89 L14.63 13.13 L14.56 13.36 L14.49 13.57 L14.41 13.78 L14.32 13.97 L14.23 14.14 L14.13 14.30 L14.02 14.45 L13.91 14.57 L13.80 14.68 L13.67 14.78 L13.55 14.85 L13.42 14.92 L13.29 14.96 L13.15 15.00 L13.01 15.02 L12.87 15.03 L12.73 15.04 L12.59 15.03 L12.45 15.03 L12.31 15.02 L12.16 15.01 L12.22 14.85"], "details": ["M6.01 8.35 L5.97 8.53 L5.86 8.71 L5.74 8.88 L5.57 8.97 L5.42 9.08 L5.24 9.12 L5.05 9.19 L4.87 9.19 L4.68 9.10 L4.52 9.05 L4.34 8.93 L4.22 8.80 L4.12 8.63 L4.01 8.46 L3.96 8.26 L3.94 8.06 L3.94 7.86 L3.95 7.65 L4.04 7.47 L4.12 7.28 L4.28 7.14 L4.41 7.00 L4.57 6.92 L4.76 6.84 L4.95 6.82 L5.13 6.81 L5.32 6.87 L5.48 6.96 L5.66 7.06 L5.78 7.19 L5.91 7.35 L5.98 7.54 L6.05 7.73 L6.08 7.94 L6.07 8.14 L6.01 8.35", "M12.05 8.36 L11.94 8.53 L11.87 8.72 L11.74 8.86 L11.59 9.00 L11.42 9.07 L11.24 9.14 L11.05 9.21 L10.86 9.17 L10.68 9.11 L10.52 9.02 L10.35 8.93 L10.22 8.82 L10.09 8.64 L10.02 8.45 L9.96 8.26 L9.92 8.06 L9.92 7.86 L9.95 7.65 L10.03 7.45 L10.13 7.28 L10.27 7.12 L10.40 7.03 L10.58 6.90 L10.76 6.85 L10.94 6.80 L11.13 6.81 L11.31 6.85 L11.50 6.95 L11.65 7.04 L11.80 7.20 L11.89 7.36 L12.00 7.55 L12.07 7.74 L12.10 7.94 L12.09 8.15 L12.03 8.35", "M7.2 10.2 Q8.0 11.0 8.8 10.2", "M4.58 9.95 L4.53 10.04 L4.48 10.10 L4.38 10.18 L4.28 10.23 L4.19 10.27 L4.06 10.30 L3.94 10.30 L3.81 10.32 L3.69 10.30 L3.57 10.25 L3.46 10.21 L3.38 10.14 L3.29 10.08 L3.23 10.00 L3.19 9.92 L3.19 9.83 L3.19 9.74 L3.20 9.65 L3.27 9.57 L3.31 9.49 L3.41 9.43 L3.51 9.37 L3.62 9.33 L3.74 9.29 L3.86 9.28 L3.99 9.28 L4.11 9.32 L4.23 9.33 L4.34 9.39 L4.43 9.46 L4.51 9.52 L4.55 9.60 L4.61 9.68 L4.60 9.77 L4.61 9.86 L4.58 9.95", "M12.78 9.95 L12.74 10.03 L12.66 10.11 L12.60 10.18 L12.49 10.22 L12.38 10.27 L12.26 10.29 L12.14 10.32 L12.01 10.32 L11.89 10.28 L11.78 10.26 L11.66 10.22 L11.56 10.14 L11.49 10.08 L11.44 10.00 L11.40 9.91 L11.37 9.83 L11.39 9.74 L11.40 9.65 L11.45 9.56 L11.53 9.49 L11.61 9.43 L11.72 9.37 L11.82 9.34 L11.94 9.30 L12.06 9.29 L12.19 9.30 L12.32 9.32 L12.42 9.35 L12.54 9.40 L12.62 9.45 L12.70 9.52 L12.77 9.60 L12.78 9.69 L12.83 9.77 L12.80 9.86 L12.78 9.95", "M3.6 4.6 Q4.3 3.9 5.2 4.1", "M3.0 13.9 Q4.0 14.9 5.0 13.9", "M10.9 13.9 Q11.9 14.9 12.9 13.9"]};
  const COLORS = { X: '#75e0c4', S: '#4fb89d', H: '#d8fff1', E: '#14211d', M: '#14211d', C: '#e58d8d' };
  const demo = $('#traceDemo'), paper = $('#paperSketch'), ref = $('#refSketch'), canvas = $('#pixelLayer'), ctx = canvas.getContext('2d');
  const board = $('.trace-board'), slider = $('#traceOpacity'), out = $('#traceOut'), runBtn = $('#traceRun'), resetBtn = $('#traceReset');

  function drawSketch(svg, animated) {
    SPRITE.paths.forEach((d, i) => svg.append(svgEl('path', { d, pathLength: 1, class: 'sk' + (animated ? ' sk-draw' + (i ? ' d2' : '') : '') })));
    SPRITE.details.forEach(d => svg.append(svgEl('path', { d, pathLength: 1, class: 'sk thin' + (animated ? ' sk-draw d2' : '') })));
  }
  drawSketch(paper, true); drawSketch(ref, false);

  const cell = (x, y) => (SPRITE.rows[y] || '')[x] || '.';
  function colorAt(x, y) {
    const c = cell(x, y); if (c === '.') return null;
    if (c === 'X' && (cell(x, y + 1) === '.' || cell(x + 1, y) === '.')) return COLORS.S;
    return COLORS[c] || COLORS.X;
  }
  function paintRow(y) { for (let x = 0; x < 16; x++) { const c = colorAt(x, y); if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); } } }
  let timers = [];
  function reset() { timers.forEach(clearTimeout); timers = []; ctx.clearRect(0, 0, 16, 16); runBtn.disabled = false; }
  function run() {
    reset(); runBtn.disabled = true;
    if (reduceMotion) { for (let y = 0; y < 16; y++) paintRow(y); runBtn.disabled = false; return; }
    for (let y = 0; y < 16; y++) timers.push(setTimeout(() => { paintRow(y); if (y === 15) runBtn.disabled = false; }, y * 120));
  }
  runBtn.addEventListener('click', run); resetBtn.addEventListener('click', reset);
  const setOpacity = () => { board.style.setProperty('--ref', slider.value / 100); out.textContent = slider.value + '%'; };
  slider.addEventListener('input', setOpacity); setOpacity();

  if ('IntersectionObserver' in window) {
    const once = new IntersectionObserver(es => {
      if (es[0].isIntersecting) { demo.classList.add('drawn'); setTimeout(run, reduceMotion ? 0 : 1700); once.disconnect(); }
    }, { threshold: 0.35 });
    once.observe(demo);
  } else { demo.classList.add('drawn'); run(); }

  /* ---------- Demo de sombreado ---------- */
  (() => {
    const base = $('#shadeBase'), layer = $('#shadeLayer'), cur = $('#shadeCursor'), sd = $('#shadeDemo');
    if (!base || !layer || !sd) return;
    const bctx = base.getContext('2d'), lctx = layer.getContext('2d');
    const strength = $('#shadeStrength'), sOut = $('#shadeOut'), hueBox = $('#shadeHue'), runB = $('#shadeRun'), resB = $('#shadeReset'), note = $('#shadeNote');
    const segs = $$('.shade-seg button', sd);
    const BASE = [79, 159, 216];
    const toHsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
      if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; };
    const toRgb = ([h, s, l]) => { h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; let r = 0, g = 0, b = 0;
      if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x]; else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
      return [r, g, b].map(v => Math.round((v + m) * 255)); };
    const towards = (h, t, amt) => { let d = ((t - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), amt); };
    let pix = [];
    function build() {
      pix = [];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const nx = (x - 7.5) / 6.9, ny = (y - 7.5) / 6.9;
        if (nx * nx + ny * ny > 1) continue;
        const d = (-nx - ny) / Math.SQRT2;
        pix.push({ x, y, d, hsl: toHsl(BASE) });
      }
    }
    function draw() {
      lctx.clearRect(0, 0, 16, 16);
      pix.forEach(p => { const [r, g, b] = toRgb(p.hsl); lctx.fillStyle = `rgb(${r},${g},${b})`; lctx.fillRect(p.x, p.y, 1, 1); });
    }
    function drawBase() { bctx.clearRect(0, 0, 16, 16); bctx.fillStyle = `rgb(${BASE})`; pix.forEach(p => bctx.fillRect(p.x, p.y, 1, 1)); }
    let mode = 'light', timers = [], busy = false;
    const steps = (p, m) => m === 'light' ? (p.d > .55 ? 2 : p.d > .15 ? 1 : 0) : (p.d < -.6 ? 2 : p.d < -.2 ? 1 : 0);
    function apply(p, m) {
      const n = steps(p, m); if (!n) return false;
      const k = Math.min(.9, strength.value / 100 * (m === 'light' ? 1 : .55) * n);
      let [h, s, l] = p.hsl;
      if (m === 'light') { l = l + (1 - l) * k; if (hueBox.checked) { h = towards(h, 55, 30 * k); s = Math.max(.15, s - .12 * k); } }
      else { l = Math.max(.14, l * (1 - k)); if (hueBox.checked) { h = towards(h, 262, 30 * k); s = Math.min(1, s + .10 * k); } }
      p.hsl = [h, s, l]; return true;
    }
    function place(p) { cur.style.left = (6 + 88 * (p.x + .5) / 16) + '%'; cur.style.top = (6 + 88 * (p.y + .5) / 16) + '%'; }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function setMode(m) {
      mode = m; segs.forEach(b => { const on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    }
    function sweep(m, done) {
      busy = true; runB.disabled = true;
      const list = pix.filter(p => steps(p, m)).sort((a, b) => m === 'light' ? (a.x + a.y) - (b.x + b.y) : (b.x + b.y) - (a.x + a.y));
      note.textContent = m === 'light' ? 'Aclarar: la luz sube y el tono se calienta hacia el amarillo.' : 'Oscurecer: la sombra baja y el tono se enfría hacia el violeta.';
      if (reduceMotion) { list.forEach(p => apply(p, m)); draw(); busy = false; runB.disabled = false; done && done(); return; }
      cur.classList.add('on');
      const per = 2;
      for (let i = 0; i < list.length; i += per) timers.push(setTimeout(() => {
        const chunk = list.slice(i, i + per); chunk.forEach(p => apply(p, m)); place(chunk[0]); draw();
        if (i + per >= list.length) timers.push(setTimeout(() => { cur.classList.remove('on'); busy = false; runB.disabled = false; done && done(); }, 160));
      }, (i / per) * 38));
    }
    function reset() { clearTimers(); cur.classList.remove('on'); build(); draw(); busy = false; runB.disabled = false; note.textContent = 'Pasa varias veces por el mismo sitio y el efecto se acumula, igual que en el programa.'; }
    segs.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
    strength.addEventListener('input', () => { sOut.textContent = strength.value + '%'; });
    runB.addEventListener('click', () => { if (!busy) sweep(mode); });
    resB.addEventListener('click', reset);
    build(); drawBase(); draw();
    if ('IntersectionObserver' in window) {
      const once = new IntersectionObserver(es => {
        if (es[0].isIntersecting) { once.disconnect(); setTimeout(() => { if (busy) return; setMode('light'); sweep('light', () => { setMode('dark'); sweep('dark'); }); }, reduceMotion ? 0 : 700); }
      }, { threshold: 0.4 });
      once.observe(sd);
    }
  })();

  /* ---------- Lightbox ---------- */
  const lb = $('#lightbox');
  $$('[data-lightbox]').forEach(b => b.addEventListener('click', () => lb.showModal?.()));
  $('#lightboxClose').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

  /* ---------- Aparición al hacer scroll ---------- */
  const reveal = $$('.feature-card, .step, .engine-card, .faq-list details, .keys-group, .fact, .trace-card');
  if ('IntersectionObserver' in window && !reduceMotion) {
    reveal.forEach(el => el.classList.add('will-reveal'));
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } }), { threshold: 0.12 });
    reveal.forEach(el => io.observe(el));
  }

  /* ---------- Contadores ---------- */
  (function(){
    // La dirección del servidor se toma del botón "Comprar": si cambias el túnel en index.html, esto se actualiza solo.
    var REPO = "fernando2812932/pixora-web", ASSET = "PixoraStudio.exe";
    var fmt = function(n){ return Number(n).toLocaleString("es-CO"); };
    var put = function(id, v){ var el = document.getElementById(id); if(el) el.textContent = v; };
    var buy = document.getElementById("buyButton");
    var base = "";
    try{ base = buy ? new URL(buy.href).origin : ""; }catch(e){}
    var H = {"ngrok-skip-browser-warning":"1"};

    function descargas(){
      fetch("https://api.github.com/repos/" + REPO + "/releases?per_page=100&_=" + Date.now(), {cache:"no-store"})
        .then(function(r){ if(!r.ok) throw 0; return r.json(); })
        .then(function(l){ var t = 0; l.forEach(function(x){ (x.assets||[]).forEach(function(a){ if(a.name === ASSET) t += a.download_count || 0; }); }); put("cntDescargas", fmt(t)); })
        .catch(function(){});
    }
    function mostrar(d){ put("cntVisitas", fmt(d.visitas)); put("cntCompras", fmt(d.compras)); }
    function leer(){
      fetch(base + "/api/contadores?_=" + Date.now(), {cache:"no-store", headers:H})
        .then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(mostrar).catch(function(){});
    }

    descargas();
    setInterval(descargas, 90000);
    if(!base) return;

    // Una visita nueva se suma si pasaron más de 30 minutos desde la última de este navegador;
    // al recargar, los números se actualizan igual (y se refrescan solos cada 20 s).
    var ultima = 0;
    try{ ultima = parseInt(localStorage.getItem("pixora_visita_t") || "0", 10) || 0; }catch(e){}
    if(Date.now() - ultima > 30*60*1000){
      fetch(base + "/api/visita", {method:"POST", cache:"no-store", headers:H})
        .then(function(r){ if(!r.ok) throw 0; return r.json(); })
        .then(function(d){ try{ localStorage.setItem("pixora_visita_t", String(Date.now())); }catch(e){} mostrar(d); })
        .catch(leer);
    } else { leer(); }
    setInterval(leer, 20000);
  })();

  // El botón de descarga permanece deshabilitado hasta que exista un instalador .exe.
})();
