// Foguetório — simulador de balanceamento. Roda a lógica real do jogo sem interface, com uma IA que
// mira no melhor ponto e compra na barraca.
//
//   node tools/sim.cjs --runs 60 --level 5          detalhe por show num nível de dificuldade
//   node tools/sim.cjs --sweep --runs 40            resumo dos 10 níveis
//   opções: --noise N (mira menos precisa)  --wait S (espera S segundos antes de cada faísca)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? +args[i + 1] : true) : def; };
const RUNS = +opt('runs', /^\d+$/.test(args[0] || '') ? +args[0] : 60);
const NOISE = +opt('noise', 0);
const WAIT = +opt('wait', 0);
const LEVEL = +opt('level', 5);
const SWEEP = !!opt('sweep', false);
const NAIVE = !!opt('naive', false); // compra “ingênua” (a IA antiga), para comparar
const AIM = args.includes('--aim') ? args[args.indexOf('--aim') + 1] : 'value'; // value = caça Fichas×Mult · count = só maior cadeia
const PATIENCE = +opt('patience', 0); // segundos observando o céu antes de atirar no melhor momento (0 = atira na hora)
const CHAR = args.includes('--char') ? args[args.indexOf('--char') + 1] : 'capi';
const FRESH = !!opt('fresh', false); // jogador novo: tudo que é desbloqueável ainda trancado

for (const name of ['runs','level','noise','wait','patience']) {
  const i = args.indexOf('--' + name);
  if (i >= 0 && (args[i + 1] === undefined || args[i + 1].startsWith('--') || args[i + 1].trim() === '')) {
    throw new RangeError('Informe um valor numérico para --' + name);
  }
}
if (!Number.isSafeInteger(RUNS) || RUNS < 1 || !Number.isInteger(LEVEL) || LEVEL < 1 || LEVEL > 10 ||
    ![NOISE, WAIT, PATIENCE].every(x => Number.isFinite(x) && x >= 0) || !['value','count'].includes(AIM)) {
  throw new RangeError('Parâmetros inválidos: partidas positivas, nível 1–10, tempos e ruído finitos não negativos, mira value ou count.');
}
const root = path.join(__dirname, '..');
const files = ['js/util.js', 'js/data.js', 'js/i18n.js', 'js/engine.js', 'js/game.js'];
const noop = new Proxy(function () {}, { get: () => noop, apply: () => undefined });
const sandbox = { console, UI: noop, FX: noop, SFX: noop };
vm.createContext(sandbox);
const code = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n') +
  '\n;globalThis.__G = { Game, K, SHELLS, FESTIVALS, DIFFICULTY, RELIC_BY_ID, LOCKED_BY_DEFAULT };';
vm.runInContext(code, sandbox, { filename: 'game-bundle.js' });
const { Game, K, SHELLS, FESTIVALS, RELIC_BY_ID, LOCKED_BY_DEFAULT } = sandbox.__G;

// ---- IA de compra “esperta”: evita amuleto sem o fogo que ele precisa, procura sinergia e troca amuleto fraco
const NEEDS = { pipoca: 'estalo', serpentina: 'cruzeta', boitata: 'cometa', geladeira: 'ima', acai: 'violeta', traque: 'bombao', jabuticaba: 'salgueiro', estrelaguia: 'estrela', mascara: 'eco' };
const ECON = new Set(['pamonha', 'cofrinho', 'chinelo', 'olhogrego']);
function relicValue(G, id) {
  const d = RELIC_BY_ID[id], c = G.deckCounts();
  if (NEEDS[id]) { const k = c[NEEDS[id]] || 0; return k ? 1 + k / 3 : 0.2; }
  if (ECON.has(id)) return G.run.fest <= 1 ? 1.4 : 0.6;
  if (id === 'chapeu') return 1 + (c.peonia || 0) / 5;
  if (id === 'melancia') return 0.8 + (c.rubi || 0) / 3;
  if (id === 'coco' || id === 'pastel') return 0.8 + (c.safira || 0) / 3;
  return { c: 1.2, u: 2, r: 3 }[d.rar];
}
function smartShop(G) {
  const sh = G.run.shop;
  const money = () => G.run.money;
  const wanted = new Set(G.run.relics.map(r => NEEDS[r.id]).filter(Boolean));
  const visit = () => {
    const offers = sh.relics.map((o, i) => ({ o, i, v: relicValue(G, o.id) })).filter(x => !x.o.sold && x.v >= 1).sort((a, b) => b.v - a.v);
    for (const x of offers) {
      if (money() < x.o.price) continue;
      if (G.run.relics.length >= K.RELIC_SLOTS) {
        const worst = G.run.relics.map(r => ({ r, v: relicValue(G, r.id) })).sort((a, b) => a.v - b.v)[0];
        if (!worst || x.v < worst.v + 0.8) continue;
        G.sellRelic(worst.r.uid);
      }
      G.buyRelic(x.i);
      const nd = NEEDS[x.o.id]; if (nd) wanted.add(nd);
    }
    const c = G.deckCounts();
    for (let i = 0; i < sh.formulas.length; i++) { const o = sh.formulas[i]; if (!o.sold && (c[o.type] || 0) >= 5 && money() >= o.price) G.buyFormula(i); }
    for (let i = 0; i < sh.shells.length; i++) {
      const o = sh.shells[i];
      if (o.sold || money() < o.price) continue;
      if (wanted.has(o.type) || (SHELLS[o.type].rar !== 'c' && money() >= o.price + 2)) G.buyShells(i);
    }
  };
  visit();
  if (money() >= 12) { G.reroll(); visit(); }
}

function shopStrategy(G) {
  if (!NAIVE) return smartShop(G);
  const sh = G.run.shop;
  const money = () => G.run.money;
  const rel = sh.relics.map((o, i) => ({ o, i })).sort((a, b) => b.o.price - a.o.price);
  for (const { o, i } of rel) if (!o.sold && money() >= o.price && G.run.relics.length < K.RELIC_SLOTS) G.buyRelic(i);
  for (let i = 0; i < sh.formulas.length; i++) if (!sh.formulas[i].sold && money() >= sh.formulas[i].price + 2) G.buyFormula(i);
  for (let i = 0; i < sh.shells.length; i++) {
    const o = sh.shells[i];
    if (!o.sold && money() >= o.price + 3 && SHELLS[o.type].rar !== 'c') G.buyShells(i);
  }
  if (money() >= 12 && Math.random() < 0.5) G.reroll();
  for (let i = 0; i < sh.relics.length; i++) { const o = sh.relics[i]; if (!o.sold && money() >= o.price && G.run.relics.length < K.RELIC_SLOTS) G.buyRelic(i); }
}

function simulate(level, runs) {
  const byStage = {};
  let wins = 0;
  const reached = [];
  for (let run = 0; run < runs; run++) {
    Game.sim = true;
    Game.layout = { W: 1280, H: 720, groundY: 583, area: { x0: 34, y0: 150, x1: 1246, y1: 549 } };
    Game.meta.unlocks = FRESH ? [] : [...LOCKED_BY_DEFAULT];
    Game.newRun(1000 + run * 7919, level, CHAR);
    let wait = 0, guard = 0, seen = 0;
    while (guard++ < 600000) {
      const ph = Game.phase;
      if (ph === 'intro') Game.startRound();
      else if (ph === 'play') {
        if (Game.canSpark() && !Game.sky.shells.some(s => s.state === 'launch')) {
          wait += 1 / 30;
          if (PATIENCE > 0) {
            // jogador paciente: observa o céu e atira quando aparece um agrupamento perto do melhor já visto
            if (Math.round(wait * 30) % 6 === 0) {
              const p = Game.sky.bestSpark(Game.sparkRadius(), 0, AIM);
              if (p) {
                if (p.v > seen) seen = p.v;
                if ((wait >= PATIENCE && p.v >= seen * 0.97) || wait >= PATIENCE * 3) { Game.trySpark(p.x, p.y); wait = 0; seen = 0; }
              }
            }
          } else if (wait >= WAIT) {
            wait = 0;
            const p = Game.sky.bestSpark(Game.sparkRadius(), NOISE, AIM);
            if (p) Game.trySpark(p.x, p.y); else Game.trySpark(640, 360);
          }
        }
        Game.update(1 / 30);
      } else if (ph === 'summary') Game.enterShop();
      else if (ph === 'shop') { shopStrategy(Game); Game.nextShow(); }
      else break;
      const r = Game.round;
      if (r && r.over && !r.logged) {
        r.logged = true;
        const key = `${Game.run.fest + 1}.${Game.run.show + 1}`;
        (byStage[key] = byStage[key] || []).push({ score: r.score, target: r.target, won: r.won, used: r.fusesMax - r.fuses });
      }
    }
    const won = Game.phase === 'win';
    if (won) wins++;
    reached.push(won ? FESTIVALS.length + 1 : Game.run.fest + 1);
  }
  return { byStage, wins, reached };
}

const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
const median = a => { const s = a.slice().sort((x, y) => x - y); const mid = Math.floor(s.length / 2); return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2; };

if (SWEEP) {
  console.log(`\nVarredura de dificuldade · ${RUNS} partidas por nível · ruído ${NOISE}`);
  console.log('nível  vence  fest.médio  chefe1  chefe3  final   1-tiro(F1)  pavios/vitória');
  for (let lv = 1; lv <= 10; lv++) {
    const { byStage, wins, reached } = simulate(lv, RUNS);
    const st = k => byStage[k] || [];
    const winRate = k => { const a = st(k); return a.length ? pct(a.filter(x => x.won).length, a.length) + '%' : '—'; };
    const f1 = ['1.1', '1.2'].flatMap(st).filter(x => x.won);
    const allWon = Object.values(byStage).flat().filter(x => x.won);
    const avgFest = (reached.reduce((a, b) => a + b, 0) / reached.length).toFixed(1);
    console.log(`${String(lv).padStart(5)}  ${(pct(wins, RUNS) + '%').padStart(5)}  ${avgFest.padStart(10)}  ${winRate('1.3').padStart(6)}  ${winRate('3.3').padStart(6)}  ${winRate('5.3').padStart(5)}   ${(pct(f1.filter(x => x.used === 1).length, f1.length) + '%').padStart(9)}  ${(allWon.reduce((a, x) => a + x.used, 0) / Math.max(1, allWon.length)).toFixed(2).padStart(14)}`);
  }
} else {
  const { byStage, wins, reached } = simulate(LEVEL, RUNS);
  console.log(`\nNível ${LEVEL} · ${RUNS} partidas · ruído ${NOISE} · espera ${WAIT}s · vitórias ${wins} (${pct(wins, RUNS)}%)`);
  console.log('show     jogadas  venceu   meta       mediana    pavios/vitória  1 tiro');
  for (const k of Object.keys(byStage).sort((a, b) => parseFloat(a) - parseFloat(b))) {
    const a = byStage[k], won = a.filter(x => x.won);
    const used = won.length ? (won.reduce((s, x) => s + x.used, 0) / won.length).toFixed(2) : '—';
    console.log(`${k.padEnd(8)} ${String(a.length).padEnd(8)} ${(pct(won.length, a.length) + '%').padStart(5)}   ${String(a[0].target).padEnd(10)} ${String(median(a.map(x => x.score))).padEnd(10)} ${String(used).padStart(14)}  ${(pct(won.filter(x => x.used === 1).length, won.length) + '%').padStart(6)}`);
  }
  const hist = {};
  for (const f of reached) hist[f] = (hist[f] || 0) + 1;
  console.log('festival onde terminou (6 = venceu):', JSON.stringify(hist));
}
