// Arenas do jogo. Para criar outra, copie um bloco, mude o nome, as cores e o desenho do chao.
// O desenho recebe o contexto (x) com o centro da arena em 0,0. A arena mede 1080 x 1436.
const T = Math.PI * 2;
const circulo = (x, r, a = 0, b = 0) => { x.beginPath(); x.arc(a, b, r, 0, T); };
const repetir = (x, n, f) => { for (let i = 0; i < n; i++) { x.save(); x.rotate((i / n) * T); f(i); x.restore(); } };
const sorte = (semente) => () => ((semente = (semente * 16807) % 2147483647) / 2147483647); // sempre o mesmo desenho

export const TEMAS = [
  {
    id: 'roda', nome: 'A Grande Roda',
    fundo: '#0b2624', arena: '#12403c', linha: '#1d5750', cartao: '#113b37', presente: '#17504a', lider: '#5a4310', apagado: '#8fb3ab',
    chao(x) {
      for (const r of [120, 300, 480]) { circulo(x, r); x.stroke(); }
      repetir(x, 16, () => { x.beginPath(); x.moveTo(300, 0); x.lineTo(480, 0); x.stroke(); });
    },
  },
  {
    id: 'forja', nome: 'Forja em Brasa',
    fundo: '#200d09', arena: '#411a12', linha: '#73291a', cartao: '#38160f', presente: '#552013', lider: '#7a4a0c', apagado: '#c79a8b',
    chao(x) {
      const s = sorte(11);
      repetir(x, 11, () => {
        x.lineWidth = 16; x.lineJoin = 'round'; let r = 150, a = 0; x.beginPath(); x.moveTo(r, 0);
        const quebras = [];
        while (r < 900) { r += 70 + s() * 60; a += (s() - 0.5) * 0.28; quebras.push([Math.cos(a) * r, Math.sin(a) * r]); x.lineTo(...quebras.at(-1)); }
        x.stroke(); x.lineWidth = 8;
        const [bx, by] = quebras[2]; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + 90, by + 70 * (s() > 0.5 ? 1 : -1)); x.stroke();
      });
      x.lineWidth = 18; x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(Math.cos((i / 6) * T) * 150, Math.sin((i / 6) * T) * 150); x.closePath(); x.fill(); x.stroke();
      for (let i = 0; i < 60; i++) { x.fillStyle = '#8f3a1c'; circulo(x, 4 + s() * 7, (s() - 0.5) * 1040, (s() - 0.5) * 1400); x.fill(); }
    },
  },
  {
    id: 'gelo', nome: 'Lago Congelado',
    fundo: '#0a2030', arena: '#164761', linha: '#2a6c8d', cartao: '#123a50', presente: '#1b536f', lider: '#6a5215', apagado: '#a3c6d6',
    chao(x) {
      x.lineCap = 'round'; x.lineWidth = 16;
      repetir(x, 6, () => {
        x.beginPath(); x.moveTo(0, 0); x.lineTo(500, 0);
        for (const [p, t] of [[170, 80], [290, 130], [400, 80]]) for (const l of [-1, 1]) { x.moveTo(p, 0); x.lineTo(p + t * 0.6, l * t); }
        x.stroke();
      });
      x.lineWidth = 8; x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(Math.cos((i / 6) * T) * 110, Math.sin((i / 6) * T) * 110); x.closePath(); x.stroke();
      for (const [a, b] of [[-430, -590], [430, -590], [-430, 590], [430, 590]]) { x.save(); x.translate(a, b); repetir(x, 6, () => { x.beginPath(); x.moveTo(0, 0); x.lineTo(66, 0); x.stroke(); }); x.restore(); }
    },
  },
  {
    id: 'deserto', nome: 'Dunas do Meio-Dia',
    fundo: '#2a1806', arena: '#734717', linha: '#956126', cartao: '#4b2e0e', presente: '#653f14', lider: '#8a5a05', apagado: '#dcbf96',
    chao(x) {
      x.save(); x.translate(0, -330); x.fillStyle = '#956126'; circulo(x, 130); x.fill();
      repetir(x, 18, (i) => { x.beginPath(); x.moveTo(165, -16); x.lineTo(i % 2 ? 215 : 265, 0); x.lineTo(165, 16); x.fill(); }); x.restore();
      x.lineWidth = 12;
      for (let k = 0; k < 7; k++) { x.beginPath(); for (let i = -560; i <= 560; i += 20) x.lineTo(i, 60 + k * 100 + Math.sin(i / 150 + k * 1.7) * 38); x.stroke(); }
    },
  },
  {
    id: 'cogumelos', nome: 'Clareira dos Cogumelos',
    fundo: '#190f2b', arena: '#33235a', linha: '#50388a', cartao: '#291b49', presente: '#402c70', lider: '#6b4d10', apagado: '#b9a8dc',
    chao(x) {
      const cogumelo = (e) => {
        x.save(); x.scale(e, e); x.fillStyle = '#463079'; x.beginPath(); x.roundRect(-20, -6, 40, 82, 16); x.fill();
        x.fillStyle = '#5d429e'; x.beginPath(); x.arc(0, 0, 78, Math.PI, 0); x.quadraticCurveTo(0, 32, -78, 0); x.fill();
        x.fillStyle = '#7f62c4'; for (const [a, b, r] of [[-38, -26, 11], [4, -48, 14], [42, -22, 9]]) { circulo(x, r, a, b); x.fill(); } x.restore();
      };
      for (let i = 0; i < 12; i++) { const a = (i / 12) * T - Math.PI / 2; x.save(); x.translate(Math.cos(a) * 400, Math.sin(a) * 540); cogumelo(i % 2 ? 0.8 : 1.15); x.restore(); }
      x.setLineDash([26, 26]); x.beginPath(); x.ellipse(0, 0, 250, 340, 0, 0, T); x.stroke(); x.setLineDash([]);
    },
  },
  {
    id: 'abismo', nome: 'Redemoinho Profundo',
    fundo: '#060d20', arena: '#112552', linha: '#22438a', cartao: '#0f1f45', presente: '#193368', lider: '#655015', apagado: '#9db3e0',
    chao(x) {
      x.lineCap = 'round';
      repetir(x, 5, () => { for (let t = 0; t < 60; t++) { const p = (k) => { const r = 50 + k * 14, a = k * 0.075; return [Math.cos(a) * r, Math.sin(a) * r]; }; x.lineWidth = 6 + t * 0.5; x.beginPath(); x.moveTo(...p(t)); x.lineTo(...p(t + 1)); x.stroke(); } });
      const s = sorte(5); x.lineWidth = 6; for (let i = 0; i < 26; i++) { circulo(x, 8 + s() * 20, (s() - 0.5) * 1000, (s() - 0.5) * 1380); x.stroke(); }
    },
  },
];

export const escolherTema = (rodada, fixo) => TEMAS.find((t) => t.id === fixo) || TEMAS[rodada % TEMAS.length];
