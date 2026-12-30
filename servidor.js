import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG_PADRAO, mesclar } from './public/config-padrao.js';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const PUBLICO = path.join(RAIZ, 'public'), ARQ_CONFIG = path.join(RAIZ, 'config.json');
const PORTA = Number(process.env.PORTA) || 3210;
const HOSTS = new Set([`localhost:${PORTA}`, `127.0.0.1:${PORTA}`]);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };

let config = CONFIG_PADRAO;
try { config = mesclar(CONFIG_PADRAO, JSON.parse(await readFile(ARQ_CONFIG, 'utf8'))); }
catch (e) { if (e.code !== 'ENOENT') console.warn('config.json ilegivel, usando os valores padrao:', e.message); }

// Desenhos dos presentes ja vistos. Fica salvo para aparecer tambem sem live.
const ARQ_PRESENTES = path.join(RAIZ, 'presentes.json');
let catalogo = [], gravacao = null;
try { catalogo = JSON.parse(await readFile(ARQ_PRESENTES, 'utf8')); if (!Array.isArray(catalogo)) catalogo = []; } catch {}
function somarPresentes(novos) {
  const mapa = new Map(catalogo.map((p) => [p.id, p])); let mudou = false;
  for (const p of novos) { const v = mapa.get(p.id); if (!v || v.moedas !== p.moedas) { mapa.set(p.id, p); mudou = true; } }
  if (!mudou) return;
  catalogo = [...mapa.values()]; enviar('catalogo', catalogo);
  clearTimeout(gravacao); gravacao = setTimeout(() => writeFile(ARQ_PRESENTES, JSON.stringify(catalogo)).catch((e) => console.warn('presentes.json:', e.message)), 500);
  console.log(`[presentes] ${catalogo.length} desenhos disponíveis`);
}
// A lista completa da live substitui os enderecos antigos, que podem ter expirado.
function trocarPresentes(lista) {
  if (!lista.length) return console.warn('[presentes] o TikTok nao devolveu a lista; os desenhos virao conforme os presentes chegarem');
  const ids = new Set(lista.map((p) => p.id)); catalogo = catalogo.filter((p) => !ids.has(p.id)); somarPresentes(lista);
}

let status = { estado: 'desligado', texto: 'Sem live conectada.' }, simulador = null, tiktok = null;
const telas = new Set();
const enviar = (canal, dados) => { for (const t of telas) t.write(`event: ${canal}\ndata: ${JSON.stringify(dados)}\n\n`); };
const evento = (ev) => enviar('live', ev);
const mudarStatus = (s) => { status = s; enviar('status', s); console.log('[live]', s.texto); };
setInterval(() => { for (const t of telas) t.write(': ok\n\n'); }, 20000).unref();

// ---------- simulador ----------
const A = ['Bia', 'Caio', 'Duda', 'Enzo', 'Fabi', 'Gui', 'Helo', 'Igor', 'Jana', 'Kauã', 'Lia', 'Mateus', 'Nanda', 'Otto', 'Pri', 'Rafa', 'Sol', 'Theo', 'Val', 'Yuri'];
const B = ['do Pagode', 'Turbo', 'da Quebrada', 'Zica', 'Raiz', 'Gamer', '22', 'do Norte', 'Sincera', 'Pé de Pano'];
const sorteia = (l) => l[Math.floor(Math.random() * l.length)];
const PESSOAS = Array.from({ length: 200 }, (_, i) => ({ id: `sim-${i}`, nome: `${A[i % A.length]} ${B[Math.floor(i / A.length)]}`, foto: '' }));
const PRESENTES = [['Rosa', 1], ['Mãos fazendo coração', 5], ['Rosa grande', 10], ['Perfume', 20], ['Rosquinha', 30], ['Presente grande', 99]];
function sortearEvento() {
  const usuario = sorteia(PESSOAS), n = Math.random();
  if (n < 0.45) return { tipo: 'comentario', texto: 'entrar', usuario };
  if (n < 0.85) return { tipo: 'curtida', quantidade: 15, usuario };
  if (n < 0.90) return { tipo: 'seguir', usuario };
  if (n < 0.93) return { tipo: 'compartilhar', usuario };
  const [nome, moedas] = PRESENTES[Math.min(5, Math.floor(-Math.log(Math.random()) * 1.1))];
  return { tipo: 'presente', nome, moedas, quantidade: moedas < 10 && Math.random() < 0.3 ? 3 : 1, usuario };
}
function simular(ligar) {
  clearInterval(simulador); simulador = ligar ? setInterval(() => evento(sortearEvento()), 160) : null;
  enviar('simulador', { ligado: !!simulador });
}

// ---------- rotas ----------
const rotas = {
  async config(d) { config = mesclar(CONFIG_PADRAO, d); await writeFile(ARQ_CONFIG, JSON.stringify(config, null, 2)); enviar('config', config); return config; },
  async conectar(d) {
    if (!tiktok) {
      const { criarConexao } = await import('./tiktok.js');
      tiktok = criarConexao({ aoStatus: mudarStatus, aoCatalogo: trocarPresentes, aoEvento: (ev) => {
        if (ev.tipo === 'presente' && ev.img && ev.presenteId) somarPresentes([{ id: ev.presenteId, nome: ev.nome, moedas: ev.moedas, img: ev.img }]);
        evento(ev);
      } });
    }
    simular(false); tiktok.conectar(d.usuario || '');
  },
  desconectar() { tiktok?.desconectar(); },
  teste(d) {
    if (!['comentario', 'curtida', 'seguir', 'compartilhar', 'presente'].includes(d.tipo)) return;
    evento({ tipo: d.tipo, texto: config.comentario.palavra || 'entrar', quantidade: Number(d.quantidade) || 1, moedas: Number(d.moedas) || 1, nome: String(d.nome || 'Presente').slice(0, 40), usuario: d.novo ? sorteia(PESSOAS) : { id: 'voce', nome: 'Você (teste)', foto: '' } });
  },
  bots() { PESSOAS.slice().sort(() => Math.random() - 0.5).slice(0, 50).forEach((usuario) => evento({ tipo: 'comentario', texto: config.comentario.palavra || 'entrar', usuario })); },
  simular(d) { simular(!!d.ligado); },
  jogo(d) { if (['reiniciar', 'limpar'].includes(d.acao)) enviar('jogo', { acao: d.acao }); },
};

async function corpo(req) {
  let t = '';
  for await (const p of req) { t += p; if (t.length > 1e5) throw new Error('Pedido grande demais'); }
  return t ? JSON.parse(t) : {};
}

const servidor = http.createServer(async (req, res) => {
  const json = (cod, d) => { res.writeHead(cod, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d ?? { ok: true })); };
  try {
    if (!HOSTS.has(req.headers.host)) return json(403, { erro: 'Host nao permitido' });
    const url = new URL(req.url, `http://localhost:${PORTA}`);
    if (url.pathname === '/eventos') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
      for (const [c, d] of [['config', config], ['catalogo', catalogo], ['status', status], ['simulador', { ligado: !!simulador }]]) res.write(`event: ${c}\ndata: ${JSON.stringify(d)}\n\n`);
      telas.add(res); req.on('close', () => telas.delete(res));
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      const nome = url.pathname.slice(5);
      if (req.method !== 'POST' || !Object.hasOwn(rotas, nome)) return json(404, { erro: 'Rota inexistente' });
      // Impede que outro site aberto no navegador mande comandos para o jogo.
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(415, { erro: 'Envie JSON' });
      return json(200, await rotas[nome](await corpo(req)));
    }
    const arq = path.join(PUBLICO, path.normalize(decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)));
    if (!arq.startsWith(PUBLICO + path.sep)) return json(403, { erro: 'Caminho invalido' });
    const dados = await readFile(arq);
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(dados);
  } catch (e) {
    if (res.headersSent) return res.end();
    json(e.code === 'ENOENT' ? 404 : 500, { erro: e.message });
  }
});
servidor.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `A porta ${PORTA} ja esta em uso. O jogo pode ja estar aberto em outra janela.` : e); process.exit(1); });
servidor.listen(PORTA, '127.0.0.1', () => console.log(`\n  Jogo:   http://localhost:${PORTA}/\n  Painel: http://localhost:${PORTA}/painel.html\n`));
