import { CONFIG_PADRAO } from './config-padrao.js';
import { daFaixa, ilustrar } from './presentes.js';
import { TEMAS } from './temas.js';
const $ = (id) => document.getElementById(id);
async function api(rota, dados = {}) {
  const r = await fetch(`/api/${rota}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || 'O servidor não respondeu');
  return r.json();
}
const chamar = (...a) => api(...a).catch((e) => { $('status').dataset.e = 'erro'; $('status').textContent = e.message; });

const CAMPOS = [
  ['Rodada', [['rodada.minutos', 'Duração em minutos (0 = sem fim)'], ['rodada.vitoriaSegundos', 'Tela de vitória, em segundos']]],
  ['Arena', [['arena.tema', 'Cenário'], ['arena.maxJogadores', 'Máximo de jogadores'], ['arena.velocidade', 'Velocidade das bolinhas'], ['arena.volume', 'Volume dos sons (0 a 1)']]],
  ['Combate', [['combate.hpInicial', 'Vida inicial'], ['combate.danoToque', 'Dano por toque sem arma'], ['combate.intervaloToque', 'Segundos entre um toque e outro'], ['combate.rouboSerra', 'Vida roubada com serra (0,9 = 90%)'], ['combate.rouboTiro', 'Vida roubada com tiro e raio'], ['combate.limitePoderSegundos', 'Tempo máximo acumulado de poder']]],
  ['Comentar', [['comentario.palavra', 'Palavra para entrar (vazio = qualquer uma)'], ['comentario.esperaRenascer', 'Espera para voltar depois de morrer']]],
  ['Curtir', [['curtidas.paraEntrar', 'Curtidas para entrar na arena'], ['curtidas.quantidade', 'Curtidas por recompensa'], ['curtidas.hp', 'Vida ganha'], ['curtidas.serraSegundos', 'Segundos de serra'], ['curtidas.dano', 'Dano da serra']]],
  ['Seguir', [['seguir.hp', 'Vida ganha'], ['seguir.escudoSegundos', 'Segundos de escudo']]],
  ['Compartilhar', [['compartilhar.hp', 'Vida ganha'], ['compartilhar.velozSegundos', 'Segundos de velocidade'], ['compartilhar.esperaSegundos', 'Espera para valer de novo']]],
];
const PODERES = { serraAco: 'Serra de aço', serraOuro: 'Serra dourada', leque: 'Tiro em leque', teleguiado: 'Tiro teleguiado', raio: 'Raio em cadeia', explosao: 'Explosão' };
const ler = (o, c) => c.split('.').reduce((a, k) => a[k], o);
const gravar = (o, c, v) => { const p = c.split('.'), k = p.pop(); p.reduce((a, q) => a[q], o)[k] = v; };
let config = structuredClone(CONFIG_PADRAO);

function campo(caminho, rotulo) {
  if (caminho === 'arena.tema') {
    const s = document.createElement('select'); s.name = caminho;
    s.append(new Option('Trocar a cada rodada', ''), ...TEMAS.map((t) => new Option(t.nome, t.id))); s.value = ler(config, caminho); return s;
  }
  const v = ler(config, caminho), i = document.createElement('input');
  i.name = caminho; i.value = v; i.setAttribute('aria-label', rotulo);
  if (typeof v === 'number') Object.assign(i, { type: 'number', min: 0, step: 'any', required: true });
  return i;
}
let catalogo = [];
// Linha com o desenho que representa a faixa na tela do jogo.
function linhaDesenho(p, i) {
  const tr = document.createElement('tr'), td = document.createElement('td'), d = document.createElement('div'), img = document.createElement('img'), s = document.createElement('select');
  td.colSpan = 5; d.className = 'desenho'; img.alt = ''; img.referrerPolicy = 'no-referrer';
  s.name = `presentes.${i}.presenteId`; s.setAttribute('aria-label', `Desenho de ${PODERES[p.poder]}`);
  s.append(new Option('Desenho automático', ''), ...daFaixa(catalogo, config.presentes, p).map((g) => new Option(`${g.nome} (${g.moedas})`, g.id)));
  s.value = p.presenteId; if (s.selectedIndex < 0) s.value = '';
  const ver = () => { const g = ilustrar(catalogo, config.presentes, { ...p, presenteId: s.value }); img.hidden = !g; if (g) img.src = g.img; };
  s.onchange = ver; ver(); d.append(img, s); td.append(d); tr.append(td); return tr;
}
function montar() {
  $('desenhos').textContent = catalogo.length ? `${catalogo.length} desenhos oficiais carregados. O escolhido aparece na tela; qualquer presente da mesma faixa de preço dá o mesmo poder.` : 'Os desenhos oficiais aparecem depois que você conectar a uma live pela primeira vez.';
  $('campos').replaceChildren(...CAMPOS.flatMap(([titulo, itens]) => {
    const h = document.createElement('h3'); h.textContent = titulo;
    return [h, ...itens.map(([c, r]) => { const l = document.createElement('label'); l.className = 'campo'; const s = document.createElement('span'); s.textContent = r; l.append(s, campo(c, r)); return l; })];
  }));
  $('presentes').replaceChildren(...config.presentes.flatMap((p, i) => {
    const tr = document.createElement('tr'), t = document.createElement('td'); t.textContent = PODERES[p.poder]; tr.append(t);
    for (const k of ['moedas', 'hpPorMoeda', 'segundos', 'dano']) { const td = document.createElement('td'); td.append(campo(`presentes.${i}.${k}`, `${PODERES[p.poder]}: ${k}`)); tr.append(td); }
    return catalogo.length ? [tr, linhaDesenho(p, i)] : [tr];
  }));
}
montar();

const TESTES = [['Comentar', { tipo: 'comentario' }], ['50 curtidas', { tipo: 'curtida', quantidade: 50 }], ['Seguir', { tipo: 'seguir' }], ['Compartilhar', { tipo: 'compartilhar' }],
  ...[['Rosa', 1], ['Mãos fazendo coração', 5], ['Rosa grande', 10], ['Perfume', 20], ['Rosquinha', 30], ['Presente grande', 99]].map(([nome, moedas]) => [`${nome} (${moedas})`, { tipo: 'presente', nome, moedas }])];
$('testes').append(...TESTES.map(([r, d]) => { const b = document.createElement('button'); b.textContent = r; b.onclick = () => chamar('teste', { ...d, novo: $('outros').checked }); return b; }));

try { $('usuario').value = localStorage.getItem('usuario') || ''; } catch {}
$('conectar').onsubmit = (e) => { e.preventDefault(); try { localStorage.setItem('usuario', $('usuario').value); } catch {} chamar('conectar', { usuario: $('usuario').value }); };
$('desconectar').onclick = () => chamar('desconectar');
$('bots').onclick = () => chamar('bots');
$('simular').onclick = () => chamar('simular', { ligado: $('simular').getAttribute('aria-pressed') !== 'true' });
$('reiniciar').onclick = () => chamar('jogo', { acao: 'reiniciar' });
$('limpar').onclick = () => chamar('jogo', { acao: 'limpar' });
async function salvar(nova) {
  try { config = await api('config', nova); montar(); $('salvo').textContent = 'Regras salvas. O jogo já está usando.'; }
  catch (e) { $('salvo').textContent = `Não foi possível salvar: ${e.message}`; }
}
$('regras').onsubmit = (e) => {
  e.preventDefault(); const nova = structuredClone(config);
  for (const i of e.target.querySelectorAll('input, select')) gravar(nova, i.name, i.type === 'number' ? Number(i.value) : i.value);
  salvar(nova);
};
$('padrao').onclick = () => salvar(CONFIG_PADRAO);

const FRASE = { comentario: () => 'comentou', curtida: (e) => `curtiu ${e.quantidade}x`, seguir: () => 'seguiu', compartilhar: () => 'compartilhou', presente: (e) => `enviou ${e.nome} x${e.quantidade} (${e.moedas} ${e.moedas === 1 ? 'moeda' : 'moedas'})` };
const fluxo = new EventSource('/eventos');
fluxo.addEventListener('status', (e) => { const s = JSON.parse(e.data); $('status').dataset.e = s.estado; $('status').textContent = s.texto; });
fluxo.addEventListener('simulador', (e) => { const { ligado } = JSON.parse(e.data); $('simular').setAttribute('aria-pressed', ligado); $('simular').textContent = ligado ? 'Parar simulação' : 'Simular uma live'; });
fluxo.addEventListener('config', (e) => { if ($('regras').contains(document.activeElement)) return; config = JSON.parse(e.data); montar(); });
fluxo.addEventListener('catalogo', (e) => { catalogo = JSON.parse(e.data); if (!$('regras').contains(document.activeElement)) montar(); });
fluxo.addEventListener('live', (e) => {
  const ev = JSON.parse(e.data), li = document.createElement('li'); li.textContent = `${ev.usuario.nome} ${FRASE[ev.tipo]?.(ev) || ev.tipo}`;
  $('log').prepend(li); while ($('log').children.length > 60) $('log').lastChild.remove();
});
fluxo.onerror = () => { $('status').dataset.e = 'erro'; $('status').textContent = 'O servidor do jogo parou. Abra o iniciar.bat de novo.'; };
