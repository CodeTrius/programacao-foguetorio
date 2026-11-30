'use strict';
/* Foguetório — interface em HTML: placar, bandeirinhas de amuletos, telas, barraca e dicas. */

const UI = (() => {
  const $ = id => document.getElementById(id);
  const t = (k, v) => I18N.t(k, v);
  const L = (o, v) => I18N.L(o, v);
  const M = s => I18N.markup(s);
  const num = n => I18N.num(n);
  const dec = n => { const s = String(Math.round(n * 100) / 100); return I18N.lang === 'pt' ? s.replace('.', ',') : s; };

  let E = {};
  let modal = null, removeMode = false, selectedRelic = null, abandonArm = false;
  let dispScore = 0, lastScoreTarget = 0;
  const chain = { ch: null, dirty: false, n: -1, chips: -1, mult: -1 };
  let hintStage = 0, hintTimer = null, toastTimer = null, tipTimer = null;
  let touch = false;

  // ---------------------------------------------------------------- arte: capivara (mascote)
  function capySVG(cls = '', hat = true) {
    return `<svg class="capy ${cls}" viewBox="0 0 200 150" aria-hidden="true">
      <ellipse cx="104" cy="140" rx="82" ry="8" fill="#000" opacity=".28"/>
      <path d="M28 131 C18 100 34 66 80 58 C112 53 140 60 150 84 C158 104 156 124 146 132 Z" fill="#9a6842"/>
      <path d="M60 80 l7 -4 M78 72 l7 -4 M96 70 l7 -3 M50 98 l6 -4" stroke="#83573a" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="54" cy="130" rx="17" ry="8" fill="#80553a"/>
      <rect x="126" y="116" width="15" height="18" rx="7" fill="#80553a"/>
      <path d="M120 66 C118 44 132 32 152 32 L176 33 C188 34 196 44 196 58 C196 76 188 94 168 96 L148 97 C130 97 121 84 120 66 Z" fill="#a8744b"/>
      <ellipse cx="136" cy="37" rx="7" ry="8" fill="#7f5234"/><ellipse cx="136" cy="38" rx="3.6" ry="4.5" fill="#5e3c26"/>
      <ellipse cx="188" cy="52" rx="7.5" ry="9.5" fill="#4d3123"/><ellipse cx="190.5" cy="50" rx="2.2" ry="3" fill="#1f130d"/>
      <path d="M177 81 Q184 85 191 80" stroke="#4d3123" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M147 54 Q155 47 163 54" stroke="#2b1a12" stroke-width="3.6" fill="none" stroke-linecap="round"/>
      <ellipse cx="168" cy="71" rx="8" ry="4.5" fill="#ff8a80" opacity=".5"/>
      ${hat ? `<ellipse cx="150" cy="34" rx="31" ry="7.5" fill="#e9c46a" stroke="#a9812e" stroke-width="2"/>
      <path d="M132 33 C132 17 142 10 150 10 C160 10 168 17 168 33 Z" fill="#f2d27f" stroke="#a9812e" stroke-width="2"/>
      <path d="M132 27 L168 27 L168 33 L132 33 Z" fill="#d62839"/>
      <rect x="152" y="15" width="8" height="8" fill="#6a994e" transform="rotate(12 156 19)"/>` : ''}
    </svg>`;
  }
  function fuseSVG(used) {
    return `<svg class="fuse${used ? ' used' : ''}" viewBox="0 0 12 30" aria-hidden="true">
      <rect x="5" y="10" width="2.4" height="19" rx="1.2" fill="${used ? '#5a4d63' : '#e8c89a'}"/>
      <ellipse cx="6.2" cy="9" rx="3.4" ry="4.2" fill="${used ? '#2b2233' : '#d62839'}"/>
      ${used ? '' : '<path class="flame" d="M6.2 0 C9.4 3 9.8 6.4 6.2 7.8 C2.8 6.4 3.2 3 6.2 0Z" fill="#ffb347"/>'}
    </svg>`;
  }
  function relicIcon(d) { return d.svg === 'capy' ? capySVG('capy-mini', false) : `<span class="emoji">${d.e}</span>`; }
  function charIcon(ch, cls = '') { return ch.icon === 'capy' ? capySVG('capy-mini ' + cls, true) : `<span class="emoji ${cls}">${ch.e}</span>`; }
  // condição para liberar algo trancado = descrição da conquista que dá esse prêmio
  function condOf(key) { const a = ACH_BY_ID[REWARD_OF[key]]; return a ? L(a.desc) : ''; }
  function dateLabel(key) {
    const [y, m, d] = key.split('-').map(Number);
    try { return new Date(y, m - 1, d).toLocaleDateString(I18N.lang === 'pt' ? 'pt-BR' : 'en-US', { day: 'numeric', month: 'long' }); }
    catch (e) { return `${d}/${m}`; }
  }
  function popText(kind, v) {
    return kind === 'chips' ? '+' + num(v) : kind === 'mult' ? '+' + I18N.mult(v) + ' ' + t('mult') : kind === 'xmult' ? '×' + I18N.mult(v) : kind === 'money' ? '+$' + v : kind === 'saci' ? t('saci') : '';
  }

  // ---------------------------------------------------------------- dificuldade
  const bandOf = lv => DIFFICULTY.band(lv);
  const diffName = lv => `${t('diffLevel', { n: lv })} · ${t('band_' + bandOf(lv))}`;
  const diffChip = lv => `<span class="diff-chip band-${bandOf(lv)}">${t('diffChip', { n: lv })}</span>`;
  function diffEffects(lv) {
    const D = DIFFICULTY.get(lv), out = [];
    if (D.t === 1) out.push(['eq', t('fxClassic')]);
    else if (D.t < 1) out.push(['down', t('fxTargetsLow', { v: dec(D.t) })]);
    else out.push(['up', t(DIFFICULTY.CAPS.some(c => c < D.t) ? 'fxTargetsRamp' : 'fxTargets', { v: dec(D.t) })]);
    if (D.fuses > 0) out.push(['down', t('fxFusesPlus', { n: D.fuses })]);
    if (D.money !== DIFFICULTY.BASE.money) out.push([D.money > DIFFICULTY.BASE.money ? 'down' : 'up', t('fxMoney', { v: D.money })]);
    if (D.price > 0) out.push(['up', t('fxPrice', { v: D.price })]);
    if (D.interest < 0) out.push(['up', t('fxInterest', { v: 5 + D.interest })]);
    if (D.burst < 1) out.push(['up', t('fxBurst', { v: Math.round((1 - D.burst) * 100) })]);
    if (D.twist) out.push(['up', t('fxTwist')]);
    if (D.bossFuses < 0) out.push(['up', t('fxBossFuse')]);
    if (D.timer) out.push(['up', t('fxTimer', { s: D.timer })]);
    return out;
  }

  // ---------------------------------------------------------------- textos derivados
  function statsLine(type) {
    const s = Game.run ? Game.stats(type) : shellStats(type, 1);
    const out = [];
    if (s.chips) out.push(`[c]+${num(s.chips)} ${t('chips')}[/c]`);
    if (s.mult) out.push(`[m]+${num(s.mult)} ${t('mult')}[/m]`);
    if (s.xmult) out.push(`[x]×${dec(s.xmult)} ${t('mult')}[/x]`);
    if (s.money) out.push(`[g]+$${s.money}[/g]`);
    return M(out.join(' · '));
  }
  function shellDesc(type) {
    const s = Game.run ? Game.stats(type) : shellStats(type, 1);
    return M(L(SHELLS[type].desc, { frags: s.frags, repeats: s.repeats, linger: dec(s.linger) }));
  }
  function lvlText(type) {
    const l = SHELLS[type].lvl, out = [];
    const pt = I18N.lang === 'pt';
    for (const key in l) {
      const v = l[key];
      if (key === 'chips') out.push(`[c]+${v} ${t('chips')}[/c]`);
      else if (key === 'mult') out.push(`[m]+${v} ${t('mult')}[/m]`);
      else if (key === 'xmult') out.push(`[x]+×${dec(v)}[/x]`);
      else if (key === 'radius') out.push(`[k]+${Math.round(v * 100)}% ${pt ? 'raio' : 'radius'}[/k]`);
      else if (key === 'frags') out.push(`[k]+${v} ${pt ? 'fragmento' : 'fragment'}[/k]`);
      else if (key === 'linger') out.push(`[k]+${dec(v)}s ${pt ? 'de brilho' : 'glow'}[/k]`);
      else if (key === 'comet') out.push(`[k]+${v} ${pt ? 'de alcance' : 'range'}[/k]`);
      else if (key === 'pull') out.push(`[k]+${v} ${pt ? 'de puxão' : 'pull'}[/k]`);
    }
    return M(out.join(' · '));
  }
  function relicDesc(inst) {
    const d = RELIC_BY_ID[inst.id];
    const R = { data: inst.data || {}, inst };
    return M(L(d.desc, d.vars ? d.vars(R, Game) : null));
  }
  function relicDefDesc(d) {
    const R = { data: {}, inst: null };
    let vars = null;
    if (d.vars) { try { vars = d.vars(R, Game); } catch (e) { vars = null; } }
    return M(L(d.desc, vars));
  }

  // ---------------------------------------------------------------- telas
  const SCREENS = ['s-title', 's-intro', 's-summary', 's-shop', 's-over', 's-win'];
  function showScreen(id) {
    for (const s of SCREENS) E[s].hidden = s !== id;
    const play = id === null;
    E.hud.hidden = !play;
    E.relics.hidden = !play;
    E.deckBtn.hidden = !play;
    if (!play) { E.chain.hidden = true; E.banner.hidden = true; hideHint(); }
    tipHide();
    if (window.App) window.App.relayout();
  }

  function showTitle() {
    closeModal(true);
    const has = Game.hasSave();
    const m = Game.meta;
    E['s-title'].innerHTML = `
      <div class="title-wrap">
        <div class="title-art">${capySVG('capy-hero')}<span class="sparkler" aria-hidden="true"></span></div>
        <h1 class="logo" aria-label="Foguetório">Foguetório</h1>
        <p class="tagline">${t('tagline')}</p>
        <div class="menu">
          ${has ? `<button class="btn btn-fire" data-act="continue">${t('continue')}</button>` : ''}
          <button class="btn ${has ? '' : 'btn-fire'}" data-act="play">${has ? t('newRun') : t('play')}</button>
          <button class="btn btn-daily" data-act="daily">📅 ${t('dailyTitle')}${Game.dailyRecord() ? ' ✓' : ''}</button>
        </div>
        <div class="menu-row sub-menu">
          <button class="btn btn-ghost btn-small" data-act="album">🏆 ${t('album')} <small>${ACHIEVEMENTS.filter(a => m.ach[a.id]).length}/${ACHIEVEMENTS.length}</small></button>
          <button class="btn btn-ghost btn-small" data-act="help">${t('howto')}</button>
        </div>
        <div class="opts">
          <button class="chip-btn" data-act="lang" aria-label="${t('language')}">🌐 ${t('langName')}</button>
          <button class="chip-btn" data-act="sfx">${t('sound')}: ${Game.settings.sfx ? t('on') : t('off')}</button>
          <button class="chip-btn" data-act="music">${t('music')}: ${Game.settings.music ? t('on') : t('off')}</button>
        </div>
        ${m.bestFest ? `<p class="best">${t('best', { f: m.bestFest, c: m.bestChain })}</p>` : ''}
        ${(() => { const won = Object.keys(m.levels || {}).filter(k => m.levels[k].won).map(Number); return won.length ? `<p class="best">🏆 ${t('bestLevel', { n: Math.max(...won) })}</p>` : ''; })()}
        <p class="warn">${t('warn')}</p>
      </div>`;
    showScreen('s-title');
  }

  function showIntro() {
    const G = Game, run = G.run, F = G.fest();
    const fi = run.fest, isEndless = fi >= FESTIVALS.length;
    const kicker = isEndless ? t('endlessN', { n: fi - FESTIVALS.length + 1 }) : t('festN', { n: fi + 1, t: FESTIVALS.length });
    const rows = [0, 1, 2].map(sh => {
      const rid = G.ruleId(fi, sh);
      const rule = rid ? RULES[rid] : null;
      return `<li class="ticket${sh === 2 ? ' ticket-boss' : ''}">
        <span class="tk-label">${sh === 2 ? t('boss') : t('show') + ' ' + (sh + 1)}</span>
        <span class="tk-name">${G.showName(fi, sh)}</span>
        ${rule ? `<span class="tk-rule"><b>${sh === 2 ? '' : t('twist') + ' · '}${L(rule.name)}:</b> ${L(rule.desc)}</span>` : ''}
        <span class="tk-target"><small>${t('target')}</small> ${num(G.target(fi, sh))}</span>
        <span class="tk-reward">$${K.REWARD[sh]}</span>
      </li>`;
    }).join('');
    const ch = G.char(), dmods = G.dailyMods();
    E['s-intro'].innerHTML = `
      <div class="poster poster-${F.id}">
        <div class="poster-kicker">${t('nextStop')} · ${kicker} ${diffChip(run.diff)}${run.daily ? ` <span class="daily-chip">📅 ${t('dailyTitle')}</span>` : ''}</div>
        <h2 class="poster-title">${L(F.name)}</h2>
        <div class="poster-place">${F.place} <span class="char-chip">${charIcon(ch)} ${L(ch.name)}</span></div>
        <p class="poster-blurb">${L(F.blurb)}</p>
        ${dmods.length ? `<p class="poster-rules">${dmods.map(d => `${d.e} <b>${L(d.name)}:</b> ${L(d.desc)}`).join('<br>')}</p>` : ''}
        <ol class="tickets">${rows}</ol>
        <button class="btn btn-fire btn-big" data-act="start">${t('light')}</button>
      </div>`;
    showScreen('s-intro');
    relics();
  }

  function enterPlay() {
    closeModal(true);
    showScreen(null);
    dispScore = 0;
    chain.ch = null;
    E.chain.hidden = true;
    relics();
    hud();
    if (!Game.meta.tutorial && Game.run.fest === 0 && Game.run.show === 0) {
      hintStage = 1;
      showHint(touch ? t('hintTouch') : t('hintMouse'));
    }
  }

  function banner() {
    const G = Game, run = G.run, r = G.round;
    const rule = r.ruleId ? RULES[r.ruleId] : null;
    const boss = run.show === 2;
    const label = boss ? t('boss') : `${t('show')} ${run.show + 1}/3`;
    E.banner.innerHTML = `
      <div class="banner-strip${rule ? (boss ? ' banner-boss' : ' banner-twist') : ''}">
        <span class="banner-kicker">${label}</span>
        <span class="banner-title">${G.showName(run.fest, run.show)}</span>
        <span class="banner-target">${t('target')} <b>${num(r.target)}</b></span>
        ${rule ? `<span class="banner-rule"><b>${boss ? '' : t('twist') + ' · '}${L(rule.name)}:</b> ${L(rule.desc)}</span>` : ''}
      </div>`;
    E.banner.hidden = false;
    const strip = E.banner.firstElementChild;
    strip.style.animation = 'none';
    void strip.offsetWidth;
    strip.style.animation = '';
    clearTimeout(banner.tm);
    banner.tm = setTimeout(() => { E.banner.hidden = true; }, rule ? 3600 : 2600);
  }

  function hud() {
    const G = Game, run = G.run, r = G.round;
    if (!run) return;
    const F = G.fest();
    E.hFest.textContent = L(F.name);
    E.hFestN.textContent = run.fest < FESTIVALS.length ? t('festN', { n: run.fest + 1, t: FESTIVALS.length }) : t('endlessN', { n: run.fest - FESTIVALS.length + 1 });
    E.hShow.textContent = G.showName(run.fest, run.show);
    E.hShow.classList.toggle('is-boss', run.show === 2);
    E.hDiff.textContent = (run.daily ? '📅 ' : '') + t('diffChip', { n: run.diff });
    E.hDiff.className = 'diff-chip band-' + bandOf(run.diff);
    E.hDiff.title = (run.daily ? t('dailyTitle') + ' · ' : '') + diffName(run.diff);
    E.hMoney.textContent = '$' + run.money;
    if (!r) return;
    E.hTarget.textContent = num(r.target);
    E.hTimer.hidden = !r.timer;
    let f = '';
    for (let i = 0; i < r.fusesMax; i++) f += fuseSVG(i >= r.fuses);
    E.hFuses.innerHTML = f;
    E.hFuses.setAttribute('aria-label', `${t('fuses')}: ${r.fuses}/${r.fusesMax}`);
    const rule = r.ruleId ? RULES[r.ruleId] : null;
    E.hRule.hidden = !rule;
    if (rule) { E.hRule.textContent = L(rule.name); E.hRule.dataset.tip = 'rule:' + r.ruleId; }
    const ch = G.char();
    E.deckBtn.innerHTML = `<span class="deck-portrait">${charIcon(ch)}</span><span><b>${r.draw.length}</b>/${r.total}</span><small>${t('stock')}</small>`;
    E.deckBtn.setAttribute('aria-label', t('stockOf', { name: L(ch.name) }));
  }

  // pavio aceso: barrinha embaixo dos fósforos
  function timerFrame() {
    const r = Game.round;
    if (!r || !r.timer || Game.phase !== 'play') return;
    const ticking = Game.fuseTicking();
    E.hTimerBar.style.transform = `scaleX(${U.clamp(r.fuseT / r.timer, 0, 1)})`;
    E.hTimer.classList.toggle('urgent', ticking && r.fuseT <= 5);
    E.hTimer.classList.toggle('idle', !ticking);
  }

  function scoreFrame(dt) {
    const r = Game.round;
    if (!r || Game.phase !== 'play') return;
    if (lastScoreTarget !== r.target) { lastScoreTarget = r.target; }
    if (dispScore < r.score) {
      dispScore = Math.min(r.score, dispScore + Math.max(1, (r.score - dispScore) * Math.min(1, dt * 7)));
      if (r.score - dispScore < 1) dispScore = r.score;
    } else if (dispScore > r.score) dispScore = r.score;
    E.hScore.textContent = num(dispScore);
    const p = Math.min(1, dispScore / r.target);
    E.hBar.style.transform = `scaleX(${p})`;
    E.board.classList.toggle('full', p >= 1);
  }

  // ---------------------------------------------------------------- bandeirinhas (amuletos)
  function flagsHTML(selectable) {
    const run = Game.run;
    if (!run) return '';
    const n = K.RELIC_SLOTS;
    let h = '';
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0.5;
      const dy = Math.round(14 * 4 * u * (1 - u));
      const r = run.relics[i];
      if (r) {
        const d = RELIC_BY_ID[r.id];
        const sel = selectable && selectedRelic === r.uid ? ' is-sel' : '';
        h += `<button type="button" class="flag rar-${d.rar}${sel}" data-uid="${r.uid}" data-tip="relic:${r.uid}" ${selectable ? 'data-act="pickRelic"' : ''} style="--dy:${dy}px;--sway:${((i * 0.37) % 1).toFixed(2)}s" aria-label="${L(d.name)}"><span class="flag-cloth">${relicIcon(d)}</span></button>`;
      } else {
        h += `<div class="flag flag-empty" data-tip="empty" style="--dy:${dy}px" aria-hidden="true"><span class="flag-cloth"></span></div>`;
      }
    }
    return h;
  }
  function relics() {
    E.relics.innerHTML = `<div class="string-line"></div>${flagsHTML(false)}`;
  }
  // efeito do pirotécnico (ex.: Lobo-guará ×2): pisca o retrato no canto
  function charPulse(def, kind, v) {
    const host = E.deckBtn;
    if (!host || host.hidden) return;
    if (host.animate) host.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
    const txt = popText(kind, v);
    if (!txt) return;
    const p = document.createElement('span');
    p.className = 'flag-pop char-pop pop-' + kind;
    p.textContent = txt;
    host.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
  function relicPulse(inst, kind, v) {
    const flags = document.querySelectorAll(`.flag[data-uid="${inst.uid}"]`);
    const txt = popText(kind, v);
    flags.forEach(el => {
      if (el.animate) el.animate([
        { transform: 'rotate(0deg) scale(1)' },
        { transform: 'translateY(6px) rotate(-10deg) scale(1.18)' },
        { transform: 'rotate(7deg) scale(1.05)' },
        { transform: 'rotate(0deg) scale(1)' },
      ], { duration: 380, easing: 'ease-out' });
      if (!txt) return;
      const p = document.createElement('span');
      p.className = 'flag-pop pop-' + kind;
      p.textContent = txt;
      el.appendChild(p);
      setTimeout(() => p.remove(), 900);
    });
  }

  // ---------------------------------------------------------------- cadeia
  function chainStart(ch) {
    E.banner.hidden = true;
    clearTimeout(banner.tm);
    chain.ch = ch; chain.dirty = true; chain.n = chain.chips = chain.mult = -1;
    E.cTotal.hidden = true;
    E.chain.classList.remove('is-done', 'is-void');
    E.chain.hidden = false;
    clearTimeout(chainStart.tm);
  }
  function chainDirty(ch) { chain.ch = ch; chain.dirty = true; }
  function bump(el) { if (el.animate) el.animate([{ transform: 'scale(1.28)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out' }); }
  function chainFrame() {
    if (!chain.dirty || !chain.ch) return;
    chain.dirty = false;
    const ch = chain.ch;
    if (ch.count !== chain.n) { chain.n = ch.count; E.cN.textContent = ch.count; E.cLbl.textContent = ch.count === 1 ? t('explosion') : t('explosions'); bump(E.cN); }
    if (ch.chips !== chain.chips) { chain.chips = ch.chips; E.cChips.textContent = num(ch.chips); bump(E.cChips); }
    if (ch.mult !== chain.mult) { chain.mult = ch.mult; E.cMult.textContent = I18N.mult(ch.mult); bump(E.cMult); }
    const heat = Math.min(1, ch.count / 30);
    E.chain.style.setProperty('--heat', heat.toFixed(2));
  }
  function chainEnd(ch, total, voided) {
    chain.ch = ch; chain.dirty = true; chainFrame();
    E.cTotal.hidden = false;
    E.cTotal.textContent = voided ? t('voided', { n: Game.rule.minChain }) : '= ' + num(total);
    E.chain.classList.add(voided ? 'is-void' : 'is-done');
    bump(E.cTotal);
    clearTimeout(chainStart.tm);
    chainStart.tm = setTimeout(() => { if (!Game.sky || !Game.sky.chain) E.chain.hidden = true; }, 1150);
    if (hintStage === 2) { hintStage = 3; showHint(t('hint2')); clearTimeout(hintTimer); hintTimer = setTimeout(hideHint, 6000); }
  }

  function callout(text, cls) {
    const el = document.createElement('span');
    el.className = 'callout-t' + (cls ? ' co-' + cls : '');
    el.textContent = text;
    E.callout.innerHTML = '';
    E.callout.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 1700);
  }

  function showHint(text) { E.hint.textContent = text; E.hint.hidden = false; }
  function hideHint() { E.hint.hidden = true; }
  function hintSparked() {
    if (hintStage === 1) { hintStage = 2; hideHint(); }
  }

  // ---------------------------------------------------------------- resumo (recibo)
  function showSummary(sum) {
    if (!Game.meta.tutorial) { Game.meta.tutorial = true; Game.saveMeta(); }
    hintStage = 0;
    const lines = sum.lines.map((l, i) => `<li style="--i:${i}"><span>${l.label}</span><i></i><b>$${l.v}</b></li>`).join('');
    E['s-summary'].innerHTML = `
      <div class="receipt">
        <div class="receipt-head">${t('receipt')} · ${sum.show}</div>
        <h2 class="receipt-title">${t('summaryTitle')}</h2>
        <div class="receipt-score"><span>${t('scoreLine')}</span><b>${num(sum.score)}</b><small>/ ${num(sum.target)}</small></div>
        <ul class="receipt-lines">${lines}</ul>
        <div class="receipt-total" style="--i:${sum.lines.length}"><span>${t('total')}</span><b>$${sum.total}</b></div>
        ${sum.gold ? `<p class="receipt-note">${t('goldNote', { v: '$' + sum.gold })}</p>` : ''}
        <button class="btn btn-fire" data-act="toShop">${t('toShop')} →</button>
      </div>`;
    showScreen('s-summary');
    sum.lines.forEach((l, i) => setTimeout(() => SFX.coin(), 250 + i * 160));
  }

  // ---------------------------------------------------------------- barraca
  function showShop() {
    selectedRelic = null;
    renderShop();
    showScreen('s-shop');
  }
  function renderShop() {
    const G = Game, run = G.run, sh = run.shop;
    if (!sh) return;
    const body = E['s-shop'].querySelector('.stall-scroll');
    const keep = body ? body.scrollTop : 0;
    const counts = G.deckCounts();
    const relicCards = sh.relics.map((o, i) => {
      const d = RELIC_BY_ID[o.id];
      return `<article class="card rar-${d.rar}${o.sold ? ' is-sold' : ''}">
        <div class="card-art art-relic">${relicIcon(d)}</div>
        <div class="card-body">
          <div class="card-top"><h4>${L(d.name)}</h4><span class="rar">${L(RARITY[d.rar].name)}</span></div>
          <p class="card-desc">${relicDefDesc(d)}</p>
        </div>
        <button class="buy" data-act="buyRelic" data-i="${i}" ${o.sold ? 'disabled' : ''}>${o.sold ? t('soldOut') : '$' + o.price}</button>
      </article>`;
    }).join('');
    const shellCards = sh.shells.map((o, i) => {
      const T = SHELLS[o.type];
      return `<article class="card rar-${T.rar}${o.sold ? ' is-sold' : ''}">
        <div class="card-art"><img src="${FX.shellIcon(o.type)}" alt=""><span class="qty">×${o.qty}</span></div>
        <div class="card-body">
          <div class="card-top"><h4>${L(T.name)}</h4><span class="rar">${L(RARITY[T.rar].name)}</span></div>
          <p class="card-stats">${statsLine(o.type)}</p>
          <p class="card-desc">${shellDesc(o.type)}</p>
          ${counts[o.type] ? `<p class="card-own">${I18N.lang === 'pt' ? 'Você tem' : 'You own'} ${counts[o.type]}</p>` : ''}
        </div>
        <button class="buy" data-act="buyShell" data-i="${i}" ${o.sold ? 'disabled' : ''}>${o.sold ? t('soldOut') : '$' + o.price}</button>
      </article>`;
    }).join('');
    const formulaCards = sh.formulas.map((o, i) => {
      const T = SHELLS[o.type], lv = run.levels[o.type] || 1;
      return `<article class="card card-formula${o.sold ? ' is-sold' : ''}">
        <div class="card-art"><img src="${FX.shellIcon(o.type)}" alt=""><span class="lvl">${t('ownedLvl', { n: lv })}</span></div>
        <div class="card-body">
          <div class="card-top"><h4>${t('formula')}: ${L(T.name)}</h4></div>
          <p class="card-stats">${t('lvlUp', { a: lv, b: lv + 1 })}</p>
          <p class="card-desc">${lvlText(o.type)} ${I18N.lang === 'pt' ? 'em cada' : 'on every'} ${L(T.name)} (${counts[o.type] || 0})</p>
        </div>
        <button class="buy" data-act="buyFormula" data-i="${i}" ${o.sold ? 'disabled' : ''}>${o.sold ? t('soldOut') : '$' + o.price}</button>
      </article>`;
    }).join('');
    const sel = run.relics.find(r => r.uid === selectedRelic);
    const rc = G.rerollCost();
    E['s-shop'].innerHTML = `
      <div class="stall">
        <div class="awning" aria-hidden="true"></div>
        <div class="stall-head">
          <div class="capi-box">${capySVG('capy-shop')}<p class="bubble">${t('capi')[sh.capi % 10]}</p></div>
          <div class="stall-title">
            <h2>${t('shopTitle')}</h2>
            <div class="stall-money">$${run.money}</div>
          </div>
        </div>
        <div class="stall-scroll">
          <section class="shelf"><h3>${t('charms')}</h3><div class="cards">${relicCards || '<p class="empty">—</p>'}</div></section>
          <section class="shelf"><h3>${t('fireworks')}</h3><div class="cards">${shellCards}</div></section>
          ${formulaCards ? `<section class="shelf"><h3>${t('formula')}</h3><div class="cards">${formulaCards}</div></section>` : ''}
          <section class="mine">
            <h3>${t('charms')} <small>${run.relics.length}/${K.RELIC_SLOTS}</small></h3>
            <div class="flag-row">${flagsHTML(true)}</div>
            ${sel ? `<div class="relic-actions">
                <p><b>${L(RELIC_BY_ID[sel.id].name)}</b> — ${relicDesc(sel)}</p>
                <div class="relic-btns">
                  <button class="chip-btn" data-act="moveL" aria-label="${t('moveL')}">◀</button>
                  <button class="chip-btn chip-bad" data-act="sell">${t('sell', { v: Math.max(1, Math.floor(sel.price / 2)) })}</button>
                  <button class="chip-btn" data-act="moveR" aria-label="${t('moveR')}">▶</button>
                </div>
              </div>` : ''}
          </section>
        </div>
        <div class="stall-foot">
          <button class="btn btn-small" data-act="reroll">${rc === 0 ? t('rerollFree') : t('reroll') + ' $' + rc}</button>
          <button class="btn btn-small" data-act="remove">${t('remove')} $${run.removeCost}</button>
          <button class="btn btn-small btn-ghost" data-act="deck">${t('viewStock')} (${run.deck.length})</button>
          <button class="btn btn-fire" data-act="next">${t('nextShow')} →</button>
        </div>
      </div>`;
    const nb = E['s-shop'].querySelector('.stall-scroll');
    if (nb) nb.scrollTop = keep;
  }

  // ---------------------------------------------------------------- fim de jogo / vitória
  function statsHTML() {
    const s = Game.run.stats;
    const fi = Game.phase === 'win' ? FESTIVALS.length - 1 : Game.run.fest;
    const festLabel = fi < FESTIVALS.length ? `${fi + 1}. ${L(FESTIVALS[fi].name)}` : t('endlessN', { n: fi - FESTIVALS.length + 1 });
    return `<dl class="stats">
      <div class="wide"><dt>${t('stFest')}</dt><dd>${festLabel}</dd></div>
      <div class="wide"><dt>${t('difficulty')}</dt><dd>${diffName(Game.run.diff)}</dd></div>
      <div><dt>${t('stShows')}</dt><dd>${s.showsWon}</dd></div>
      <div><dt>${t('stChain')}</dt><dd>${s.bestChain}</dd></div>
      <div><dt>${t('stBest')}</dt><dd>${num(s.bestChainScore)}</dd></div>
      <div><dt>${t('stExpl')}</dt><dd>${num(s.explosions)}</dd></div>
    </dl>`;
  }
  // resultado do Desafio do Dia com o texto para compartilhar
  function dailyBox() {
    const r = Game.run;
    if (!r || !r.daily) return '';
    return `<div class="daily-result">
      <div class="dr-head">📅 ${t('dailyTitle')} · ${dateLabel(r.daily.key)}</div>
      <div class="dr-score"><span>${t('dailyScore')}</span><b>${num(r.stats.totalScore)}</b></div>
      <pre class="share-box" id="share-box">${Game.shareText(r.daily.key)}</pre>
      <button class="btn btn-small" data-act="share">📋 ${t('share')}</button>
    </div>`;
  }
  const whoLine = () => { const ch = Game.char(); return `<p class="who-line">${charIcon(ch)} ${L(ch.name)} · ${diffName(Game.run.diff)}</p>`; };
  function showOver() {
    const l = Game.lost || { short: 0, show: '' };
    const daily = !!(Game.run && Game.run.daily);
    E['s-over'].innerHTML = `
      <div class="poster poster-over">
        <h2 class="poster-title">${t('overTitle')}</h2>
        <p class="poster-blurb">${t('overSub', { n: num(l.short), show: l.show })}</p>
        ${whoLine()}
        ${dailyBox()}
        ${statsHTML()}
        <div class="menu menu-row">
          <button class="btn btn-fire" data-act="again">${t('again')}</button>
          ${daily ? '' : `<button class="btn btn-ghost" data-act="changeDiff">${t('changeDiff')}</button>`}
          <button class="btn btn-ghost" data-act="menu">${t('menu')}</button>
        </div>
      </div>`;
    showScreen('s-over');
  }
  function showWin() {
    const daily = !!(Game.run && Game.run.daily);
    E['s-win'].innerHTML = `
      <div class="win-wrap">
        <h2 class="logo logo-win">${t('winTitle')}</h2>
        <p class="tagline">${t('winSub')}</p>
        ${whoLine()}
        ${dailyBox()}
        ${statsHTML()}
        <div class="menu menu-row">
          <button class="btn btn-fire" data-act="endless">${t('endless')}</button>
          ${!daily && Game.run.diff < DIFFICULTY.MAX ? `<button class="btn" data-act="nextLevel">${t('nextLevel', { n: Game.run.diff + 1 })} ↑</button>` : ''}
          <button class="btn btn-ghost" data-act="menu">${t('menu')}</button>
        </div>
      </div>`;
    showScreen('s-win');
    const L0 = Game.layout;
    for (let i = 0; i < 6; i++) setTimeout(() => FX.celebrate(L0.W * (0.15 + Math.random() * 0.7), L0.area.y0 + Math.random() * (L0.area.y1 - L0.area.y0) * 0.6), 300 + i * 450);
  }

  // ---------------------------------------------------------------- janelas (modais)
  const MODALS = ['m-new', 'm-daily', 'm-album', 'm-deck', 'm-pause', 'm-help'];
  function openModal(name, opts = {}) {
    modal = name;
    removeMode = !!opts.remove;
    abandonArm = false;
    for (const m of MODALS) E[m].hidden = m !== 'm-' + name;
    if (name === 'new') renderNew(opts.level || Game.settings.diff);
    if (name === 'daily') renderDaily();
    if (name === 'album') renderAlbum();
    if (name === 'deck') renderDeck();
    if (name === 'pause') renderPause();
    if (name === 'help') renderHelp();
    tipHide();
    const f = E['m-' + name].querySelector(name === 'new' ? '.char-opt.is-on' : 'button');
    if (f) f.focus({ preventScroll: true });
  }
  function closeModal(silent) {
    modal = null;
    removeMode = false;
    for (const m of MODALS) E[m].hidden = true;
    if (!silent) SFX.ui();
  }

  // janela de nova partida: controle deslizante 1–10 + atalhos Fácil / Médio / Difícil
  const PRESETS = [['easy', 2], ['medium', 5], ['hard', 8]];
  function renderNew(level) {
    const lv = DIFFICULTY.clamp(level);
    const levels = Game.meta.levels || {};
    const ticks = Array.from({ length: DIFFICULTY.MAX }, (_, i) => {
      const n = i + 1, rec = levels[n];
      return `<span class="tick${rec && rec.won ? ' is-won' : ''}" data-n="${n}">${n}</span>`;
    }).join('');
    if (!CHAR_BY_ID[pickedChar] || !Game.owns('char:' + pickedChar)) pickedChar = Game.owns('char:' + Game.settings.char) ? Game.settings.char : 'capi';
    const chars = CHARACTERS.map(ch => {
      const lock = !Game.owns('char:' + ch.id);
      return `<button class="char-opt${lock ? ' is-locked' : ''}" data-act="pickChar" data-id="${ch.id}" aria-label="${L(ch.name)}${lock ? ' · ' + t('locked') : ''}">${charIcon(ch)}${lock ? '<span class="lock" aria-hidden="true">🔒</span>' : ''}</button>`;
    }).join('');
    E['m-new'].innerHTML = `
      <div class="modal-card diff-card">
        <h2>${t('newRunTitle')}</h2>
        <h3 class="mini-h">${t('character')}</h3>
        <div class="char-pick" role="group" aria-label="${t('character')}">${chars}</div>
        <div class="char-info" id="char-info"></div>
        <h3 class="mini-h">${t('difficulty')}</h3>
        <p class="sub">${t('diffSub')}</p>
        <div class="diff-presets" role="group" aria-label="${t('difficulty')}">
          ${PRESETS.map(([b, n]) => `<button class="chip-btn diff-preset band-${b}" data-act="diffPick" data-v="${n}">${t('band_' + b)}</button>`).join('')}
        </div>
        <div class="diff-show" id="diff-show"></div>
        <input type="range" id="diff-range" class="diff-range" min="1" max="${DIFFICULTY.MAX}" step="1" value="${lv}" aria-label="${t('difficulty')}">
        <div class="diff-ticks" aria-hidden="true">${ticks}</div>
        <p class="diff-blurb" id="diff-blurb"></p>
        <ul class="diff-effects" id="diff-effects"></ul>
        <p class="diff-record" id="diff-record"></p>
        <div class="menu menu-row">
          <button class="btn btn-ghost" data-act="closeModal">${t('back')}</button>
          <button class="btn btn-fire" data-act="startRun">${t('light')}</button>
        </div>
      </div>`;
    previewDiff(lv);
    previewChar(pickedChar);
  }
  let pickedChar = null;
  function previewChar(id) {
    const ch = CHAR_BY_ID[id];
    if (!ch) return;
    pickedChar = id;
    const key = 'char:' + id, lock = !Game.owns(key);
    $('char-info').innerHTML = `<b>${L(ch.name)}</b> <span class="char-title">${L(ch.title)}</span>
      <p>${lock ? '🔒 ' + t('lockedHint', { cond: condOf(key) }) : M(L(ch.desc))}</p>`;
    E['m-new'].querySelectorAll('.char-opt').forEach(el => el.classList.toggle('is-on', el.dataset.id === id));
    const start = E['m-new'].querySelector('[data-act=startRun]');
    if (start) { start.disabled = lock; start.textContent = lock ? '🔒 ' + t('startLocked') : t('light'); }
  }

  // Desafio do Dia: mesma semente para todo mundo
  function renderDaily() {
    const c = Game.dailyConfig(), ch = CHAR_BY_ID[c.char], rec = Game.dailyRecord(c.key);
    E['m-daily'].innerHTML = `
      <div class="modal-card daily-card">
        <div class="daily-date">📅 ${dateLabel(c.key)}</div>
        <h2>${t('dailyTitle')}</h2>
        <p class="sub">${t('dailySub')}</p>
        <div class="daily-hero">
          <div class="daily-char">${charIcon(ch)}</div>
          <div class="daily-who"><b>${L(ch.name)}</b><span class="char-title">${L(ch.title)}</span><span>${diffChip(c.level)} ${diffName(c.level)}</span></div>
        </div>
        <h3 class="mini-h">${t('dailyRules')}</h3>
        <ul class="daily-rules">${c.mods.map(id => { const d = DAILY_BY_ID[id]; return `<li><span class="dr-ico" aria-hidden="true">${d.e}</span><div><b>${L(d.name)}</b><p>${L(d.desc)}</p></div></li>`; }).join('')}</ul>
        <p class="daily-rec">${rec ? t('dailyBest', { score: num(rec.best), f: rec.fest + 1 }) + ' · ' + t('dailyTries', { n: rec.tries }) : t('dailyNone')}</p>
        <p class="daily-streak">🔥 ${t('dailyStreak', { n: Game.dailyStreak() })}</p>
        ${rec ? `<pre class="share-box" id="share-box">${Game.shareText(c.key)}</pre>` : ''}
        <div class="menu menu-row">
          <button class="btn btn-ghost" data-act="closeModal">${t('back')}</button>
          ${rec ? `<button class="btn" data-act="share">📋 ${t('share')}</button>` : ''}
          <button class="btn btn-fire" data-act="playDaily">${t('dailyPlay')}</button>
        </div>
      </div>`;
  }

  // Álbum: conquistas e tudo que dá para liberar
  let albumTab = 'ach';
  function renderAlbum() {
    const m = Game.meta, owns = key => Game.owns(key);
    const done = ACHIEVEMENTS.filter(a => m.ach[a.id]).length;
    const lockTxt = key => '🔒 ' + t('lockedHint', { cond: condOf(key) });
    let body = '';
    if (albumTab === 'ach') {
      body = `<p class="sub">${t('achProgress', { a: done, b: ACHIEVEMENTS.length })}</p>
        <ul class="ach-list">${ACHIEVEMENTS.map(a => {
          const got = !!m.ach[a.id];
          return `<li class="${got ? 'is-done' : ''}"><span class="al-ico" aria-hidden="true">${got ? a.e : '🔒'}</span>
            <div><b>${L(a.name)}</b><p>${L(a.desc)}</p>${a.reward ? `<small>${t('unlocks', { name: Game.rewardName(a.reward) })}</small>` : ''}</div>
            <span class="al-state">${got ? '✓ ' + t('achDone') : ''}</span></li>`;
        }).join('')}</ul>`;
    } else if (albumTab === 'chars') {
      body = `<div class="album-grid">${CHARACTERS.map(ch => {
        const key = 'char:' + ch.id, ok = owns(key);
        return `<div class="album-item${ok ? '' : ' is-locked'}"><div class="ai-art">${charIcon(ch)}</div><b>${L(ch.name)}</b><span class="char-title">${L(ch.title)}</span><p>${ok ? M(L(ch.desc)) : lockTxt(key)}</p></div>`;
      }).join('')}</div>`;
    } else if (albumTab === 'charms') {
      body = `<div class="album-grid album-grid-sm">${RELICS.map(d => {
        const key = 'relic:' + d.id, ok = owns(key);
        return `<div class="album-item rar-${d.rar}${ok ? '' : ' is-locked'}"><div class="ai-art">${relicIcon(d)}</div><b>${L(d.name)}</b><p>${ok ? relicDefDesc(d) : lockTxt(key)}</p></div>`;
      }).join('')}</div>`;
    } else {
      body = `<div class="album-grid album-grid-sm">${SHELL_IDS.map(id => {
        const key = 'shell:' + id, ok = owns(key);
        return `<div class="album-item${ok ? '' : ' is-locked'}"><div class="ai-art"><img src="${FX.shellIcon(id)}" alt=""></div><b>${L(SHELLS[id].name)}</b><p>${ok ? statsLine(id) + '<br>' + shellDesc(id) : lockTxt(key)}</p></div>`;
      }).join('')}</div>`;
    }
    const tabs = [['ach', t('tabAch')], ['chars', t('tabChars')], ['charms', t('tabCharms')], ['shells', t('tabShells')]];
    E['m-album'].innerHTML = `
      <div class="modal-card album-card">
        <h2>🏆 ${t('albumTitle')}</h2>
        <div class="tabs" role="tablist">${tabs.map(([id, label]) => `<button role="tab" class="tab${albumTab === id ? ' is-on' : ''}" aria-selected="${albumTab === id}" data-act="albumTab" data-tab="${id}">${label}</button>`).join('')}</div>
        <div class="album-body">${body}</div>
        <button class="btn" data-act="closeModal">${t('close')}</button>
      </div>`;
  }

  // aviso de conquista (fila: uma de cada vez)
  const achQ = [];
  let achBusy = false;
  function achievement(a) { achQ.push(a); if (!achBusy) nextAch(); }
  function nextAch() {
    const a = achQ.shift();
    if (!a) { achBusy = false; return; }
    achBusy = true;
    const reward = a.reward ? `<em>🔓 ${t('unlockedItem', { name: Game.rewardName(a.reward) })}</em>` : '';
    E.ach.innerHTML = `<div class="ach-card"><span class="ach-ico" aria-hidden="true">${a.e}</span><div class="ach-txt"><small>🏆 ${t('newAch')}</small><b>${L(a.name)}</b><span>${L(a.desc)}</span>${reward}</div></div>`;
    E.ach.classList.remove('show');
    void E.ach.offsetWidth;
    E.ach.classList.add('show');
    setTimeout(() => { E.ach.classList.remove('show'); setTimeout(nextAch, 400); }, 4200);
  }
  function previewDiff(level) {
    const lv = DIFFICULTY.clamp(level), band = bandOf(lv);
    const card = E['m-new'].querySelector('.diff-card');
    if (!card) return;
    card.className = 'modal-card diff-card band-' + band;
    const range = $('diff-range');
    if (range && +range.value !== lv) range.value = lv;
    $('diff-show').innerHTML = `<span class="diff-num">${lv}</span><span class="diff-name">${t('band_' + band)}</span>${lv === DIFFICULTY.DEFAULT ? `<span class="diff-rec">${t('recommended')}</span>` : ''}`;
    $('diff-blurb').textContent = t('bandBlurb_' + band);
    $('diff-effects').innerHTML = diffEffects(lv).map(([k, txt]) => `<li class="fx-${k}">${txt}</li>`).join('');
    const rec = (Game.meta.levels || {})[lv];
    $('diff-record').textContent = rec && rec.won ? '🏆 ' + t('diffWon') : rec && rec.fest ? t('diffBest', { f: rec.fest }) : t('diffNew');
    E['m-new'].querySelectorAll('.tick').forEach(el => el.classList.toggle('is-cur', +el.dataset.n === lv));
    E['m-new'].querySelectorAll('.diff-preset').forEach(el => el.classList.toggle('is-on', +el.dataset.v === lv));
  }
  function renderDeck() {
    const G = Game, run = G.run;
    if (!run) return;
    const c = G.deckCounts();
    const items = SHELL_IDS.filter(ty => c[ty]).map(ty => {
      const T = SHELLS[ty], lv = run.levels[ty] || 1;
      const inner = `<img src="${FX.shellIcon(ty)}" alt=""><span class="di-body"><b>${L(T.name)}</b> <small>${t('level')} ${lv}</small><span class="di-stats">${statsLine(ty)}</span><span class="di-desc">${shellDesc(ty)}</span></span><span class="di-count">×${c[ty]}</span>`;
      return removeMode
        ? `<button class="deck-item is-removable" data-act="removeType" data-type="${ty}">${inner}</button>`
        : `<div class="deck-item">${inner}</div>`;
    }).join('');
    const cap = K.CAPACITY + G.mods.capAdd;
    E['m-deck'].innerHTML = `
      <div class="modal-card">
        <h2>${removeMode ? t('removeTitle', { c: run.removeCost }) : t('stockTitle')}</h2>
        <p class="sub">${t('shellsN', { n: run.deck.length })} · ${t('inSky', { n: cap })}</p>
        <div class="deck-grid">${items}</div>
        <button class="btn" data-act="closeModal">${t('close')}</button>
      </div>`;
  }
  function renderPause() {
    const s = Game.settings;
    const inRun = !!Game.run && Game.phase !== 'title' && Game.phase !== 'over';
    E['m-pause'].innerHTML = `
      <div class="modal-card modal-narrow">
        <h2>${t('paused')}</h2>
        <div class="menu">
          <button class="btn btn-fire" data-act="resume">${t('resume')}</button>
          <button class="btn btn-ghost" data-act="help">${t('howto')}</button>
        </div>
        <div class="opts opts-col">
          <button class="chip-btn" data-act="lang">🌐 ${t('language')}: ${t('langName')}</button>
          <button class="chip-btn" data-act="sfx">${t('sound')}: ${s.sfx ? t('on') : t('off')}</button>
          <button class="chip-btn" data-act="music">${t('music')}: ${s.music ? t('on') : t('off')}</button>
          <button class="chip-btn" data-act="reduce">${t('reduceFx')}: ${s.reduceFx ? t('on') : t('off')}</button>
        </div>
        ${inRun ? `<p class="sub pause-diff">${diffChip(Game.run.diff)} ${t('runDiff', { lv: t('diffLevel', { n: Game.run.diff }).toLowerCase(), band: t('band_' + bandOf(Game.run.diff)) })}</p>` : ''}
        ${inRun ? `<button class="chip-btn chip-bad" data-act="abandon">${abandonArm ? t('abandonSure') : t('abandon')}</button>` : ''}
      </div>`;
  }
  function renderHelp() {
    const items = t('help').map(([ico, txt]) => `<li><span class="help-ico" aria-hidden="true">${ico}</span><p>${txt}</p></li>`).join('');
    E['m-help'].innerHTML = `
      <div class="modal-card">
        <h2>${t('helpTitle')}</h2>
        <ul class="help-list">${items}</ul>
        <div class="help-shells">${SHELL_IDS.map(ty => `<span class="hs" data-tip="shell:${ty}"><img src="${FX.shellIcon(ty)}" alt="${L(SHELLS[ty].name)}"></span>`).join('')}</div>
        <button class="btn btn-fire" data-act="closeModal">${t('close')}</button>
      </div>`;
  }

  // ---------------------------------------------------------------- dicas (tooltip) e avisos
  function tipContent(spec) {
    const [kind, id] = spec.split(':');
    if (kind === 'relic') {
      const inst = Game.run && Game.run.relics.find(r => String(r.uid) === id);
      if (!inst) return '';
      const d = RELIC_BY_ID[inst.id];
      return `<b class="tip-title">${L(d.name)}</b><span class="tip-rar rar-${d.rar}">${L(RARITY[d.rar].name)}</span><p>${relicDesc(inst)}</p>`;
    }
    if (kind === 'rule') { const r = RULES[id]; return r ? `<b class="tip-title">${L(r.name)}</b><p>${L(r.desc)}</p>` : ''; }
    if (kind === 'shell') return `<b class="tip-title">${L(SHELLS[id].name)}</b><p class="tip-stats">${statsLine(id)}</p><p>${shellDesc(id)}</p>`;
    if (kind === 'empty') return `<p>${t('emptySlot')}</p>`;
    return '';
  }
  function tipAt(html, x, y, below) {
    if (!html) return tipHide();
    E.tip.innerHTML = html;
    E.tip.hidden = false;
    const w = E.tip.offsetWidth, h = E.tip.offsetHeight;
    const vw = window.innerWidth, vh = window.innerHeight;
    let left = U.clamp(x - w / 2, 8, vw - w - 8);
    let top = below ? y + 12 : y - h - 16;
    if (top < 8) top = y + 18;
    if (top + h > vh - 8) top = vh - h - 8;
    E.tip.style.left = left + 'px';
    E.tip.style.top = top + 'px';
  }
  function tipFor(el) {
    const r = el.getBoundingClientRect();
    tipAt(tipContent(el.dataset.tip), r.left + r.width / 2, r.bottom, true);
  }
  function tipHide() { if (E.tip) E.tip.hidden = true; clearTimeout(tipTimer); }
  function tipShell(s, cx, cy) {
    if (!s) return tipHide();
    tipAt(tipContent('shell:' + s.type), cx, cy - 10, false);
  }
  function toast(msg, kind) {
    E.toast.textContent = msg;
    E.toast.className = 'toast ' + (kind || '');
    E.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { E.toast.hidden = true; }, 2200);
  }

  // ---------------------------------------------------------------- ações dos botões
  function rerender() {
    const ph = Game.phase;
    if (ph === 'title') showTitle();
    else if (ph === 'intro') showIntro();
    else if (ph === 'summary' && Game.summary) showSummary(Game.summary);
    else if (ph === 'shop') renderShop();
    else if (ph === 'over') showOver();
    else if (ph === 'win') showWin();
    if (Game.run) { relics(); hud(); }
    if (modal === 'deck') renderDeck();
    if (modal === 'pause') renderPause();
    if (modal === 'help') renderHelp();
    if (modal === 'new') { const r = $('diff-range'); renderNew(r ? +r.value : Game.settings.diff); }
    if (modal === 'daily') renderDaily();
    if (modal === 'album') renderAlbum();
    document.documentElement.lang = I18N.lang === 'pt' ? 'pt-BR' : 'en';
  }
  function startRun(level, charId) {
    SFX.init();
    Game.settings.diff = DIFFICULTY.clamp(level);
    const cid = charId || pickedChar;
    if (CHAR_BY_ID[cid] && Game.owns('char:' + cid)) Game.settings.char = cid;
    Game.savePrefs();
    closeModal(true);
    Game.clearRun();
    Game.newRun(null, Game.settings.diff, Game.settings.char);
  }
  function startDaily() {
    SFX.init();
    closeModal(true);
    Game.clearRun();
    Game.newDaily();
  }
  function share() {
    const key = Game.run && Game.run.daily ? Game.run.daily.key : Game.dailyKey();
    const txt = Game.shareText(key);
    const fail = () => {
      toast(t('copyFail'), 'bad');
      const box = $('share-box');
      if (box) { const rg = document.createRange(); rg.selectNodeContents(box); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg); }
    };
    try { navigator.clipboard.writeText(txt).then(() => toast(t('copied'), 'good'), fail); } catch (e) { fail(); }
  }
  const A = {
    play() { SFX.init(); openModal('new'); },
    daily() { SFX.init(); openModal('daily'); },
    playDaily() { startDaily(); },
    album() { openModal('album'); },
    albumTab(el) { albumTab = el.dataset.tab; SFX.ui(); renderAlbum(); },
    pickChar(el) { SFX.ui(); previewChar(el.dataset.id); },
    share() { share(); },
    diffPick(el) { SFX.ui(); previewDiff(+el.dataset.v); },
    startRun() { const r = $('diff-range'); startRun(r ? +r.value : Game.settings.diff); },
    changeDiff() { openModal('new', { level: Game.run ? Game.run.diff : Game.settings.diff }); },
    nextLevel() { openModal('new', { level: Math.min(DIFFICULTY.MAX, (Game.run ? Game.run.diff : Game.settings.diff) + 1) }); },
    continue() { SFX.init(); if (!Game.restore(Game.store.get('run'))) { Game.clearRun(); showTitle(); } },
    help() { openModal('help'); },
    lang() { Game.settings.lang = I18N.lang === 'pt' ? 'en' : 'pt'; I18N.lang = Game.settings.lang; Game.savePrefs(); rerender(); },
    sfx() { SFX.init(); Game.settings.sfx = !Game.settings.sfx; SFX.setSfx(Game.settings.sfx); Game.savePrefs(); rerender(); },
    music() { SFX.init(); Game.settings.music = !Game.settings.music; SFX.setMusic(Game.settings.music); Game.savePrefs(); rerender(); },
    reduce() { Game.settings.reduceFx = !Game.settings.reduceFx; FX.setReduce(Game.settings.reduceFx); Game.savePrefs(); rerender(); },
    start() { SFX.init(); Game.startRound(); },
    toShop() { Game.enterShop(); },
    next() { selectedRelic = null; Game.nextShow(); },
    reroll() { Game.reroll(); },
    remove() { openModal('deck', { remove: true }); },
    deck() { openModal('deck'); },
    buyRelic(el) { Game.buyRelic(+el.dataset.i); },
    buyShell(el) { Game.buyShells(+el.dataset.i); },
    buyFormula(el) { Game.buyFormula(+el.dataset.i); },
    removeType(el) { if (Game.removeShell(el.dataset.type)) renderDeck(); },
    pickRelic(el) { const u = +el.dataset.uid; selectedRelic = selectedRelic === u ? null : u; SFX.ui(); renderShop(); },
    sell() { if (selectedRelic != null) { Game.sellRelic(selectedRelic); selectedRelic = null; renderShop(); relics(); } },
    moveL() { if (selectedRelic != null) Game.moveRelic(selectedRelic, -1); },
    moveR() { if (selectedRelic != null) Game.moveRelic(selectedRelic, 1); },
    pause() { SFX.ui(); openModal('pause'); },
    resume() { closeModal(); },
    closeModal() { closeModal(); },
    abandon() {
      if (!abandonArm) { abandonArm = true; renderPause(); return; }
      abandonArm = false; closeModal(true); Game.clearRun(); Game.toTitle();
    },
    again() {
      if (Game.run && Game.run.daily) startDaily();
      else startRun(Game.run ? Game.run.diff : Game.settings.diff, Game.run ? Game.run.char : Game.settings.char);
    },
    menu() { Game.toTitle(); },
    endless() { Game.goEndless(); },
  };

  function init() {
    const ids = { hud: 'hud', relics: 'relics', chain: 'chain', callout: 'callout', banner: 'banner', hint: 'hint', deckBtn: 'h-deck', tip: 'tip', toast: 'toast', ach: 'ach',
      hFest: 'h-fest', hFestN: 'h-festn', hDiff: 'h-diff', hShow: 'h-show', hScore: 'h-score', hTarget: 'h-target', hBar: 'h-bar', board: 'h-board', hRule: 'h-rule', hMoney: 'h-money', hFuses: 'h-fuses',
      hTimer: 'h-timer', cN: 'c-n', cLbl: 'c-lbl', cChips: 'c-chips', cMult: 'c-mult', cTotal: 'c-total' };
    for (const k in ids) E[k] = $(ids[k]);
    E.hTimerBar = E.hTimer.firstElementChild;
    for (const s of SCREENS) E[s] = $(s);
    for (const m of MODALS) E[m] = $(m);
    document.addEventListener('input', e => { if (e.target.id === 'diff-range') previewDiff(+e.target.value); });

    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      const fn = A[el.dataset.act];
      if (fn) { e.preventDefault(); fn(el, e); }
    });
    document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touch = true; }, { passive: true });
    document.addEventListener('pointerover', e => {
      if (e.pointerType !== 'mouse') return;
      const el = e.target.closest('[data-tip]');
      if (el) tipFor(el);
    });
    document.addEventListener('pointerout', e => {
      if (e.pointerType !== 'mouse') return;
      const el = e.target.closest('[data-tip]');
      if (el && !el.contains(e.relatedTarget)) tipHide();
    });
    document.addEventListener('pointerup', e => {
      if (e.pointerType === 'mouse') return;
      const el = e.target.closest('[data-tip]');
      if (el && !el.closest('[data-act]')) { tipFor(el); clearTimeout(tipTimer); tipTimer = setTimeout(tipHide, 2600); }
    });
    for (const m of MODALS) {
      E[m].addEventListener('click', e => { if (e.target === E[m]) closeModal(); });
    }
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (modal) closeModal();
        else if (Game.phase === 'play' || Game.phase === 'shop' || Game.phase === 'intro') openModal('pause');
      } else if ((e.key === 'd' || e.key === 'D') && Game.run && !modal && (Game.phase === 'play' || Game.phase === 'shop')) openModal('deck');
    });
    document.documentElement.lang = I18N.lang === 'pt' ? 'pt-BR' : 'en';
  }

  function topInset() {
    if (E.hud.hidden) return 0;
    const a = E.hud.getBoundingClientRect().bottom;
    const b = E.relics.hidden ? 0 : E.relics.getBoundingClientRect().bottom;
    return Math.max(a, b);
  }

  function frame(dt) {
    chainFrame();
    scoreFrame(dt);
    timerFrame();
  }

  return {
    init, frame, topInset, rerender,
    showTitle, showIntro, enterPlay, banner, hud, relics, relicPulse, charPulse, achievement,
    chainStart, chainDirty, chainEnd, callout, hintSparked,
    showSummary, showShop, renderShop, showOver, showWin, toast,
    tipShell, tipHide, openModal, closeModal,
    get paused() { return !!modal && Game.phase === 'play'; },
    get modal() { return modal; },
    get touch() { return touch; },
    capySVG,
  };
})();
