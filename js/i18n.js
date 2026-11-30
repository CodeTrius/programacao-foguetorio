'use strict';
/* Foguetório — textos em Português (padrão) e Inglês */

const I18N = (() => {
  let lang = 'pt';

  const S = {
    pt: {
      tagline: 'Uma faísca. Uma reação em cadeia. O céu inteiro em festa.',
      play: 'Jogar', continue: 'Continuar partida', newRun: 'Nova partida', howto: 'Como jogar',
      best: 'Recorde: festival {f} · maior cadeia {c}',
      warn: 'Aviso: luzes piscantes. Dá para reduzir flashes e tremor nas opções.',
      langName: 'Português', langBtn: 'PT', sound: 'Som', music: 'Música', on: 'ligado', off: 'desligado',

      festN: 'Festival {n}/{t}', endlessN: 'Infinito {n}', target: 'Meta', fuses: 'Pavios', stock: 'Estoque', boss: 'Chefe',
      explosions: 'explosões', explosion: 'explosão', chips: 'Fichas', mult: 'Mult',
      hintMouse: 'Clique no céu para soltar uma faísca 🔥',
      hintTouch: 'Toque no céu e solte para lançar uma faísca 🔥',
      hint2: 'Cada concha que explode acende as vizinhas. Pontos = Fichas × Mult.',
      targetHit: 'SHOW!', failed: 'Faltou pólvora...', emptySky: 'O céu ficou vazio...',
      voided: 'Curta demais! (mín. {n})',
      calls: { 5: 'Boa!', 10: 'Que show!', 15: 'Espetacular!', 20: 'FOGUETÓRIO!', 30: 'Apoteose!', 45: 'Lendário!', 60: 'O céu pegou fogo!', 80: 'INACREDITÁVEL!', 100: 'CEM!!!', 150: 'Chama os bombeiros!' },
      saci: 'Saci!',

      nextStop: 'Próxima parada', show: 'Show', reward: 'Cachê', light: 'Acender o pavio!', rule: 'Regra do chefe',

      summaryTitle: 'Show vencido!', receipt: 'Recibo da festa',
      scoreLine: 'Pontos', rw_show: 'Cachê do show', rw_fuses: 'Pavios guardados ×{n}', rw_interest: 'Juros ($1 a cada $5, máx. ${m})',
      goldNote: 'Chuva de Ouro já rendeu {v} durante o show', total: 'Total', toShop: 'Ir para a barraca',

      shopTitle: 'Barraca da Capi', charms: 'Amuletos', fireworks: 'Fogos', formula: 'Fórmula',
      reroll: 'Trocar ofertas', rerollFree: 'Trocar ofertas (grátis)', remove: 'Remover concha', viewStock: 'Ver estoque', nextShow: 'Próximo show',
      buy: 'Comprar', soldOut: 'Vendido', noMoney: 'Dinheiro insuficiente', slotsFull: 'Sem espaço — venda um amuleto antes',
      sell: 'Vender (${v})', moveL: 'Mover para a esquerda', moveR: 'Mover para a direita',
      lvlUp: 'Nível {a} → {b}', added: '+{n} {name} no estoque', removed: '{name} saiu do estoque', minDeck: 'O estoque precisa de pelo menos {n} conchas',
      bought: '{name} é seu!', formulaDone: '{name} subiu para o nível {n}!', ownedLvl: 'Nv. {n}',
      emptySlot: 'Espaço livre para amuleto', perBox: 'na caixa',
      capi: [
        'Fogos fresquinhos! Sente o cheirinho de pólvora?',
        'Dica: guarde as Violetas para o fim da cadeia.',
        'Capivara não tem pressa. Espere as conchas se juntarem.',
        'Amuletos da esquerda disparam primeiro. A ordem importa!',
        'Guardar dinheiro rende juros. Até capivara sabe disso.',
        'O Eco repete a última explosão. Até um ×Mult!',
        'Um Ímã no meio do céu? Chique demais.',
        'O Saci adora uma cadeia quase morrendo...',
        'Cometa segue reto na direção em que foi aceso. Mire!',
        'Só aceito moeda de festa. Pix? Nem pensar.',
      ],

      stockTitle: 'Seu estoque', removeTitle: 'Escolha uma concha para remover — ${c}', shellsN: '{n} conchas', inSky: 'no próximo céu: {n} por vez', close: 'Fechar',
      level: 'Nv.', count: 'qtd.',

      paused: 'Pausa', resume: 'Voltar ao jogo', reduceFx: 'Reduzir tremor e flashes', abandon: 'Abandonar partida', abandonSure: 'Clique de novo para abandonar',
      language: 'Idioma',

      newRunTitle: 'Nova partida', diffSub: 'Escolha a dificuldade. Ela vale para a partida inteira.', difficulty: 'Dificuldade',
      diffLevel: 'Nível {n}', diffChip: 'Nv {n}', back: 'Voltar', changeDiff: 'Mudar dificuldade', nextLevel: 'Tentar o nível {n}',
      recommended: 'recomendado', twist: 'Surpresa', runDiff: 'Partida no {lv} · {band}', bestLevel: 'Maior nível vencido: {n}',
      band_easy: 'Fácil', band_medium: 'Médio', band_hard: 'Difícil', band_legend: 'Lendário',
      bandBlurb_easy: 'Para relaxar e curtir os fogos.', bandBlurb_medium: 'A festa equilibrada: precisa de estratégia.',
      bandBlurb_hard: 'Para quem vive de pólvora. Cada pavio conta.', bandBlurb_legend: 'Só para lendas do foguetório.',
      fxClassic: 'Metas do jogo original', fxTargetsLow: 'Metas ×{v} (mais baixas)', fxTargets: 'Metas ×{v}',
      fxTargetsRamp: 'Metas até ×{v} (mais leves nos primeiros festivais)', fxFusesPlus: '+{n} pavio em todo show',
      fxMoney: 'Começa com ${v}', fxPrice: 'Amuletos ${v} mais caros', fxInterest: 'Juros até ${v} por show',
      fxBurst: 'Explosões {v}% menores', fxTwist: 'Regra-surpresa no Show 2 (a partir do 2º festival)',
      fxBossFuse: 'Chefes com 1 pavio a menos (a partir do 2º festival)',
      diffWon: 'Você já venceu este nível!', diffBest: 'Seu recorde aqui: festival {f} de 5', diffNew: 'Você ainda não jogou neste nível.',
      fxTimer: 'Pavio aceso: {s}s para cada faísca',
      fuseBurned: 'O pavio queimou!',

      character: 'Pirotécnico', locked: 'Trancado', lockedHint: 'Para liberar: {cond}', startLocked: 'Trancado',
      dailyTitle: 'Desafio do Dia', dailySub: 'A mesma festa para todo mundo hoje. Jogue quantas vezes quiser: vale a sua melhor pontuação.',
      dailyRules: 'Regras de hoje', dailyPlay: 'Jogar o desafio', dailyBest: 'Seu melhor hoje: {score} pontos · festival {f}',
      dailyNone: 'Você ainda não jogou o desafio de hoje.', dailyStreak: 'Dias seguidos jogando: {n}', dailyTries: 'Tentativas hoje: {n}',
      dailyScore: 'Pontuação do desafio', share: 'Copiar resultado', copied: 'Resultado copiado! É só colar no grupo.',
      copyFail: 'Não deu para copiar sozinho. Selecione o texto e copie.', points: 'pontos', chainOf: 'cadeia de {n}',
      album: 'Álbum', albumTitle: 'Álbum da Festa', tabAch: 'Conquistas', tabChars: 'Pirotécnicos', tabCharms: 'Amuletos', tabShells: 'Fogos',
      achProgress: '{a} de {b} conquistas', unlocks: 'Libera: {name}', achDone: 'Feita!', newAch: 'Conquista!', unlockedItem: 'Liberado: {name}',
      stockOf: 'Estoque de {name}',

      overTitle: 'Fim de festa...', overSub: 'Faltaram {n} pontos em “{show}”.',
      stFest: 'Festival alcançado', stChain: 'Maior cadeia', stBest: 'Melhor cadeia (pontos)', stShows: 'Shows vencidos', stExpl: 'Explosões no total',
      again: 'Tentar de novo', menu: 'Menu principal',

      winTitle: 'Feliz Ano Novo!', winSub: 'Você fez o maior foguetório do Brasil.', endless: 'Continuar no Modo Infinito',

      helpTitle: 'Como jogar',
      help: [
        ['🔥', 'Clique (ou toque) no céu para soltar uma <b>faísca</b>. Ela acende as conchas que estiverem dentro do círculo.'],
        ['💥', 'Cada concha que explode acende as vizinhas: <b>reação em cadeia</b>! Espere as conchas se aproximarem para mirar melhor.'],
        ['✖️', 'Pontos da cadeia = <span class="t-c">Fichas</span> × <span class="t-m">Mult</span>. Um <span class="t-x">×Mult</span> vale mais quando explode por último.'],
        ['🎯', 'Cada show tem uma <b>meta</b> e poucos <b>pavios</b>. Bata a meta antes que eles acabem — ou a festa termina.'],
        ['⏱️', 'Do nível 4 em diante o <b>pavio fica aceso</b>: se você demorar demais, a faísca sai sozinha onde estiver mirando.'],
        ['🦥', 'Conquistas liberam novos <b>pirotécnicos</b> (bichos do Brasil com estoques diferentes), amuletos e fogos. Veja tudo no <b>Álbum</b>.'],
        ['📅', 'O <b>Desafio do Dia</b> é igual para todo mundo: mesmo bicho, mesmo nível e duas regras do dia. Compartilhe o resultado!'],
        ['🛒', 'Na <b>barraca da Capi</b>, compre fogos, fórmulas e amuletos do folclore para montar combos absurdos.'],
        ['🎪', 'Vença 5 festivais pelo Brasil, do São João ao Réveillon. Cada chefe muda uma regra!'],
      ],
    },
    en: {
      tagline: 'One spark. One chain reaction. The whole sky celebrating.',
      play: 'Play', continue: 'Continue run', newRun: 'New run', howto: 'How to play',
      best: 'Best: festival {f} · longest chain {c}',
      warn: 'Warning: flashing lights. You can reduce flashes and shake in the options.',
      langName: 'English', langBtn: 'EN', sound: 'Sound', music: 'Music', on: 'on', off: 'off',

      festN: 'Festival {n}/{t}', endlessN: 'Endless {n}', target: 'Target', fuses: 'Fuses', stock: 'Stock', boss: 'Boss',
      explosions: 'explosions', explosion: 'explosion', chips: 'Chips', mult: 'Mult',
      hintMouse: 'Click the sky to throw a spark 🔥',
      hintTouch: 'Touch the sky and release to throw a spark 🔥',
      hint2: 'Every exploding shell lights its neighbors. Score = Chips × Mult.',
      targetHit: 'SHOW!', failed: 'Out of powder...', emptySky: 'The sky is empty...',
      voided: 'Too short! (min {n})',
      calls: { 5: 'Nice!', 10: 'What a show!', 15: 'Spectacular!', 20: 'FOGUETÓRIO!', 30: 'Apotheosis!', 45: 'Legendary!', 60: 'The sky is on fire!', 80: 'UNBELIEVABLE!', 100: 'ONE HUNDRED!!!', 150: 'Call the firefighters!' },
      saci: 'Saci!',

      nextStop: 'Next stop', show: 'Show', reward: 'Fee', light: 'Light the fuse!', rule: 'Boss rule',

      summaryTitle: 'Show won!', receipt: 'Festival receipt',
      scoreLine: 'Score', rw_show: 'Show fee', rw_fuses: 'Unused fuses ×{n}', rw_interest: 'Interest ($1 per $5, max ${m})',
      goldNote: 'Gold Rain already paid {v} during the show', total: 'Total', toShop: 'Go to the stall',

      shopTitle: 'Capi\'s Stall', charms: 'Charms', fireworks: 'Fireworks', formula: 'Formula',
      reroll: 'Reroll offers', rerollFree: 'Reroll offers (free)', remove: 'Remove a shell', viewStock: 'View stock', nextShow: 'Next show',
      buy: 'Buy', soldOut: 'Sold', noMoney: 'Not enough money', slotsFull: 'No room — sell a charm first',
      sell: 'Sell (${v})', moveL: 'Move left', moveR: 'Move right',
      lvlUp: 'Level {a} → {b}', added: '+{n} {name} added to stock', removed: '{name} left your stock', minDeck: 'Your stock needs at least {n} shells',
      bought: '{name} is yours!', formulaDone: '{name} reached level {n}!', ownedLvl: 'Lv. {n}',
      emptySlot: 'Free charm slot', perBox: 'per box',
      capi: [
        'Fresh fireworks! Smell that powder?',
        'Tip: save your Violets for the end of a chain.',
        'Capybaras never rush. Wait for the shells to cluster.',
        'Charms on the left trigger first. Order matters!',
        'Saving money earns interest. Even a capybara knows that.',
        'Echo repeats the last explosion. Even a ×Mult!',
        'A Magnet in mid-sky? So fancy.',
        'Saci loves a chain that\'s about to die...',
        'A Comet flies straight, away from whatever lit it. Aim!',
        'Festival coins only. No cards, sorry.',
      ],

      stockTitle: 'Your stock', removeTitle: 'Pick a shell to remove — ${c}', shellsN: '{n} shells', inSky: 'next sky: {n} at a time', close: 'Close',
      level: 'Lv.', count: 'qty',

      paused: 'Paused', resume: 'Back to the game', reduceFx: 'Reduce shake & flashes', abandon: 'Abandon run', abandonSure: 'Click again to abandon',
      language: 'Language',

      newRunTitle: 'New run', diffSub: 'Pick a difficulty. It applies to the whole run.', difficulty: 'Difficulty',
      diffLevel: 'Level {n}', diffChip: 'Lv {n}', back: 'Back', changeDiff: 'Change difficulty', nextLevel: 'Try level {n}',
      recommended: 'recommended', twist: 'Twist', runDiff: 'Run on {lv} · {band}', bestLevel: 'Highest level beaten: {n}',
      band_easy: 'Easy', band_medium: 'Medium', band_hard: 'Hard', band_legend: 'Legendary',
      bandBlurb_easy: 'Kick back and enjoy the fireworks.', bandBlurb_medium: 'A balanced party: you\'ll need a strategy.',
      bandBlurb_hard: 'For powder addicts. Every fuse counts.', bandBlurb_legend: 'Only for fireworks legends.',
      fxClassic: 'Original targets', fxTargetsLow: 'Targets ×{v} (lower)', fxTargets: 'Targets ×{v}',
      fxTargetsRamp: 'Targets up to ×{v} (lighter in the first festivals)', fxFusesPlus: '+{n} fuse every show',
      fxMoney: 'Start with ${v}', fxPrice: 'Charms cost ${v} more', fxInterest: 'Interest up to ${v} per show',
      fxBurst: 'Explosions {v}% smaller', fxTwist: 'Surprise rule on Show 2 (from the 2nd festival on)',
      fxBossFuse: 'Bosses get 1 fewer fuse (from the 2nd festival on)',
      diffWon: 'You\'ve beaten this level!', diffBest: 'Your best here: festival {f} of 5', diffNew: 'You haven\'t played this level yet.',
      fxTimer: 'Lit fuse: {s}s for each spark',
      fuseBurned: 'The fuse burned out!',

      character: 'Pyrotechnician', locked: 'Locked', lockedHint: 'To unlock: {cond}', startLocked: 'Locked',
      dailyTitle: 'Daily Challenge', dailySub: 'The same party for everyone today. Play as many times as you like: your best score counts.',
      dailyRules: 'Today\'s rules', dailyPlay: 'Play the challenge', dailyBest: 'Your best today: {score} points · festival {f}',
      dailyNone: 'You haven\'t played today\'s challenge yet.', dailyStreak: 'Days in a row: {n}', dailyTries: 'Tries today: {n}',
      dailyScore: 'Challenge score', share: 'Copy result', copied: 'Result copied! Paste it to your friends.',
      copyFail: 'Couldn\'t copy automatically. Select the text and copy it.', points: 'points', chainOf: '{n}-chain',
      album: 'Album', albumTitle: 'Festival Album', tabAch: 'Achievements', tabChars: 'Pyrotechnicians', tabCharms: 'Charms', tabShells: 'Fireworks',
      achProgress: '{a} of {b} achievements', unlocks: 'Unlocks: {name}', achDone: 'Done!', newAch: 'Achievement!', unlockedItem: 'Unlocked: {name}',
      stockOf: '{name}\'s stock',

      overTitle: 'Party\'s over...', overSub: 'You were {n} points short at “{show}”.',
      stFest: 'Festival reached', stChain: 'Longest chain', stBest: 'Best chain (points)', stShows: 'Shows won', stExpl: 'Total explosions',
      again: 'Try again', menu: 'Main menu',

      winTitle: 'Happy New Year!', winSub: 'You threw Brazil\'s biggest fireworks party.', endless: 'Keep going in Endless Mode',

      helpTitle: 'How to play',
      help: [
        ['🔥', 'Click (or tap) the sky to throw a <b>spark</b>. It lights every shell inside its circle.'],
        ['💥', 'Each exploding shell lights its neighbors: a <b>chain reaction</b>! Wait for shells to drift together to aim better.'],
        ['✖️', 'Chain score = <span class="t-c">Chips</span> × <span class="t-m">Mult</span>. A <span class="t-x">×Mult</span> is worth more when it explodes last.'],
        ['🎯', 'Every show has a <b>target</b> and only a few <b>fuses</b>. Hit the target before they run out — or the party ends.'],
        ['⏱️', 'From level 4 on the <b>fuse stays lit</b>: take too long and the spark goes off wherever you are aiming.'],
        ['🦥', 'Achievements unlock new <b>pyrotechnicians</b> (Brazilian animals with different stocks), charms and fireworks. See them all in the <b>Album</b>.'],
        ['📅', 'The <b>Daily Challenge</b> is the same for everyone: same animal, same level and two rules of the day. Share your result!'],
        ['🛒', 'At <b>Capi\'s stall</b>, buy fireworks, formulas and folklore charms to build absurd combos.'],
        ['🎪', 'Beat 5 festivals across Brazil, from São João to New Year\'s Eve. Every boss changes a rule!'],
      ],
    },
  };

  function t(key, vars) {
    let s = S[lang][key];
    if (s === undefined) s = S.pt[key];
    if (s === undefined) return key;
    if (typeof s === 'string' && vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
    return s;
  }
  // texto bilíngue de dados: {pt, en}
  function L(obj, vars) {
    if (obj == null) return '';
    let s = typeof obj === 'string' ? obj : (obj[lang] !== undefined ? obj[lang] : obj.pt);
    if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
    return s;
  }
  function markup(s) {
    return s.replace(/\[(c|m|x|g|k|d)\]([\s\S]*?)\[\/\1\]/g, '<span class="t-$1">$2</span>');
  }
  function num(n) {
    if (!isFinite(n)) return '∞';
    const a = Math.abs(n);
    if (a >= 1e12) return n.toExponential(2).replace('e+', 'e');
    return Math.floor(n).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US');
  }
  function mult(m) {
    if (!isFinite(m)) return '∞';
    if (m >= 1e12) return m.toExponential(2).replace('e+', 'e');
    if (m >= 100 || Math.abs(m - Math.round(m)) < 0.05) return num(Math.round(m));
    const s = m.toFixed(1);
    return lang === 'pt' ? s.replace('.', ',') : s;
  }

  return {
    t, L, markup, num, mult,
    get lang() { return lang; },
    set lang(v) { lang = S[v] ? v : 'pt'; },
  };
})();
