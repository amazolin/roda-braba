// Escolhe qual presente do TikTok ilustra cada faixa de preco.
// Presentes conhecidos vem primeiro; o nome muda conforme o idioma, por isso o id tambem conta.
const PREFERIDOS = [
  { id: '5655', nome: /^(rose|rosa)$/i }, { id: '5487', nome: /finger heart|fazendo cora/i }, { id: '8913', nome: /^rosa$/i },
  { id: '5658', nome: /perfume/i }, { id: '5879', nome: /doughnut|donut|rosquinha/i }, { id: '5659', nome: /paper crane|tsuru/i },
];

export function daFaixa(catalogo, faixas, faixa) {
  const teto = Math.min(Infinity, ...faixas.map((f) => f.moedas).filter((m) => m > faixa.moedas));
  return catalogo.filter((p) => p.moedas >= faixa.moedas && p.moedas < teto).sort((a, b) => a.moedas - b.moedas);
}

export function ilustrar(catalogo, faixas, faixa) {
  const lista = daFaixa(catalogo, faixas, faixa).filter((p) => p.img);
  const escolhido = lista.find((p) => p.id === faixa.presenteId);
  if (escolhido) return escolhido;
  const exatos = lista.filter((p) => p.moedas === lista[0].moedas);
  return PREFERIDOS.map((q) => exatos.find((p) => p.id === q.id)).find(Boolean)
    || PREFERIDOS.map((q) => exatos.find((p) => q.nome.test(p.nome))).find(Boolean) || exatos[0] || null;
}
