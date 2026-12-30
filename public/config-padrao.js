// Valores iniciais do jogo. O que voce mudar no painel fica salvo em config.json.
export const CONFIG_PADRAO = {
  rodada: { minutos: 8, vitoriaSegundos: 12 }, // minutos 0 = rodada sem fim
  arena: { tema: '', maxJogadores: 300, velocidade: 155, volume: 0.4 },
  combate: { hpInicial: 300, danoToque: 1.5, intervaloToque: 0.4, rouboSerra: 0.9, rouboTiro: 0.5, limitePoderSegundos: 180 },
  comentario: { palavra: '', esperaRenascer: 10 }, // palavra vazia = qualquer comentario entra
  curtidas: { paraEntrar: 5, quantidade: 50, hp: 50, serraSegundos: 5, dano: 6 },
  seguir: { hp: 300, escudoSegundos: 5 },
  compartilhar: { hp: 200, velozSegundos: 10, esperaSegundos: 60 },
  // Cada presente cai na maior faixa que ele alcanca. HP = moedas x hpPorMoeda.
  presentes: [
    { moedas: 1,  hpPorMoeda: 1000, poder: 'serraAco',   segundos: 15, dano: 12, presenteId: '' },
    { moedas: 5,  hpPorMoeda: 1100, poder: 'serraOuro',  segundos: 20, dano: 25, presenteId: '' },
    { moedas: 10, hpPorMoeda: 1200, poder: 'leque',      segundos: 20, dano: 30, presenteId: '' },
    { moedas: 20, hpPorMoeda: 1300, poder: 'teleguiado', segundos: 20, dano: 70, presenteId: '' },
    { moedas: 30, hpPorMoeda: 1400, poder: 'raio',       segundos: 20, dano: 90, presenteId: '' },
    { moedas: 99, hpPorMoeda: 1500, poder: 'explosao',   segundos: 0,  dano: 600, presenteId: '' },
  ],
};

// Mistura valores recebidos com o padrao, aceitando so campos conhecidos e do tipo certo.
export function mesclar(padrao, novo) {
  if (Array.isArray(padrao)) return padrao.map((p, i) => mesclar(p, novo?.[i]));
  if (padrao && typeof padrao === 'object') {
    return Object.fromEntries(Object.keys(padrao).map((k) => [k, mesclar(padrao[k], novo?.[k])]));
  }
  if (typeof padrao === 'number') {
    return typeof novo === 'number' && Number.isFinite(novo) && novo >= 0 ? novo : padrao;
  }
  return typeof novo === typeof padrao ? novo : padrao;
}
