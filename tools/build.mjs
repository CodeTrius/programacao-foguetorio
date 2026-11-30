// Foguetório — empacota o jogo em um único HTML (node tools/build.mjs)
//   dist/foguetorio.html  → arquivo completo: abre com dois cliques, sobe no itch.io, manda para os amigos
//   dist/artifact.html    → mesmo conteúdo sem <html>/<head>/<body> (formato da página publicada no Claude)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const html = read('index.html');

const block = name => {
  const m = html.match(new RegExp(`<!--build:${name}-->([\\s\\S]*?)<!--/build:${name}-->`));
  if (!m) throw new Error(`bloco "${name}" não encontrado em index.html`);
  return m[1].trim();
};

const fonts = block('fonts');
const body = block('body');
const scripts = [...block('scripts').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const js = scripts.map(src => `/* ---- ${src} ---- */\n${read(src)}`).join('\n;\n');
const css = read('css/style.css');
const title = html.match(/<title>([^<]*)<\/title>/)[1];
const desc = html.match(/<meta name="description" content="([^"]*)">/)[1];

for (const [name, text] of [['js', js], ['css', css]]) {
  if (/<\/(script|style)/i.test(text)) throw new Error(`${name} contém uma tag de fechamento que quebraria o HTML embutido`);
}

const standalone = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#0f0b24">
${fonts}
<style>
${css}
</style>
</head>
<body>
${body}
<script>
${js}
</script>
</body>
</html>
`;

const artifact = `<title>${title}</title>
${fonts}
<style>
${css}
</style>
${body}
<script>
${js}
</script>
`;

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'foguetorio.html'), standalone);
writeFileSync(join(root, 'dist', 'artifact.html'), artifact);
const kb = s => (Buffer.byteLength(s) / 1024).toFixed(1) + ' KB';
console.log(`dist/foguetorio.html  ${kb(standalone)}\ndist/artifact.html    ${kb(artifact)}\n${scripts.length} scripts embutidos`);
