'use strict';
/* Foguetório — visual: céu, cenários dos festivais, conchas, partículas e textos flutuantes.
   Tudo é desenhado por código (sem imagens), em coordenadas do mundo multiplicadas por k. */

const FX = (() => {
  let cv = null, g = null;
  let dpr = 1, k = 1, W = 1280, H = 720, gy = 580;
  let vis = 1; // escala só visual (telas pequenas): não muda a física
  let reduce = false, time = 0;
  const P = [], free = [];
  const MAXP = 3200;
  const pops = [], smokes = [], shocks = [];
  let trauma = 0, flashA = 0, flashRGB = '255,255,255';
  let sceneId = 'copacabana', bg = null, fg = null, sceneDirty = true, groundCol = '#0b0719';
  let stars = [];
  let lastLaunchSfx = 0;
  const glowC = new Map(), spriteC = new Map(), iconC = new Map();
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ================================================================ recursos
  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

  function glow(color) {
    let c = glowC.get(color);
    if (c) return c;
    c = mk(64, 64);
    const x = c.getContext('2d');
    const [r, gg, b] = U.hexToRgb(color);
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${gg},${b},1)`);
    gr.addColorStop(0.22, `rgba(${r},${gg},${b},0.6)`);
    gr.addColorStop(0.55, `rgba(${r},${gg},${b},0.14)`);
    gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    glowC.set(color, c);
    return c;
  }

  function lum(hex) { const [r, gg, b] = U.hexToRgb(hex); return (0.299 * r + 0.587 * gg + 0.114 * b) / 255; }

  function starPath(c, x, y, ro, ri, n) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const rr = i % 2 ? ri : ro;
      i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
  }

  // arte de uma concha centrada na origem, raio r (unidades do contexto)
  function drawShellArt(c, type, r) {
    const T = SHELLS[type], col = T.color;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.55;
    c.drawImage(glow(col), -r * 2.3, -r * 2.3, r * 4.6, r * 4.6);
    c.restore();
    c.lineCap = 'round';
    c.lineJoin = 'round';

    if (type === 'estrela') {
      starPath(c, 0, 0, r * 1.3, r * 0.56, 5);
      const gr = c.createRadialGradient(-r * 0.2, -r * 0.3, 0, 0, 0, r * 1.3);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#ffe89a'); gr.addColorStop(1, '#f0a92e');
      c.fillStyle = gr; c.fill();
      c.lineWidth = r * 0.1; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.stroke();
      return;
    }
    if (type === 'bombao') {
      const gr = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
      gr.addColorStop(0, '#6a5a86'); gr.addColorStop(0.6, '#2c2240'); gr.addColorStop(1, '#140d24');
      c.fillStyle = gr; c.beginPath(); c.arc(0, r * 0.08, r, 0, TAU); c.fill();
      c.lineWidth = r * 0.12; c.strokeStyle = U.rgba(col, 0.9); c.stroke();
      c.fillStyle = '#4b3c63'; c.fillRect(-r * 0.22, -r * 1.02, r * 0.44, r * 0.26);
      c.strokeStyle = '#e8c89a'; c.lineWidth = r * 0.1;
      c.beginPath(); c.moveTo(0, -r * 1.0); c.quadraticCurveTo(r * 0.2, -r * 1.35, r * 0.5, -r * 1.3); c.stroke();
      c.save(); c.globalCompositeOperation = 'lighter';
      c.drawImage(glow('#ffd36b'), r * 0.2, -r * 1.62, r * 0.62, r * 0.62);
      c.restore();
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.beginPath(); c.ellipse(-r * 0.38, -r * 0.3, r * 0.22, r * 0.12, -0.6, 0, TAU); c.fill();
      return;
    }

    const gr = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    gr.addColorStop(0, U.mix(col, '#ffffff', 0.62));
    gr.addColorStop(0.55, col);
    gr.addColorStop(1, U.mix(col, '#1a0f33', 0.5));
    c.fillStyle = gr;
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.lineWidth = r * 0.09; c.strokeStyle = 'rgba(255,255,255,0.32)'; c.stroke();

    const ink = lum(col) > 0.72 ? 'rgba(46,24,72,0.82)' : 'rgba(255,255,255,0.93)';
    c.fillStyle = ink; c.strokeStyle = ink;
    switch (type) {
      case 'peonia':
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.beginPath(); c.arc(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44, r * 0.17, 0, TAU); c.fill(); }
        c.beginPath(); c.arc(0, 0, r * 0.17, 0, TAU); c.fill();
        break;
      case 'rubi':
        c.lineWidth = r * 0.11;
        c.beginPath(); c.moveTo(-r * 0.45, -r * 0.12); c.lineTo(-r * 0.22, -r * 0.42); c.lineTo(r * 0.22, -r * 0.42); c.lineTo(r * 0.45, -r * 0.12); c.lineTo(0, r * 0.48); c.closePath(); c.stroke();
        c.beginPath(); c.moveTo(-r * 0.45, -r * 0.12); c.lineTo(r * 0.45, -r * 0.12); c.stroke();
        break;
      case 'safira':
        c.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU - Math.PI / 2, a2 = a + Math.PI / 4;
          const ox = Math.cos(a) * r * 0.66, oy = Math.sin(a) * r * 0.66, ix = Math.cos(a2) * r * 0.16, iy = Math.sin(a2) * r * 0.16;
          i ? c.lineTo(ox, oy) : c.moveTo(ox, oy);
          c.lineTo(ix, iy);
        }
        c.closePath(); c.fill();
        break;
      case 'ouro':
        c.font = `900 ${r * 1.25}px Arial, sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('$', 0, r * 0.06);
        break;
      case 'violeta':
        c.lineWidth = r * 0.2;
        c.beginPath(); c.moveTo(-r * 0.32, -r * 0.32); c.lineTo(r * 0.32, r * 0.32); c.moveTo(r * 0.32, -r * 0.32); c.lineTo(-r * 0.32, r * 0.32); c.stroke();
        break;
      case 'cruzeta':
        c.lineWidth = r * 0.19;
        c.beginPath(); c.moveTo(0, -r * 0.42); c.lineTo(0, r * 0.42); c.moveTo(-r * 0.42, 0); c.lineTo(r * 0.42, 0); c.stroke();
        break;
      case 'estalo':
        c.beginPath(); c.moveTo(r * 0.12, -r * 0.6); c.lineTo(-r * 0.32, r * 0.08); c.lineTo(-r * 0.02, r * 0.08); c.lineTo(-r * 0.14, r * 0.6); c.lineTo(r * 0.34, -r * 0.1); c.lineTo(r * 0.04, -r * 0.1); c.closePath(); c.fill();
        break;
      case 'salgueiro':
        c.lineWidth = r * 0.12;
        for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * r * 0.1, -r * 0.4); c.quadraticCurveTo(i * r * 0.55, -r * 0.35, i * r * 0.42 + (i === 0 ? 0 : 0), r * 0.5); c.stroke(); }
        break;
      case 'cometa':
        c.beginPath(); c.arc(r * 0.2, -r * 0.2, r * 0.22, 0, TAU); c.fill();
        c.lineWidth = r * 0.11;
        c.beginPath(); c.moveTo(r * 0.02, -r * 0.02); c.lineTo(-r * 0.5, r * 0.5); c.moveTo(r * 0.22, r * 0.06); c.lineTo(-r * 0.24, r * 0.56); c.moveTo(-r * 0.06, -r * 0.24); c.lineTo(-r * 0.56, r * 0.22); c.stroke();
        break;
      case 'ima':
        c.lineWidth = r * 0.2;
        c.beginPath(); c.arc(0, -r * 0.02, r * 0.3, 0, Math.PI); c.stroke();
        c.beginPath(); c.moveTo(-r * 0.3, -r * 0.02); c.lineTo(-r * 0.3, -r * 0.42); c.moveTo(r * 0.3, -r * 0.02); c.lineTo(r * 0.3, -r * 0.42); c.stroke();
        c.strokeStyle = '#ff5a6e'; c.lineWidth = r * 0.2;
        c.beginPath(); c.moveTo(-r * 0.3, -r * 0.36); c.lineTo(-r * 0.3, -r * 0.46); c.moveTo(r * 0.3, -r * 0.36); c.lineTo(r * 0.3, -r * 0.46); c.stroke();
        break;
      case 'eco':
        c.lineWidth = r * 0.12;
        c.beginPath(); c.arc(-r * 0.3, 0, r * 0.26, -0.9, 0.9); c.stroke();
        c.beginPath(); c.arc(-r * 0.3, 0, r * 0.52, -0.8, 0.8); c.stroke();
        c.beginPath(); c.arc(-r * 0.3, 0, r * 0.07, 0, TAU); c.fill();
        break;
    }
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.beginPath(); c.ellipse(-r * 0.4, -r * 0.46, r * 0.2, r * 0.11, -0.6, 0, TAU); c.fill();
  }

  function shellSprite(type) {
    const key = type + '@' + k.toFixed(3) + 'x' + vis.toFixed(2);
    let c = spriteC.get(key);
    if (c) return c;
    const r = SHELLS[type].size || K.SIZE;
    const px = Math.ceil(r * 4.6 * k * vis);
    c = mk(px, px);
    const x = c.getContext('2d');
    x.translate(px / 2, px / 2);
    x.scale(k * vis, k * vis);
    drawShellArt(x, type, r);
    spriteC.set(key, c);
    return c;
  }

  // ícone para a interface (dataURL)
  function shellIcon(type) {
    let u = iconC.get(type);
    if (u) return u;
    const c = mk(104, 104);
    const x = c.getContext('2d');
    x.translate(52, 54);
    drawShellArt(x, type, 22);
    try { u = c.toDataURL('image/png'); } catch (e) { u = ''; }
    iconC.set(type, u);
    return u;
  }

  // ================================================================ partículas
  // kind: 0 risco (linha), 1 purpurina (piscando), 2 brasa (ponto)
  function part(x, y, vx, vy, life, c, w, drag, grav, kind, delay, am) {
    if (P.length >= MAXP) return null;
    const p = free.pop() || {};
    p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = life; p.t = -(delay || 0);
    p.c = c; p.w = w; p.drag = drag; p.grav = grav; p.kind = kind || 0;
    p.am = am || 1; // brilho máximo (fogos de fundo usam menos)
    P.push(p);
    return p;
  }

  function sphere(x, y, pal, n, v, o = {}) {
    const life = o.life || 1.15, drag = o.drag || 2.5, grav = o.grav == null ? 55 : o.grav;
    const a0 = Math.random() * TAU;
    n = Math.round(n);
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU + (Math.random() - 0.5) * 0.3;
      const sp = v * (0.7 + Math.random() * 0.32);
      part(x, y, Math.cos(a) * sp, Math.sin(a) * sp, life * (0.8 + Math.random() * 0.4), pal[i % pal.length],
        o.w || 1.3 + Math.random() * 1.3, drag, grav, o.kind || 0, o.delay ? Math.random() * o.delay : 0, o.am);
    }
  }
  function ring(x, y, pal, n, v, o = {}) {
    const a0 = Math.random() * TAU, tilt = 0.55 + Math.random() * 0.45, rot = Math.random() * TAU;
    n = Math.round(n);
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU;
      let vx = Math.cos(a) * v, vy = Math.sin(a) * v * tilt;
      const c = Math.cos(rot), s = Math.sin(rot);
      [vx, vy] = [vx * c - vy * s, vx * s + vy * c];
      part(x, y, vx, vy, (o.life || 1.2) * (0.9 + Math.random() * 0.2), pal[i % pal.length], o.w || 2, 2.5, o.grav == null ? 40 : o.grav, 0, o.delay || 0);
    }
  }
  function glitter(x, y, pal, n, v, o = {}) {
    n = Math.round(n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = v * Math.random();
      part(x, y, Math.cos(a) * sp, Math.sin(a) * sp, (o.life || 1.6) * (0.7 + Math.random() * 0.6), pal[i % pal.length], o.w || 2.2, o.drag || 2.4, o.grav == null ? 35 : o.grav, 1, o.delay ? Math.random() * o.delay : 0, o.am);
    }
  }
  function starBurst(x, y, pal, n, v) {
    const rot = Math.random() * TAU;
    const per = Math.round(n / 5);
    for (let arm = 0; arm < 5; arm++) {
      const a = rot + (arm / 5) * TAU;
      for (let i = 0; i < per; i++) {
        const sp = v * (0.25 + 0.8 * (i / per)), j = (Math.random() - 0.5) * 0.12;
        part(x, y, Math.cos(a + j) * sp, Math.sin(a + j) * sp, 1.2 + Math.random() * 0.4, pal[i % pal.length], 2, 2.5, 30, 0);
      }
    }
    sphere(x, y, ['#ffffff', '#fff2a8'], 18, v * 0.55);
  }
  function crackleDots(x, y, R, n) {
    n = Math.round(n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * R;
      part(x + Math.cos(a) * d, y + Math.sin(a) * d, 0, 0, 0.12 + Math.random() * 0.1, '#ffffff', 3, 0, 0, 1, 0.1 + Math.random() * 0.45);
    }
  }
  function smoke(x, y, r, n) {
    if (smokes.length > 70) smokes.shift();
    for (let i = 0; i < n; i++) smokes.push({ x: x + rnd(-r, r) * 0.4, y: y + rnd(-r, r) * 0.3, r: r * rnd(0.8, 1.3), t: 0, life: rnd(3.5, 6), vx: rnd(-6, 6), vy: rnd(-8, -2) });
  }
  function shock(x, y, R, c) { shocks.push({ x, y, R, t: 0, life: 0.5, c }); }
  function addShake(a) { trauma = Math.min(1, trauma + a * (reduce ? 0.25 : 1)); }
  function addFlash(a, rgb) { const m = reduce ? 0.25 : 1; if (a * m > flashA) { flashA = a * m; flashRGB = rgb; } }
  function rgbOf(hex) { return U.hexToRgb(hex).join(','); }
  function pan(x) { return U.clamp((x / W) * 2 - 1, -1, 1) * 0.7; }
  function vol() { return (typeof Game !== 'undefined' && Game.demo) ? 0.25 : 1; }

  // ================================================================ eventos vindos do céu
  const ev = {
    launch(s) {
      const now = performance.now();
      if (now - lastLaunchSfx > 70) { lastLaunchSfx = now; SFX.launch(pan(s.x), vol()); }
    },
    rocketTrail(s, px, py) {
      const dx = s.x - px, dy = s.y - py;
      part(s.x, s.y, -dx * 8 + rnd(-12, 12), -dy * 8 + rnd(-5, 10), rnd(0.25, 0.5), Math.random() < 0.5 ? '#ffd9a0' : '#fff6e0', 1.4, 3, 40, 0);
    },
    deploy(s) { glitter(s.x, s.y, [SHELLS[s.type].color, '#ffffff'], 5, 60, { life: 0.5 }); },
    spark(x, y, R) {
      sphere(x, y, ['#fff3dc', '#ffd36b', '#ffffff'], reduce ? 14 : 24, R * 2.5, { life: 0.7 });
      shock(x, y, R, '#fff3dc');
      addShake(0.08);
    },
    prime(s) { glitter(s.x, s.y, ['#ffffff'], 3, 40, { life: 0.25 }); },
    explode(s, R, count, st) {
      const T = SHELLS[s.type], pal = T.pal, x = s.x, y = s.y;
      const q = reduce ? 0.6 : 1, v = R * 2.5;
      switch (s.type) {
        case 'rubi': sphere(x, y, pal, 38 * q, v); glitter(x, y, ['#ffffff', '#ffd0d6'], 8 * q, v * 0.5); break;
        case 'safira': sphere(x, y, pal, 46 * q, v, { life: 1.7, grav: 30, w: 1.8 }); break;
        case 'ouro': sphere(x, y, pal, 24 * q, v, { life: 1 }); glitter(x, y, pal, 30 * q, v * 0.6, { life: 2.4, grav: 42, drag: 2.2 }); break;
        case 'violeta': ring(x, y, pal, 38 * q, v * 0.95); ring(x, y, ['#ffffff', '#f1dcff'], 16 * q, v * 0.5); break;
        case 'bombao':
          sphere(x, y, pal, 80 * q, v, { life: 1.35, w: 2.2 });
          glitter(x, y, ['#fff0c2', '#ffffff'], 20 * q, v * 0.7);
          shock(x, y, R * 1.05, '#ffb36b'); smoke(x, y, R * 0.6, 3);
          addShake(0.4); addFlash(0.22, '255,170,90');
          break;
        case 'cruzeta': sphere(x, y, pal, 16 * q, v * 0.5); break;
        case 'estalo': sphere(x, y, pal, 26 * q, v * 0.85); crackleDots(x, y, R * 0.8, 18 * q); SFX.crackle(vol()); break;
        case 'salgueiro': sphere(x, y, pal, 42 * q, v * 0.72, { life: 2.8, drag: 1.9, grav: 70, w: 1.5 }); break;
        case 'cometa': sphere(x, y, pal, 26 * q, v * 0.7); break;
        case 'ima': ring(x, y, pal, 32 * q, v * 0.9); sphere(x, y, pal, 20 * q, v * 0.5); break;
        case 'eco': ring(x, y, pal, 28 * q, v * 0.85); ring(x, y, pal, 20 * q, v * 0.55, { delay: 0.12 }); break;
        case 'estrela': starBurst(x, y, pal, 60 * q, v); addFlash(0.14, '255,240,200'); break;
        default: sphere(x, y, pal, 42 * q, v); glitter(x, y, ['#fff6d8'], 6 * q, v * 0.4);
      }
      smoke(x, y, R * 0.42, 1);
      addShake(Math.min(0.26, 0.04 + R / 950));
      addFlash(0.035, rgbOf(T.color));
      SFX.boom(R / K.BURST_R, count, pan(x), vol());
    },
    crackle(s, R, count) {
      crackleDots(s.x, s.y, R, reduce ? 10 : 18);
      sphere(s.x, s.y, SHELLS[s.type].pal, reduce ? 10 : 16, R * 2, { life: 0.7 });
      SFX.crackle(vol());
      SFX.pop(count, pan(s.x), vol());
    },
    comet(s) { SFX.whistle(vol()); },
    cometTrail(c) {
      for (let i = 0; i < 3; i++) part(c.x + rnd(-4, 4), c.y + rnd(-4, 4), -c.vx * rnd(30, 90) + rnd(-20, 20), -c.vy * rnd(30, 90) + rnd(-20, 20), rnd(0.3, 0.6), i ? '#7af4ff' : '#ffffff', 1.8, 3, 20, 0);
    },
    cometPop(c) { sphere(c.x, c.y, SHELLS.cometa.pal, reduce ? 16 : 28, K.BURST_R * 2); SFX.boom(0.8, 0, pan(c.x), vol() * 0.7); },
    fragTrail(f) { part(f.x, f.y, rnd(-15, 15), rnd(-15, 15), 0.35, '#b6ffd3', 1.6, 3, 20, 0); },
    fragPop(f) { sphere(f.x, f.y, SHELLS.cruzeta.pal, reduce ? 8 : 14, f.r * 2.5, { life: 0.8 }); SFX.pop(0, pan(f.x), vol() * 0.6); },
    charge(s, r) {
      const n = reduce ? 14 : 26;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, d = r * rnd(0.6, 1);
        part(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, -Math.cos(a) * d / 0.55, -Math.sin(a) * d / 0.55, 0.55, i % 2 ? '#aab3ff' : '#e0e4ff', 1.6, 0, 0, 0);
      }
      SFX.charge(vol());
    },
  };

  // fogos de fundo: outros shows acontecendo longe, perto do horizonte (só enfeite, não pontuam)
  const AMBIENT_PALS = Object.values(SHELLS).map(s => s.pal);
  function ambient() {
    const x = rnd(W * 0.04, W * 0.96), y = rnd(gy - 170, gy - 55);
    const pal = AMBIENT_PALS[Math.floor(Math.random() * AMBIENT_PALS.length)];
    const R = rnd(34, 64);
    sphere(x, y, pal, reduce ? 14 : 30, R * 2.5, { life: 1.25, am: 0.62, w: 1.5 });
    if (Math.random() < 0.6) glitter(x, y, pal, 9, R * 1.3, { am: 0.6, life: 1.5 });
    SFX.distant(pan(x));
  }

  function whirl(x, y) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU * 2, d = 10 + i * 2.5;
      part(x + Math.cos(a) * d, y + Math.sin(a) * d, -Math.sin(a) * 160, Math.cos(a) * 160 - 60, 0.7, i % 2 ? '#ff9a3d' : '#ffd36b', 2, 2, -30, 0);
    }
  }

  function popup(x, y, parts, size) {
    const items = [];
    const agg = { chips: 0, mult: 0, xmult: 1, money: 0, saci: 0 };
    const has = {};
    for (const p of parts) {
      has[p.kind] = true;
      if (p.kind === 'xmult') agg.xmult *= p.v; else agg[p.kind] += p.v;
    }
    if (has.chips) items.push({ t: '+' + I18N.num(agg.chips), c: '#4cc3ff' });
    if (has.mult) items.push({ t: '+' + I18N.mult(agg.mult), c: '#ff4a64' });
    if (has.xmult) items.push({ t: '×' + I18N.mult(agg.xmult), c: '#c586ff' });
    if (has.money) items.push({ t: '+$' + agg.money, c: '#ffcc3a' });
    if (has.saci) items.push({ t: I18N.t('saci'), c: '#ff9a3d' });
    if (!items.length) return;
    const fs = Math.round((size || 17) * vis);
    const font = `${fs}px Bungee, "Baloo 2", Impact, sans-serif`;
    g.font = font;
    let w = 0;
    const gap = 6 * vis;
    for (const it of items) { it.w = g.measureText(it.t).width; w += it.w; }
    w += gap * (items.length - 1);
    if (pops.length > 60) pops.shift();
    pops.push({ x, y, items, w, gap, font, t: 0, life: 1.05 });
  }

  // ================================================================ cenários
  function hills(c, baseY, amp, color, r, waves, bottom) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-20, bottom);
    const p1 = r.range(0, 6), p2 = r.range(0, 6);
    for (let x = -20; x <= W + 20; x += 10) {
      const y = baseY - amp * (0.55 + 0.45 * Math.sin((x / W) * Math.PI * waves + p1)) - amp * 0.22 * Math.sin((x / W) * Math.PI * waves * 2.7 + p2);
      c.lineTo(x, y);
    }
    c.lineTo(W + 20, bottom);
    c.closePath();
    c.fill();
  }
  function litWindow(c, x, y, w, h, col) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.35;
    c.drawImage(glow(col), x - w * 1.5, y - h * 1.3, w * 4, h * 3.6);
    c.restore();
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function flagString(c, x1, y1, x2, y2, sag, r) {
    const pt = t => ({ x: U.lerp(x1, x2, t), y: U.lerp(y1, y2, t) + sag * 4 * t * (1 - t) });
    c.strokeStyle = 'rgba(255,236,210,0.32)'; c.lineWidth = 1.2;
    c.beginPath();
    for (let i = 0; i <= 40; i++) { const p = pt(i / 40); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
    c.stroke();
    const cols = ['#e63946', '#f4d35e', '#2a9d8f', '#3a86ff', '#ff6fb5', '#ff8c42', '#8ac926'];
    const n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 21);
    for (let i = 1; i < n; i++) {
      const p = pt(i / n);
      c.fillStyle = U.mix(cols[(i * 3 + r.int(0, 6)) % cols.length], '#1a1033', 0.4);
      c.beginPath();
      c.moveTo(p.x - 7, p.y); c.lineTo(p.x + 7, p.y); c.lineTo(p.x + 7, p.y + 15); c.lineTo(p.x, p.y + 10); c.lineTo(p.x - 7, p.y + 15);
      c.closePath(); c.fill();
    }
  }
  function house(c, x, base, w, h, body, roof, r, win) {
    c.fillStyle = body; c.fillRect(x, base - h, w, h + 60);
    c.fillStyle = roof;
    c.beginPath(); c.moveTo(x - 6, base - h); c.lineTo(x + w / 2, base - h - w * 0.36); c.lineTo(x + w + 6, base - h); c.closePath(); c.fill();
    const nw = Math.max(1, Math.floor(w / 30));
    for (let i = 0; i < nw; i++) if (r.chance(0.75)) litWindow(c, x + (i + 0.5) * (w / nw) - 5, base - h * 0.68, 10, 11, win);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + w * 0.5 - 6, base - 22, 12, 22);
  }
  function person(c, x, base, h, col, hat) {
    c.fillStyle = col;
    c.beginPath(); c.arc(x, base - h * 0.86, h * 0.12, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(x - h * 0.15, base - h * 0.72); c.lineTo(x + h * 0.15, base - h * 0.72); c.lineTo(x + h * 0.26, base); c.lineTo(x - h * 0.26, base); c.closePath(); c.fill();
    if (hat) {
      c.beginPath(); c.ellipse(x, base - h * 0.95, h * 0.24, h * 0.05, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(x - h * 0.12, base - h * 0.95); c.lineTo(x, base - h * 1.12); c.lineTo(x + h * 0.12, base - h * 0.95); c.fill();
    }
  }
  function puppet(c, x, base, h, robe, face) {
    c.fillStyle = robe;
    c.beginPath(); c.moveTo(x - h * 0.15, base - h * 0.72); c.lineTo(x + h * 0.15, base - h * 0.72); c.lineTo(x + h * 0.3, base); c.lineTo(x - h * 0.3, base); c.closePath(); c.fill();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + s * h * 0.14, base - h * 0.71);
      c.quadraticCurveTo(x + s * h * 0.36, base - h * 0.55, x + s * h * 0.33, base - h * 0.3);
      c.lineTo(x + s * h * 0.25, base - h * 0.31);
      c.quadraticCurveTo(x + s * h * 0.27, base - h * 0.52, x + s * h * 0.1, base - h * 0.62);
      c.closePath(); c.fill();
    }
    c.fillStyle = face;
    c.beginPath(); c.arc(x, base - h * 0.85, h * 0.15, 0, TAU); c.fill();
    c.fillStyle = robe;
    c.beginPath(); c.ellipse(x, base - h * 0.96, h * 0.17, h * 0.07, 0, Math.PI, TAU); c.fill();
  }
  function umbrella(c, x, y, rr) {
    const cols = ['#e63946', '#f4d35e', '#2a9d8f', '#3a86ff', '#8ac926', '#ff6fb5'];
    for (let i = 0; i < 6; i++) {
      c.fillStyle = U.mix(cols[i], '#140c2a', 0.3);
      c.beginPath(); c.moveTo(x, y); c.arc(x, y, rr, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6); c.closePath(); c.fill();
    }
    c.strokeStyle = 'rgba(20,12,40,0.9)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + rr * 1.3); c.stroke();
  }
  function araucaria(c, x, base, h, col) {
    c.fillStyle = col; c.strokeStyle = col;
    c.fillRect(x - h * 0.018, base - h * 0.9, h * 0.036, h * 0.9 + 60);
    const top = base - h;
    for (let i = 0; i < 4; i++) {
      const ty = top + i * h * 0.075, span = h * (0.36 - i * 0.06);
      c.lineWidth = Math.max(1.5, h * 0.022);
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(x, ty + h * 0.09); c.quadraticCurveTo(x + s * span * 0.6, ty + h * 0.08, x + s * span, ty); c.stroke();
        c.beginPath(); c.ellipse(x + s * span, ty - h * 0.012, h * 0.055, h * 0.026, 0, 0, TAU); c.fill();
      }
    }
    c.beginPath(); c.ellipse(x, top + h * 0.012, h * 0.24, h * 0.03, 0, 0, TAU); c.fill();
  }
  function sugarloaf(c, x, base, s, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - s * 1.5, base);
    c.bezierCurveTo(x - s * 1.35, base - s * 0.3, x - s * 1.0, base - s * 0.5, x - s * 0.68, base - s * 0.44);
    c.bezierCurveTo(x - s * 0.5, base - s * 0.4, x - s * 0.4, base - s * 0.22, x - s * 0.3, base);
    c.closePath(); c.fill();
    c.beginPath();
    c.moveTo(x - s * 0.42, base);
    c.bezierCurveTo(x - s * 0.36, base - s * 0.62, x - s * 0.24, base - s * 1.08, x + s * 0.05, base - s * 1.1);
    c.bezierCurveTo(x + s * 0.32, base - s * 1.12, x + s * 0.44, base - s * 0.62, x + s * 0.62, base);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,236,210,0.3)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x - s * 0.68, base - s * 0.44); c.quadraticCurveTo(x - s * 0.32, base - s * 0.62, x + s * 0.03, base - s * 1.09); c.stroke();
    litWindow(c, x - s * 0.3, base - s * 0.64, 3, 3, '#ffe2a8');
  }
  function crowd(c, base, r, col) {
    for (let x = -10; x < W + 10; x += r.range(10, 16)) {
      const h = r.range(30, 44), y = base + r.range(-2, 10);
      c.fillStyle = U.mix(col, '#1a1530', r.range(0, 0.35));
      c.beginPath(); c.arc(x, y - h, h * 0.16, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(x - h * 0.26, y + 20); c.quadraticCurveTo(x - h * 0.26, y - h * 0.8, x, y - h * 0.83); c.quadraticCurveTo(x + h * 0.26, y - h * 0.8, x + h * 0.26, y + 20); c.fill();
      if (r.chance(0.18)) {
        const s = r.chance(0.5) ? -1 : 1;
        c.strokeStyle = c.fillStyle; c.lineWidth = h * 0.09;
        c.beginPath(); c.moveTo(x + s * h * 0.18, y - h * 0.7); c.lineTo(x + s * h * 0.34, y - h * 1.25); c.stroke();
      }
    }
  }
  function moon(c, x, y, r) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.5; c.drawImage(glow('#fff1d0'), x - r * 5, y - r * 5, r * 10, r * 10);
    c.restore();
    c.fillStyle = '#fff4dc';
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.fillStyle = 'rgba(200,180,160,0.35)';
    c.beginPath(); c.arc(x - r * 0.3, y - r * 0.2, r * 0.22, 0, TAU); c.fill();
    c.beginPath(); c.arc(x + r * 0.25, y + r * 0.3, r * 0.15, 0, TAU); c.fill();
    c.beginPath(); c.arc(x + r * 0.35, y - r * 0.35, r * 0.1, 0, TAU); c.fill();
  }

  const SCENES = {
    junina: {
      sky: ['#090720', '#1f1245', '#5c2350'], ground: '#0b0719', moon: [0.8, 0.15, 22],
      back(c, r) {
        hills(c, gy - 26, 34, '#1c1340', r, 3, gy + 40);
        flagString(c, -20, gy - 70, W * 0.52, gy - 118, 38, r);
        flagString(c, W * 0.48, gy - 118, W + 20, gy - 64, 40, r);
        flagString(c, -20, gy - 150, W + 20, gy - 160, 55, r);
      },
      front(c, r) {
        hills(c, gy + 4, 14, '#120c28', r, 5, H + 60);
        c.fillStyle = '#0b0719'; c.fillRect(-20, gy + 26, W + 40, H);
        let x = -30;
        while (x < W) {
          const w = r.range(66, 112), h = r.range(44, 72);
          if (Math.abs(x + w / 2 - W / 2) > 150) house(c, x, gy + 32, w, h, '#150d2c', '#211440', r, '#ffc96b');
          x += w + r.range(26, 120);
        }
        c.fillStyle = '#2a1a12';
        c.save(); c.translate(W / 2, gy + 58);
        for (const a of [-0.5, 0.5, 0]) { c.save(); c.rotate(a); c.fillRect(-34, -5, 68, 10); c.restore(); }
        c.restore();
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * Math.PI;
          const px = W / 2 + Math.cos(a) * (120 + (i % 2) * 18), pb = gy + 72 + Math.sin(a) * 18;
          person(c, px, pb, r.range(34, 44), '#120a22', i % 3 === 0);
        }
      },
      anim(sky) { bonfire(W / 2, gy + 52); },
    },
    olinda: {
      sky: ['#070a24', '#1a1650', '#4d1f5e'], ground: '#0c0922', moon: null,
      back(c, r) {
        c.fillStyle = '#1b1344';
        c.beginPath(); c.moveTo(-20, gy + 30); c.bezierCurveTo(W * 0.3, gy + 10, W * 0.5, gy - 130, W * 0.72, gy - 128); c.bezierCurveTo(W * 0.86, gy - 126, W * 0.95, gy - 70, W + 20, gy - 60); c.lineTo(W + 20, gy + 60); c.closePath(); c.fill();
        for (let i = 0; i < 26; i++) {
          const t = i / 26, x = W * (0.25 + t * 0.75);
          const hillY = x < W * 0.72 ? U.lerp(gy + 5, gy - 125, Math.pow((x - W * 0.25) / (W * 0.47), 1.2)) : U.lerp(gy - 125, gy - 62, (x - W * 0.72) / (W * 0.28));
          const hw = r.range(16, 30), hh = r.range(14, 26);
          c.fillStyle = '#231a52'; c.fillRect(x, hillY - hh + 8, hw, hh + 20);
          if (r.chance(0.6)) litWindow(c, x + hw * 0.35, hillY - hh * 0.5 + 8, 4, 5, '#ffd28a');
        }
        for (const tx of [W * 0.66, W * 0.78]) {
          const base = gy - 118;
          c.fillStyle = '#281d5c'; c.fillRect(tx - 14, base - 64, 28, 80);
          c.beginPath(); c.moveTo(tx - 17, base - 64); c.lineTo(tx, base - 92); c.lineTo(tx + 17, base - 64); c.fill();
          litWindow(c, tx - 4, base - 48, 8, 12, '#ffd28a');
        }
      },
      front(c, r) {
        c.fillStyle = '#0c0922'; c.fillRect(-20, gy + 40, W + 40, H);
        let x = -20;
        const facades = ['#3b2a6b', '#5a2a55', '#1f3d63', '#5a3a1f', '#264d3b', '#6b2f3a'];
        while (x < W + 20) {
          const w = r.range(58, 96), h = r.range(60, 110);
          const col = U.mix(r.pick(facades), '#0c0922', 0.55);
          c.fillStyle = col; c.fillRect(x, gy + 44 - h, w, h + 80);
          c.fillStyle = U.mix(col, '#000000', 0.35); c.fillRect(x - 3, gy + 44 - h - 6, w + 6, 8);
          const nw = Math.max(1, Math.floor(w / 26));
          for (let i = 0; i < nw; i++) {
            const wx = x + (i + 0.5) * (w / nw) - 6;
            if (r.chance(0.7)) litWindow(c, wx, gy + 44 - h * 0.7, 12, 16, '#ffcf7a');
            else { c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(wx, gy + 44 - h * 0.7, 12, 16); }
          }
          x += w;
        }
        const ph = Math.min(165, (H - gy) + 30);
        puppet(c, W * 0.28, H + 6, ph, '#2b1446', U.mix('#e0b48a', '#1a1030', 0.4));
        puppet(c, W * 0.71, H + 6, ph + 14, '#14304a', U.mix('#c89070', '#1a1030', 0.4));
        for (let i = 0; i < 9; i++) {
          const ux = r.range(20, W - 20);
          if (Math.abs(ux - W * 0.28) < 60 || Math.abs(ux - W * 0.71) < 60) continue;
          umbrella(c, ux, H - r.range(18, 34), r.range(12, 16));
        }
      },
      anim() {},
    },
    parintins: {
      sky: ['#04111c', '#0b2a3b', '#15505a'], ground: '#061612', moon: [0.2, 0.17, 20], water: true,
      back(c, r) {
        c.fillStyle = '#082a26';
        c.beginPath(); c.moveTo(-20, gy + 10);
        for (let x = -20; x <= W + 20; x += 14) c.lineTo(x, gy - 12 - Math.abs(Math.sin(x * 0.045) * 16) - r.range(0, 10));
        c.lineTo(W + 20, gy + 10); c.closePath(); c.fill();
        const ax = W * 0.56, aw = 300, ah = 64;
        c.fillStyle = '#0b1c24';
        c.beginPath(); c.moveTo(ax - aw / 2, gy + 6); c.bezierCurveTo(ax - aw / 2, gy - ah, ax + aw / 2, gy - ah, ax + aw / 2, gy + 6); c.closePath(); c.fill();
        for (let i = 0; i <= 26; i++) {
          const t = i / 26, mt = 1 - t;
          const px = mt * mt * mt * (ax - aw / 2) + 3 * mt * mt * t * (ax - aw / 2) + 3 * mt * t * t * (ax + aw / 2) + t * t * t * (ax + aw / 2);
          const py = mt * mt * mt * (gy + 6) + 3 * mt * mt * t * (gy - ah) + 3 * mt * t * t * (gy - ah) + t * t * t * (gy + 6);
          litWindow(c, px - 1.5, py - 1.5, 3, 3, t < 0.5 ? '#ff3b4f' : '#3b7bff');
        }
      },
      front(c, r) {
        const wb = H - (H - gy) * 0.22;
        const gr = c.createLinearGradient(0, gy, 0, wb);
        gr.addColorStop(0, '#0d3440'); gr.addColorStop(1, '#061a22');
        c.fillStyle = gr; c.fillRect(-20, gy + 8, W + 40, wb - gy);
        c.fillStyle = '#061612';
        c.beginPath(); c.moveTo(-20, wb + 6);
        for (let x = -20; x <= W + 20; x += 20) c.lineTo(x, wb - r.range(0, 8));
        c.lineTo(W + 20, H + 40); c.lineTo(-20, H + 40); c.closePath(); c.fill();
        for (let i = 0; i < 4; i++) {
          const bx = r.range(60, W - 60), by = U.lerp(gy + 24, wb - 12, r.next()), bw = r.range(40, 70);
          c.fillStyle = '#04100f';
          c.beginPath(); c.moveTo(bx - bw / 2, by); c.lineTo(bx + bw / 2, by); c.lineTo(bx + bw * 0.38, by + 8); c.lineTo(bx - bw * 0.4, by + 8); c.closePath(); c.fill();
          c.fillRect(bx - bw * 0.15, by - 10, bw * 0.3, 10);
          litWindow(c, bx - 2, by - 8, 4, 4, '#ffd28a');
        }
        this.wt = gy + 8; this.wb = wb;
      },
      anim(sky) { water(sky, this.wt, this.wb); },
    },
    gramado: {
      sky: ['#070b18', '#132038', '#2a3a58'], ground: '#0a0f1e', moon: null, fogBands: true,
      back(c, r) {
        hills(c, gy - 30, 40, '#131c33', r, 2, gy + 60);
        for (let i = 0; i < 14; i++) araucaria(c, r.range(0, W), gy - r.range(10, 40), r.range(50, 90), '#0f1729');
      },
      front(c, r) {
        c.fillStyle = '#0a0f1e'; c.fillRect(-20, gy + 34, W + 40, H);
        let x = -10;
        const lights = ['#ff5a5a', '#5aff8a', '#ffd35a', '#ffffff', '#5ab4ff'];
        while (x < W) {
          const w = r.range(70, 110), h = r.range(50, 80), base = gy + 40;
          c.fillStyle = '#1a2238'; c.fillRect(x, base - h, w, h + 60);
          c.strokeStyle = '#2b3656'; c.lineWidth = 3;
          c.beginPath(); c.moveTo(x, base - h * 0.5); c.lineTo(x + w, base - h * 0.5); c.moveTo(x + w * 0.33, base - h); c.lineTo(x + w * 0.33, base); c.moveTo(x + w * 0.66, base - h); c.lineTo(x + w * 0.66, base); c.moveTo(x, base - h); c.lineTo(x + w * 0.33, base - h * 0.5); c.stroke();
          c.fillStyle = '#10172a';
          c.beginPath(); c.moveTo(x - 8, base - h); c.lineTo(x + w / 2, base - h - w * 0.6); c.lineTo(x + w + 8, base - h); c.closePath(); c.fill();
          for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const lx = t < 0.5 ? U.lerp(x - 8, x + w / 2, t * 2) : U.lerp(x + w / 2, x + w + 8, (t - 0.5) * 2);
            const ly = t < 0.5 ? U.lerp(base - h, base - h - w * 0.6, t * 2) : U.lerp(base - h - w * 0.6, base - h, (t - 0.5) * 2);
            litWindow(c, lx - 1.5, ly - 1.5, 3, 3, lights[i % lights.length]);
          }
          if (r.chance(0.8)) litWindow(c, x + w * 0.12, base - h * 0.4, 12, 14, '#ffcf7a');
          if (r.chance(0.8)) litWindow(c, x + w * 0.72, base - h * 0.4, 12, 14, '#ffcf7a');
          x += w + r.range(40, 120);
        }
        for (let i = 0; i < 5; i++) araucaria(c, r.range(0, W), gy + 50, r.range(120, 170), '#060a14');
      },
      anim() { fogBands(); },
    },
    copacabana: {
      sky: ['#050a1f', '#0d1d4a', '#23407a'], ground: '#15121f', moon: [0.84, 0.14, 24], water: true,
      back(c, r) {
        sugarloaf(c, W * 0.14, gy + 4, Math.min(150, (H - gy) * 0.95 + 20), '#0c1633');
        for (let i = 0; i < 60; i++) {
          const x = W * 0.62 + r.range(0, W * 0.4), h = r.range(4, 22);
          c.fillStyle = '#0b1430'; c.fillRect(x, gy - h, r.range(6, 14), h + 6);
          if (r.chance(0.7)) litWindow(c, x + 2, gy - h + 3, 2, 2, r.chance(0.8) ? '#ffe2a8' : '#ffffff');
        }
      },
      front(c, r) {
        const wb = H - (H - gy) * 0.36;
        const gr = c.createLinearGradient(0, gy, 0, wb);
        gr.addColorStop(0, '#12295e'); gr.addColorStop(1, '#081538');
        c.fillStyle = gr; c.fillRect(-20, gy + 2, W + 40, wb - gy);
        c.fillStyle = '#1c1728'; c.fillRect(-20, wb, W + 40, H);
        c.fillStyle = 'rgba(255,255,255,0.12)';
        for (let x = -20; x < W + 20; x += 3) c.fillRect(x, wb - 1 + Math.sin(x * 0.05) * 1.5, 3, 2);
        crowd(c, H + 2, r, '#d4d7ea');
        this.wt = gy + 2; this.wb = wb;
      },
      anim(sky) { water(sky, this.wt, this.wb); },
    },
  };

  function buildScene() {
    sceneDirty = false;
    if (!cv) return;
    const S = SCENES[sceneId] || SCENES.copacabana;
    groundCol = S.ground;
    const r = new U.RNG(sceneId.length * 7919 + 17);
    bg = mk(cv.width, cv.height);
    const b = bg.getContext('2d');
    const gr = b.createLinearGradient(0, 0, 0, cv.height);
    gr.addColorStop(0, S.sky[0]); gr.addColorStop(0.55, S.sky[1]); gr.addColorStop(1, S.sky[2]);
    b.fillStyle = gr; b.fillRect(0, 0, cv.width, cv.height);
    b.setTransform(k, 0, 0, k, 0, 0);
    if (S.moon) moon(b, W * S.moon[0], H * S.moon[1], S.moon[2]);
    S.back.call(S, b, r);
    fg = mk(cv.width, cv.height);
    const f = fg.getContext('2d');
    f.setTransform(k, 0, 0, k, 0, 0);
    S.front.call(S, f, r);
    if (S.water && S.moon) {
      f.save(); f.globalCompositeOperation = 'lighter';
      for (let y = S.wt + 4; y < S.wb - 2; y += 5) {
        const w = 10 + (y - S.wt) * 0.5;
        f.globalAlpha = 0.18 * (1 - (y - S.wt) / (S.wb - S.wt));
        f.fillStyle = '#fff1d0';
        f.fillRect(W * S.moon[0] - w / 2 + Math.sin(y) * 4, y, w, 1.5);
      }
      f.restore();
    }
    const area = W * H;
    const n = Math.round(130 * area / K.AREA);
    const sr = new U.RNG(99);
    stars = [];
    for (let i = 0; i < n; i++) stars.push({ x: sr.range(0, W), y: sr.range(0, gy - 50), r: sr.range(0.8, 2.1), b: sr.range(0.4, 1), sp: sr.range(0.6, 2.6), ph: sr.range(0, 6.28) });
  }

  // ---- partes animadas dos cenários
  function bonfire(x, y) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.32 + 0.08 * Math.sin(time * 7.3);
    g.drawImage(glow('#ff7a2f'), x - 150, y - 160, 300, 240);
    for (let i = 0; i < 7; i++) {
      const ph = time * (5 + i * 0.9) + i * 1.7;
      const h = 34 + 13 * Math.sin(ph) + (3 - Math.abs(i - 3)) * 7, w = 10 + 4 * Math.sin(ph * 1.3);
      const ox = (i - 3) * 7 + 3 * Math.sin(ph * 0.7);
      g.globalAlpha = 0.55;
      g.fillStyle = i % 2 ? '#ff8a2f' : '#ffcf5a';
      g.beginPath();
      g.moveTo(x + ox - w, y);
      g.quadraticCurveTo(x + ox - w * 0.6, y - h * 0.5, x + ox + 3 * Math.sin(ph), y - h);
      g.quadraticCurveTo(x + ox + w * 0.6, y - h * 0.5, x + ox + w, y);
      g.closePath(); g.fill();
    }
    g.restore();
    if (Math.random() < 0.25) part(x + rnd(-14, 14), y - 26, rnd(-14, 14), rnd(-70, -130), rnd(1.2, 2.2), Math.random() < 0.5 ? '#ffb347' : '#ff7a2f', 1.6, 0.6, -8, 2);
  }
  function water(sky, wt, wb) {
    if (!wt) return;
    g.save();
    g.beginPath(); g.rect(-20, wt, W + 40, wb - wt); g.clip();
    g.globalCompositeOperation = 'lighter';
    if (sky) {
      for (const b of sky.bursts) {
        const life = b.grow + b.hold + b.fade, a = Math.max(0, 1 - b.t / life);
        if (a <= 0.02) continue;
        const col = b.type === 'spark' ? '#fff3dc' : SHELLS[b.type].color;
        const ry = wt + (wt - b.y) * 0.3, w = b.maxR * 0.55, h = b.maxR * 0.7;
        g.globalAlpha = 0.4 * a;
        g.drawImage(glow(col), b.x - w, ry - h * 0.35, w * 2, h);
      }
      g.globalAlpha = 0.14;
      for (const s of sky.shells) {
        if (s.state !== 'idle') continue;
        const ry = wt + (wt - s.y) * 0.3;
        g.drawImage(glow(SHELLS[s.type].color), s.x - 7, ry - 10, 14, 20);
      }
    }
    g.globalAlpha = 0.07;
    g.fillStyle = '#bcd7ff';
    for (let i = 0; i < 16; i++) {
      const y = wt + ((i * 37 + time * 6) % (wb - wt));
      const x = ((i * 211 + time * (12 + i)) % (W + 200)) - 100;
      g.fillRect(x, y, 60 + (i % 5) * 20, 1.2);
    }
    g.restore();
  }
  function fogBands() {
    g.save();
    for (let i = 0; i < 6; i++) {
      const x = ((time * (7 + i * 3) + i * 420) % (W + 700)) - 350;
      const y = gy - 20 - i * 48;
      g.globalAlpha = 0.06;
      g.drawImage(glow('#a9bde0'), x - 330, y - 70, 660, 140);
    }
    g.restore();
  }

  // ================================================================ desenho por quadro
  function drawStars(dim) {
    g.fillStyle = '#fff6e0';
    for (const s of stars) {
      g.globalAlpha = (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time * s.sp + s.ph))) * s.b * dim;
      g.fillRect(s.x, s.y, s.r, s.r);
    }
    g.globalAlpha = 1;
  }
  function drawSmoke() {
    for (const s of smokes) {
      const u = s.t / s.life;
      g.globalAlpha = 0.09 * (1 - u) * Math.min(1, s.t * 3);
      const r = s.r * (1 + u * 0.8);
      g.drawImage(glow('#7c6e9e'), s.x - r, s.y - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
  }
  function drawBursts(sky) {
    for (const b of sky.bursts) {
      const ign = b.t <= b.grow + b.hold;
      const fa = ign ? 1 : Math.max(0, 1 - (b.t - b.grow - b.hold) / b.fade);
      if (fa <= 0.01) continue;
      const col = b.type === 'spark' ? '#fff3dc' : SHELLS[b.type].color;
      g.beginPath(); g.arc(b.x, b.y, Math.max(1, b.r), 0, TAU);
      g.globalAlpha = 0.06 * fa; g.fillStyle = col; g.fill();
      g.globalAlpha = (ign ? 0.5 : 0.28) * fa; g.strokeStyle = col; g.lineWidth = ign ? 2 : 1.2; g.stroke();
    }
    for (const s of shocks) {
      const u = s.t / s.life;
      g.globalAlpha = 0.45 * (1 - u);
      g.strokeStyle = s.c; g.lineWidth = 4 * (1 - u) + 0.5;
      g.beginPath(); g.arc(s.x, s.y, s.R * U.easeOutCubic(u), 0, TAU); g.stroke();
    }
    g.globalAlpha = 1;
  }
  function drawPulls(sky) {
    for (const p of sky.pulls) {
      for (let i = 0; i < 3; i++) {
        const f = ((1 - p.t / p.dur) + i / 3) % 1;
        g.globalAlpha = 0.35 * f;
        g.strokeStyle = '#aab3ff'; g.lineWidth = 2;
        g.beginPath(); g.arc(p.x, p.y, p.r * f, 0, TAU); g.stroke();
      }
    }
    g.globalAlpha = 1;
  }
  const buckets = new Map();
  function drawParticles() {
    for (const arr of buckets.values()) arr.length = 0;
    for (const p of P) {
      if (p.t < 0) continue;
      const a = (1 - p.t / p.life) * p.am;
      if (p.kind === 1) {
        const tw = 0.45 + 0.55 * Math.sin(p.t * 32 + p.x * 0.3);
        g.globalAlpha = Math.max(0, a * tw);
        const s = p.w * 2.6;
        g.drawImage(glow(p.c), p.x - s, p.y - s, s * 2, s * 2);
        continue;
      }
      if (p.kind === 2) {
        g.globalAlpha = a;
        const s = p.w * 2;
        g.drawImage(glow(p.c), p.x - s, p.y - s, s * 2, s * 2);
        continue;
      }
      const aq = Math.max(1, Math.ceil(a * a * 6));
      const wide = p.w > 2;
      const key = p.c + (wide ? 'w' : 'n') + aq;
      let arr = buckets.get(key);
      if (!arr) { arr = []; arr.c = p.c; arr.a = aq / 6; arr.w = wide ? 2.5 : 1.5; buckets.set(key, arr); }
      arr.push(p);
    }
    g.lineCap = 'round';
    for (const arr of buckets.values()) {
      if (!arr.length) continue;
      g.globalAlpha = arr.a;
      g.strokeStyle = arr.c;
      g.lineWidth = arr.w;
      g.beginPath();
      for (const p of arr) { g.moveTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); g.lineTo(p.x + 0.01, p.y); }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  function drawCometsFrags(sky) {
    for (const c of sky.comets) {
      g.globalAlpha = 0.9;
      g.drawImage(glow('#7af4ff'), c.x - 26, c.y - 26, 52, 52);
      g.drawImage(glow('#ffffff'), c.x - 10, c.y - 10, 20, 20);
    }
    for (const f of sky.frags) {
      g.globalAlpha = 0.9;
      g.drawImage(glow('#b6ffd3'), f.x - 12, f.y - 12, 24, 24);
    }
    g.globalAlpha = 1;
  }
  function fogVis(s, sky, view) {
    let v = 0.06;
    for (const b of sky.bursts) {
      const d = Math.sqrt(U.d2(s.x, s.y, b.x, b.y));
      const e = 1 - (d - b.r) / 170;
      if (e > v) v = e;
    }
    if (view.lamp) {
      const d = Math.sqrt(U.d2(s.x, s.y, view.lamp.x, view.lamp.y));
      const e = 1 - d / 150;
      if (e > v) v = e;
    }
    return U.clamp(v, 0, 1);
  }
  function drawShells(sky, view) {
    const cur = view.cursor;
    for (const s of sky.shells) {
      if (s.state === 'dead' || (s.state === 'launch' && s.lt < 0)) continue;
      const r = s.size;
      let sc = 1, a = 1;
      if (s.state === 'launch') sc = 0.3 + 0.7 * U.easeOutCubic(Math.min(1, s.lt / s.ldur));
      else if (s.state === 'primed') sc = 1.2 + 0.12 * Math.sin(time * 70);
      else if (s.state === 'charging') sc = 1.15 + 0.22 * Math.sin(time * 40);
      if (view.fog && s.state === 'idle') a = fogVis(s, sky, view);
      if (a < 0.02) continue;
      if (s.type === 'estrela' && s.state === 'idle') {
        const sp = Math.hypot(s.vx, s.vy) || 1;
        g.globalAlpha = 0.55 * a;
        g.strokeStyle = '#fff2a8'; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - (s.vx / sp) * 46, s.y - (s.vy / sp) * 46); g.stroke();
      }
      if (view.reach && s.state === 'idle') {
        // Coruja-buraqueira: enxerga até onde cada concha alcança
        g.globalAlpha = 0.16 * a;
        g.strokeStyle = SHELLS[s.type].color;
        g.lineWidth = 1.2;
        g.beginPath(); g.arc(s.x, s.y, sky.burstR(sky.stats(s.type)), 0, TAU); g.stroke();
      }
      const spr = shellSprite(s.type), hw = r * 2.3 * sc * vis;
      g.globalAlpha = a;
      g.drawImage(spr, s.x - hw, s.y - hw, hw * 2, hw * 2);
      if (s.state === 'primed' || s.state === 'charging') {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.85;
        g.drawImage(glow('#ffffff'), s.x - r * 1.7, s.y - r * 1.7, r * 3.4, r * 3.4);
        g.globalCompositeOperation = 'source-over';
      }
      if (s.state === 'idle' && (view.hover === s.id || (cur && U.d2(s.x, s.y, cur.x, cur.y) <= (cur.R + r * 0.6) ** 2))) {
        g.globalAlpha = 0.9 * a;
        g.strokeStyle = view.hover === s.id ? '#ffd36b' : '#fff3dc';
        g.lineWidth = 2;
        g.beginPath(); g.arc(s.x, s.y, r + 6 + Math.sin(time * 8) * 1.5, 0, TAU); g.stroke();
      }
    }
    g.globalAlpha = 1;
  }
  function drawCursor(c) {
    g.save();
    g.setLineDash([7, 8]);
    g.lineDashOffset = -time * 24;
    g.beginPath(); g.arc(c.x, c.y, c.R, 0, TAU);
    g.fillStyle = 'rgba(255,190,110,0.07)'; g.fill();
    g.strokeStyle = 'rgba(255,243,220,0.8)'; g.lineWidth = 1.6; g.stroke();
    g.setLineDash([]);
    g.globalCompositeOperation = 'lighter';
    const f = 12 + Math.sin(time * 18) * 3;
    g.drawImage(glow('#ffcf7a'), c.x - f, c.y - f, f * 2, f * 2);
    g.restore();
  }
  function drawPops() {
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.lineJoin = 'round';
    for (const p of pops) {
      const u = p.t / p.life;
      const sc = p.t < 0.15 ? Math.max(0.01, U.easeOutBack(p.t / 0.15)) : 1;
      const a = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
      const y = p.y - 30 * U.easeOutCubic(Math.min(1, u * 1.3));
      g.save();
      g.globalAlpha = Math.max(0, a);
      g.translate(p.x, y);
      g.scale(sc, sc);
      g.font = p.font;
      let tw = p.gap * (p.items.length - 1);
      for (const it of p.items) { it.w = g.measureText(it.t).width; tw += it.w; }
      let cx = -tw / 2;
      for (const it of p.items) {
        g.lineWidth = 5; g.strokeStyle = 'rgba(20,13,43,0.92)';
        g.strokeText(it.t, cx, 0);
        g.fillStyle = it.c;
        g.fillText(it.t, cx, 0);
        cx += it.w + p.gap;
      }
      g.restore();
    }
    g.globalAlpha = 1;
  }

  // ================================================================ API
  function update(dt) {
    time += dt;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.t += dt;
      if (p.t < 0) continue;
      if (p.t >= p.life) { P[i] = P[P.length - 1]; P.pop(); free.push(p); continue; }
      const dr = Math.max(0, 1 - p.drag * dt);
      p.vx *= dr;
      p.vy = p.vy * dr + p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t >= pops[i].life) pops.splice(i, 1); }
    for (let i = smokes.length - 1; i >= 0; i--) {
      const s = smokes[i];
      s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.t >= s.life) smokes.splice(i, 1);
    }
    for (let i = shocks.length - 1; i >= 0; i--) { shocks[i].t += dt; if (shocks[i].t >= shocks[i].life) shocks.splice(i, 1); }
    trauma = Math.max(0, trauma - dt * 1.7);
    flashA = Math.max(0, flashA - dt * 3.5);
  }

  function render(sky, view) {
    if (!g) return;
    if (sceneDirty || !bg) buildScene();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.drawImage(bg, 0, 0);
    const amp = 12 * trauma * trauma;
    const sx = amp * (Math.sin(time * 71) + Math.sin(time * 43)) * 0.5;
    const sy = amp * (Math.sin(time * 59 + 1) + Math.sin(time * 37 + 2)) * 0.5;
    g.setTransform(k, 0, 0, k, sx * k, sy * k);
    drawStars(view.fog ? 0.3 : 1);
    drawSmoke();
    if (view.fog) { g.fillStyle = 'rgba(28,38,62,0.5)'; g.fillRect(-20, -20, W + 40, gy + 60); }
    if (sky) { drawBursts(sky); if (sky.pulls.length) drawPulls(sky); }
    g.globalCompositeOperation = 'lighter';
    drawParticles();
    if (sky) drawCometsFrags(sky);
    g.globalCompositeOperation = 'source-over';
    if (sky) drawShells(sky, view);
    g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = groundCol;
    g.fillRect(-20, H - 16, W + 40, 30);
    g.setTransform(1, 0, 0, 1, sx * k, sy * k);
    g.drawImage(fg, 0, 0);
    g.setTransform(k, 0, 0, k, sx * k, sy * k);
    const S = SCENES[sceneId];
    if (S && S.anim) S.anim.call(S, sky);
    if (view.lamp) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.18;
      g.drawImage(glow('#dfe8ff'), view.lamp.x - 150, view.lamp.y - 150, 300, 300);
      g.restore();
    }
    drawPops();
    if (view.cursor) drawCursor(view.cursor);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (flashA > 0.004) {
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = `rgba(${flashRGB},${flashA})`;
      g.fillRect(0, 0, cv.width, cv.height);
      g.globalCompositeOperation = 'source-over';
    }
  }

  function init(canvas) {
    cv = canvas;
    g = cv.getContext('2d');
  }
  function resize(L) {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(L.cssW * dpr), h = Math.round(L.cssH * dpr);
    cv.width = w; cv.height = h;
    cv.style.width = L.cssW + 'px';
    cv.style.height = L.cssH + 'px';
    W = L.W; H = L.H; gy = L.groundY;
    k = w / W;
    vis = U.clamp(L.s * 0.8, 1, 1.6);
    spriteC.clear();
    sceneDirty = true;
  }
  function setScene(id) {
    if (id !== sceneId || !bg) { sceneId = id; sceneDirty = true; }
  }
  function setReduce(v) { reduce = !!v; }
  function clear() { for (const p of P) free.push(p); P.length = 0; pops.length = 0; shocks.length = 0; }

  return Object.assign({ init, resize, render, update, setScene, setReduce, popup, whirl, shellIcon, clear, ambient,
    celebrate(x, y) { sphere(x, y, ['#ffd36b', '#ff4766', '#39c2ff', '#56f29a', '#ffffff'], 60, 260); addFlash(0.12, '255,220,160'); },
  }, ev);
})();
