'use strict';
/* Foguetório — a partida: pontuação, amuletos, economia, barraca e progresso.
   Fala com a interface (UI), o visual (FX) e o som (SFX); no simulador essas três viram no-ops. */

const Game = {
  phase: 'boot',
  run: null,
  round: null,
  sky: null,
  rule: {},
  mods: baseMods(),
  demo: null,
  timers: [],
  sim: false,
  uid: 1,
  statCache: {},
  _resolved: null,
  layout: { W: 1280, H: 720, groundY: 580, area: { x0: 40, y0: 120, x1: 1240, y1: 540 } },
  settings: { lang: 'pt', sfx: true, music: true, reduceFx: false, diff: DIFFICULTY.DEFAULT, char: 'capi' },
  meta: { bestFest: 0, bestChain: 0, bestChainScore: 0, runs: 0, wins: 0, tutorial: false, levels: {}, ach: {}, unlocks: [], daily: {} },
  summary: null,
  aim: null,          // última posição da mira (para o pavio que queima sozinho)
  ambientT: 2,        // relógio dos fogos de fundo

  // ================================================================ persistência
  store: {
    get(k) { try { const v = localStorage.getItem('foguetorio:' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('foguetorio:' + k, JSON.stringify(v)); } catch (e) { /* armazenamento indisponível */ } },
    del(k) { try { localStorage.removeItem('foguetorio:' + k); } catch (e) { /* idem */ } },
  },
  loadPrefs() {
    const s = this.store.get('settings');
    if (s) Object.assign(this.settings, s);
    else {
      try { if (navigator.language && !/^pt/i.test(navigator.language)) this.settings.lang = 'en'; } catch (e) { /* sem navigator */ }
      try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.settings.reduceFx = true; } catch (e) { /* sem matchMedia */ }
    }
    const m = this.store.get('meta');
    if (m) Object.assign(this.meta, m);
    for (const k of ['levels', 'ach', 'daily']) if (!this.meta[k] || typeof this.meta[k] !== 'object') this.meta[k] = {};
    if (!Array.isArray(this.meta.unlocks)) this.meta.unlocks = [];
    this.settings.diff = DIFFICULTY.clamp(this.settings.diff);
    if (!CHAR_BY_ID[this.settings.char] || !this.owns('char:' + this.settings.char)) this.settings.char = 'capi';
  },
  // recorde por nível de dificuldade: { festival mais longe, venceu? }
  levelRecord(lv) { return this.meta.levels[lv] || { fest: 0, won: false }; },
  recordLevel(won) {
    const lv = this.run.diff, rec = Object.assign({ fest: 0, won: false }, this.meta.levels[lv]);
    rec.fest = Math.max(rec.fest, won ? FESTIVALS.length : Math.min(this.run.fest + 1, FESTIVALS.length));
    if (won) rec.won = true;
    this.meta.levels[lv] = rec;
  },
  savePrefs() { this.store.set('settings', this.settings); },
  saveMeta() { this.store.set('meta', this.meta); },

  serialize() {
    const r = this.run;
    if (!r) return null;
    return {
      v: 1, seed: r.seed, rng: r.rng.s, fest: r.fest, show: r.show, endless: r.endless, money: r.money,
      deck: r.deck.slice(), relics: r.relics.map(x => ({ id: x.id, data: x.data, price: x.price })),
      levels: r.levels, removeCost: r.removeCost, stats: r.stats, shop: r.shop, endlessRules: r.endlessRules,
      diff: r.diff, twists: r.twists, char: r.char, daily: r.daily, log: r.log,
      phase: this.phase === 'shop' ? 'shop' : 'intro',
    };
  },
  saveRun() { if (!this.sim && this.run) this.store.set('run', this.serialize()); },
  clearRun() { this.store.del('run'); },
  hasSave() { const s = this.store.get('run'); return !!(s && s.v === 1); },

  restore(s) {
    if (!s || s.v !== 1) return false;
    const rng = new U.RNG(1); rng.s = s.rng >>> 0;
    this.run = {
      seed: s.seed, rng, fest: s.fest, show: s.show, endless: !!s.endless, money: s.money,
      deck: s.deck.slice(), relics: s.relics.filter(x => RELIC_BY_ID[x.id]).map(x => ({ id: x.id, uid: this.uid++, data: x.data || {}, price: x.price || RELIC_BY_ID[x.id].price })),
      levels: s.levels || {}, removeCost: s.removeCost || K.REMOVE, stats: s.stats, shop: s.shop || null, endlessRules: s.endlessRules || {},
      diff: DIFFICULTY.clamp(s.diff || 3), twists: s.twists || {},
      char: CHAR_BY_ID[s.char] ? s.char : 'capi', daily: s.daily || null, log: s.log || [],
    };
    this.relicsChanged();
    if (s.phase === 'shop' && this.run.shop) this.enterShop();
    else this.toIntro();
    return true;
  },

  // ================================================================ utilidades
  later(t, fn) { if (this.sim) { this.timers.push({ t, fn }); return; } this.timers.push({ t, fn }); },
  fest(f) { const i = f === undefined ? this.run.fest : f; return FESTIVALS[i % FESTIVALS.length]; },
  festCount() { return FESTIVALS.length; },
  showName(f, sh) {
    const F = this.fest(f);
    return sh === 2 ? I18N.L(F.boss) : I18N.L(F.shows[sh]);
  },
  diff() { return DIFFICULTY.get(this.run ? this.run.diff : this.settings.diff); },
  char() { return CHAR_BY_ID[(this.run && this.run.char) || 'capi'] || CHARACTERS[0]; },
  dailyMods() { return this.run && this.run.daily ? this.run.daily.mods.map(id => DAILY_BY_ID[id]).filter(Boolean) : []; },

  // ================================================================ desbloqueios e conquistas
  // o jogador já liberou isso? (vale para escolher pirotécnico e para o álbum)
  owns(key) { return !LOCKED_BY_DEFAULT.has(key) || this.meta.unlocks.includes(key); },
  // pode aparecer nesta partida? No Desafio do Dia tudo vale (todo mundo joga com as mesmas cartas)
  isUnlocked(key) { return !!(this.run && this.run.daily) || this.owns(key); },
  award(id) {
    const a = ACH_BY_ID[id];
    if (!a || this.meta.ach[id]) return false;
    this.meta.ach[id] = Date.now();
    if (a.reward && !this.meta.unlocks.includes(a.reward)) this.meta.unlocks.push(a.reward);
    this.saveMeta();
    if (!this.sim) { UI.achievement(a); SFX.unlock(); }
    return true;
  },
  rewardName(key) {
    const [kind, id] = key.split(':');
    const src = kind === 'char' ? CHAR_BY_ID[id] : kind === 'relic' ? RELIC_BY_ID[id] : SHELLS[id];
    return src ? I18N.L(src.name) : key;
  },

  // ================================================================ desafio do dia
  dailyKey(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },
  dailyConfig(key = this.dailyKey()) {
    let h = 2166136261;
    for (const ch of 'foguetorio:' + key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    const r = new U.RNG(h >>> 0);
    const char = r.pick(CHARACTERS).id;
    const level = r.pick([4, 5, 5, 6]);
    const pool = r.shuffle(DAILY_MODS.map(d => d.id));
    return { key, seed: (h ^ 0x5bd1e995) >>> 0, char, level, mods: pool.slice(0, 2) };
  },
  dailyRecord(key = this.dailyKey()) { return this.meta.daily[key] || null; },
  dailyStreak() {
    let n = 0;
    const d = new Date();
    if (!this.meta.daily[this.dailyKey(d)]) d.setDate(d.getDate() - 1); // a sequência continua viva até o fim de hoje
    while (this.meta.daily[this.dailyKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },
  newDaily() {
    const c = this.dailyConfig();
    this.newRun(c.seed, c.level, c.char, { key: c.key, mods: c.mods });
  },
  recordDaily(won) {
    const r = this.run;
    if (!r || !r.daily) return;
    const rec = Object.assign({ tries: 0, best: 0, fest: 0, show: 0, chain: 0, won: false, log: [] }, this.meta.daily[r.daily.key]);
    if (!r.dailyCounted) { rec.tries++; r.dailyCounted = true; } // vitória + Modo Infinito contam como uma tentativa só
    const score = r.stats.totalScore;
    if (score >= rec.best) Object.assign(rec, { best: score, fest: Math.min(r.fest, FESTIVALS.length - 1), show: r.show, chain: r.stats.bestChain, log: r.log.slice(0, 15), won: rec.won || won });
    if (won) rec.won = true;
    this.meta.daily[r.daily.key] = rec;
    if (Object.keys(this.meta.daily).length >= 3) this.award('daily3');
  },
  // texto para compartilhar (estilo Wordle): um quadradinho por show
  shareText(key = this.dailyKey()) {
    const rec = this.meta.daily[key];
    if (!rec) return '';
    const c = this.dailyConfig(key);
    const [, mo, da] = key.split('-');
    const log = rec.log || [];
    const cells = [];
    for (let i = 0; i < 15; i++) cells.push(log[i] === 'W' ? (i % 3 === 2 ? '🟨' : '🟩') : log[i] === 'L' ? '🟥' : '⬛');
    const grid = [0, 3, 6, 9, 12].map(i => cells.slice(i, i + 3).join('')).join(' ');
    const ch = CHAR_BY_ID[c.char];
    return [
      `Foguetório · ${I18N.t('dailyTitle')} ${da}/${mo}`,
      `${ch.e || '🦫'} ${I18N.L(ch.name)} · ${I18N.t('diffLevel', { n: c.level })} · ${c.mods.map(id => I18N.L(DAILY_BY_ID[id].name)).join(' + ')}`,
      grid,
      `✨ ${I18N.num(rec.best)} ${I18N.t('points')} · 🔥 ${I18N.t('chainOf', { n: rec.chain })}`,
    ].join('\n');
  },
  target(f, sh) {
    const fi = f === undefined ? this.run.fest : f, si = sh === undefined ? this.run.show : sh;
    const T = K.TARGETS;
    const base = fi < T.length ? T[fi] : T[T.length - 1] * Math.pow(K.ENDLESS_GROWTH, fi - T.length + 1);
    const rid = this.ruleId(fi, si);
    const dm = DIFFICULTY.targetMul(this.run ? this.run.diff : this.settings.diff, fi);
    let v = base * K.SHOW_MUL[si] * dm * (rid && RULES[rid].targetMul ? RULES[rid].targetMul : 1);
    for (const d of this.dailyMods()) if (d.targetMul) v *= d.targetMul;
    const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1));
    return Math.round(v / mag) * mag;
  },
  ruleId(f, sh) {
    const fi = f === undefined ? this.run.fest : f, si = sh === undefined ? this.run.show : sh;
    const r = this.run;
    if (si !== 2) {
      // níveis altos: regra-surpresa também nos shows comuns (sorteada uma vez por partida)
      const tw = this.diff().twist;
      if (!tw || fi < DIFFICULTY.PENALTY_FROM || (tw < 2 && si !== 1)) return null;
      const key = fi * 3 + si;
      if (!r.twists[key]) r.twists[key] = r.rng.pick(TWIST_RULES);
      return r.twists[key];
    }
    if (fi < FESTIVALS.length) return FESTIVALS[fi].rule;
    if (!r.endlessRules[fi]) r.endlessRules[fi] = r.rng.pick(ENDLESS_RULES);
    return r.endlessRules[fi];
  },
  deckCounts() {
    const c = {};
    for (const t of this.run.deck) c[t] = (c[t] || 0) + 1;
    return c;
  },
  eatShell(type) {
    const d = this.run.deck;
    if (d.length <= K.MIN_DECK) return false;
    const i = d.indexOf(type);
    if (i < 0) return false;
    d.splice(i, 1);
    return true;
  },

  // ---- amuletos
  relicsChanged() {
    this._resolved = null;
    this.statCache = {};
    this.mods = baseMods();
    for (const R of this.resolved()) if (R.def.mods) R.def.mods(this.mods, R);
  },
  resolved() {
    if (this._resolved) return this._resolved;
    const rs = this.run ? this.run.relics : [];
    const out = [];
    for (let i = 0; i < rs.length; i++) {
      let j = i, def = RELIC_BY_ID[rs[i].id], guard = 0;
      while (def.copy && j + 1 < rs.length && guard++ < 10) { j++; def = RELIC_BY_ID[rs[j].id]; }
      if (def.copy) continue;
      out.push({ def, data: rs[j].data, inst: rs[i], id: def.id });
    }
    // pirotécnico e regras do dia entram como “amuletos invisíveis” (depois dos do varal)
    if (this.run) {
      const ch = this.char();
      out.push({ def: ch, data: {}, inst: { uid: 'char', id: ch.id, char: true }, id: 'char:' + ch.id });
      for (const d of this.dailyMods()) out.push({ def: d, data: {}, inst: { uid: 'daily:' + d.id, id: d.id, daily: true }, id: 'daily:' + d.id });
    }
    this._resolved = out;
    return out;
  },
  araraTarget(inst) {
    const rs = this.run ? this.run.relics : [];
    let i = rs.indexOf(inst);
    if (i < 0) return '—';
    let guard = 0;
    while (i + 1 < rs.length && guard++ < 10) {
      i++;
      const d = RELIC_BY_ID[rs[i].id];
      if (!d.copy) return I18N.L(d.name);
    }
    return '—';
  },
  stats(type) {
    let s = this.statCache[type];
    if (s) return s;
    s = shellStats(type, this.run ? this.run.levels[type] : 1);
    const m = this.mods;
    if (type === 'violeta') s.xmult += m.violetAdd;
    if (type === 'estrela') { s.xmult += m.starAdd; s.speed *= m.starSlow; }
    if (type === 'cruzeta') s.frags += m.fragsAdd;
    if (type === 'estalo') s.repeats += m.crackleAdd;
    if (type === 'salgueiro') s.linger *= m.willowMul;
    if (type === 'cometa') s.comet *= m.cometMul;
    if (type === 'ima') s.pull *= m.pullMul;
    if (type === 'bombao') s.radius *= m.bombMul;
    if (type === 'ouro') s.money += m.goldAdd;
    s.cometWidth = m.cometWidth;
    this.statCache[type] = s;
    return s;
  },
  capacity() {
    let cap = K.CAPACITY + this.mods.capAdd;
    if (this.rule && this.rule.capMul) cap = Math.round(cap * this.rule.capMul);
    return cap;
  },

  // ================================================================ fluxo de telas
  setLayout(L) {
    this.layout = L;
    if (this.sky) this.sky.setBounds(L.W, L.H, L.area);
  },
  newSky(o) {
    const L = this.layout;
    return new Sky(Object.assign({ W: L.W, H: L.H, area: L.area, fx: this.sim ? null : FX }, o));
  },

  toTitle() {
    this.phase = 'title';
    this.run = null; this.round = null; this.timers = [];
    this._resolved = null; this.mods = baseMods(); this.rule = {};
    FX.setScene('copacabana');
    UI.showTitle();
    this.startDemo(1);
  },

  // daily = { key, mods } para o Desafio do Dia
  newRun(seed, level, charId, daily) {
    const s = seed || U.newSeed();
    const diff = DIFFICULTY.clamp(level || this.settings.diff);
    const cid = CHAR_BY_ID[charId] ? charId : (CHAR_BY_ID[this.settings.char] ? this.settings.char : 'capi');
    const ch = CHAR_BY_ID[cid];
    const deck = [];
    const addDeck = obj => { for (const t in obj) for (let i = 0; i < obj[t]; i++) deck.push(t); };
    addDeck(ch.deck || K.START_DECK);
    const mods = daily ? daily.mods.map(id => DAILY_BY_ID[id]).filter(Boolean) : [];
    for (const d of mods) if (d.deck) addDeck(d.deck);
    this.run = {
      seed: s, rng: new U.RNG(s), fest: 0, show: 0, endless: false, money: DIFFICULTY.get(diff).money + (ch.money || 0),
      deck, relics: [], levels: {}, removeCost: K.REMOVE, shop: null, endlessRules: {}, diff, twists: {},
      char: cid, daily: daily ? { key: daily.key, mods: daily.mods.slice() } : null, log: [],
      stats: { bestChain: 0, bestChainScore: 0, explosions: 0, showsWon: 0, totalScore: 0 },
    };
    for (const d of mods) {
      if (!d.gift) continue;
      const pool = RELICS.filter(r => r.rar === d.gift && !r.copy);
      const pick = this.run.rng.pick(pool);
      this.run.relics.push({ id: pick.id, uid: this.uid++, data: {}, price: pick.price });
    }
    this.meta.runs++;
    this.saveMeta();
    this.relicsChanged();
    this.toIntro();
  },

  toIntro() {
    this.phase = 'intro';
    this.round = null;
    this.timers = [];
    this.rule = {};
    FX.setScene(this.fest().scene);
    UI.showIntro();
    this.startDemo(0.45);
    this.saveRun();
  },

  // ================================================================ o show (rodada)
  startRound() {
    const run = this.run;
    this.demo = null;
    const rid = this.ruleId();
    const D = this.diff();
    // regra do show + ajustes da dificuldade num objeto só (o céu lê burstMul, wind, fog...)
    this.rule = Object.assign({}, rid ? RULES[rid] : {});
    this.rule.burstMul = (this.rule.burstMul || 1) * D.burst;
    for (const d of this.dailyMods()) if (d.windAll && !this.rule.wind) this.rule.wind = d.windAll;
    this.relicsChanged();
    const fuses = Math.max(1, (this.rule.fuses || K.FUSES) + this.mods.fusesAdd + (this.rule.fusesAdd || 0)
      + D.fuses + (run.show === 2 && run.fest >= DIFFICULTY.PENALTY_FROM ? D.bossFuses : 0));
    const timer = this.fuseTime();
    this.round = {
      target: this.target(), score: 0, fuses, fusesMax: fuses, cap: this.capacity(), chains: 0,
      resolving: false, over: false, won: false, earned: 0, bonus: [], ruleId: rid,
      draw: run.rng.shuffle(run.deck.slice()), total: run.deck.length,
      timer, fuseT: timer, tick: 0,
    };
    this.timers = [];
    this.sky = this.newSky({
      rng: new U.RNG((run.rng.next() * 4294967296) >>> 0),
      mods: this.mods, rule: this.rule,
      cb: {
        stats: t => this.stats(t),
        chainStart: ch => this.onChainStart(ch),
        explode: (s, ch, info) => this.onExplode(s, ch, info),
        chainWouldEnd: ch => this.onChainWouldEnd(ch),
        chainEnd: ch => this.onChainEnd(ch),
      },
    });
    this.phase = 'play';
    if (!this.sim) {
      FX.setScene(this.fest().scene);
      UI.enterPlay();
      UI.banner();
    }
    this.refill(true);
  },

  refill(initial) {
    const r = this.round, sky = this.sky;
    const n = Math.min(r.cap - sky.alive(), r.draw.length);
    for (let i = 0; i < n; i++) sky.launch(r.draw.pop(), initial ? 0.25 + i * 0.07 : i * 0.08);
    if (!this.sim) { if (n > 0) SFX.volley(n); UI.hud(); }
  },

  sparkRadius() { return K.SPARK_R * this.mods.sparkMul * (this.rule.sparkMul || 1); },
  // pavio aceso: segundos para decidir cada faísca (0 = sem pressa)
  fuseTime() {
    let t = this.diff().timer;
    for (const d of this.dailyMods()) if (d.forceTimer && !t) t = d.forceTimer;
    return t ? Math.round(t * this.mods.timerMul * 10) / 10 : 0;
  },
  fuseTicking() {
    const r = this.round;
    return !!(r && r.timer && this.canSpark() && !this.sky.shells.some(s => s.state === 'launch'));
  },
  autoSpark() {
    const a = this.layout.area, aim = this.aim;
    const inside = aim && aim.x >= a.x0 - 40 && aim.x <= a.x1 + 40 && aim.y >= a.y0 - 40 && aim.y <= a.y1 + 40;
    const x = inside ? aim.x : (a.x0 + a.x1) / 2, y = inside ? aim.y : (a.y0 + a.y1) / 2;
    if (!this.sim) { UI.callout(I18N.t('fuseBurned'), 'lose'); SFX.fizzle(); }
    this.trySpark(x, y);
  },
  canSpark() {
    const r = this.round;
    return this.phase === 'play' && !!r && !r.resolving && !r.over && r.fuses > 0 && !!this.sky && !this.sky.chain;
  },
  trySpark(x, y) {
    if (!this.canSpark()) return false;
    const a = this.layout.area;
    x = U.clamp(x, a.x0 - 40, a.x1 + 40);
    y = U.clamp(y, a.y0 - 40, a.y1 + 40);
    this.round.fuses--;
    this.sky.spark(x, y, this.sparkRadius());
    if (!this.sim) { SFX.spark(); UI.hud(); UI.hintSparked(); }
    return true;
  },

  // ---- contexto de pontuação passado aos amuletos
  ctx(ch, s) {
    const G = this;
    const c = {
      ch, s, parts: [],
      get chainIndex() { return ch ? ch.index : 0; },
      get fusesLeft() { return G.round ? G.round.fuses : 0; },
      get relicCount() { return G.run ? G.run.relics.length : 0; },
      get noGold() { return !!G.rule.noGold; },
      chips(v, src) { ch.chips += v; G.fb('chips', v, src, c); },
      mult(v, src) { ch.mult += v; G.fb('mult', v, src, c); },
      xmult(v, src) { ch.mult *= v; G.fb('xmult', v, src, c); },
      money(v, src) { G.run.money += v; if (G.round) G.round.earned += v; G.fb('money', v, src, c); },
      reward(v, src) { if (G.round) G.round.bonus.push({ v, src }); },
      repeatBase(times, src) {
        const base = ch.lastBase || [];
        for (let i = 0; i < times; i++) for (const e of base) c[e.k](e.v, src);
      },
      igniteRandom(src) {
        const sky = G.sky;
        if (!sky) return false;
        const t = sky.randomIdle();
        if (!t) return false;
        sky.prime(t, t.x + 1, t.y + 1, 1);
        if (!G.sim) { UI.relicPulse(src.inst, 'saci', 0); FX.whirl(t.x, t.y); SFX.whoosh(); FX.popup(t.x, t.y - 24, [{ kind: 'saci', v: 0 }]); }
        return true;
      },
    };
    return c;
  },
  fb(kind, v, src, c) {
    if (this.sim) return;
    if (src && src.inst && (src.inst.char || src.inst.daily)) { UI.charPulse(src.def, kind, v); SFX.tick(kind); }
    else if (src && src.inst) { UI.relicPulse(src.inst, kind, v); SFX.tick(kind); }
    else c.parts.push({ kind, v });
    if (c.ch) UI.chainDirty(c.ch);
  },

  onChainStart(ch) {
    ch.index = this.round ? this.round.chains : 0;
    if (!this.sim) UI.chainStart(ch);
    const c = this.ctx(ch, null);
    for (const R of this.resolved()) if (R.def.onChainStart) R.def.onChainStart(c, R, ch);
  },

  onExplode(s, ch) {
    const st = this.stats(s.type);
    const c = this.ctx(ch, s);
    const base = [];
    const add = (k, v) => { if (base.length < 64) base.push({ k, v }); c[k](v); };
    if (s.type === 'eco') {
      const prev = ch.lastBase || [];
      const times = 1 + this.mods.echoTimes;
      for (let t = 0; t < times; t++) for (const e of prev) add(e.k, e.v);
      if (st.chips) add('chips', st.chips);
      if (st.mult) add('mult', st.mult);
    } else {
      if (st.chips) add('chips', st.chips);
      if (st.mult) add('mult', st.mult);
      if (st.xmult && !this.rule.noXmult) add('xmult', st.xmult);
      if (st.money && !this.rule.noGold) add('money', st.money);
    }
    ch.lastBase = base;
    for (const R of this.resolved()) if (R.def.onExplode) R.def.onExplode(c, R, s, ch);
    for (const r of this.run.relics) { const d = RELIC_BY_ID[r.id]; if (d.grow && d.grow.explode) d.grow.explode(r, s, this); }
    this.run.stats.explosions++;
    if (!this.sim) {
      if (c.parts.length) FX.popup(s.x, s.y - 22, c.parts);
      if (K.MILESTONES.includes(ch.count)) { UI.callout(I18N.t('calls')[ch.count], 'chain'); SFX.cheer(ch.count); }
      UI.chainDirty(ch);
    }
  },

  onChainWouldEnd(ch) {
    if (!this.round || this.round.over) return false;
    const c = this.ctx(ch, null);
    for (const R of this.resolved()) if (R.def.onChainWouldEnd && R.def.onChainWouldEnd(c, R, ch)) return true;
    return false;
  },

  onChainEnd(ch) {
    const run = this.run, r = this.round;
    for (const x of run.relics) { const d = RELIC_BY_ID[x.id]; if (d.grow && d.grow.chainEnd) d.grow.chainEnd(x, ch, this); }
    const c = this.ctx(ch, null);
    for (const R of this.resolved()) if (R.def.onChainEnd) R.def.onChainEnd(c, R, ch);
    let total = Math.floor(ch.chips * ch.mult);
    if (!isFinite(total) || total > 1e300) total = 1e300;
    let voided = false;
    if (this.rule.minChain && ch.count < this.rule.minChain) { voided = true; total = 0; }
    r.score += total;
    r.chains++;
    const st = run.stats;
    st.bestChain = Math.max(st.bestChain, ch.count);
    st.bestChainScore = Math.max(st.bestChainScore, total);
    st.totalScore += total;
    r.resolving = true;
    if (ch.count >= 15) this.award('chain15');
    if (ch.count >= 25) this.award('chain25');
    if (ch.count >= 40) this.award('chain40');
    if (total >= 50000) this.award('kaboom');
    if (!this.sim) { UI.chainEnd(ch, total, voided); SFX.chainEnd(total, ch.count); }
    this.later(voided ? 1.25 : 1.05, () => this.afterChain());
  },

  afterChain() {
    const r = this.round;
    if (!r || r.over || this.phase !== 'play') return;
    if (!this.sim) UI.hud();
    if (r.score >= r.target) return this.winRound();
    const remaining = this.sky.alive() > 0 || r.draw.length > 0;
    if (r.fuses <= 0 || !remaining) return this.loseRound(!remaining);
    this.refill(false);
    r.resolving = false;
    r.fuseT = r.timer;
    r.tick = 0;
    if (!this.sim) UI.hud();
  },

  winRound() {
    const r = this.round;
    r.over = true; r.won = true;
    this.sky.finale();
    if (!this.sim) { UI.callout(I18N.t('targetHit'), 'win'); SFX.win(); UI.hud(); }
    this.later(this.sim ? 0 : 2.6, () => this.toSummary());
  },

  loseRound(empty) {
    const r = this.round;
    r.over = true;
    if (!this.sim) { UI.callout(I18N.t(empty ? 'emptySky' : 'failed'), 'lose'); SFX.lose(); }
    this.later(this.sim ? 0 : 2.3, () => this.gameOver());
  },

  toSummary() {
    const r = this.round, run = this.run;
    if (!r || !run || this.phase !== 'play') return;
    const lines = [];
    lines.push({ label: I18N.t('rw_show'), v: K.REWARD[run.show] + this.mods.showBonus });
    if (r.fuses > 0) lines.push({ label: I18N.t('rw_fuses', { n: r.fuses }), v: r.fuses });
    r.bonus = [];
    const c = this.ctx(null, null);
    for (const R of this.resolved()) if (R.def.onRoundEnd) R.def.onRoundEnd(c, R);
    for (const b of r.bonus) lines.push({ label: I18N.L(RELIC_BY_ID[b.src.inst.id].name), v: b.v, relic: b.src.inst });
    const cap = Math.max(0, this.mods.interestCap + this.diff().interest);
    const interest = Math.min(Math.floor(run.money / 5), cap);
    if (interest > 0) lines.push({ label: I18N.t('rw_interest', { m: cap }), v: interest });
    const total = lines.reduce((a, l) => a + l.v, 0);
    run.money += total;
    run.stats.showsWon++;
    run.log.push('W');
    for (const x of run.relics) { const d = RELIC_BY_ID[x.id]; if (d.grow && d.grow.showWon) d.grow.showWon(x, this); }
    this.relicsChanged();
    this.award('firstShow');
    if (r.fusesMax - r.fuses === 1) this.award('oneShot');
    if (r.fuses === 0) this.award('clutch');
    if (run.show === 2 && run.fest < FESTIVALS.length - 1) this.award('fest' + (run.fest + 1));
    if (run.money >= 25) this.award('rich');
    this.summary = { lines, total, score: r.score, target: r.target, gold: r.earned, show: this.showName(run.fest, run.show) };
    this.phase = 'summary';
    run.shop = null;
    if (!this.sim) { UI.showSummary(this.summary); UI.hud(); }
  },

  gameOver() {
    const run = this.run, r = this.round;
    if (!r || !run || this.phase !== 'play') return;
    this.phase = 'over';
    const m = this.meta;
    m.bestFest = Math.max(m.bestFest, run.fest + 1);
    m.bestChain = Math.max(m.bestChain, run.stats.bestChain);
    m.bestChainScore = Math.max(m.bestChainScore, run.stats.bestChainScore);
    m.tutorial = true;
    run.log.push('L');
    this.recordLevel(false);
    this.recordDaily(false);
    this.saveMeta();
    this.clearRun();
    this.lost = { short: Math.max(0, r.target - r.score), show: this.showName(run.fest, run.show) };
    if (!this.sim) UI.showOver();
  },

  victory() {
    this.phase = 'win';
    this.meta.wins++;
    this.meta.bestFest = Math.max(this.meta.bestFest, FESTIVALS.length);
    this.meta.bestChain = Math.max(this.meta.bestChain, this.run.stats.bestChain);
    this.meta.bestChainScore = Math.max(this.meta.bestChainScore, this.run.stats.bestChainScore);
    this.recordLevel(true);
    this.recordDaily(true);
    this.saveMeta();
    this.clearRun();
    this.award('win');
    if (this.run.diff >= 5) this.award('lvl5');
    if (this.run.diff >= 10) this.award('lvl10');
    if (!this.sim) { FX.setScene('copacabana'); UI.showWin(); SFX.win(); this.startDemo(2.2); }
  },

  goEndless() {
    this.run.endless = true;
    this.toIntro();
  },

  // ================================================================ barraca (loja)
  enterShop() {
    if (!this.run.shop) this.genShop(false);
    this.phase = 'shop';
    this.timers = [];
    this.round = null;
    this.rule = {};
    this.relicsChanged();
    if (!this.sim) {
      FX.setScene(this.fest().scene);
      UI.showShop();
      this.startDemo(0.35);
    }
    this.saveRun();
  },

  genShop(keepCounters) {
    const run = this.run, rng = run.rng;
    const owned = new Set(run.relics.map(r => r.id));
    const pool = RELICS.filter(d => !owned.has(d.id) && this.isUnlocked('relic:' + d.id));
    const relics = [];
    for (let i = 0; i < 2 && pool.length; i++) {
      const d = rng.weighted(pool, x => K.RELIC_RARITY[x.rar]);
      pool.splice(pool.indexOf(d), 1);
      relics.push({ id: d.id, price: Math.max(1, d.price + this.diff().price - this.mods.relicDiscount), sold: false });
    }
    const tpool = SHELL_IDS.filter(t => this.isUnlocked('shell:' + t));
    const shells = [];
    for (let i = 0; i < 3; i++) {
      const t = rng.weighted(tpool, x => K.SHOP_RARITY[SHELLS[x].rar]);
      tpool.splice(tpool.indexOf(t), 1);
      const box = K.BOX[SHELLS[t].rar];
      shells.push({ type: t, qty: box.qty, price: box.price, sold: false });
    }
    const counts = this.deckCounts();
    const types = Object.keys(counts);
    const formulas = types.length ? [{ type: rng.weighted(types, t => counts[t]), price: K.FORMULA_PRICE, sold: false }] : [];
    const old = run.shop;
    run.shop = {
      relics, shells, formulas,
      rerolls: keepCounters && old ? old.rerolls : 0,
      free: keepCounters && old ? old.free : this.mods.freeRerolls,
      capi: keepCounters && old ? (old.capi + 1) % 10 : rng.int(0, 9),
    };
  },

  rerollCost() {
    const sh = this.run.shop;
    return sh.free > 0 ? 0 : K.REROLL + sh.rerolls;
  },
  pay(v) {
    if (this.run.money < v) { if (!this.sim) { UI.toast(I18N.t('noMoney'), 'bad'); SFX.deny(); } return false; }
    this.run.money -= v;
    return true;
  },
  afterBuy(msg) {
    if (this.sim) return;
    SFX.buy();
    if (msg) UI.toast(msg, 'good');
    UI.renderShop(); UI.relics(); UI.hud();
    this.saveRun();
  },
  reroll() {
    const sh = this.run.shop;
    const cost = this.rerollCost();
    if (!this.pay(cost)) return;
    if (sh.free > 0) sh.free--; else sh.rerolls++;
    this.genShop(true);
    this.afterBuy(null);
  },
  buyRelic(i) {
    const o = this.run.shop.relics[i];
    if (!o || o.sold) return;
    if (this.run.relics.length >= K.RELIC_SLOTS) { if (!this.sim) { UI.toast(I18N.t('slotsFull'), 'bad'); SFX.deny(); } return; }
    if (!this.pay(o.price)) return;
    o.sold = true;
    this.run.relics.push({ id: o.id, uid: this.uid++, data: {}, price: o.price });
    this.relicsChanged();
    this.afterBuy(I18N.t('bought', { name: I18N.L(RELIC_BY_ID[o.id].name) }));
    if (this.run.relics.length >= K.RELIC_SLOTS) this.award('collector');
  },
  buyShells(i) {
    const o = this.run.shop.shells[i];
    if (!o || o.sold || !this.pay(o.price)) return;
    o.sold = true;
    for (let k = 0; k < o.qty; k++) this.run.deck.push(o.type);
    this.afterBuy(I18N.t('added', { n: o.qty, name: I18N.L(SHELLS[o.type].name) }));
  },
  buyFormula(i) {
    const o = this.run.shop.formulas[i];
    if (!o || o.sold || !this.pay(o.price)) return;
    o.sold = true;
    const lv = (this.run.levels[o.type] || 1) + 1;
    this.run.levels[o.type] = lv;
    this.statCache = {};
    this.afterBuy(I18N.t('formulaDone', { name: I18N.L(SHELLS[o.type].name), n: lv }));
  },
  sellRelic(uid) {
    const rs = this.run.relics, i = rs.findIndex(r => r.uid === uid);
    if (i < 0) return;
    const r = rs[i];
    this.run.money += Math.max(1, Math.floor(r.price / 2));
    rs.splice(i, 1);
    this.relicsChanged();
    this.afterBuy(null);
    if (this.run.money >= 25) this.award('rich');
  },
  moveRelic(uid, dir) {
    const rs = this.run.relics, i = rs.findIndex(r => r.uid === uid), j = i + dir;
    if (i < 0 || j < 0 || j >= rs.length) return;
    const t = rs[i]; rs[i] = rs[j]; rs[j] = t;
    this.relicsChanged();
    if (!this.sim) { SFX.ui(); UI.relics(); UI.renderShop(); this.saveRun(); }
  },
  removeShell(type) {
    const run = this.run;
    if (run.deck.length <= K.MIN_DECK) { if (!this.sim) { UI.toast(I18N.t('minDeck', { n: K.MIN_DECK }), 'bad'); SFX.deny(); } return false; }
    const i = run.deck.indexOf(type);
    if (i < 0 || !this.pay(run.removeCost)) return false;
    run.deck.splice(i, 1);
    run.removeCost++;
    this.afterBuy(I18N.t('removed', { name: I18N.L(SHELLS[type].name) }));
    return true;
  },

  nextShow() {
    const run = this.run;
    run.shop = null;
    run.show++;
    if (run.show > 2) {
      run.show = 0;
      run.fest++;
      if (!run.endless && run.fest >= FESTIVALS.length) return this.victory();
      return this.toIntro();
    }
    this.startRound();
  },

  // ================================================================ modo demonstração (título, loja, intro)
  startDemo(intensity) {
    if (this.sim) return;
    const pool = ['peonia', 'peonia', 'peonia', 'peonia', 'rubi', 'rubi', 'safira', 'safira', 'ouro', 'violeta', 'bombao', 'cruzeta', 'estalo', 'salgueiro', 'cometa', 'ima', 'estrela'];
    const rng = new U.RNG(U.newSeed());
    this.demo = { t: 1.0 + Math.random(), intensity, refillIn: null, pool, rng };
    this.sky = this.newSky({
      rng, mods: baseMods(), rule: {},
      cb: { stats: t => shellStats(t, 1), chainEnd: () => { if (this.demo) this.demo.refillIn = 0.5; } },
    });
    this.demoFill(true);
  },
  demoFill(initial) {
    const d = this.demo, sky = this.sky;
    const cap = Math.round(14 + 8 * Math.min(1, d.intensity));
    const n = cap - sky.alive();
    for (let i = 0; i < n; i++) sky.launch(d.rng.pick(d.pool), initial ? 0.3 + i * 0.08 : i * 0.1);
  },
  updateDemo(dt) {
    const d = this.demo;
    if (!d || !this.sky) return;
    if (d.refillIn != null) { d.refillIn -= dt; if (d.refillIn <= 0) { d.refillIn = null; this.demoFill(false); } }
    if (!this.sky.chain && d.refillIn == null) {
      d.t -= dt;
      if (d.t <= 0) {
        const p = this.sky.bestSpark(K.SPARK_R, 0.8);
        if (p) this.sky.spark(p.x, p.y, K.SPARK_R);
        d.t = (2.2 + Math.random() * 2.2) / Math.max(0.3, d.intensity);
      }
    }
  },

  // ================================================================ laço
  update(dt) {
    if (this.timers.length) {
      const due = [];
      for (const tm of this.timers) { tm.t -= dt; if (tm.t <= 0) due.push(tm); }
      if (due.length) {
        this.timers = this.timers.filter(tm => tm.t > 0);
        for (const tm of due) tm.fn();
      }
    }
    if (this.sky) this.sky.update(dt);
    if (this.demo) this.updateDemo(dt);
    const r = this.round;
    if (this.phase === 'play' && r && this.fuseTicking()) {
      r.fuseT -= dt;
      // tique-taque nos últimos 5 segundos
      const whole = Math.ceil(r.fuseT);
      if (!this.sim && whole <= 5 && whole !== r.tick && r.fuseT > 0) { r.tick = whole; SFX.tick('timer'); }
      if (r.fuseT <= 0) { r.fuseT = r.timer; this.autoSpark(); }
    }
    if (!this.sim && this.phase === 'play') {
      this.ambientT -= dt;
      if (this.ambientT <= 0) { this.ambientT = 1.3 + Math.random() * 2.6; FX.ambient(); }
    }
  },

  viewState(input) {
    this.aim = input.inside ? { x: input.x, y: input.y } : null;
    const ch = this.run && this.phase === 'play' ? this.char() : null;
    const v = {
      cursor: null, hover: input.hover || 0,
      fog: !!(this.rule && this.rule.fog && this.phase === 'play' && !(ch && ch.fogImmune)),
      reach: !!(ch && ch.showReach),
    };
    if (this.canSpark() && input.inside && (input.pointerType === 'mouse' || input.aiming)) {
      v.cursor = { x: input.x, y: input.y, R: this.sparkRadius() };
    }
    if (v.fog && input.inside) v.lamp = { x: input.x, y: input.y };
    return v;
  },
};
