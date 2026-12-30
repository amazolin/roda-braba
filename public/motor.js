// Regras e fisica do jogo. Nao desenha nada, entao roda tambem nos testes.
const PASSO = 1 / 60;
const RAIO_BASE = 34;

export class Motor {
  constructor(config, { largura = 1080, altura = 1490, aleatorio = Math.random } = {}) {
    this.config = config;
    this.l = largura; this.a = altura; this.rnd = aleatorio;
    this.jogadores = new Map();   // id -> bolinha viva
    this.mortos = new Map();      // id -> hora em que morreu
    this.seguiram = new Set();
    this.compartilhou = new Map();
    this.curtidas = new Map();
    this.curtidasFora = new Map(); // curtidas de quem ainda nao esta na arena
    this.seguirGuardado = new Set(); // seguiu com a arena lotada: ganha o bonus quando entrar
    this.fila = [];                // o que chega na tela de vitoria vale para a proxima rodada
    this.tiros = [];
    this.avisos = [];             // fila de efeitos para o visual consumir
    this.contatos = new Map();
    this.tempo = 0; this.sobra = 0; this.escala = 1.6; this.proximoN = 1;
    this.rodada = -1;
    this.novaRodada(false);
  }

  avisar(tipo, dados) { if (this.avisos.length < 400) this.avisos.push({ tipo, ...dados }); }

  novaRodada(manter = false) {
    const antigos = manter ? [...this.jogadores.values()] : [];
    this.jogadores.clear(); this.mortos.clear(); this.tiros = []; this.contatos.clear(); this.curtidas.clear(); this.curtidasFora.clear();
    this.vencedor = null; this.fase = 'jogo'; this.rodada++; this.inicio = this.tempo;
    this.restante = this.config.rodada.minutos * 60;
    for (const j of antigos) this.entrar(j);
    this.avisar('rodada', {});
    for (const ev of this.fila.splice(0)) this.evento(ev);
  }

  limpar() { this.fila = []; this.novaRodada(false); }

  // Entra ou volta por comentario ou curtidas. Depois de morrer, precisa esperar um pouco.
  participar(u) {
    if (this.jogadores.has(u.id)) return this.entrar(u);
    const morte = this.mortos.get(u.id);
    if (morte !== undefined && this.tempo - morte < this.config.comentario.esperaRenascer) return null;
    const j = this.entrar(u);
    if (!j) return null;
    this.curtidasFora.delete(u.id);
    if (this.seguirGuardado.delete(u.id)) this.evento({ tipo: 'seguir', usuario: u });
    return j;
  }

  // ---------- eventos da live ----------
  evento(ev) {
    if (!ev?.usuario?.id) return;
    if (this.fase !== 'jogo') { if (ev.tipo === 'presente' || this.fila.length < 2000) this.fila.push(ev); return; }
    const c = this.config, u = ev.usuario;
    if (ev.tipo === 'comentario') {
      const palavra = c.comentario.palavra.trim().toLowerCase();
      if (palavra && !(ev.texto || '').toLowerCase().includes(palavra)) return;
      this.participar(u);
    } else if (ev.tipo === 'curtida') {
      const novas = Math.max(0, ev.quantidade || 1);
      if (!this.jogadores.has(u.id)) {
        const fora = (this.curtidasFora.get(u.id) || 0) + novas;
        this.curtidasFora.set(u.id, fora);
        if (fora >= Math.max(1, c.curtidas.paraEntrar)) this.participar(u);
      }
      const total = (this.curtidas.get(u.id) || 0) + novas;
      const meta = Math.max(1, c.curtidas.quantidade);
      const vezes = Math.floor(total / meta), j = this.jogadores.get(u.id);
      this.curtidas.set(u.id, j ? total % meta : total);
      if (!vezes || !j) return;
      this.curar(j, c.curtidas.hp * vezes);
      this.armar(j, 'serra', 1, c.curtidas.serraSegundos * vezes, c.curtidas.dano);
    } else if (ev.tipo === 'seguir') {
      if (this.seguiram.has(u.id)) return; // evita seguir e deixar de seguir para ganhar vida
      const j = this.entrar(u, true);
      if (!j) { this.seguirGuardado.add(u.id); return; }
      this.seguiram.add(u.id); this.curtidasFora.delete(u.id);
      this.curar(j, c.seguir.hp);
      j.escudoAte = this.prolongar(j.escudoAte, c.seguir.escudoSegundos);
      this.avisar('destaque', { j, texto: 'seguiu', hp: c.seguir.hp });
    } else if (ev.tipo === 'compartilhar') {
      const ultima = this.compartilhou.get(u.id);
      if (ultima !== undefined && this.tempo - ultima < c.compartilhar.esperaSegundos) return;
      const j = this.jogadores.get(u.id);
      if (!j) return;
      this.compartilhou.set(u.id, this.tempo);
      this.curar(j, c.compartilhar.hp);
      j.velozAte = this.prolongar(j.velozAte, c.compartilhar.velozSegundos);
      this.avisar('destaque', { j, texto: 'compartilhou', hp: c.compartilhar.hp });
    } else if (ev.tipo === 'presente') {
      this.presente(u, Math.max(1, ev.moedas || 1), Math.max(1, ev.quantidade || 1), ev.nome, ev);
    }
  }

  faixa(moedas) {
    const ordem = [...this.config.presentes].sort((a, b) => a.moedas - b.moedas);
    return ordem.filter((f) => moedas >= f.moedas).pop() || ordem[0];
  }

  presente(u, moedas, quantidade, nome, ev = {}) {
    const f = this.faixa(moedas), j = this.entrar(u, true);
    if (!j) return;
    const hp = Math.round(moedas * f.hpPorMoeda * quantidade), s = f.segundos * quantidade;
    j.doou += moedas * quantidade;
    this.curar(j, hp);
    if (f.poder === 'serraAco') this.armar(j, 'serra', 2, s, f.dano);
    else if (f.poder === 'serraOuro') this.armar(j, 'serra', 3, s, f.dano);
    else if (f.poder === 'explosao') this.explodir(j, f.dano, Math.min(3, quantidade));
    else this.armar(j, f.poder, 1, s, f.dano);
    this.avisar('destaque', { j, texto: `${nome || 'Presente'}${quantidade > 1 ? ` x${quantidade}` : ''}`, hp, grande: moedas >= 10, img: ev.img || '', faixa: f });
  }

  // ---------- bolinhas ----------
  entrar(u, prioridade = false) {
    const existente = this.jogadores.get(u.id);
    if (existente) { if (u.foto) existente.foto = u.foto; return existente; }
    if (this.jogadores.size >= this.config.arena.maxJogadores) {
      if (!prioridade) return null;
      let fraco = null;
      for (const j of this.jogadores.values()) if (!j.doou && (!fraco || j.hp < fraco.hp)) fraco = j;
      if (!fraco) return null;
      this.jogadores.delete(fraco.id);
    }
    const ang = this.rnd() * Math.PI * 2;
    const j = {
      id: u.id, nome: u.nome || u.id, foto: u.foto || '', n: this.proximoN++,
      x: 60 + this.rnd() * (this.l - 120), y: 60 + this.rnd() * (this.a - 120),
      vx: Math.cos(ang), vy: Math.sin(ang), hp: this.config.combate.hpInicial, r: 4,
      abates: 0, doou: 0, golpe: 0, giro: this.rnd() * 6,
      escudoAte: this.tempo + 1.5, velozAte: 0, armas: {},
    };
    this.jogadores.set(j.id, j); this.mortos.delete(j.id);
    return j;
  }

  prolongar(ate, segundos) {
    return Math.min(Math.max(ate || 0, this.tempo) + segundos, this.tempo + this.config.combate.limitePoderSegundos);
  }

  armar(j, tipo, nivel, segundos, dano) {
    const atual = j.armas[tipo], vale = atual && atual.ate > this.tempo;
    if (vale && atual.nivel > nivel) { atual.ate = this.prolongar(atual.ate, segundos / 2); return; }
    const base = vale && atual.nivel === nivel ? atual.ate : 0;
    j.armas[tipo] = { nivel, dano, ate: this.prolongar(base, segundos), prox: 0 };
  }

  ativa(j, tipo) { const a = j.armas[tipo]; return a && a.ate > this.tempo ? a : null; }

  curar(j, hp) { j.hp += hp; this.avisar('cura', { x: j.x, y: j.y - j.r, valor: hp }); }

  ferir(alvo, dano, autor, roubo) {
    if (!this.jogadores.has(alvo.id) || alvo.escudoAte > this.tempo) return;
    const real = Math.min(dano, alvo.hp);
    alvo.hp -= real; alvo.golpe = this.tempo;
    this.avisar('dano', { x: alvo.x, y: alvo.y, valor: real });
    if (autor && this.jogadores.has(autor.id) && roubo > 0) autor.hp += real * roubo;
    if (alvo.hp < 1) {
      this.jogadores.delete(alvo.id); this.mortos.set(alvo.id, this.tempo);
      if (autor) autor.abates++;
      this.avisar('morte', { x: alvo.x, y: alvo.y, r: alvo.r, j: alvo, autor });
    }
  }

  explodir(j, dano, vezes) {
    const alcance = 420;
    for (const o of [...this.jogadores.values()]) {
      if (o === j) continue;
      const dx = o.x - j.x, dy = o.y - j.y, d = Math.hypot(dx, dy) || 1;
      if (d > alcance) continue;
      o.vx += (dx / d) * 6; o.vy += (dy / d) * 6;
      this.ferir(o, dano * vezes * (1 - 0.6 * (d / alcance)), j, 0);
    }
    this.avisar('explosao', { x: j.x, y: j.y, alcance });
  }

  ranking(n = 3) { return [...this.jogadores.values()].sort((a, b) => b.hp - a.hp).slice(0, n); }

  // ---------- simulacao ----------
  avancar(dt) {
    this.sobra = Math.min(this.sobra + dt, 0.1);
    while (this.sobra >= PASSO) { this.sobra -= PASSO; this.passo(PASSO); }
  }

  passo(dt) {
    this.tempo += dt;
    if (this.fase === 'vitoria') {
      if (this.tempo >= this.fimVitoria) this.novaRodada();
      return;
    }
    if (this.config.rodada.minutos > 0) {
      this.restante -= dt;
      if (this.restante <= 0) {
        this.restante = 0;
        this.vencedor = this.ranking(1)[0] || null;
        this.fase = 'vitoria'; this.fimVitoria = this.tempo + this.config.rodada.vitoriaSegundos;
        this.avisar('vitoria', { j: this.vencedor });
        return;
      }
    }
    const lista = [...this.jogadores.values()];
    this.mover(lista, dt);
    this.colidir(lista);
    this.atirar(lista);
    this.moverTiros(dt);
    if (this.contatos.size > 3000) {
      for (const [k, t] of this.contatos) if (t < this.tempo) this.contatos.delete(k);
    }
  }

  mover(lista, dt) {
    let area = 0;
    const bruto = (j) => Math.min(RAIO_BASE * Math.pow(Math.max(j.hp, 40) / 500, 0.28), 170);
    for (const j of lista) area += Math.PI * bruto(j) ** 2;
    const alvo = Math.min(1.7, Math.sqrt((0.56 * this.l * this.a) / Math.max(area, 1)));
    this.escala += (alvo - this.escala) * Math.min(1, dt * 2);
    for (const j of lista) {
      j.r += (bruto(j) * this.escala - j.r) * Math.min(1, dt * 5);
      const v = Math.hypot(j.vx, j.vy) || 1;
      const novo = v + (1 - v) * Math.min(1, dt * 2.5); // volta aos poucos a velocidade normal
      j.vx = (j.vx / v) * novo; j.vy = (j.vy / v) * novo;
      const mult = this.config.arena.velocidade * (j.velozAte > this.tempo ? 2 : 1);
      j.x += j.vx * mult * dt; j.y += j.vy * mult * dt;
      j.giro += dt * (this.ativa(j, 'serra') ? 7 : 0);
      if (j.x < j.r) { j.x = j.r; j.vx = Math.abs(j.vx); }
      if (j.x > this.l - j.r) { j.x = this.l - j.r; j.vx = -Math.abs(j.vx); }
      if (j.y < j.r) { j.y = j.r; j.vy = Math.abs(j.vy); }
      if (j.y > this.a - j.r) { j.y = this.a - j.r; j.vy = -Math.abs(j.vy); }
    }
  }

  // Varredura no eixo X: so compara bolinhas proximas.
  colidir(lista) {
    lista.sort((p, q) => (p.x - p.r) - (q.x - q.r));
    for (let i = 0; i < lista.length; i++) {
      const p = lista[i];
      for (let k = i + 1; k < lista.length; k++) {
        const q = lista[k];
        if (q.x - q.r > p.x + p.r + 1) break;
        const dx = q.x - p.x, dy = q.y - p.y, soma = p.r + q.r;
        if (Math.abs(dy) > soma) continue;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d > soma) continue;
        const nx = dx / d, ny = dy / d, mp = p.r * p.r, mq = q.r * q.r, t = mp + mq;
        const sobra = (soma - d) * 0.5;
        p.x -= nx * sobra * (2 * mq / t); p.y -= ny * sobra * (2 * mq / t);
        q.x += nx * sobra * (2 * mp / t); q.y += ny * sobra * (2 * mp / t);
        const rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        if (rel < 0) {
          const imp = (2 * rel) / t;
          p.vx += imp * mq * nx; p.vy += imp * mq * ny;
          q.vx -= imp * mp * nx; q.vy -= imp * mp * ny;
        }
        this.tocar(p, q);
      }
    }
  }

  tocar(p, q) {
    const chave = p.n * 1e6 + q.n, inv = q.n * 1e6 + p.n;
    if ((this.contatos.get(chave) || this.contatos.get(inv) || 0) > this.tempo) return;
    this.contatos.set(chave, this.tempo + this.config.combate.intervaloToque);
    if (!this.jogadores.has(p.id) || !this.jogadores.has(q.id)) return;
    const sp = this.ativa(p, 'serra'), sq = this.ativa(q, 'serra');
    this.bater(p, q, sp);
    if (this.jogadores.has(q.id)) this.bater(q, p, sq);
  }

  // Sem serra, cada bolinha sofre no maximo um toque por intervalo. Assim a arena cheia nao vira massacre.
  bater(autor, alvo, serra) {
    const c = this.config.combate;
    if (serra) return this.ferir(alvo, serra.dano, autor, c.rouboSerra);
    if ((alvo.toqueAte || 0) > this.tempo) return;
    alvo.toqueAte = this.tempo + c.intervaloToque;
    this.ferir(alvo, c.danoToque * (0.5 + this.rnd()), autor, 0);
  }

  atirar(lista) {
    if (lista.length < 2) return;
    for (const j of lista) {
      if (!this.jogadores.has(j.id)) continue;
      const leque = this.ativa(j, 'leque'), tele = this.ativa(j, 'teleguiado'), raio = this.ativa(j, 'raio');
      if (leque && leque.prox <= this.tempo) {
        leque.prox = this.tempo + 0.9;
        const alvo = this.maisPerto(j, lista);
        const base = alvo ? Math.atan2(alvo.y - j.y, alvo.x - j.x) : 0;
        for (let i = -2; i <= 2; i++) this.disparar(j, base + i * 0.2, 620, leque.dano, null);
      }
      if (tele && tele.prox <= this.tempo) {
        tele.prox = this.tempo + 0.6;
        const alvo = lista[Math.floor(this.rnd() * lista.length)];
        if (alvo !== j) this.disparar(j, this.rnd() * 6.28, 480, tele.dano, alvo);
      }
      if (raio && raio.prox <= this.tempo) { raio.prox = this.tempo + 1.3; this.encadear(j, raio.dano, lista); }
    }
  }

  maisPerto(j, lista, pular) {
    let melhor = null, md = Infinity;
    for (const o of lista) {
      if (o === j || pular?.has(o) || !this.jogadores.has(o.id)) continue;
      const d = (o.x - j.x) ** 2 + (o.y - j.y) ** 2;
      if (d < md) { md = d; melhor = o; }
    }
    return melhor;
  }

  encadear(j, dano, lista) {
    const usados = new Set([j]), pontos = [[j.x, j.y]];
    let atual = j;
    for (let i = 0; i < 6; i++) {
      const prox = this.maisPerto(atual, lista, usados);
      if (!prox) break;
      usados.add(prox); pontos.push([prox.x, prox.y]); atual = prox;
    }
    usados.delete(j);
    for (const o of usados) this.ferir(o, dano, j, this.config.combate.rouboTiro);
    this.avisar('raio', { pontos });
  }

  disparar(j, ang, vel, dano, alvo) {
    if (this.tiros.length > 400) return;
    this.tiros.push({ x: j.x + Math.cos(ang) * j.r, y: j.y + Math.sin(ang) * j.r, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, vel, dano, dono: j, alvo, ate: this.tempo + 2.2 });
  }

  moverTiros(dt) {
    const vivos = [];
    for (const t of this.tiros) {
      if (t.alvo && this.jogadores.has(t.alvo.id)) {
        const atual = Math.atan2(t.vy, t.vx), quer = Math.atan2(t.alvo.y - t.y, t.alvo.x - t.x);
        let dif = quer - atual;
        while (dif > Math.PI) dif -= 2 * Math.PI;
        while (dif < -Math.PI) dif += 2 * Math.PI;
        const ang = atual + Math.max(-8 * dt, Math.min(8 * dt, dif));
        t.vx = Math.cos(ang) * t.vel; t.vy = Math.sin(ang) * t.vel;
      }
      t.x += t.vx * dt; t.y += t.vy * dt;
      if (t.ate < this.tempo || t.x < 0 || t.y < 0 || t.x > this.l || t.y > this.a) continue;
      let bateu = false;
      for (const o of this.jogadores.values()) {
        if (o.id === t.dono.id) continue;
        if ((o.x - t.x) ** 2 + (o.y - t.y) ** 2 < o.r * o.r) {
          this.ferir(o, t.dano, t.dono, this.config.combate.rouboTiro); bateu = true; break;
        }
      }
      if (!bateu) vivos.push(t);
    }
    this.tiros = vivos;
  }
}
