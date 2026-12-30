import test from 'node:test';
import assert from 'node:assert/strict';
import { Motor } from '../public/motor.js';
import { CONFIG_PADRAO, mesclar } from '../public/config-padrao.js';
import { TEMAS, escolherTema } from '../public/temas.js';
import { ilustrar } from '../public/presentes.js';
import { criarContadorPresentes, lerCatalogo, usuario } from '../tiktok.js';

const u = (id) => ({ id: String(id), nome: `J${id}` });
const novo = () => new Motor(structuredClone(CONFIG_PADRAO));
const hp = (m, id) => m.jogadores.get(String(id))?.hp;

test('comentario entra com a vida inicial', () => { const m = novo(); m.evento({ tipo: 'comentario', usuario: u(1) }); assert.equal(hp(m, 1), 300); });
test('50 curtidas valem 50 de vida, mesmo em pedacos', () => {
  const m = novo(); for (let i = 0; i < 4; i++) m.evento({ tipo: 'curtida', quantidade: 12, usuario: u(1) });
  assert.equal(hp(m, 1), 300); m.evento({ tipo: 'curtida', quantidade: 2, usuario: u(1) }); assert.equal(hp(m, 1), 350);
});
test('presentes seguem a tabela', () => {
  for (const [moedas, ganho] of [[1, 1000], [5, 5500], [10, 12000], [20, 26000], [30, 42000], [99, 148500]]) {
    const m = novo(); m.evento({ tipo: 'presente', moedas, quantidade: 1, usuario: u(1) }); assert.equal(hp(m, 1), 300 + ganho);
  }
});
test('seguir so vale uma vez', () => { const m = novo(); for (let i = 0; i < 3; i++) m.evento({ tipo: 'seguir', usuario: u(1) }); assert.equal(hp(m, 1), 600);
  m.novaRodada(); m.evento({ tipo: 'seguir', usuario: u(1) }); assert.equal(m.jogadores.size, 0); });
test('sequencia de presentes nao conta em dobro', () => {
  const c = criarContadorPresentes(), d = (repeatCount, repeatEnd = 0) => ({ user: { id: '9' }, giftId: '1', groupId: 'a', repeatCount, repeatEnd, gift: { type: 1 } });
  assert.deepEqual([c(d(1)), c(d(3)), c(d(5)), c(d(5, 1))], [1, 2, 2, 0]);
});
test('usuario aceita os dois formatos da biblioteca', () => {
  assert.equal(usuario({ id: '7', nickname: 'Bia', avatarThumb: { urlList: ['https://a/b.webp'] } }).foto, 'https://a/b.webp');
  assert.equal(usuario({ userId: '8', nickname: 'Caio' }).id, '8');
});
test('config invalida volta ao padrao', () => { const c = mesclar(CONFIG_PADRAO, { combate: { hpInicial: 'x', danoToque: 7 } }); assert.equal(c.combate.hpInicial, 300); assert.equal(c.combate.danoToque, 7); });
test('arena cheia: presente entra, comentario espera', () => {
  const m = novo(); m.config.arena.maxJogadores = 5; for (let i = 0; i < 9; i++) m.evento({ tipo: 'comentario', usuario: u(i) });
  assert.equal(m.jogadores.size, 5); m.evento({ tipo: 'presente', moedas: 1, usuario: u(99) }); assert.ok(m.jogadores.has('99')); assert.equal(m.jogadores.size, 5);
});
test('rodada termina, tem vencedor e recomeca', () => {
  const m = novo(); m.config.rodada.minutos = 0.05; m.restante = 3; for (let i = 0; i < 10; i++) m.evento({ tipo: 'comentario', usuario: u(i) });
  for (let i = 0; i < 200; i++) m.passo(1 / 60); assert.equal(m.fase, 'vitoria'); assert.ok(m.vencedor);
  for (let i = 0; i < 800; i++) m.passo(1 / 60); assert.equal(m.fase, 'jogo'); assert.equal(m.jogadores.size, 0);
});
test('300 jogadores com armas: tudo dentro da arena e sem numero invalido', () => {
  const m = novo(); for (let i = 0; i < 300; i++) { m.evento({ tipo: 'comentario', usuario: u(i) }); if (i % 10 === 0) m.evento({ tipo: 'presente', moedas: [1, 5, 10, 20, 30, 99][(i / 10) % 6], usuario: u(i) }); }
  for (let i = 0; i < 1800; i++) { m.passo(1 / 60); m.avisos.length = 0; }
  for (const j of m.jogadores.values()) assert.ok(Number.isFinite(j.x + j.y + j.hp + j.r) && j.x >= -5 && j.x <= 1085 && j.y >= -5 && j.y <= 1495);
});
test('desenhos: le a lista do TikTok e escolhe pelo preco', () => {
  const g = (id, name, diamond_count) => ({ id, name, diamond_count, image: { url_list: [`https://x/${id}.webp`] } });
  const cat = lerCatalogo([g(1, 'GG', 1), g(5655, 'Rose', 1), g(7, 'Perfume', 20), g(8, 'Outro', 25), g(9, 'Gratis', 0)]), f = CONFIG_PADRAO.presentes;
  assert.equal(cat.length, 4);
  assert.equal(ilustrar(cat, f, f[0]).nome, 'Rose');
  assert.equal(ilustrar(cat, f, { ...f[0], presenteId: '1' }).nome, 'GG');
  assert.equal(ilustrar(cat, f, f[3]).nome, 'Perfume');
  assert.equal(ilustrar(cat, f, f[1]), null);
});
test('5 curtidas colocam na arena; 4 nao', () => {
  const m = novo(); m.evento({ tipo: 'curtida', quantidade: 4, usuario: u(1) }); assert.equal(hp(m, 1), undefined);
  m.evento({ tipo: 'curtida', quantidade: 1, usuario: u(1) }); assert.equal(hp(m, 1), 300);
});
test('compartilhar nao coloca na arena; seguir coloca com bonus', () => {
  const m = novo(); m.evento({ tipo: 'compartilhar', usuario: u(1) }); assert.equal(m.jogadores.size, 0);
  m.evento({ tipo: 'seguir', usuario: u(1) }); assert.equal(hp(m, 1), 600);
});
test('o que chega na tela de vitoria vale para a proxima rodada', () => {
  const m = novo(); for (let i = 0; i < 5; i++) m.evento({ tipo: 'comentario', usuario: u(i) }); m.restante = 0.01; m.passo(1 / 60); assert.equal(m.fase, 'vitoria');
  m.evento({ tipo: 'comentario', usuario: u(1) }); m.evento({ tipo: 'curtida', quantidade: 5, usuario: u(2) }); m.evento({ tipo: 'seguir', usuario: u(3) }); m.evento({ tipo: 'presente', moedas: 1, usuario: u(4) });
  for (let i = 0; i < 721 && m.fase === 'vitoria'; i++) m.passo(1 / 60);
  assert.deepEqual([...m.jogadores.keys()].sort(), ['1', '2', '3', '4']); assert.equal(hp(m, 4), 1300);
});
test('a arena muda a cada rodada, ou fica fixa se escolhida', () => {
  const m = novo(), vistos = []; for (let i = 0; i <= TEMAS.length; i++) { vistos.push(escolherTema(m.rodada, '').id); m.novaRodada(); }
  assert.equal(new Set(vistos).size, TEMAS.length); assert.equal(vistos[0], vistos.at(-1)); assert.equal(escolherTema(3, 'gelo').id, 'gelo');
});
