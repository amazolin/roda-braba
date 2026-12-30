// Liga a live ao jogo. Traduz os eventos da biblioteca para um formato simples.
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

const foto = (img) => (img?.urlList || img?.url_list || img?.url || []).find?.((u) => /^https:/.test(u)) || '';

// A biblioteca ja mudou nomes de campos entre versoes, por isso as alternativas.
export function usuario(u) {
  const id = String(u?.id || u?.userId || u?.displayId || u?.uniqueId || '');
  if (!id || id === '0') return null;
  return { id, nome: u.nickname || u.displayId || u.uniqueId || 'anônimo', foto: foto(u.avatarThumb || u.profilePicture || u.avatarMedium) };
}

// Lista de presentes da live, com o desenho oficial hospedado pelo TikTok.
export function lerCatalogo(lista) {
  return (Array.isArray(lista) ? lista : []).map((g) => ({
    id: String(g.id), nome: String(g.name || 'Presente'), moedas: Number(g.diamond_count ?? g.diamondCount) || 0, img: foto(g.image) || foto(g.icon),
  })).filter((g) => g.moedas > 0 && g.img);
}

// Presentes em sequencia chegam varias vezes com o total acumulado: conta so a diferenca.
export function criarContadorPresentes() {
  const vistos = new Map();
  return (d) => {
    const g = d.gift || d.giftDetails || {};
    const total = Math.max(1, Number(d.repeatCount) || 1);
    if (Number(g.type ?? g.giftType) !== 1) return total;
    const chave = `${d.user?.id || d.user?.userId}:${d.giftId}:${d.groupId}`;
    const antes = vistos.get(chave) || 0;
    vistos.set(chave, Math.max(antes, total));
    if (vistos.size > 5000) vistos.delete(vistos.keys().next().value);
    return Math.max(0, total - antes);
  };
}

export function criarConexao({ aoEvento, aoStatus, aoCatalogo }) {
  let conexao = null, nome = '', timer = null, tentativa = 0;

  function parar() {
    clearTimeout(timer);
    const velha = conexao; conexao = null; nome = ''; tentativa = 0;
    try { Promise.resolve(velha?.disconnect()).catch(() => {}); } catch {}
  }

  async function abrir() {
    const c = new TikTokLiveConnection(nome, { processInitialData: false, apiKey: process.env.EULER_API_KEY || undefined });
    conexao = c;
    const contar = criarContadorPresentes(), repetidos = new Set();
    const ligar = (evento, traduz) => c.on(evento, (d) => {
      if (conexao !== c) return;
      const msg = d.common?.msgId;
      if (msg && msg !== '0') {
        if (repetidos.has(msg)) return;
        repetidos.add(msg);
        if (repetidos.size > 5000) repetidos.delete(repetidos.values().next().value);
      }
      const u = usuario(d.user);
      if (!u) return;
      const ev = traduz(d);
      if (ev) aoEvento({ ...ev, usuario: u });
    });
    ligar(WebcastEvent.CHAT, (d) => ({ tipo: 'comentario', texto: d.content ?? d.comment ?? '' }));
    ligar(WebcastEvent.LIKE, (d) => ({ tipo: 'curtida', quantidade: Number(d.count ?? d.likeCount) || 1 }));
    ligar(WebcastEvent.FOLLOW, () => ({ tipo: 'seguir' }));
    ligar(WebcastEvent.SHARE, () => ({ tipo: 'compartilhar' }));
    ligar(WebcastEvent.GIFT, (d) => {
      const quantidade = contar(d), g = d.gift || d.giftDetails || {};
      return quantidade ? { tipo: 'presente', quantidade, nome: g.name || g.giftName || 'Presente', moedas: Number(g.diamondCount) || 1, presenteId: String(d.giftId || g.id || ''), img: foto(g.image) || foto(g.icon) } : null;
    });
    c.on(ControlEvent.ERROR, (e) => console.error('[tiktok]', e?.info || '', e?.exception?.message || e?.message || ''));
    c.on(ControlEvent.DISCONNECTED, () => { if (conexao === c) repetir('A conexão caiu.'); });
    c.on(WebcastEvent.STREAM_END, () => { if (conexao === c) { parar(); aoStatus({ estado: 'desligado', texto: 'A live terminou.' }); } });
    try {
      await c.connect();
      if (conexao !== c) return void c.disconnect();
      tentativa = 0;
      aoStatus({ estado: 'ligado', texto: `Conectado a @${nome}` });
      c.fetchAvailableGifts().then((l) => aoCatalogo(lerCatalogo(l))).catch((e) => console.warn('[presentes] lista indisponível:', e?.message || e));
    } catch (e) {
      if (conexao !== c) return;
      const motivo = e?.message || String(e);
      console.error('[tiktok]', motivo);
      if (/limited_audience/i.test(motivo)) {
        parar(); aoStatus({ estado: 'erro', texto: 'Essa live está com público restrito. No TikTok, mude o público da live para "Todos" e conecte de novo.' });
      } else if (/offline|not found|isn't online/i.test(`${e?.name} ${motivo}`)) {
        parar(); aoStatus({ estado: 'erro', texto: 'Essa conta não está ao vivo agora. Inicie a live e conecte de novo.' });
      } else repetir(`Falha: ${motivo}`);
    }
  }

  function repetir(motivo) {
    clearTimeout(timer);
    if (++tentativa > 8) { parar(); aoStatus({ estado: 'erro', texto: `${motivo} Desisti depois de 8 tentativas.` }); return; }
    const s = Math.min(60, 5 * 2 ** (tentativa - 1));
    aoStatus({ estado: 'conectando', texto: `${motivo} Nova tentativa em ${s} s.` });
    timer = setTimeout(abrir, s * 1000);
  }

  return {
    conectar(entrada) {
      const m = String(entrada).trim().match(/(?:tiktok\.com\/)?@?([\w.]{2,30})(?:\/live)?(?:\?.*)?$/i);
      if (!m) return aoStatus({ estado: 'erro', texto: 'Nome de usuário inválido.' });
      parar(); nome = m[1];
      aoStatus({ estado: 'conectando', texto: `Conectando a @${nome}...` });
      abrir();
    },
    desconectar() { parar(); aoStatus({ estado: 'desligado', texto: 'Desconectado.' }); },
  };
}
