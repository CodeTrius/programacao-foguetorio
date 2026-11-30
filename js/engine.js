'use strict';
/* Foguetório — o céu: física das conchas e reação em cadeia.
   Não conhece pontuação nem interface: avisa a camada de jogo por callbacks (cb)
   e a camada visual por this.fx (que pode ser nulo em simulação). */

class Sky {
  constructor(o) {
    this.rng = o.rng || new U.RNG(U.newSeed());
    this.cb = o.cb || {};
    this.fx = o.fx || null;
    this.mods = o.mods || baseMods();
    this.rule = o.rule || {};
    this.shells = [];
    this.bursts = [];
    this.comets = [];
    this.frags = [];
    this.pulls = [];
    this.timers = [];
    this.chain = null;
    this.time = 0;
    this.nid = 1;
    this.wind = this.rule.wind || 0;
    this.setBounds(o.W || 1280, o.H || 720, o.area || { x0: 40, y0: 100, x1: 1240, y1: 560 });
  }

  setBounds(W, H, area) {
    this.W = W; this.H = H; this.area = area;
    for (const s of this.shells) {
      if (s.state === 'launch') { s.tx = U.clamp(s.tx, area.x0, area.x1); s.ty = U.clamp(s.ty, area.y0, area.y1); s.sy = H + 30; }
      else if (s.state !== 'dead') { s.x = U.clamp(s.x, area.x0, area.x1); s.y = U.clamp(s.y, area.y0, area.y1); }
    }
  }

  stats(type) { return this.cb.stats ? this.cb.stats(type) : shellStats(type, 1); }
  burstR(st) { return K.BURST_R * (st.radius || 1) * this.mods.burstMul * (this.rule.burstMul || 1); }
  alive() { let n = 0; for (const s of this.shells) if (s.state !== 'dead') n++; return n; }
  idle() { return this.shells.filter(s => s.state === 'idle'); }
  randomIdle() { const a = this.idle(); return a.length ? this.rng.pick(a) : null; }

  pickSpot() {
    const a = this.area, r = this.rng;
    let best = null, bestD = -1;
    for (let i = 0; i < 10; i++) {
      const x = r.range(a.x0, a.x1), y = r.range(a.y0, a.y1);
      let md = 1e12;
      for (const s of this.shells) {
        if (s.state === 'dead') continue;
        const px = s.state === 'launch' ? s.tx : s.x, py = s.state === 'launch' ? s.ty : s.y;
        const d = U.d2(x, y, px, py);
        if (d < md) md = d;
      }
      if (md > 46 * 46) return { x, y };
      if (md > bestD) { bestD = md; best = { x, y }; }
    }
    return best;
  }

  launch(type, delay = 0) {
    const T = SHELLS[type];
    const st = this.stats(type);
    const p = this.pickSpot();
    const ang = this.rng.range(0, Math.PI * 2);
    let spd = this.rng.range(5, 13);
    if (st.speed) spd = st.speed * this.rng.range(0.85, 1.15);
    spd *= this.mods.driftMul || 1;
    const sx = U.clamp(p.x + this.rng.range(-90, 90), this.area.x0, this.area.x1);
    const s = {
      id: this.nid++, type, size: T.size || K.SIZE, state: 'launch',
      x: sx, y: this.H + 30, sx, sy: this.H + 30, tx: p.x, ty: p.y,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd * (st.speed ? 1 : 0.6),
      lt: -delay, ldur: this.rng.range(0.75, 1.05),
      bob: this.rng.range(0, 6.28), bobS: this.rng.range(1.2, 2.2), ph: this.rng.range(0, 6.28),
      pt: 0, ct: 0, gen: 0, fromX: 0, fromY: 0, charged: false, R: 0,
    };
    this.shells.push(s);
    if (this.fx && delay <= 0) this.fx.launch(s);
    else if (this.fx) s.needLaunchFx = true;
    return s;
  }

  // ---------------------------------------------------------------- jogador
  spark(x, y, R) {
    if (this.chain) return false;
    this.chain = { count: 0, chips: 0, mult: 1, types: new Set(), idle: 0, flags: {}, lastBase: [], index: 0, sparkX: x, sparkY: y };
    if (this.cb.chainStart) this.cb.chainStart(this.chain);
    this.addBurst(x, y, R, { type: 'spark', gen: 0, hold: 0.1 });
    if (this.fx) this.fx.spark(x, y, R);
    return true;
  }

  prime(s, fx, fy, gen) {
    if (s.state !== 'idle') return;
    s.state = 'primed';
    s.pt = this.rng.range(0.07, 0.13);
    s.fromX = fx; s.fromY = fy; s.gen = gen;
    if (this.fx) this.fx.prime(s);
  }

  addBurst(x, y, R, o = {}) {
    const b = {
      x, y, r: 0, maxR: R, t: 0,
      grow: o.grow || K.GROW, hold: o.hold != null ? o.hold : K.HOLD, fade: o.fade || K.FADE,
      type: o.type || 'spark', gen: o.gen || 0,
    };
    this.bursts.push(b);
    return b;
  }

  explode(s) {
    s.state = 'dead';
    const st = this.stats(s.type);
    const ch = this.chain;
    if (ch) {
      ch.count++;
      ch.types.add(s.type);
      if (this.cb.explode) this.cb.explode(s, ch, null);
    }
    const R = this.burstR(st);
    s.R = R;
    this.addBurst(s.x, s.y, R, { type: s.type, gen: s.gen, hold: st.linger || K.HOLD, fade: st.linger ? 0.9 : K.FADE });
    if (st.frags) this.spawnFrags(s, st.frags, R);
    if (st.comet) this.spawnComet(s, st.comet, st.cometWidth || 1);
    if (st.repeats) for (let i = 1; i <= st.repeats; i++) this.timers.push({ t: 0.42 * i, fn: () => this.retrigger(s, R) });
    if (this.fx) this.fx.explode(s, R, ch ? ch.count : 0, st);
  }

  retrigger(s, R) {
    const ch = this.chain;
    if (ch) {
      ch.count++;
      if (this.cb.explode) this.cb.explode(s, ch, { retrigger: true });
    }
    this.addBurst(s.x, s.y, R * 0.8, { type: s.type, gen: s.gen });
    if (this.fx) this.fx.crackle(s, R * 0.8, ch ? ch.count : 0);
  }

  spawnFrags(s, n, R) {
    const a0 = this.rng.range(0, Math.PI * 2);
    for (let i = 0; i < n; i++) {
      const ang = a0 + (i / n) * Math.PI * 2;
      this.frags.push({ x: s.x, y: s.y, vx: Math.cos(ang) * 430, vy: Math.sin(ang) * 430, t: 0, life: 0.38, r: R * 0.55, gen: s.gen });
    }
  }

  spawnComet(s, dist, wmul) {
    let dx = s.x - s.fromX, dy = s.y - s.fromY;
    let d = Math.hypot(dx, dy);
    if (d < 1) { const ang = this.rng.range(0, Math.PI * 2); dx = Math.cos(ang); dy = Math.sin(ang); d = 1; }
    this.comets.push({ x: s.x, y: s.y, vx: dx / d, vy: dy / d, spd: 720, d: 0, max: dist, w: 34 * wmul, gen: s.gen });
    if (this.fx) this.fx.comet(s);
  }

  // Iara: cada concha é puxada devagar para o centro das vizinhas
  clusterPull(s, dt) {
    let cx = 0, cy = 0, n = 0;
    for (const o of this.shells) {
      if (o === s || o.state !== 'idle') continue;
      if (U.d2(s.x, s.y, o.x, o.y) < 240 * 240) { cx += o.x; cy += o.y; n++; }
    }
    if (!n) return;
    cx /= n; cy /= n;
    const k = 0.22 * this.mods.cluster * dt;
    s.x += (cx - s.x) * k;
    s.y += (cy - s.y) * k;
  }

  busy() {
    for (const s of this.shells) if (s.state === 'primed' || s.state === 'charging') return true;
    for (const b of this.bursts) if (b.t <= b.grow + b.hold) return true;
    return this.comets.length > 0 || this.frags.length > 0 || this.timers.length > 0;
  }

  // festa final: tudo que sobrou explode em onda (sem pontuar)
  finale() {
    this.chain = null;
    const rest = this.shells.filter(s => s.state === 'idle' || s.state === 'launch');
    rest.sort((a, b) => a.x - b.x);
    rest.forEach((s, i) => {
      this.timers.push({ t: 0.12 + i * 0.055, fn: () => {
        if (s.state === 'launch') { s.state = 'idle'; if (s.lt < 0) { s.x = s.tx; s.y = s.ty; } }
        if (s.state === 'idle') this.prime(s, s.x, s.y + 1, 1);
      } });
    });
  }

  // ---------------------------------------------------------------- simulação
  update(dt) {
    this.time += dt;
    const a = this.area, m = this.mods;

    for (const p of this.pulls) p.t += dt;
    if (this.pulls.length) this.pulls = this.pulls.filter(p => p.t < p.dur);

    for (const s of this.shells) {
      if (s.state === 'dead') continue;
      if (s.state === 'launch') {
        s.lt += dt;
        if (s.lt < 0) continue;
        if (s.needLaunchFx) { s.needLaunchFx = false; if (this.fx) this.fx.launch(s); }
        const k = Math.min(1, s.lt / s.ldur), e = U.easeOutCubic(k);
        const px = s.x, py = s.y;
        s.x = U.lerp(s.sx, s.tx, e);
        s.y = U.lerp(s.sy, s.ty, e);
        if (this.fx && k < 0.97) this.fx.rocketTrail(s, px, py);
        if (k >= 1) { s.state = 'idle'; if (this.fx) this.fx.deploy(s); }
        continue;
      }
      if (s.state === 'idle') {
        if (m.cluster) this.clusterPull(s, dt);
        for (const p of this.pulls) {
          const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
          if (d < p.r && d > 1) {
            const mv = Math.min(390 * (1 - (d / p.r) * 0.55) * dt, d - 6);
            if (mv > 0) { s.x += (dx / d) * mv; s.y += (dy / d) * mv; }
          }
        }
        s.x += (s.vx + this.wind) * dt;
        s.y += s.vy * dt;
        s.bob += s.bobS * dt;
        s.y += Math.cos(s.bob) * 3.2 * dt;
        if (this.wind) {
          if (s.x > a.x1 + 30) s.x = a.x0 - 30;
          else if (s.x < a.x0 - 30) s.x = a.x1 + 30;
        } else if (s.x < a.x0) { s.x = a.x0; s.vx = Math.abs(s.vx); }
        else if (s.x > a.x1) { s.x = a.x1; s.vx = -Math.abs(s.vx); }
        if (s.y < a.y0) { s.y = a.y0; s.vy = Math.abs(s.vy); }
        else if (s.y > a.y1) { s.y = a.y1; s.vy = -Math.abs(s.vy); }
      } else if (s.state === 'primed') {
        s.pt -= dt;
        if (s.pt <= 0) {
          const st = this.stats(s.type);
          if (st.pull && !s.charged) {
            s.charged = true; s.state = 'charging'; s.ct = 0.6;
            const r = st.pull;
            this.pulls.push({ x: s.x, y: s.y, r, t: 0, dur: 0.6 });
            if (this.fx) this.fx.charge(s, r);
          } else this.explode(s);
        }
      } else if (s.state === 'charging') {
        s.ct -= dt;
        if (s.ct <= 0) this.explode(s);
      }
    }

    for (const b of this.bursts) {
      b.t += dt;
      b.r = b.maxR * U.easeOutCubic(Math.min(1, b.t / b.grow));
      if (b.t <= b.grow + b.hold) {
        for (const s of this.shells) {
          if (s.state !== 'idle') continue;
          const rr = b.r + s.size * 0.6;
          if (U.d2(s.x, s.y, b.x, b.y) <= rr * rr) this.prime(s, b.x, b.y, b.gen + 1);
        }
      }
    }
    if (this.bursts.length) this.bursts = this.bursts.filter(b => b.t < b.grow + b.hold + b.fade);

    for (const c of this.comets) {
      const step = c.spd * dt;
      c.x += c.vx * step; c.y += c.vy * step; c.d += step;
      if (c.x < a.x0 - 20 || c.x > a.x1 + 20) { c.vx = -c.vx; c.x = U.clamp(c.x, a.x0 - 20, a.x1 + 20); }
      if (c.y < a.y0 - 20 || c.y > a.y1 + 20) { c.vy = -c.vy; c.y = U.clamp(c.y, a.y0 - 20, a.y1 + 20); }
      for (const s of this.shells) {
        if (s.state !== 'idle') continue;
        const rr = c.w + s.size * 0.6;
        if (U.d2(s.x, s.y, c.x, c.y) <= rr * rr) this.prime(s, c.x - c.vx * 30, c.y - c.vy * 30, c.gen + 1);
      }
      if (this.fx) this.fx.cometTrail(c);
      if (c.d >= c.max) {
        c.dead = true;
        this.addBurst(c.x, c.y, K.BURST_R * 0.8 * m.burstMul * (this.rule.burstMul || 1), { type: 'cometa', gen: c.gen });
        if (this.fx) this.fx.cometPop(c);
      }
    }
    if (this.comets.length) this.comets = this.comets.filter(c => !c.dead);

    for (const f of this.frags) {
      f.t += dt;
      const dr = Math.max(0, 1 - 2.2 * dt);
      f.vx *= dr; f.vy = f.vy * dr + 30 * dt;
      f.x += f.vx * dt; f.y += f.vy * dt;
      for (const s of this.shells) {
        if (s.state !== 'idle') continue;
        const rr = 10 + s.size * 0.6;
        if (U.d2(s.x, s.y, f.x, f.y) <= rr * rr) this.prime(s, f.x, f.y, f.gen + 1);
      }
      if (this.fx) this.fx.fragTrail(f);
      if (f.t >= f.life) {
        f.dead = true;
        this.addBurst(f.x, f.y, f.r, { type: 'cruzeta', gen: f.gen });
        if (this.fx) this.fx.fragPop(f);
      }
    }
    if (this.frags.length) this.frags = this.frags.filter(f => !f.dead);

    if (this.timers.length) {
      const due = [];
      for (const tm of this.timers) { tm.t -= dt; if (tm.t <= 0) due.push(tm); }
      if (due.length) {
        this.timers = this.timers.filter(tm => tm.t > 0);
        for (const tm of due) tm.fn();
      }
    }

    if (this.chain) {
      if (this.busy()) this.chain.idle = 0;
      else {
        this.chain.idle += dt;
        if (this.chain.idle >= 0.22) {
          if (this.cb.chainWouldEnd && this.cb.chainWouldEnd(this.chain)) this.chain.idle = 0;
          else {
            const ch = this.chain;
            this.chain = null;
            if (this.cb.chainEnd) this.cb.chainEnd(ch);
          }
        }
      }
    }

    if (this.shells.length > 90) this.shells = this.shells.filter(s => s.state !== 'dead');
  }

  // ---------------------------------------------------------------- IA (tela de título e simulador)
  // Estima o valor de cada ponto candidato por uma busca em largura sobre as posições atuais.
  // mode 'value' = maior Fichas × Mult estimado; 'count' = maior cadeia (ignora o tipo das conchas)
  bestSpark(R, noise = 0, mode = 'value') {
    const idle = this.idle();
    const n = idle.length;
    if (!n) return null;
    const st = idle.map(s => this.stats(s.type));
    const rad = st.map(x => this.burstR(x));
    const adj = [];
    for (let i = 0; i < n; i++) {
      const row = [];
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const rr = rad[i] + idle[j].size * 0.6;
        if (U.d2(idle[i].x, idle[i].y, idle[j].x, idle[j].y) <= rr * rr) row.push(j);
      }
      adj.push(row);
    }
    const cands = [];
    for (let i = 0; i < n; i++) {
      cands.push({ x: idle[i].x, y: idle[i].y });
      for (let j = i + 1; j < n; j++) {
        if (U.d2(idle[i].x, idle[i].y, idle[j].x, idle[j].y) < (R * 1.8) * (R * 1.8)) cands.push({ x: (idle[i].x + idle[j].x) / 2, y: (idle[i].y + idle[j].y) / 2 });
      }
    }
    const seen = new Uint8Array(n);
    let best = null, bv = -1;
    for (const c of cands) {
      seen.fill(0);
      const q = [];
      for (let i = 0; i < n; i++) {
        const rr = R + idle[i].size * 0.6;
        if (U.d2(c.x, c.y, idle[i].x, idle[i].y) <= rr * rr) { seen[i] = 1; q.push(i); }
      }
      let chips = 0, mult = 1;
      for (let h = 0; h < q.length; h++) {
        const i = q[h], x = st[i];
        chips += x.chips || 0; mult += x.mult || 0;
        if (x.xmult) mult *= x.xmult;
        for (const j of adj[i]) if (!seen[j]) { seen[j] = 1; q.push(j); }
      }
      const v = (mode === 'count' ? q.length + chips * mult * 1e-9 : chips * mult) * (1 + noise * Math.random());
      if (v > bv) { bv = v; best = { x: c.x, y: c.y, v: chips * mult, n: q.length }; }
    }
    return best;
  }
}
