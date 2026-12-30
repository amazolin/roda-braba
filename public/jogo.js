import { Motor } from './motor.js';
import { CONFIG_PADRAO } from './config-padrao.js';
import { ilustrar } from './presentes.js';
import { escolherTema } from './temas.js';

const COR = { fundo: '#0b2624', arena: '#12403c', linha: '#1d5750', creme: '#fff3d6', sol: '#ffb627', coral: '#ff5a3c', folha: '#7ee081', ceu: '#6fd3ff' };
const CORES_BOLA = ['#e4572e', '#2e86ab', '#c8553d', '#588157', '#8f5db7', '#d1495b', '#00798c', '#b5651d'];
const TOPO = 484; // a arena comeca abaixo do placar
const tela = document.getElementById('tela'), g = tela.getContext('2d', { alpha: false });
const motor = new Motor(structuredClone(CONFIG_PADRAO), { largura: 1080, altura: 1920 - TOPO });
window.motor = motor; // util para depurar no console do navegador

const fonte = (t) => `${t}px Lilita, "Arial Black", sans-serif`;
const curto = (n) => {
  if (n < 1000) return String(Math.max(1, Math.floor(n)));
  const [v, s] = n < 1e6 ? [n / 1e3, 'K'] : [n / 1e6, 'M'];
  return (v < 100 ? (Math.floor(v * 10) / 10).toString().replace('.', ',') : Math.floor(v)) + s;
};
function texto(t, x, y, tam, cor, alinhar = 'center', borda = 0) {
  g.font = fonte(tam); g.textAlign = alinhar; g.textBaseline = 'middle';
  if (borda) { g.lineWidth = borda; g.strokeStyle = 'rgba(6,24,23,.9)'; g.lineJoin = 'round'; g.strokeText(t, x, y); }
  g.fillStyle = cor; g.fillText(t, x, y);
}
function cortar(t, larg, tam) {
  g.font = fonte(tam);
  const letras = [...t];
  if (g.measureText(t).width <= larg) return t;
  while (letras.length && g.measureText(letras.join('') + '…').width > larg) letras.pop();
  return letras.join('') + '…';
}
const novaTela = (l, a = l) => Object.assign(document.createElement('canvas'), { width: l, height: a });

// ---------- imagens prontas (desenhar uma vez deixa o jogo leve) ----------
function fazerSerra(cor, escuro, dentes) {
  const c = novaTela(256), x = c.getContext('2d');
  x.translate(128, 128); x.beginPath();
  for (let i = 0; i < dentes; i++) {
    const a = (i / dentes) * Math.PI * 2, b = ((i + 0.75) / dentes) * Math.PI * 2;
    x.lineTo(Math.cos(a) * 104, Math.sin(a) * 104); x.lineTo(Math.cos(b) * 126, Math.sin(b) * 126);
  }
  x.closePath(); x.fillStyle = cor; x.fill(); x.lineWidth = 4; x.strokeStyle = escuro; x.stroke();
  return c;
}
const SERRAS = [null, fazerSerra('#cfd8d3', '#51625d', 16), fazerSerra('#8fc7d9', '#245364', 20), fazerSerra('#ffb627', '#a5540b', 24)];

const fotos = new Map();
function bola(j) {
  let f = fotos.get(j.id);
  if (!f || f.url !== j.foto) {
    const c = novaTela(160), x = c.getContext('2d');
    let h = 0; for (const l of j.id) h = (h * 31 + l.charCodeAt(0)) >>> 0;
    const cor = CORES_BOLA[h % CORES_BOLA.length];
    x.beginPath(); x.arc(80, 80, 79, 0, 7); x.clip();
    x.fillStyle = cor; x.fillRect(0, 0, 160, 160);
    x.fillStyle = 'rgba(255,243,214,.3)'; x.font = '100px Lilita, "Arial Black"'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(([...j.nome][0] || '?').toUpperCase(), 80, 86);
    f = { url: j.foto, c, cor }; fotos.set(j.id, f);
    if (j.foto) {
      const img = new Image(); img.referrerPolicy = 'no-referrer';
      img.onload = () => { x.drawImage(img, 0, 0, 160, 160); x.fillStyle = 'rgba(6,24,23,.22)'; x.fillRect(0, 0, 160, 160); };
      img.src = j.foto;
    }
    if (fotos.size > 800) for (const id of fotos.keys()) { if (!motor.jogadores.has(id)) fotos.delete(id); if (fotos.size <= 600) break; }
  }
  return f;
}

function icone(x, tipo, cx, cy, r) {
  x.save(); x.translate(cx, cy); x.lineCap = x.lineJoin = 'round'; x.lineWidth = r * 0.24;
  const traco = (cor, ...p) => { x.strokeStyle = cor; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a * r, b * r) : x.moveTo(a * r, b * r))); x.stroke(); };
  if (tipo.startsWith('serra')) {
    x.drawImage(SERRAS[{ serra: 1, serraAco: 2, serraOuro: 3 }[tipo]], -r, -r, r * 2, r * 2);
    x.fillStyle = COR.fundo; x.beginPath(); x.arc(0, 0, r * 0.38, 0, 7); x.fill();
  } else if (tipo === 'escudo') {
    x.fillStyle = COR.ceu; x.beginPath(); x.moveTo(0, -r); x.lineTo(r * 0.8, -r * 0.6); x.quadraticCurveTo(r * 0.8, r * 0.5, 0, r); x.quadraticCurveTo(-r * 0.8, r * 0.5, -r * 0.8, -r * 0.6); x.fill();
  } else if (tipo === 'veloz') {
    traco(COR.folha, [-0.7, -0.7], [0, 0], [-0.7, 0.7]); traco(COR.folha, [0.1, -0.7], [0.8, 0], [0.1, 0.7]);
  } else if (tipo === 'leque') {
    for (const a of [-0.65, 0, 0.65]) { x.save(); x.rotate(a); traco(COR.sol, [0, 0.8], [0, -0.35]); x.fillStyle = COR.creme; x.beginPath(); x.arc(0, -r * 0.75, r * 0.2, 0, 7); x.fill(); x.restore(); }
  } else if (tipo === 'teleguiado') {
    x.strokeStyle = COR.coral; x.beginPath(); x.arc(0, 0, r * 0.62, 0, 7); x.stroke();
    for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); traco(COR.coral, [0, -0.9], [0, -0.45]); }
  } else if (tipo === 'raio') {
    x.fillStyle = COR.ceu; x.beginPath(); [[0.25, -1], [-0.65, 0.15], [-0.05, 0.15], [-0.25, 1], [0.65, -0.2], [0.05, -0.2]].forEach(([a, b]) => x.lineTo(a * r, b * r)); x.fill();
  } else if (tipo === 'explosao') {
    x.fillStyle = COR.coral; x.beginPath(); for (let i = 0; i < 20; i++) { const q = i % 2 ? 0.5 : 1, a = i * Math.PI / 10; x.lineTo(Math.cos(a) * r * q, Math.sin(a) * r * q); } x.fill();
    x.fillStyle = COR.sol; x.beginPath(); x.arc(0, 0, r * 0.36, 0, 7); x.fill();
  }
  x.restore();
}

// Desenhos oficiais dos presentes, carregados do endereco que o proprio TikTok informa.
let catalogo = [];
const desenhos = new Map();
function desenho(url) {
  if (!url) return null;
  let i = desenhos.get(url);
  if (!i) { i = new Image(); i.referrerPolicy = 'no-referrer'; i.onload = () => { i.ok = true; montarLegenda(); }; i.src = url; desenhos.set(url, i); }
  return i.ok ? i : null;
}
function encaixar(x, img, cx, cy, lado) {
  const e = lado / Math.max(img.naturalWidth, img.naturalHeight), l = img.naturalWidth * e, a = img.naturalHeight * e;
  x.drawImage(img, cx - l / 2, cy - a / 2, l, a);
}

let placar;
function montarLegenda() {
  const c = motor.config, itens = [
    { rot: `${c.curtidas.quantidade} likes`, hp: c.curtidas.hp, ic: 'serra' },
    { rot: 'Seguir', hp: c.seguir.hp, ic: 'escudo' },
    { rot: 'Compartilhe', hp: c.compartilhar.hp, ic: 'veloz' },
    ...[...c.presentes].sort((a, b) => a.moedas - b.moedas).map((p) => ({ moeda: p.moedas, hp: p.moedas * p.hpPorMoeda, ic: p.poder, img: desenho(ilustrar(catalogo, c.presentes, p)?.img) })),
  ];
  placar = novaTela(1080, 234);
  const x = placar.getContext('2d'), l = 1048 / itens.length;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  itens.forEach((it, i) => {
    const cx = 16 + l * (i + 0.5), ultimo = i === itens.length - 1;
    x.fillStyle = it.moeda ? tema.presente : tema.cartao; x.beginPath(); x.roundRect(cx - l / 2 + 3, 0, l - 6, 234, 14); x.fill();
    if (it.img) encaixar(x, it.img, cx, 46, 78);
    if (it.moeda) {
      const y = it.img ? 104 : 60;
      const t = it.moeda + (ultimo ? '+' : ''); x.font = fonte(27);
      const w = x.measureText(t).width + 30, ini = cx - w / 2;
      x.fillStyle = COR.sol; x.beginPath(); x.arc(ini + 11, y, 11, 0, 7); x.fill();
      x.fillStyle = '#a5540b'; x.beginPath(); x.arc(ini + 11, y, 5, 0, 7); x.fill();
      x.fillStyle = COR.creme; x.textAlign = 'left'; x.fillText(t, ini + 28, y + 1); x.textAlign = 'center';
    } else { x.fillStyle = COR.creme; x.font = fonte(25); x.fillText(it.rot, cx, 60, l - 14); }
    icone(x, it.ic, cx, 152, 28);
    x.fillStyle = COR.folha; x.font = fonte(28); x.fillText(`+${curto(it.hp)}`, cx, 209, l - 12);
  });
}

const fundo = novaTela(1080, 1920);
let tema = null;
function trocarTema() {
  const novo = escolherTema(motor.rodada, motor.config.arena.tema);
  if (novo === tema) return;
  tema = novo; COR.fundo = tema.fundo; document.body.style.background = document.documentElement.style.background = tema.fundo;
  const x = fundo.getContext('2d');
  x.fillStyle = tema.fundo; x.fillRect(0, 0, 1080, 1920);
  x.save(); x.beginPath(); x.rect(0, TOPO, 1080, 1920 - TOPO); x.clip();
  x.fillStyle = tema.arena; x.fillRect(0, TOPO, 1080, 1920 - TOPO);
  x.translate(540, TOPO + (1920 - TOPO) / 2); x.strokeStyle = tema.linha; x.fillStyle = tema.arena; x.lineWidth = 8;
  tema.chao(x); x.restore();
  montarLegenda();
}

// ---------- som ----------
let audio = null;
const acordar = () => { audio ??= new AudioContext(); audio.resume(); };
addEventListener('pointerdown', acordar); addEventListener('keydown', acordar);
try { acordar(); } catch {}
function nota(de, ate, dur, tipo = 'triangle', atraso = 0, vol = 1) {
  const v = Math.min(1, motor.config.arena.volume) * 0.25 * vol;
  if (!audio || audio.state !== 'running' || !v) return;
  const t = audio.currentTime + atraso, o = audio.createOscillator(), n = audio.createGain();
  o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  n.gain.setValueAtTime(v, t); n.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(n).connect(audio.destination); o.start(t); o.stop(t + dur);
}

// ---------- efeitos ----------
let numeros = [], pedacos = [], ondas = [], raios = [], destaques = [], tremor = 0, ultimaMorte = 0;
function consumir() {
  const agora = motor.tempo;
  for (const e of motor.avisos.splice(0)) {
    if (e.tipo === 'dano' || e.tipo === 'cura') {
      const cura = e.tipo === 'cura';
      if (cura || (e.valor >= 5 && numeros.length < 90)) numeros.push({ x: e.x + (Math.random() - 0.5) * 40, y: e.y, t: agora, txt: (cura ? '+' : '-') + curto(e.valor), cor: cura ? COR.folha : '#ff8a70', tam: cura ? 40 : 24 });
    } else if (e.tipo === 'morte') {
      const cor = fotos.get(e.j.id)?.cor || COR.creme;
      for (let i = 0; i < 9 && pedacos.length < 250; i++) { const a = Math.random() * 6.28, v = 80 + Math.random() * 240; pedacos.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: agora, cor, r: e.r * (0.12 + Math.random() * 0.16) }); }
      if (agora - ultimaMorte > 0.12) { nota(260, 90, 0.12, 'triangle', 0, 0.5); ultimaMorte = agora; }
    } else if (e.tipo === 'explosao') { ondas.push({ x: e.x, y: e.y, r: e.alcance, t: agora }); tremor = 18; nota(140, 30, 0.6, 'sawtooth'); }
    else if (e.tipo === 'raio') { raios.push({ p: e.pontos, t: agora }); nota(1400, 300, 0.1, 'square', 0, 0.3); }
    else if (e.tipo === 'destaque') { destaques.push({ ...e, t: null }); if (destaques.length > 12) destaques.splice(1, 1); nota(520, 780, 0.12); if (e.grande) nota(780, 1170, 0.2, 'triangle', 0.1); }
    else if (e.tipo === 'vitoria') [523, 659, 784, 1046].forEach((f, i) => nota(f, f, 0.3, 'triangle', i * 0.15));
    else if (e.tipo === 'rodada') { trocarTema(); numeros = []; pedacos = []; ondas = []; raios = []; }
  }
}

// ---------- desenho ----------
function desenharBola(j, agora) {
  const { r } = j, f = bola(j), serra = motor.ativa(j, 'serra');
  if (serra) { g.save(); g.translate(j.x, j.y); g.rotate(j.giro); const s = r * 1.2; g.drawImage(SERRAS[serra.nivel], -s, -s, s * 2, s * 2); g.restore(); }
  g.drawImage(f.c, j.x - r, j.y - r, r * 2, r * 2);
  g.lineWidth = Math.max(2.5, r * 0.07); g.strokeStyle = agora - j.golpe < 0.1 ? COR.coral : j.doou ? COR.sol : f.cor;
  g.beginPath(); g.arc(j.x, j.y, r - 1, 0, 7); g.stroke();
  if (j.escudoAte > agora) { g.lineWidth = 6; g.strokeStyle = COR.ceu; g.globalAlpha = j.escudoAte - agora < 1 ? 0.4 : 0.9; g.beginPath(); g.arc(j.x, j.y, r + 7, 0, 7); g.stroke(); g.globalAlpha = 1; }
  if (j.velozAte > agora) { g.lineWidth = 4; g.strokeStyle = COR.folha; const a = Math.atan2(-j.vy, -j.vx); g.beginPath(); g.arc(j.x, j.y, r + 13, a - 0.6, a + 0.6); g.stroke(); }
  const armas = ['leque', 'teleguiado', 'raio'].filter((t) => motor.ativa(j, t));
  armas.forEach((t, i) => icone(g, t, j.x + (i - (armas.length - 1) / 2) * r * 0.6, j.y - r * 0.62, Math.max(9, r * 0.24)));
  const tam = Math.max(17, r * 0.46);
  texto(curto(j.hp), j.x, j.y + (r > 52 ? -r * 0.02 : 1), tam, COR.creme, 'center', tam * 0.2);
  if (r > 52) texto(cortar(j.nome, r * 1.45, r * 0.24), j.x, j.y + r * 0.42, r * 0.24, COR.creme, 'center', r * 0.06);
}

function comoEntrar() {
  const c = motor.config, p = c.comentario.palavra;
  return `${p ? `Comente "${p}"` : 'Comente'} ou dê ${c.curtidas.paraEntrar} likes para entrar`;
}
function desenharPlacar() {
  if (motor.tempo % 12 < 7) texto('RODA BRABA', 28, 102, 50, COR.sol, 'left');
  else texto(cortar(comoEntrar(), 480, 30), 28, 102, 30, COR.creme, 'left');
  const s = Math.ceil(motor.restante);
  if (motor.config.rodada.minutos > 0) texto(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 600, 102, 62, s <= 30 && motor.fase === 'jogo' ? COR.coral : COR.creme);
  const n = motor.jogadores.size;
  texto(`${n} na roda`, 1052, 103, 38, COR.creme, 'right');
  g.drawImage(placar, 0, 145);
  const top = motor.ranking(3);
  for (let i = 0; i < 3; i++) {
    const x = 19 + i * 351, j = top[i];
    g.fillStyle = i ? tema.cartao : tema.lider; g.beginPath(); g.roundRect(x, 392, 340, 78, 39); g.fill();
    if (!j) { texto(`${i + 1}º lugar livre`, x + 170, 432, 26, tema.apagado); continue; }
    g.drawImage(bola(j).c, x + 6, 398, 66, 66);
    texto(`${i + 1}º ${cortar(j.nome, 195, 27)}`, x + 84, 417, 27, COR.creme, 'left');
    texto(curto(j.hp), x + 84, 448, 26, COR.folha, 'left');
    if (j.abates) texto(`${j.abates} ${j.abates === 1 ? 'abate' : 'abates'}`, x + 318, 448, 22, COR.sol, 'right');
  }
}

let alegria = [];
function desenharVitoria(agora) {
  g.fillStyle = 'rgba(6,24,23,.82)'; g.fillRect(0, TOPO, 1080, 1920 - TOPO);
  const j = motor.vencedor;
  if (!alegria.length) alegria = Array.from({ length: 70 }, () => ({ x: Math.random() * 1080, y: Math.random() * 1500, v: 120 + Math.random() * 180, c: [COR.sol, COR.coral, COR.folha, COR.ceu][Math.floor(Math.random() * 4)] }));
  for (const p of alegria) { g.fillStyle = p.c; g.save(); g.translate(p.x, TOPO + ((p.y + agora * p.v) % 1500)); g.rotate(agora * 3 + p.x); g.fillRect(-9, -5, 18, 10); g.restore(); }
  if (!j) { texto('Ninguém na roda', 540, 960, 80, COR.creme); }
  else {
    texto('Quem mandou na roda', 540, 620, 66, COR.sol);
    g.drawImage(bola(j).c, 340, 700, 400, 400); g.lineWidth = 14; g.strokeStyle = COR.sol; g.beginPath(); g.arc(540, 900, 200, 0, 7); g.stroke();
    texto(cortar(j.nome, 960, 84), 540, 1175, 84, COR.creme);
    texto(`${curto(j.hp)} de vida, ${j.abates} ${j.abates === 1 ? 'abate' : 'abates'}`, 540, 1255, 44, COR.folha);
  }
  texto(`Nova rodada em ${Math.max(0, Math.ceil(motor.fimVitoria - agora))}`, 540, 1350, 44, COR.creme);
  texto(comoEntrar(), 540, 1425, 46, COR.sol);
}

let antes = performance.now();
// Com a pagina escondida o navegador para de desenhar. Este relogio roda a parte e mantem a partida andando.
const relogio = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' })));
relogio.onmessage = () => {
  const agora = performance.now();
  if (agora - antes < 200) return; // a tela esta sendo desenhada normalmente
  let falta = Math.min(5, (agora - antes) / 1000); antes = agora;
  while (falta > 0) { motor.avancar(Math.min(0.1, falta)); falta -= 0.1; }
  consumir(); numeros = []; pedacos = []; ondas = []; raios = [];
  destaques = destaques.slice(-3);
};
function quadro(ms) {
  requestAnimationFrame(quadro);
  const dt = Math.max(0, Math.min(0.1, (ms - antes) / 1000)); antes = Math.max(antes, ms);
  motor.avancar(dt); consumir();
  const agora = motor.tempo;
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fundo, 0, 0);
  g.save(); g.beginPath(); g.rect(0, TOPO, 1080, 1920 - TOPO); g.clip(); g.translate(0, TOPO);
  if (tremor > 0.5) { g.translate((Math.random() - 0.5) * tremor, (Math.random() - 0.5) * tremor); tremor *= 0.88; }
  for (const j of [...motor.jogadores.values()].sort((a, b) => a.r - b.r)) desenharBola(j, agora);
  for (const t of motor.tiros) { g.lineWidth = t.alvo ? 9 : 7; g.lineCap = 'round'; g.strokeStyle = t.alvo ? COR.coral : COR.sol; g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x - t.vx * 0.045, t.y - t.vy * 0.045); g.stroke(); }
  raios = raios.filter((r) => agora - r.t < 0.25);
  for (const r of raios) for (const [larg, cor] of [[12, 'rgba(111,211,255,.45)'], [4, '#fff']]) {
    g.lineWidth = larg; g.strokeStyle = cor; g.beginPath();
    r.p.forEach(([x, y], i) => { if (!i) return g.moveTo(x, y); const [a, b] = r.p[i - 1]; g.lineTo((a + x) / 2 + (Math.random() - 0.5) * 40, (b + y) / 2 + (Math.random() - 0.5) * 40); g.lineTo(x, y); }); g.stroke();
  }
  ondas = ondas.filter((o) => agora - o.t < 0.6);
  for (const o of ondas) { const p = (agora - o.t) / 0.6; g.globalAlpha = 1 - p; g.lineWidth = 40 * (1 - p) + 4; g.strokeStyle = COR.sol; g.beginPath(); g.arc(o.x, o.y, o.r * Math.sqrt(p), 0, 7); g.stroke(); g.fillStyle = 'rgba(255,90,60,.35)'; g.fill(); g.globalAlpha = 1; }
  pedacos = pedacos.filter((p) => agora - p.t < 0.6);
  for (const p of pedacos) { p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - (agora - p.t) / 0.6; g.fillStyle = p.cor; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
  numeros = numeros.filter((n) => agora - n.t < 0.9);
  for (const n of numeros) { const p = (agora - n.t) / 0.9; g.globalAlpha = 1 - p * p; texto(n.txt, n.x, n.y - p * 60, n.tam, n.cor, 'center', 6); }
  g.globalAlpha = 1; g.restore();
  if (!motor.jogadores.size && motor.fase === 'jogo') {
    texto('A roda está aberta', 540, 1060, 84, COR.creme); texto(comoEntrar(), 540, 1150, 46, COR.sol);
  }
  const desde = agora - motor.inicio;
  if (motor.fase === 'jogo' && desde < 4) {
    g.globalAlpha = Math.min(1, desde * 3, (4 - desde) * 2);
    texto(tema.nome, 540, 900, 84, COR.sol, 'center', 16);
    g.globalAlpha = 1;
  }
  const d = destaques[0];
  if (d && motor.fase === 'jogo') {
    d.t ??= agora; const dura = destaques.length > 4 ? 0.8 : 2, p = agora - d.t;
    if (p > dura) destaques.shift();
    else {
      const y = TOPO + 70 + (p < 0.15 ? (1 - p / 0.15) * -60 : 0);
      g.fillStyle = d.grande ? COR.sol : COR.creme; g.beginPath(); g.roundRect(150, y - 46, 780, 92, 46); g.fill();
      g.drawImage(bola(d.j).c, 156, y - 40, 80, 80);
      texto(cortar(d.j.nome, 380, 34), 254, y - 17, 34, '#0b2624', 'left'); texto(cortar(d.texto, 380, 28), 254, y + 20, 28, '#3d4f2c', 'left');
      const presente = d.faixa && desenho(d.img || ilustrar(catalogo, motor.config.presentes, d.faixa)?.img);
      if (presente) encaixar(g, presente, 690, y, 84);
      texto(`+${curto(d.hp)}`, 900, y + 2, 48, '#0b5a34', 'right');
    }
  }
  if (motor.fase === 'vitoria') desenharVitoria(agora); else alegria = [];
  desenharPlacar();
}

// ---------- ligacao com o servidor ----------
await document.fonts.load('40px Lilita').catch(() => {});
trocarTema();
const fluxo = new EventSource('/eventos');
fluxo.addEventListener('live', (e) => motor.evento(JSON.parse(e.data)));
fluxo.addEventListener('config', (e) => {
  const nova = JSON.parse(e.data), mudou = nova.rodada.minutos !== motor.config.rodada.minutos;
  motor.config = nova; if (mudou) motor.restante = nova.rodada.minutos * 60;
  trocarTema(); montarLegenda();
});
fluxo.addEventListener('catalogo', (e) => { catalogo = JSON.parse(e.data); montarLegenda(); });
fluxo.addEventListener('jogo', (e) => { const { acao } = JSON.parse(e.data); acao === 'limpar' ? motor.limpar() : motor.novaRodada(true); });
requestAnimationFrame(quadro);
