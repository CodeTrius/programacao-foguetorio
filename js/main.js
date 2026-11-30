'use strict';
/* Foguetório — inicialização, layout, entrada (mouse/toque) e laço principal. */

(function boot() {
  const canvas = document.getElementById('sky');
  Game.loadPrefs();
  I18N.lang = Game.settings.lang;
  FX.init(canvas);
  FX.setReduce(Game.settings.reduceFx);
  SFX.setSfx(Game.settings.sfx);
  SFX.setMusic(Game.settings.music);
  UI.init();

  const input = { x: 0, y: 0, cx: 0, cy: 0, inside: false, aiming: false, pointerType: 'mouse', hover: 0 };
  let L = null;
  let hiddenPause = false;

  function layout() {
    const cssW = Math.max(320, window.innerWidth), cssH = Math.max(320, window.innerHeight);
    const s = Math.sqrt(K.AREA / (cssW * cssH));        // unidades do mundo por pixel CSS
    const W = cssW * s, H = cssH * s;
    const skyline = U.clamp(H * 0.19, 110, 260);
    const groundY = H - skyline;
    const top = UI.topInset() * s;
    const pad = 34;
    const area = { x0: pad, x1: W - pad, y0: Math.max(46, top + 30), y1: groundY - 30 };
    if (area.y1 - area.y0 < 220) area.y0 = Math.max(20, area.y1 - 220);
    return { cssW, cssH, s, W, H, groundY, area };
  }
  function relayout() {
    L = layout();
    FX.resize(L);
    Game.setLayout(L);
  }
  // getBoundingClientRect força o layout na hora, então dá para medir o placar logo após trocar de tela
  window.App = { relayout };
  window.addEventListener('resize', relayout);
  relayout();
  try { document.fonts.ready.then(relayout); } catch (e) { /* navegador sem FontFaceSet */ }

  // ---------------------------------------------------------------- entrada
  function toWorld(e) {
    input.cx = e.clientX; input.cy = e.clientY;
    input.x = e.clientX * L.s; input.y = e.clientY * L.s;
  }
  function shellAt(x, y) {
    const sky = Game.sky;
    if (!sky || Game.demo) return null;
    let best = null, bd = 1e9;
    for (const s of sky.shells) {
      if (s.state !== 'idle') continue;
      const d = U.d2(x, y, s.x, s.y), rr = (s.size + 8) * (s.size + 8);
      if (d < rr && d < bd) { bd = d; best = s; }
    }
    return best;
  }
  canvas.addEventListener('pointermove', e => {
    toWorld(e);
    input.pointerType = e.pointerType;
    input.inside = true;
    if (e.pointerType === 'mouse' && Game.phase === 'play' && !UI.modal) {
      const s = Game.sky && !Game.sky.chain ? shellAt(input.x, input.y) : null;
      input.hover = s ? s.id : 0;
      if (s) UI.tipShell(s, input.cx, input.cy); else UI.tipHide();
    }
  });
  canvas.addEventListener('pointerleave', () => { input.inside = false; input.hover = 0; UI.tipHide(); });
  canvas.addEventListener('pointerdown', e => {
    SFX.init();
    toWorld(e);
    input.pointerType = e.pointerType;
    input.inside = true;
    if (Game.phase !== 'play' || UI.modal) return;
    input.aiming = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
    e.preventDefault();
  });
  canvas.addEventListener('pointerup', e => {
    toWorld(e);
    if (!input.aiming) return;
    input.aiming = false;
    if (e.pointerType !== 'mouse') input.inside = false;
    UI.tipHide();
    if (Game.phase === 'play' && !UI.modal) Game.trySpark(input.x, input.y);
  });
  canvas.addEventListener('pointercancel', () => { input.aiming = false; input.inside = false; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  document.addEventListener('visibilitychange', () => {
    hiddenPause = document.hidden;
    SFX.suspend(document.hidden);
  });

  // ---------------------------------------------------------------- laço
  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) dt = 0;
    if (dt > 0.05) dt = 0.05;
    const paused = UI.paused || hiddenPause;
    if (!paused) Game.update(dt);
    FX.update(paused ? 0 : dt);
    FX.render(Game.sky, Game.viewState(input));
    UI.frame(dt);
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- início (com suporte a recarga ao vivo do artefato)
  function start(data) {
    let resumed = false;
    try { if (data && data.run) resumed = Game.restore(data.run); } catch (e) { resumed = false; }
    if (!resumed) Game.toTitle();
    relayout();
    requestAnimationFrame(frame);
  }
  try {
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(() => ({ run: Game.phase === 'shop' || Game.phase === 'intro' ? Game.serialize() : null }));
    if (hot && hot.ready) hot.ready(start);
    else start(hot && hot.data ? hot.data : {});
  } catch (e) {
    start({});
  }
})();
