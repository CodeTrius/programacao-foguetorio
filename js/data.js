'use strict';
/* Foguetório — dados do jogo: conchas (fogos), amuletos, festivais e regras de chefe.
   Marcação nas descrições: [c]Fichas[/c] [m]Mult[/m] [x]×Mult[/x] [g]$[/g] [k]destaque[/k] [d]detalhe[/d] */

const K = {
  AREA: 1280 * 720,       // área do mundo (unidades²) — constante em qualquer tela
  BURST_R: 112,           // raio base de uma explosão
  SPARK_R: 88,            // raio base da faísca do jogador
  SIZE: 15,               // raio visual de uma concha
  GROW: 0.26, HOLD: 0.14, FADE: 0.5,
  START_MONEY: 4,
  FUSES: 3,
  CAPACITY: 24,           // conchas no céu ao mesmo tempo (céu mais cheio = cadeias maiores)
  RELIC_SLOTS: 5,
  REWARD: [3, 4, 5],
  SHOW_MUL: [1, 1.5, 2.3],
  TARGETS: [1100, 4600, 14000, 27000, 48000],
  ENDLESS_GROWTH: 2.3,
  REROLL: 2,
  REMOVE: 3,
  MIN_DECK: 10,
  START_DECK: { peonia: 20, rubi: 4, safira: 4, ouro: 2, estalo: 2 }, // estoque da Capi (ver CHARACTERS)
  SHOP_RARITY: { c: 50, u: 35, r: 15 },
  RELIC_RARITY: { c: 60, u: 30, r: 10 },
  BOX: { c: { qty: 3, price: 4 }, u: { qty: 2, price: 5 }, r: { qty: 1, price: 6 } },
  FORMULA_PRICE: 3,
  MILESTONES: [5, 10, 15, 20, 30, 45, 60, 80, 100, 150],
};

const RARITY = {
  c: { name: { pt: 'Comum', en: 'Common' } },
  u: { name: { pt: 'Incomum', en: 'Uncommon' } },
  r: { name: { pt: 'Raro', en: 'Rare' } },
};

/* ---------------------------------------------------------------- CONCHAS */
const SHELLS = {
  peonia: {
    rar: 'c', color: '#ffe19a', pal: ['#fff6d8', '#ffd66e', '#ffe7a8', '#ffffff', '#ffbf47'],
    base: { chips: 10, mult: 1 }, lvl: { chips: 6, mult: 1 },
    name: { pt: 'Peônia', en: 'Peony' },
    desc: { pt: 'O estouro clássico: redondo e confiável.', en: 'The classic burst: round and reliable.' },
  },
  rubi: {
    rar: 'c', color: '#ff4766', pal: ['#ff4766', '#ff7a8c', '#ffd0d6', '#ff2244'],
    base: { chips: 4, mult: 4 }, lvl: { chips: 2, mult: 2 },
    name: { pt: 'Rubi', en: 'Ruby' },
    desc: { pt: 'Queima vermelha que esquenta o Mult.', en: 'A red burn that heats up the Mult.' },
  },
  safira: {
    rar: 'c', color: '#39c2ff', pal: ['#39c2ff', '#8fe0ff', '#d9f6ff', '#1f8fff'],
    base: { chips: 35, mult: 1 }, lvl: { chips: 20 },
    name: { pt: 'Safira', en: 'Sapphire' },
    desc: { pt: 'Crisântemo azul, carregado de Fichas.', en: 'A blue chrysanthemum loaded with Chips.' },
  },
  ouro: {
    rar: 'c', color: '#ffc53a', pal: ['#ffc53a', '#ffe28a', '#fff4c9', '#ffab1f'],
    base: { chips: 10, mult: 1, money: 1 }, lvl: { chips: 10 },
    name: { pt: 'Chuva de Ouro', en: 'Gold Rain' },
    desc: { pt: 'Faz chover moedas quando explode.', en: 'Makes it rain coins when it explodes.' },
  },
  violeta: {
    rar: 'u', color: '#b86bff', pal: ['#b86bff', '#d9a8ff', '#f1dcff', '#8f3dff'],
    base: { xmult: 1.5 }, lvl: { xmult: 0.25 },
    name: { pt: 'Violeta', en: 'Violet' },
    desc: { pt: 'Anel que multiplica o Mult. Vale mais no fim da cadeia!', en: 'A ring that multiplies Mult. Worth more at the end of a chain!' },
  },
  bombao: {
    rar: 'u', color: '#ff8a3d', pal: ['#ff8a3d', '#ffc06b', '#fff0c2', '#ff5a1f', '#ffffff'], size: 19,
    base: { chips: 20, mult: 1, radius: 1.75 }, lvl: { chips: 10, radius: 0.1 },
    name: { pt: 'Bombão', en: 'Big Bomb' },
    desc: { pt: 'Explosão gigante que alcança longe.', en: 'A giant blast with a huge reach.' },
  },
  cruzeta: {
    rar: 'u', color: '#56f29a', pal: ['#56f29a', '#b6ffd3', '#2fd67a', '#ffffff'],
    base: { chips: 10, mult: 1, frags: 4 }, lvl: { chips: 5, frags: 1 },
    name: { pt: 'Cruzeta', en: 'Crossette' },
    desc: { pt: 'Solta [k]{frags} fragmentos[/k] que estouram mais longe.', en: 'Throws [k]{frags} fragments[/k] that pop further away.' },
  },
  estalo: {
    rar: 'u', color: '#e9ecff', pal: ['#ffffff', '#e9ecff', '#c9d2ff', '#fff6cf'],
    base: { chips: 8, mult: 1, repeats: 1 }, lvl: { chips: 5, mult: 1 },
    name: { pt: 'Estalinho', en: 'Crackle' },
    desc: { pt: 'Estoura de novo [k]{repeats}×[/k] e pontua a cada estalo.', en: 'Pops again [k]{repeats}×[/k], scoring every time.' },
  },
  salgueiro: {
    rar: 'u', color: '#d2f56a', pal: ['#d2f56a', '#f3ffb0', '#ffd66e', '#a8d43a'],
    base: { chips: 10, mult: 2, linger: 2.2 }, lvl: { mult: 1, linger: 0.4 },
    name: { pt: 'Salgueiro', en: 'Willow' },
    desc: { pt: 'O brilho fica [k]{linger}s[/k] no céu, pegando quem passar.', en: 'Its glow hangs [k]{linger}s[/k] in the sky, catching whatever drifts in.' },
  },
  cometa: {
    rar: 'r', color: '#7af4ff', pal: ['#7af4ff', '#c9fbff', '#ffffff', '#3fd8ff'],
    base: { chips: 15, mult: 1, comet: 380 }, lvl: { chips: 10, comet: 60 },
    name: { pt: 'Cometa', en: 'Comet' },
    desc: { pt: 'Dispara em linha reta (na direção em que foi aceso) e acende tudo no caminho.', en: 'Shoots straight ahead (away from whatever lit it), igniting everything on its path.' },
  },
  ima: {
    rar: 'r', color: '#7483ff', pal: ['#7483ff', '#aab3ff', '#e0e4ff', '#4d5cff'],
    base: { chips: 5, mult: 1, pull: 270 }, lvl: { chips: 5, pull: 40 },
    name: { pt: 'Ímã', en: 'Magnet' },
    desc: { pt: 'Puxa as conchas vizinhas antes de explodir.', en: 'Pulls nearby shells in before it explodes.' },
  },
  eco: {
    rar: 'r', color: '#d4deea', pal: ['#ffffff', '#d4deea', '#aebccd'],
    base: {}, lvl: { chips: 5, mult: 1 },
    name: { pt: 'Eco', en: 'Echo' },
    desc: { pt: 'Repete a pontuação da explosão anterior — até um ×Mult!', en: 'Repeats the previous explosion\'s scoring — even a ×Mult!' },
  },
  estrela: {
    rar: 'r', color: '#fff7d6', pal: ['#ffffff', '#fff2a8', '#ffd86b', '#ffe9f2'],
    base: { chips: 50, xmult: 2, speed: 125 }, lvl: { xmult: 0.5 },
    name: { pt: 'Estrela Cadente', en: 'Shooting Star' },
    desc: { pt: 'Cruza o céu depressa. Difícil de pegar — e vale muito.', en: 'Streaks across the sky. Hard to catch — and worth a lot.' },
  },
};
const SHELL_IDS = Object.keys(SHELLS);

function shellStats(type, level) {
  const T = SHELLS[type];
  const n = Math.max(0, (level || 1) - 1);
  const s = { chips: 0, mult: 0, xmult: 0, money: 0, radius: 1, frags: 0, repeats: 0, linger: 0, comet: 0, pull: 0, speed: 0, cometWidth: 1 };
  for (const k in T.base) s[k] = T.base[k];
  for (const k in T.lvl) s[k] = (s[k] || 0) + T.lvl[k] * n;
  return s;
}

function baseMods() {
  return {
    sparkMul: 1, burstMul: 1, fusesAdd: 0, capAdd: 0, interestCap: 5, freeRerolls: 0,
    cometMul: 1, cometWidth: 1, pullMul: 1, fragsAdd: 0, crackleAdd: 0, willowMul: 1, bombMul: 1,
    violetAdd: 0, starSlow: 1, starAdd: 0, echoTimes: 0, cluster: 0,
    driftMul: 1, timerMul: 1, goldAdd: 0, relicDiscount: 0, showBonus: 0,
  };
}

/* ---------------------------------------------------------------- AMULETOS
   Ganchos: onChainStart(ctx,R,ch) onExplode(ctx,R,s,ch) onChainEnd(ctx,R,ch)
            onChainWouldEnd(ctx,R,ch)->bool onRoundEnd(ctx,R) mods(m,R)
   grow: {explode(r,s,G), chainEnd(r,ch,G), showWon(r,G)} — crescimento; a Arara não copia. */
const RELICS = [
  // ---- comuns
  { id: 'chapeu', e: '👒', rar: 'c', price: 4, name: { pt: 'Chapéu de Palha', en: 'Straw Hat' },
    desc: { pt: 'Cada [k]Peônia[/k] dá [m]+2 Mult[/m]', en: 'Each [k]Peony[/k] gives [m]+2 Mult[/m]' },
    onExplode(ctx, R, s) { if (s.type === 'peonia') ctx.mult(2, R); } },
  { id: 'brigadeiro', e: '🍫', rar: 'c', price: 4, name: { pt: 'Brigadeiro', en: 'Brigadeiro' },
    desc: { pt: '[c]+40 Fichas[/c] no início de cada cadeia', en: '[c]+40 Chips[/c] at the start of every chain' },
    onChainStart(ctx, R) { ctx.chips(40, R); } },
  { id: 'isqueiro', e: '🔥', rar: 'c', price: 4, name: { pt: 'Isqueiro', en: 'Lighter' },
    desc: { pt: 'Sua faísca tem [k]+50% de raio[/k]', en: 'Your spark has [k]+50% radius[/k]' },
    mods(m) { m.sparkMul *= 1.5; } },
  { id: 'pamonha', e: '🌽', rar: 'c', price: 4, name: { pt: 'Pamonha', en: 'Pamonha' },
    desc: { pt: 'Ganhe [g]$3[/g] a cada show vencido', en: 'Earn [g]$3[/g] for every show you win' },
    onRoundEnd(ctx, R) { ctx.reward(3, R); } },
  { id: 'guarana', e: '🥤', rar: 'c', price: 4, name: { pt: 'Guaraná', en: 'Guaraná' },
    desc: { pt: '[m]+10 Mult[/m] na primeira cadeia de cada show', en: '[m]+10 Mult[/m] on the first chain of each show' },
    onChainStart(ctx, R) { if (ctx.chainIndex === 0) ctx.mult(10, R); } },
  { id: 'pipoca', e: '🍿', rar: 'c', price: 4, name: { pt: 'Pipoca', en: 'Popcorn' },
    desc: { pt: '[k]Estalinhos[/k] estouram [k]1 vez a mais[/k]', en: '[k]Crackles[/k] pop [k]one extra time[/k]' },
    mods(m) { m.crackleAdd += 1; } },
  { id: 'melancia', e: '🍉', rar: 'c', price: 4, name: { pt: 'Melancia', en: 'Watermelon' },
    desc: { pt: 'Cada [k]Rubi[/k] dá [m]+3 Mult[/m]', en: 'Each [k]Ruby[/k] gives [m]+3 Mult[/m]' },
    onExplode(ctx, R, s) { if (s.type === 'rubi') ctx.mult(3, R); } },
  { id: 'coco', e: '🥥', rar: 'c', price: 4, name: { pt: 'Água de Coco', en: 'Coconut Water' },
    desc: { pt: 'Cada [k]Safira[/k] dá [c]+30 Fichas[/c]', en: 'Each [k]Sapphire[/k] gives [c]+30 Chips[/c]' },
    onExplode(ctx, R, s) { if (s.type === 'safira') ctx.chips(30, R); } },
  { id: 'olhogrego', e: '🧿', rar: 'c', price: 5, name: { pt: 'Olho Grego', en: 'Evil Eye' },
    desc: { pt: 'Cada [k]Chuva de Ouro[/k] dá [g]+$1[/g] extra', en: 'Each [k]Gold Rain[/k] gives [g]+$1[/g] extra' },
    onExplode(ctx, R, s) { if (s.type === 'ouro' && !ctx.noGold) ctx.money(1, R); } },
  { id: 'pandeiro', e: '🥁', rar: 'c', price: 5, name: { pt: 'Pandeiro', en: 'Pandeiro' },
    desc: { pt: 'A cada [k]4ª explosão[/k] da cadeia: [m]+4 Mult[/m]', en: 'Every [k]4th explosion[/k] of a chain: [m]+4 Mult[/m]' },
    onExplode(ctx, R, s, ch) { if (ch.count % 4 === 0) ctx.mult(4, R); } },
  { id: 'sanfona', e: '🪗', rar: 'c', price: 5, name: { pt: 'Sanfona', en: 'Accordion' },
    desc: { pt: 'A cada [k]5ª explosão[/k] da cadeia: [c]+50 Fichas[/c]', en: 'Every [k]5th explosion[/k] of a chain: [c]+50 Chips[/c]' },
    onExplode(ctx, R, s, ch) { if (ch.count % 5 === 0) ctx.chips(50, R); } },
  { id: 'serpentina', e: '🎏', rar: 'c', price: 5, name: { pt: 'Serpentina', en: 'Streamer' },
    desc: { pt: '[k]Cruzetas[/k] soltam [k]4 fragmentos a mais[/k]', en: '[k]Crossettes[/k] throw [k]4 extra fragments[/k]' },
    mods(m) { m.fragsAdd += 4; } },

  // ---- incomuns
  { id: 'boitata', e: '🐍', rar: 'u', price: 6, name: { pt: 'Boitatá', en: 'Boitatá' },
    desc: { pt: 'A cobra de fogo: [k]Cometas[/k] vão [k]2× mais longe[/k] e queimam uma faixa mais larga', en: 'The fire serpent: [k]Comets[/k] fly [k]2× farther[/k] and burn a wider path' },
    mods(m) { m.cometMul *= 2; m.cometWidth *= 1.6; } },
  { id: 'iara', e: '🧜‍♀️', rar: 'u', price: 6, name: { pt: 'Iara', en: 'Iara' },
    desc: { pt: 'Seu canto encanta: as conchas [k]se agrupam[/k] devagar', en: 'Her song enchants: shells slowly [k]drift into clusters[/k]' },
    mods(m) { m.cluster += 1; } },
  { id: 'mascara', e: '🎭', rar: 'u', price: 6, name: { pt: 'Máscara', en: 'Mask' },
    desc: { pt: '[k]Ecos[/k] repetem a explosão anterior [k]2 vezes[/k]', en: '[k]Echoes[/k] repeat the previous explosion [k]twice[/k]' },
    mods(m) { m.echoTimes += 1; } },
  { id: 'cofrinho', e: '🐷', rar: 'u', price: 6, name: { pt: 'Cofrinho', en: 'Piggy Bank' },
    desc: { pt: 'Limite de juros [g]+$5[/g] (até $10 por show)', en: 'Interest cap [g]+$5[/g] (up to $10 per show)' },
    mods(m) { m.interestCap += 5; } },
  { id: 'sombrinha', e: '☂️', rar: 'u', price: 6, name: { pt: 'Sombrinha de Frevo', en: 'Frevo Umbrella' },
    desc: { pt: 'No fim da cadeia: [m]+3 Mult[/m] por [k]tipo diferente[/k] de concha que explodiu', en: 'At chain end: [m]+3 Mult[/m] per [k]different shell type[/k] that exploded' },
    onChainEnd(ctx, R, ch) { const n = ch.types.size; if (n) ctx.mult(3 * n, R); } },
  { id: 'mandacaru', e: '🌵', rar: 'u', price: 6, name: { pt: 'Mandacaru', en: 'Mandacaru' },
    desc: { pt: 'O [k]último pavio[/k] de cada show dá [x]×2 Mult[/x]', en: 'The [k]last fuse[/k] of each show gives [x]×2 Mult[/x]' },
    onChainEnd(ctx, R) { if (ctx.fusesLeft === 0) ctx.xmult(2, R); } },
  { id: 'fitinha', e: '🎀', rar: 'u', price: 6, name: { pt: 'Fitinha do Bonfim', en: 'Bonfim Ribbon' },
    desc: { pt: 'A [k]primeira concha[/k] de cada cadeia pontua [k]3 vezes[/k]', en: 'The [k]first shell[/k] of each chain scores [k]3 times[/k]' },
    onExplode(ctx, R, s, ch) { if (ch.count === 1) ctx.repeatBase(2, R); } },
  { id: 'caramelo', e: '🐕', rar: 'u', price: 6, name: { pt: 'Vira-lata Caramelo', en: 'Caramel Mutt' },
    desc: { pt: 'Ganha [m]+2 Mult[/m] por show vencido [d](agora: +{v})[/d]', en: 'Gains [m]+2 Mult[/m] per show won [d](now: +{v})[/d]' },
    vars: R => ({ v: R.data.v || 0 }),
    onChainStart(ctx, R) { if (R.data.v) ctx.mult(R.data.v, R); },
    grow: { showWon(r) { r.data.v = (r.data.v || 0) + 2; } } },
  { id: 'cuca', e: '🐊', rar: 'u', price: 6, name: { pt: 'Cuca', en: 'Cuca' },
    desc: { pt: 'Após cada show, [k]devora uma Peônia[/k] do estoque e ganha [m]+3 Mult[/m] [d](agora: +{v})[/d]', en: 'After each show, [k]devours a Peony[/k] from your stock and gains [m]+3 Mult[/m] [d](now: +{v})[/d]' },
    vars: R => ({ v: R.data.v || 0 }),
    onChainStart(ctx, R) { if (R.data.v) ctx.mult(R.data.v, R); },
    grow: { showWon(r, G) { if (G.eatShell('peonia')) r.data.v = (r.data.v || 0) + 3; } } },
  { id: 'pastel', e: '🥟', rar: 'u', price: 6, name: { pt: 'Pastel de Feira', en: 'Street-Fair Pastel' },
    desc: { pt: 'Ganha [c]+4 Fichas[/c] para sempre a cada [k]Safira[/k] que explode [d](agora: +{v})[/d]', en: 'Permanently gains [c]+4 Chips[/c] whenever a [k]Sapphire[/k] explodes [d](now: +{v})[/d]' },
    vars: R => ({ v: R.data.v || 0 }),
    onChainStart(ctx, R) { if (R.data.v) ctx.chips(R.data.v, R); },
    grow: { explode(r, s) { if (s.type === 'safira') r.data.v = (r.data.v || 0) + 4; } } },
  { id: 'bandeirinhas', e: '🎪', rar: 'u', price: 6, name: { pt: 'Bandeirinhas', en: 'Bunting' },
    desc: { pt: '[k]+5 conchas[/k] no céu ao mesmo tempo', en: '[k]+5 shells[/k] in the sky at once' },
    mods(m) { m.capAdd += 5; } },
  { id: 'chinelo', e: '🩴', rar: 'u', price: 5, name: { pt: 'Chinelo', en: 'Flip-Flop' },
    desc: { pt: 'A primeira [k]troca de ofertas[/k] de cada barraca é grátis', en: 'The first [k]reroll[/k] at each stall is free' },
    mods(m) { m.freeRerolls += 1; } },
  { id: 'pimenta', e: '🌶️', rar: 'u', price: 6, name: { pt: 'Pimenta', en: 'Pepper' },
    desc: { pt: 'Cadeias com [k]10+ explosões[/k] ganham [x]×1,5 Mult[/x]', en: 'Chains with [k]10+ explosions[/k] get [x]×1.5 Mult[/x]' },
    onChainEnd(ctx, R, ch) { if (ch.count >= 10) ctx.xmult(1.5, R); } },
  { id: 'geladeira', e: '🧲', rar: 'u', price: 5, name: { pt: 'Ímã de Geladeira', en: 'Fridge Magnet' },
    desc: { pt: '[k]Ímãs[/k] puxam de [k]50% mais longe[/k] e dão [m]+3 Mult[/m]', en: '[k]Magnets[/k] pull from [k]50% farther[/k] and give [m]+3 Mult[/m]' },
    mods(m) { m.pullMul *= 1.5; },
    onExplode(ctx, R, s) { if (s.type === 'ima') ctx.mult(3, R); } },
  { id: 'acai', e: '🫐', rar: 'u', price: 7, name: { pt: 'Açaí', en: 'Açaí' },
    desc: { pt: '[k]Violetas[/k] multiplicam [x]×0,5[/x] a mais', en: '[k]Violets[/k] multiply by [x]×0.5[/x] more' },
    mods(m) { m.violetAdd += 0.5; } },
  { id: 'traque', e: '🧨', rar: 'u', price: 5, name: { pt: 'Traque', en: 'Banger' },
    desc: { pt: '[k]Bombões[/k] têm [k]+30% de raio[/k] e dão [c]+40 Fichas[/c]', en: '[k]Big Bombs[/k] get [k]+30% radius[/k] and give [c]+40 Chips[/c]' },
    mods(m) { m.bombMul *= 1.3; },
    onExplode(ctx, R, s) { if (s.type === 'bombao') ctx.chips(40, R); } },
  { id: 'jabuticaba', e: '🌳', rar: 'u', price: 5, name: { pt: 'Jabuticabeira', en: 'Jabuticaba Tree' },
    desc: { pt: '[k]Salgueiros[/k] duram [k]2× mais[/k] e dão [m]+2 Mult[/m]', en: '[k]Willows[/k] last [k]2× longer[/k] and give [m]+2 Mult[/m]' },
    mods(m) { m.willowMul *= 2; },
    onExplode(ctx, R, s) { if (s.type === 'salgueiro') ctx.mult(2, R); } },
  { id: 'capivara', e: '🦫', svg: 'capy', rar: 'u', price: 6, name: { pt: 'Capivara', en: 'Capybara' },
    desc: { pt: 'Amiga de todo mundo: [m]+4 Mult[/m] por amuleto que você tem [d](agora: +{v})[/d]', en: 'Friends with everyone: [m]+4 Mult[/m] per charm you own [d](now: +{v})[/d]' },
    vars: (R, G) => ({ v: 4 * (G && G.run ? G.run.relics.length : 1) }),
    onChainStart(ctx, R) { ctx.mult(4 * ctx.relicCount, R); } },
  { id: 'estrelaguia', e: '🌠', rar: 'u', price: 6, name: { pt: 'Estrela Guia', en: 'Guiding Star' },
    desc: { pt: '[k]Estrelas Cadentes[/k] voam [k]na metade da velocidade[/k] e multiplicam [x]×1[/x] a mais', en: '[k]Shooting Stars[/k] fly at [k]half speed[/k] and multiply by [x]×1[/x] more' },
    mods(m) { m.starSlow *= 0.5; m.starAdd += 1; } },

  // ---- raros
  { id: 'saci', e: '🌪️', rar: 'r', price: 8, name: { pt: 'Saci', en: 'Saci' },
    desc: { pt: 'Quando a cadeia vai morrer, o redemoinho [k]acende uma concha qualquer[/k] (1× por cadeia)', en: 'When a chain is about to die, his whirlwind [k]lights a random shell[/k] (once per chain)' },
    onChainWouldEnd(ctx, R, ch) {
      if (ch.flags[R.inst.uid]) return false;
      ch.flags[R.inst.uid] = true;
      return ctx.igniteRandom(R);
    } },
  { id: 'mula', e: '🐴', rar: 'r', price: 8, name: { pt: 'Mula sem Cabeça', en: 'Headless Mule' },
    desc: { pt: 'Todas as explosões têm [k]+25% de raio[/k]', en: 'All explosions get [k]+25% radius[/k]' },
    mods(m) { m.burstMul *= 1.25; } },
  { id: 'abada', e: '👕', rar: 'r', price: 8, name: { pt: 'Abadá', en: 'Abadá' },
    desc: { pt: '[k]+1 pavio[/k] em cada show', en: '[k]+1 fuse[/k] every show' },
    mods(m) { m.fusesAdd += 1; } },
  { id: 'zabumba', e: '🪘', rar: 'r', price: 8, name: { pt: 'Zabumba', en: 'Zabumba' },
    desc: { pt: 'A cada [k]10ª explosão[/k] da cadeia: [x]×2 Mult[/x]', en: 'Every [k]10th explosion[/k] of a chain: [x]×2 Mult[/x]' },
    onExplode(ctx, R, s, ch) { if (ch.count % 10 === 0) ctx.xmult(2, R); } },
  { id: 'berimbau', e: '🏹', rar: 'r', price: 8, name: { pt: 'Berimbau', en: 'Berimbau' },
    desc: { pt: 'Cadeias com [k]20+ explosões[/k] ganham [x]×3 Mult[/x]', en: 'Chains with [k]20+ explosions[/k] get [x]×3 Mult[/x]' },
    onChainEnd(ctx, R, ch) { if (ch.count >= 20) ctx.xmult(3, R); } },
  { id: 'onca', e: '🐆', rar: 'r', price: 9, name: { pt: 'Onça-pintada', en: 'Jaguar' },
    desc: { pt: 'Ganha [x]×0,25 Mult[/x] toda vez que uma cadeia chega a [k]15 explosões[/k] [d](agora: ×{v})[/d]', en: 'Gains [x]×0.25 Mult[/x] every time a chain reaches [k]15 explosions[/k] [d](now: ×{v})[/d]' },
    vars: R => ({ v: (1 + (R.data.v || 0)).toFixed(2).replace(/\.?0+$/, '') }),
    onChainEnd(ctx, R) { const x = 1 + (R.data.v || 0); if (x > 1) ctx.xmult(x, R); },
    grow: { chainEnd(r, ch) { if (ch.count >= 15) r.data.v = (r.data.v || 0) + 0.25; } } },
  { id: 'arara', e: '🦜', rar: 'r', price: 9, copy: true, name: { pt: 'Arara', en: 'Macaw' },
    desc: { pt: 'Imita o amuleto [k]à sua direita[/k] [d](agora: {v})[/d]', en: 'Mimics the charm [k]to its right[/k] [d](now: {v})[/d]' },
    vars: (R, G) => ({ v: G && G.araraTarget ? G.araraTarget(R.inst) : '—' }) },
];
const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

/* ---------------------------------------------------------------- REGRAS DE CHEFE */
const RULES = {
  wetFuse: { sparkMul: 0.5,
    name: { pt: 'Pavio Molhado', en: 'Wet Fuse' },
    desc: { pt: 'Sua faísca tem metade do raio.', en: 'Your spark has half the radius.' } },
  wind: { wind: 78,
    name: { pt: 'Ventania', en: 'Gale' },
    desc: { pt: 'Um vento forte arrasta as conchas pelo céu.', en: 'A strong wind sweeps the shells across the sky.' } },
  minChain: { minChain: 6,
    name: { pt: 'Toada Longa', en: 'Long Toada' },
    desc: { pt: 'Cadeias com menos de 6 explosões não pontuam.', en: 'Chains under 6 explosions score nothing.' } },
  fog: { fog: true,
    name: { pt: 'Neblina', en: 'Fog' },
    desc: { pt: 'As conchas só aparecem perto da luz (e do seu cursor).', en: 'Shells only show up near light (and your cursor).' } },
  midnight: { fuses: 1, capMul: 1.5, targetMul: 2.8,
    name: { pt: 'Meia-Noite', en: 'Midnight' },
    desc: { pt: 'Só 1 pavio — mas o céu recebe 50% mais conchas.', en: 'Only 1 fuse — but the sky holds 50% more shells.' } },
  drizzle: { burstMul: 0.8,
    name: { pt: 'Garoa', en: 'Drizzle' },
    desc: { pt: 'Todas as explosões ficam 20% menores.', en: 'All explosions are 20% smaller.' } },
  taxman: { noGold: true,
    name: { pt: 'Fiscal da Prefeitura', en: 'City Inspector' },
    desc: { pt: 'Chuvas de Ouro não dão dinheiro.', en: 'Gold Rains give no money.' } },
  jinx: { noXmult: true,
    name: { pt: 'Pé-Frio', en: 'Jinx' },
    desc: { pt: 'Violetas e Estrelas não multiplicam.', en: 'Violets and Stars don\'t multiply.' } },
  shortFuse: { fusesAdd: -1,
    name: { pt: 'Pavio Curto', en: 'Short Fuse' },
    desc: { pt: 'Um pavio a menos neste show.', en: 'One fewer fuse this show.' } },
};
const ENDLESS_RULES = ['wetFuse', 'wind', 'minChain', 'fog', 'drizzle', 'taxman', 'jinx', 'shortFuse', 'midnight'];
// regras-surpresa que os níveis altos colocam também nos shows comuns
const TWIST_RULES = ['drizzle', 'taxman', 'jinx', 'wind'];

/* ---------------------------------------------------------------- DIFICULDADE (1 a 10)
   t: multiplicador das metas · fuses: pavios a mais/menos em todo show · bossFuses: idem, só nos chefes
   burst: tamanho das explosões · money: dinheiro inicial · interest: ajuste no limite de juros
   price: preço extra dos amuletos · twist: regras-surpresa nos shows comuns (1 = no Show 2, 2 = nos Shows 1 e 2)
   timer: segundos do pavio aceso (0 = sem pressa); se acabar, a faísca sai sozinha onde você estiver mirando
   No começo ainda não existe build, então apertar demais ali só mata a partida cedo: cada festival
   tem um teto para o multiplicador (CAPS). Do 4º festival em diante vale o multiplicador cheio.
   Calibrado com tools/sim.cjs --sweep (ver README). */
const DIFFICULTY = {
  DEFAULT: 5,
  MAX: 10,
  CAPS: [1.5, 2, 2.5],
  BASE: { t: 1, fuses: 0, bossFuses: 0, burst: 1, money: 4, interest: 0, price: 0, twist: 0, timer: 0 },
  // twist e bossFuses só valem a partir do 2º festival (PENALTY_FROM)
  PENALTY_FROM: 1,
  LEVELS: [
    null,
    { t: 0.6, fuses: 1, money: 6 },
    { t: 0.8, money: 5 },
    { t: 1 },
    { t: 1.25, timer: 25 },
    { t: 1.5, timer: 20 },
    { t: 1.75, timer: 17 },
    { t: 2, price: 1, timer: 15 },
    { t: 2.3, price: 1, interest: -1, burst: 0.96, timer: 13 },
    { t: 2.6, price: 1, interest: -1, money: 3, burst: 0.94, twist: 1, timer: 11 },
    { t: 3, price: 2, interest: -2, money: 3, burst: 0.92, twist: 1, bossFuses: -1, timer: 9 },
  ],
  clamp(lv) { return Math.min(this.MAX, Math.max(1, Math.round(+lv || this.DEFAULT))); },
  get(lv) { return Object.assign({}, this.BASE, this.LEVELS[this.clamp(lv)]); },
  // multiplicador efetivo das metas num festival (índice 0..; o Infinito usa o valor cheio)
  targetMul(lv, fest) { const t = this.get(lv).t; return fest < this.CAPS.length ? Math.min(t, this.CAPS[fest]) : t; },
  band(lv) { const l = this.clamp(lv); return l <= 3 ? 'easy' : l <= 6 ? 'medium' : l <= 9 ? 'hard' : 'legend'; },
};

/* ---------------------------------------------------------------- FESTIVAIS */
const FESTIVALS = [
  { id: 'junina', scene: 'junina', place: 'Caruaru · PE',
    name: { pt: 'Festa Junina', en: 'June Festival' },
    blurb: { pt: 'Fogueira, quadrilha e bandeirinha pra todo lado.', en: 'Bonfires, square dances and bunting everywhere.' },
    shows: [{ pt: 'Arraiá do Bairro', en: 'Block Party' }, { pt: 'Quadrilha', en: 'Square Dance' }],
    boss: { pt: 'Chuva no Arraiá', en: 'Rain on the Party' }, rule: 'wetFuse' },
  { id: 'olinda', scene: 'olinda', place: 'Olinda · PE',
    name: { pt: 'Carnaval de Olinda', en: 'Olinda Carnival' },
    blurb: { pt: 'Ladeiras, frevo e bonecos gigantes.', en: 'Steep streets, frevo and giant puppets.' },
    shows: [{ pt: 'Ladeira da Misericórdia', en: 'Hillside Parade' }, { pt: 'Bonecos Gigantes', en: 'Giant Puppets' }],
    boss: { pt: 'Ventania do Frevo', en: 'Frevo Gale' }, rule: 'wind' },
  { id: 'parintins', scene: 'parintins', place: 'Parintins · AM',
    name: { pt: 'Festival de Parintins', en: 'Parintins Festival' },
    blurb: { pt: 'O rio, a floresta e o duelo dos bois-bumbás.', en: 'The river, the rainforest and the duel of the bumbá bulls.' },
    shows: [{ pt: 'Beira do Rio', en: 'Riverside' }, { pt: 'Bumbódromo', en: 'Bumbódromo Arena' }],
    boss: { pt: 'Duelo dos Bois', en: 'Duel of the Bulls' }, rule: 'minChain' },
  { id: 'gramado', scene: 'gramado', place: 'Gramado · RS',
    name: { pt: 'Natal Luz', en: 'Festival of Lights' },
    blurb: { pt: 'Araucárias, luzinhas e o frio da serra.', en: 'Araucaria pines, twinkling lights and mountain chill.' },
    shows: [{ pt: 'Rua Coberta', en: 'Covered Street' }, { pt: 'Lago Negro', en: 'Black Lake' }],
    boss: { pt: 'Cerração da Serra', en: 'Mountain Fog' }, rule: 'fog' },
  { id: 'copacabana', scene: 'copacabana', place: 'Rio de Janeiro · RJ',
    name: { pt: 'Réveillon de Copacabana', en: 'Copacabana New Year' },
    blurb: { pt: 'Pé na areia, roupa branca e o maior show do ano.', en: 'Toes in the sand, all in white, the biggest show of the year.' },
    shows: [{ pt: 'Pé na Areia', en: 'Toes in the Sand' }, { pt: 'Contagem Regressiva', en: 'Countdown' }],
    boss: { pt: 'Meia-Noite', en: 'Midnight' }, rule: 'midnight' },
];

/* ---------------------------------------------------------------- PIROTÉCNICOS (personagens jogáveis)
   Cada bicho brasileiro traz um estoque inicial e um jeito próprio de jogar. Só a Capi começa liberada.
   Aceitam os mesmos ganchos dos amuletos (mods, onChainEnd...), mas não ocupam espaço no varal. */
const CHARACTERS = [
  { id: 'capi', icon: 'capy',
    name: { pt: 'Capi', en: 'Capi' }, title: { pt: 'Capivara pirotécnica', en: 'Pyro capybara' },
    desc: { pt: 'O estoque clássico: equilibrado e sem truques.', en: 'The classic stock: balanced, no tricks.' },
    deck: { peonia: 20, rubi: 4, safira: 4, ouro: 2, estalo: 2 } },
  { id: 'preguica', e: '🦥',
    name: { pt: 'Bicho-preguiça', en: 'Sloth' }, title: { pt: 'Devagar e sempre', en: 'Slow and steady' },
    desc: { pt: 'As conchas flutuam na [k]metade da velocidade[/k] e o pavio queima [k]50% mais devagar[/k]. Troca os Estalinhos por 2 Salgueiros.', en: 'Shells drift at [k]half speed[/k] and the fuse burns [k]50% slower[/k]. Swaps the Crackles for 2 Willows.' },
    deck: { peonia: 20, rubi: 4, safira: 4, ouro: 2, salgueiro: 2 },
    mods(m) { m.driftMul *= 0.5; m.timerMul *= 1.5; } },
  { id: 'mico', e: '🐒',
    name: { pt: 'Mico-leão-dourado', en: 'Golden Tamarin' }, title: { pt: 'Pé-de-meia', en: 'Nest egg' },
    desc: { pt: 'Começa com [g]$2[/g] a mais, juros até [g]$2[/g] maiores e 6 Chuvas de Ouro (no lugar de Peônias e Estalinhos).', en: 'Starts with [g]$2[/g] extra, a [g]$2[/g] higher interest cap and 6 Gold Rains (instead of Peonies and Crackles).' },
    deck: { peonia: 18, rubi: 4, safira: 4, ouro: 6 }, money: 2,
    mods(m) { m.interestCap += 2; } },
  { id: 'boto', e: '🐬',
    name: { pt: 'Boto-cor-de-rosa', en: 'Pink River Dolphin' }, title: { pt: 'Encanto do rio', en: 'River charm' },
    desc: { pt: 'O encanto do rio faz as conchas [k]se juntarem devagar[/k]. Troca um Estalinho por 1 Ímã.', en: 'The river\'s charm makes shells [k]slowly drift together[/k]. Swaps a Crackle for 1 Magnet.' },
    deck: { peonia: 20, rubi: 4, safira: 4, ouro: 2, estalo: 1, ima: 1 },
    mods(m) { m.cluster += 0.5; } },
  { id: 'coruja', e: '🦉',
    name: { pt: 'Coruja-buraqueira', en: 'Burrowing Owl' }, title: { pt: 'Olhos da noite', en: 'Night eyes' },
    desc: { pt: 'Enxerga o [k]alcance de cada concha[/k] e não sofre com a Neblina. Troca um Estalinho por 1 Violeta.', en: 'Sees [k]every shell\'s reach[/k] and ignores Fog. Swaps a Crackle for 1 Violet.' },
    deck: { peonia: 20, rubi: 4, safira: 4, ouro: 2, estalo: 1, violeta: 1 },
    showReach: true, fogImmune: true },
  { id: 'lobo', e: '🐺',
    name: { pt: 'Lobo-guará', en: 'Maned Wolf' }, title: { pt: 'Solitário e certeiro', en: 'Lone hunter' },
    desc: { pt: 'Estoque enxuto com 2 Estrelas Cadentes. Cadeias com [k]20+ explosões[/k] ganham [x]×2 Mult[/x].', en: 'A lean stock with 2 Shooting Stars. Chains with [k]20+ explosions[/k] get [x]×2 Mult[/x].' },
    deck: { peonia: 16, rubi: 3, safira: 3, ouro: 1, violeta: 1, estrela: 2 },
    onChainEnd(ctx, R, ch) { if (ch.count >= 20) ctx.xmult(2, R); } },
];
const CHAR_BY_ID = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));

/* ---------------------------------------------------------------- CONQUISTAS E DESBLOQUEIOS
   reward: 'char:<id>' | 'relic:<id>' | 'shell:<id>' — o que a conquista libera.
   Tudo que aparece como recompensa começa trancado (fora do Desafio do Dia, onde tudo vale). */
const ACHIEVEMENTS = [
  { id: 'firstShow', e: '🎆', name: { pt: 'Primeira Faísca', en: 'First Spark' }, desc: { pt: 'Vença seu primeiro show.', en: 'Win your first show.' } },
  { id: 'fest1', e: '🔥', name: { pt: 'Arraiá Completo', en: 'Full Arraiá' }, desc: { pt: 'Vença a Festa Junina.', en: 'Beat the June Festival.' }, reward: 'char:preguica' },
  { id: 'fest2', e: '☂️', name: { pt: 'Frevo no Pé', en: 'Frevo Feet' }, desc: { pt: 'Vença o Carnaval de Olinda.', en: 'Beat the Olinda Carnival.' }, reward: 'relic:mula' },
  { id: 'fest3', e: '🐂', name: { pt: 'Boi de Ouro', en: 'Golden Bull' }, desc: { pt: 'Vença o Festival de Parintins.', en: 'Beat the Parintins Festival.' }, reward: 'char:boto' },
  { id: 'fest4', e: '🌲', name: { pt: 'Luz na Serra', en: 'Mountain Lights' }, desc: { pt: 'Vença o Natal Luz.', en: 'Beat the Festival of Lights.' }, reward: 'shell:estrela' },
  { id: 'win', e: '🎉', name: { pt: 'Feliz Ano Novo', en: 'Happy New Year' }, desc: { pt: 'Vença uma partida inteira.', en: 'Win a whole run.' }, reward: 'relic:berimbau' },
  { id: 'chain15', e: '✨', name: { pt: 'Espetacular', en: 'Spectacular' }, desc: { pt: 'Faça uma cadeia de 15 explosões.', en: 'Make a 15-explosion chain.' }, reward: 'shell:eco' },
  { id: 'chain25', e: '🎇', name: { pt: 'Foguetório!', en: 'Foguetório!' }, desc: { pt: 'Faça uma cadeia de 25 explosões.', en: 'Make a 25-explosion chain.' }, reward: 'char:coruja' },
  { id: 'chain40', e: '🌋', name: { pt: 'Apoteose', en: 'Apotheosis' }, desc: { pt: 'Faça uma cadeia de 40 explosões.', en: 'Make a 40-explosion chain.' }, reward: 'relic:zabumba' },
  { id: 'oneShot', e: '🎯', name: { pt: 'Tiro Certeiro', en: 'Dead Shot' }, desc: { pt: 'Vença um show com a primeira faísca.', en: 'Win a show with your first spark.' }, reward: 'relic:onca' },
  { id: 'clutch', e: '😅', name: { pt: 'No Último Pavio', en: 'Down to the Wire' }, desc: { pt: 'Vença um show usando o último pavio.', en: 'Win a show on your last fuse.' }, reward: 'relic:saci' },
  { id: 'rich', e: '💰', name: { pt: 'Pé-de-Meia', en: 'Nest Egg' }, desc: { pt: 'Junte $25 de uma vez.', en: 'Hold $25 at once.' }, reward: 'char:mico' },
  { id: 'collector', e: '🎏', name: { pt: 'Colecionador', en: 'Collector' }, desc: { pt: 'Tenha 5 amuletos ao mesmo tempo.', en: 'Own 5 charms at once.' }, reward: 'relic:arara' },
  { id: 'kaboom', e: '💥', name: { pt: 'Estrondo', en: 'Kaboom' }, desc: { pt: 'Faça 50.000 pontos numa cadeia só.', en: 'Score 50,000 in a single chain.' } },
  { id: 'lvl5', e: '🏅', name: { pt: 'Pirotécnico de Respeito', en: 'Respected Pyro' }, desc: { pt: 'Vença uma partida no nível 5 ou acima.', en: 'Win a run on level 5 or higher.' }, reward: 'char:lobo' },
  { id: 'lvl10', e: '👑', name: { pt: 'Lenda do Foguetório', en: 'Foguetório Legend' }, desc: { pt: 'Vença uma partida no nível 10.', en: 'Win a run on level 10.' } },
  { id: 'daily3', e: '📅', name: { pt: 'Todo Dia É Festa', en: 'Party Every Day' }, desc: { pt: 'Termine o Desafio do Dia em 3 dias diferentes.', en: 'Finish the Daily Challenge on 3 different days.' } },
];
const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));
const LOCKED_BY_DEFAULT = new Set(ACHIEVEMENTS.filter(a => a.reward).map(a => a.reward));
const REWARD_OF = Object.fromEntries(ACHIEVEMENTS.filter(a => a.reward).map(a => [a.reward, a.id]));

/* ---------------------------------------------------------------- DESAFIO DO DIA
   Todo mundo recebe a mesma semente no mesmo dia: mesmo pirotécnico, nível e duas regras do dia.
   Campos: mods(m) · deck (conchas a mais) · windAll (vento em todo show) · forceTimer (pavio mesmo em nível baixo)
   targetMul (metas) · gift (raridade de um amuleto de presente) */
const DAILY_MODS = [
  { id: 'crowded', e: '🎆', name: { pt: 'Céu Lotado', en: 'Packed Sky' }, desc: { pt: '+6 conchas no céu.', en: '+6 shells in the sky.' }, mods(m) { m.capAdd += 6; } },
  { id: 'violets', e: '💜', name: { pt: 'Noite Violeta', en: 'Violet Night' }, desc: { pt: 'Começa com 3 Violetas a mais.', en: 'Start with 3 extra Violets.' }, deck: { violeta: 3 } },
  { id: 'goldRush', e: '💰', name: { pt: 'Garimpo', en: 'Gold Rush' }, desc: { pt: 'Chuvas de Ouro dão $1 a mais e você ganha 3 delas.', en: 'Gold Rains pay $1 more and you get 3 extra.' }, deck: { ouro: 3 }, mods(m) { m.goldAdd += 1; } },
  { id: 'gale', e: '🌬️', name: { pt: 'Ventania o Dia Todo', en: 'All-Day Gale' }, desc: { pt: 'Em todo show o vento arrasta as conchas.', en: 'Wind sweeps the shells in every show.' }, windAll: 60 },
  { id: 'shortFuse', e: '⏱️', name: { pt: 'Pavio Curto', en: 'Short Fuse' }, desc: { pt: 'O pavio queima 40% mais rápido.', en: 'The fuse burns 40% faster.' }, mods(m) { m.timerMul *= 0.6; }, forceTimer: 20 },
  { id: 'gift', e: '🎁', name: { pt: 'Presente da Capi', en: 'Capi\'s Gift' }, desc: { pt: 'Começa com um amuleto incomum sorteado.', en: 'Start with a random uncommon charm.' }, gift: 'u' },
  { id: 'meteors', e: '🌠', name: { pt: 'Chuva de Meteoros', en: 'Meteor Shower' }, desc: { pt: 'Começa com 2 Estrelas Cadentes.', en: 'Start with 2 Shooting Stars.' }, deck: { estrela: 2 } },
  { id: 'powder', e: '🧨', name: { pt: 'Pólvora Forte', en: 'Strong Powder' }, desc: { pt: 'Explosões 15% maiores, metas 25% mais altas.', en: 'Explosions 15% bigger, targets 25% higher.' }, mods(m) { m.burstMul *= 1.15; }, targetMul: 1.25 },
  { id: 'sale', e: '🏷️', name: { pt: 'Liquidação', en: 'Clearance Sale' }, desc: { pt: 'Amuletos custam $1 a menos.', en: 'Charms cost $1 less.' }, mods(m) { m.relicDiscount += 1; } },
  { id: 'noInterest', e: '📉', name: { pt: 'Sem Juros', en: 'No Interest' }, desc: { pt: 'Nada de juros, mas todo show paga $2 a mais.', en: 'No interest, but every show pays $2 more.' }, mods(m) { m.interestCap = -99; m.showBonus += 2; } },
];
const DAILY_BY_ID = Object.fromEntries(DAILY_MODS.map(d => [d.id, d]));
