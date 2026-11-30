# Foguetório

**Um roguelike de reação em cadeia com fogos de artifício, pelas maiores festas do Brasil.**

> Uma faísca. Uma reação em cadeia. O céu inteiro em festa.

Você clica no céu e solta uma faísca. Cada concha de fogos que explode acende as vizinhas, e a cadeia vai crescendo. A pontuação de cada cadeia é **Fichas × Mult**, no estilo Balatro. Entre um show e outro você compra fogos, fórmulas e **amuletos do folclore brasileiro** (Saci, Boitatá, Iara, Cuca, Capivara…) na barraca da Capi, a capivara pirotécnica, e monta combos absurdos.

## Como jogar agora

- **Mais fácil:** abra `dist/foguetorio.html` no navegador (dois cliques). É um arquivo só e funciona offline, só as fontes vêm da internet.
- **Para desenvolver:** rode `python tools/serve.py` e abra <http://localhost:5391>. O servidor não usa cache, então é só recarregar a página depois de editar.

Controles: clique (ou toque e solte) no céu. `Esc` pausa e `D` abre o estoque.

## O jogo em 30 segundos

| Peça | Como funciona |
|---|---|
| **Show** | Meta de pontos + poucos **pavios** (faíscas). Bata a meta ou a festa acaba. |
| **Cadeia** | Cada explosão soma Fichas e Mult; o **×Mult** multiplica na hora em que explode, por isso a ordem importa (Violeta no fim da cadeia vale mais). |
| **Estoque** | Seu “baralho” de conchas. O céu recebe 24 por vez e repõe depois de cada cadeia. |
| **Pavio aceso** | Do nível 4 em diante cada faísca tem um tempo (25s no nível 4 até 9s no 10). Se acabar, a faísca sai sozinha onde você estiver mirando. Isso impede a estratégia de ficar esperando as conchas perfeitas se juntarem. |
| **Barraca da Capi** | Amuletos (até 5; os da esquerda disparam primeiro), caixas de fogos, fórmulas (nível do tipo), trocar ofertas, remover concha. Guardar dinheiro rende juros. |
| **Festivais** | São João (Caruaru) → Carnaval de Olinda → Parintins → Natal Luz de Gramado → Réveillon de Copacabana. Cada um tem 2 shows + 1 chefe que muda uma regra. Depois vem o **Modo Infinito**. |

**13 tipos de fogos:** Peônia, Rubi, Safira, Chuva de Ouro, Violeta, Bombão, Cruzeta, Estalinho, Salgueiro, Cometa, Ímã, Eco e Estrela Cadente.
**38 amuletos** (12 comuns, 19 incomuns, 7 raros), com sinergias: escalonáveis (Onça, Cuca, Vira-lata Caramelo), cópia (Arara), ritmo (Pandeiro, Sanfona, Zabumba), economia (Pamonha, Cofrinho) e caos (Saci).
**5 chefes:** Pavio Molhado, Ventania, Toada Longa, Neblina e Meia-Noite (1 pavio, céu 50% mais cheio). O Infinito sorteia mais 4.
Durante os shows, **fogos de fundo** estouram longe, perto do horizonte, só para dar clima de festa (não pontuam).

## Pirotécnicos, conquistas e desbloqueios

Cada partida começa escolhendo um **pirotécnico**, um bicho brasileiro com estoque e jeito de jogar próprios. Só a Capi começa liberada.

| Pirotécnico | Estilo | Como liberar |
|---|---|---|
| 🦫 Capi (capivara) | Estoque clássico | Liberada |
| 🦥 Bicho-preguiça | Conchas na metade da velocidade, pavio 50% mais lento, Salgueiros | Vencer a Festa Junina |
| 🐒 Mico-leão-dourado | Mais dinheiro, mais juros, 6 Chuvas de Ouro | Juntar $25 de uma vez |
| 🐬 Boto-cor-de-rosa | As conchas se juntam devagar; traz 1 Ímã | Vencer Parintins |
| 🦉 Coruja-buraqueira | Vê o alcance de cada concha, imune à Neblina; traz 1 Violeta | Cadeia de 25 explosões |
| 🐺 Lobo-guará | Estoque enxuto com Estrelas Cadentes; cadeias de 20+ ganham ×2 | Vencer no nível 5 ou acima |

São **17 conquistas**. Além dos pirotécnicos, elas liberam amuletos raros (Saci, Onça, Arara, Zabumba, Berimbau, Mula sem Cabeça) e dois fogos (Eco e Estrela Cadente). O **Álbum**, na tela inicial, mostra tudo o que você tem e o que falta para liberar o resto.

## Desafio do Dia

Todo dia, todo mundo recebe a mesma semente, o mesmo pirotécnico, o mesmo nível e **duas regras do dia**, sorteadas entre 10 (Céu Lotado, Garimpo, Ventania o Dia Todo, Pavio Curto, Presente da Capi, Chuva de Meteoros, Pólvora Forte, Liquidação, Sem Juros, Noite Violeta). No desafio tudo está liberado, até o que você ainda não conquistou. Dá para jogar quantas vezes quiser; o jogo guarda a melhor pontuação do dia e conta a sequência de dias jogados. No fim aparece o resultado para **copiar e compartilhar**, estilo Wordle:

```
Foguetório · Desafio do Dia 25/09
🐒 Mico-leão-dourado · Nível 5 · Garimpo + Pólvora Forte
🟩🟩🟨 🟩🟩🟥 ⬛⬛⬛ ⬛⬛⬛ ⬛⬛⬛
✨ 60.285 pontos · 🔥 cadeia de 19
```

Tudo é gerado por código: o céu, os cenários, as conchas, as partículas, **a música (um baião procedural com zabumba, triângulo e sanfona) e os efeitos sonoros**. Não tem nenhum arquivo de imagem ou áudio. Textos em **português e inglês**.

## Dificuldade (1 a 10)

Ao clicar em **Jogar**, você escolhe a dificuldade num controle deslizante de 1 a 10 ou pelos atalhos **Fácil (2) · Médio (5) · Difícil (8)**. O nível vale para a partida inteira e aparece no placar (`Nv 5`). O jogo guarda o recorde de cada nível e marca com ★ os níveis que você já venceu.

| Nível | Faixa | O que muda |
|---|---|---|
| 1 | Fácil | Metas ×0,6 · +1 pavio em todo show · começa com $6 |
| 2 | Fácil | Metas ×0,8 · começa com $5 |
| 3 | Fácil | Metas-base, sem pavio aceso |
| 4 | Médio | Metas ×1,25 · pavio de 25s |
| **5** | **Médio (padrão)** | Metas ×1,5 · pavio de 20s |
| 6 | Médio | Metas ×1,75 · pavio de 17s |
| 7 | Difícil | Metas ×2 · amuletos $1 mais caros · pavio de 15s |
| 8 | Difícil | Metas ×2,3 · amuletos +$1 · juros até $4 · explosões 4% menores · pavio de 13s |
| 9 | Difícil | Metas ×2,6 · amuletos +$1 · juros até $4 · começa com $3 · explosões 6% menores · regra-surpresa no Show 2 · pavio de 11s |
| 10 | Lendário | Metas ×3 · amuletos +$2 · juros até $3 · começa com $3 · explosões 8% menores · regra-surpresa no Show 2 · chefes com 1 pavio a menos · pavio de 9s |

Para as partidas não morrerem antes de existir uma build, o multiplicador das metas tem um teto nos primeiros festivais (×1,5 no 1º, ×2 no 2º, ×2,5 no 3º). As regras-surpresa e o pavio a menos nos chefes só começam no 2º festival. Tudo isso fica em `DIFFICULTY`, dentro de [js/data.js](js/data.js).

## Por que ele tem potencial de venda

1. **O gancho cabe num GIF de 3 segundos.** Um clique e o céu inteiro explode. É o tipo de momento que viraliza em clipe de streamer e em vídeo curto.
2. **O loop de “número subindo” já foi provado.** Balatro, Peglin e Ball x Pit mostraram que um jogo simples e conhecido, com roguelike e multiplicadores, vende muito. Aqui a base é a reação em cadeia, que quase ninguém explorou com deckbuilding.
3. **Identidade que ninguém tem.** Festas e folclore brasileiros, com uma **capivara** de mascote (bicho que já é meme no mundo todo). Chama atenção lá fora e cria orgulho aqui, e o Brasil é um dos maiores mercados da Steam.
4. **Barato de produzir e portar.** Tem um botão só, então vai bem no celular, e roda no navegador, no PC e no Steam Deck.
5. **Partidas de 20 a 30 minutos, com “só mais uma”.** Tem runs curtas, builds diferentes a cada partida e Modo Infinito para quem quer quebrar o jogo.

## Plano para colocar à venda

1. **Agora (protótipo):** publique `dist/foguetorio.html` no **itch.io** como demo gratuita e colete feedback e métricas (até onde as pessoas chegam, quais amuletos compram).
2. **Página na Steam cedo:** a lista de desejos é o que faz o algoritmo te mostrar. Faça um trailer de 30s abrindo com a maior cadeia possível.
3. **Empacotar para desktop:** Electron ou Tauri em volta do `index.html`, depois Steamworks (conquistas, nuvem).
4. **Steam Next Fest:** entre com uma demo que pare no fim do 2º festival.
5. **Streamers BR e gringos:** mande chaves antes do lançamento. O gênero rende muito em live.
6. **Preço sugerido:** US$ 6,99–9,99 (R$ 20–30 com preço regional).

### Próximos passos de conteúdo (roadmap)
- Placar online do Desafio do Dia (hoje o resultado é compartilhado por texto)
- Novos tipos de fogos: Rojão de 12 tiros, Girândola, Chuveirinho, Balão de São João
- Eventos no meio do show (um balão atravessando o céu, uma chuva de meteoros)
- Arte final (pixel art ou ilustração) e trilha gravada com músicos de forró/frevo
- Versão mobile (Capacitor) e controle de velocidade das cadeias

## Estrutura do código

```
index.html        página de desenvolvimento (carrega css/ e js/)
css/style.css     identidade visual: bandeirinhas, cartaz lambe-lambe, recibo, barraca
js/util.js        RNG com semente, matemática, cores
js/data.js        ★ conteúdo e balanceamento: fogos, amuletos, chefes, festivais, metas (K.TARGETS)
js/i18n.js        textos PT/EN
js/engine.js      física do céu e da reação em cadeia (sem interface)
js/game.js        partida: pontuação, ganchos dos amuletos, economia, barraca, save
js/render.js      canvas: cenários, conchas, partículas, textos flutuantes
js/audio.js       efeitos e música sintetizados com WebAudio
js/ui.js          HUD, telas, barraca, janelas e dicas
js/main.js        inicialização, entrada (mouse/toque) e laço principal
tools/sim.cjs     simulador de balanceamento com IA
tools/build.mjs   gera dist/foguetorio.html (arquivo único)
tools/serve.py    servidor local sem cache
```

### Criar um amuleto novo
Em `js/data.js`, adicione um item em `RELICS`. Exemplo:

```js
{ id: 'tapioca', e: '🫓', rar: 'c', price: 4, name: { pt: 'Tapioca', en: 'Tapioca' },
  desc: { pt: 'Cada [k]Cometa[/k] dá [m]+5 Mult[/m]', en: 'Each [k]Comet[/k] gives [m]+5 Mult[/m]' },
  onExplode(ctx, R, s) { if (s.type === 'cometa') ctx.mult(5, R); } },
```

Ganchos disponíveis: `onChainStart`, `onExplode`, `onChainEnd`, `onChainWouldEnd`, `onRoundEnd`, `mods` e `grow` (para amuletos que crescem).

### Balancear
```bash
node tools/sim.cjs --sweep --runs 40      # resumo dos 10 níveis de dificuldade
node tools/sim.cjs --runs 60 --level 5    # detalhe show a show de um nível
node tools/sim.cjs --level 5 --noise 3    # IA com mira mais “humana”
node tools/sim.cjs --level 5 --naive      # IA que compra sem pensar em sinergia
node tools/sim.cjs --level 5 --char boto  # joga com outro pirotécnico
node tools/sim.cjs --level 5 --aim count  # mira na maior cadeia em vez de caçar Fichas×Mult
node tools/sim.cjs --level 5 --patience 8 # espera até 8s pelo melhor agrupamento antes de atirar
node tools/sim.cjs --level 5 --fresh      # jogador novo, com tudo trancado
```
O simulador roda a lógica real do jogo com uma IA que mira bem e compra procurando sinergias. Para cada nível ele mostra a taxa de vitória, até que festival a IA chega, quantas vezes ela vence um show com uma faísca só e quantos pavios gasta por vitória. A tabela de resultados está logo abaixo.

Resultado atual (60 partidas por nível, Capi, tudo liberado):

| Nível | IA vence | Festival médio alcançado | Shows comuns do 1º festival vencidos com 1 faísca |
|---|---|---|---|
| 1 | 92% | 5,9 | 94% |
| 3 | 40% | 4,8 | 78% |
| 5 (padrão) | 22% | 3,7 | 57% |
| 7 | 5% | 2,7 | 58% |
| 10 | 0% | 1,7 | 40% |

A IA é mais fraca que um bom jogador na hora de montar combos, então os níveis 8–10 são pensados para quem já domina as sinergias.

**Caçar “vermelhos” vs. fazer cadeias grandes:** com o céu de 24 conchas, mirar no maior Fichas×Mult (caçar Rubis) e mirar só na maior cadeia dão praticamente o mesmo resultado no nível 5 (22% contra 20%). O que ainda dava vantagem era esperar indefinidamente pelo agrupamento perfeito (+4 pontos no nível 5 e muito menos mortes no 1º festival do nível 10). Por isso existe o pavio aceso.

**Pirotécnicos no nível 5 (IA, 60 partidas):** Capi 22% · Bicho-preguiça 13% · Boto 27% · Coruja 28% · Lobo-guará 27% · Mico-leão cerca de 30%. A Preguiça ajuda gente (conchas lentas e pavio longo), não a IA, que atira na hora.

### Gerar a versão de arquivo único
```bash
node tools/build.mjs
```
