// O voo: regras, câmera e telas.
if (Mundo) (() => {
  const $ = id => document.getElementById(id), {T} = Mundo, corpo = document.body;
  const parado = matchMedia('(prefers-reduced-motion:reduce)');
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), perto = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

  // ---- ajustes fáceis de mexer ----
  const DURA = 90; // segundos de cada rodada. Os arcos se espalham sozinhos para caber neste tempo.
  // plano: uma letra para cada par de arcos, dizendo o que vem antes dele.
  //   .  nada      s  ventoinha      v  ventilador      o  obstáculo      O  dois obstáculos      T  tubo      C  chuva
  const RITMOS = {
    // vel: velocidade. raio: buraco do arco. mexe: quanto os obstáculos andam. balanca: de qual arco em diante eles se mexem, e quanto.
    // leva: quanto o tubo leva o avião pelas curvas (1 = sozinho). tampas: quantas há em cada tubo, até onde cada uma fecha (0 = metade) e quanto gira. linhas: segundos entre as nuvens. molha: quanto cada nuvem molha.
    calmo:  {vel: 13, raio: 3.4, plano: '..soTvsCovTs', mexe: 0, balanca: [6, .8], leva: .6, tampas: [3, .3, 0], linhas: 2.6, molha: .36},
    normal: {vel: 17, raio: 3, plano: '..soTvosCosTov', mexe: 1.5, balanca: [4, 1.3], leva: .3, tampas: [4, -.2, 0], linhas: 2.1, molha: .42},
    rapido: {vel: 23, raio: 2.7, plano: '.osovTOsovCOoTvOsov', mexe: 2.4, balanca: [2, 1.8], leva: .1, tampas: [5, -.5, .45], linhas: 1.75, molha: .5}
  };
  const TUBO = 7, CHUVA = 13; // segundos de cada trecho especial
  // Decolagem: espera, corre na pista. Pouso: desce, freia, para. Tudo em segundos. CARONA: altura do avião em cima do carrinho.
  const ESPERA = 1, CORRIDA = 2.4, DESCE = 3.4, FREIA = 2.4, PARADO = .5, CARONA = 3.2, PERDE = ESPERA + (CORRIDA + FREIA) / 2 + PARADO;
  const LADO = 5.2, X = 9, YMIN = 2.4, YMAX = 14, VLADO = 11.5, VENTO = 4.2, LEVANTA = 9;

  // Roteiro do voo: cada passagem pede um hardware (alvo) e mostra dois arcos, um certo e um errado.
  const mistura = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [l[i], l[k]] = [l[k], l[i]]; } return l; };
  function roteiro(n) {
    const lados = mistura(Array.from({length: n}, (_, i) => i % 2 ? 1 : -1)), tipos = mistura(Mundo.TIPOS), alvos = [];
    while (alvos.length < n) { const l = mistura(Hardware.lista); if (l[0] === alvos.at(-1)) l.reverse(); alvos.push(...l); } // todos aparecem uma vez antes de algum repetir
    return alvos.slice(0, n).map((alvo, i) => {
      const outro = mistura(Hardware.lista.filter(h => Hardware.combina(alvo, h)))[0], y = 6 + Math.random() * 4.4, dy = (Math.random() - .5) * 2.4;
      return {alvo, arcos: [{hw: alvo, x: LADO * lados[i], y: y + dy / 2, tipo: tipos[i % 5]}, {hw: outro, x: -LADO * lados[i], y: y - dy / 2, tipo: tipos[(i + 2) % 5]}]};
    });
  }
  const VOLTA = 88000; // depois de muitas partidas, volta ao começo do mundo. Neste passo todos os desenhos do chão se repetem.
  const H = Hardware.dados, no = h => (H[h].a === 'a' ? 'na ' : 'no ');

  const av = Mundo.aviao();
  const S = {modo: 'inicio', ritmo: 'calmo', aviao: 1, t: 0, x: 0, y: 8, z: 0, vx: 0, vy: 0, amassa: 0, turbo: 0, tonto: 0, serie: 0, certos: 0, feitos: 0, portas: [], ventos: [], sobem: [], pedras: [], tubos: [], chuvas: [], fase: 'ar', saiT: 9, voado: 0, ajuste: 1, embalo: 0, noTubo: 0, molhado: 0, queda: 0, imune: 0, chuva: 0, arcoiris: 0, sopro: 0, eleva: 0, rola: 0, incl: 0, inclV: 0, nariz: 0, narizV: 0, sobe: false, pose: 1, fimT: 0, ex: 0, ey: 0, energia: 0, giro: 0, giroLado: 1, treme: 0, hora: 0, festa: 0, proxima: 0};
  // Quem bate na tampa amassa e perde velocidade. Depois ela se abre, e o avião nunca fica preso.
  function tampasDo(t, voo, dt) {
    for (const q of t.tampas) {
      const z = t.z - q.u * t.L, f = S.z - z; q.g.visible = t.g.visible && f < 130 && f > -14; if (!q.g.visible) continue;
      const [cx, cy] = Desafios.centro(t, z), ang = q.ang + q.gira * Math.sin(S.t * 1.3 + q.u * 9), c = Math.cos(ang), s = Math.sin(ang);
      if (voo && f < 34 && !S.avisou.tampa) { S.avisou.tampa = 1; dica('Passe pelo lado aberto!', 2.6); }
      if (voo && !q.foi && f < .6) {
        q.foi = 1;
        if ((S.x - cx) * c + (S.y - cy) * s > q.corte - .35) {
          t.bateu = (t.bateu || 0) + 1; t.raspas++; amassa(.7); S.vx = -c * 6; S.vy = -s * 6; vel *= .3; aviso('Bateu!');
          if (!parado.matches) for (let i = 0; i < 12; i++) Mundo.solto(S.x + (Math.random() - .5) * 2, S.y + (Math.random() - .5) * 2, z, (Math.random() - .5) * 9, Math.random() * 6, -4, .9);
        }
      }
      if (q.foi) q.abre = perto(q.abre, 1, 14, dt); q.poe(cx, cy, z, ang, q.abre);
    }
  }
  let vel = 13, carona = 0; // no início o avião só passeia
  try { const g = localStorage.getItem('papelino.ritmo'); if (RITMOS[g]) S.ritmo = g; S.aviao = localStorage.getItem('papelino.aviao') === 'simples' ? 0 : 1; } catch {}

  const PEDRAS = { // tam: tamanho do desenho. raio: tamanho para bater.
    balao: {nome: 'do balão', tam: .62, raio: 2.1, sombra: 2}, pipa: {nome: 'da pipa', tam: .85, raio: 1.9, sombra: 1.6}, lapisao: {nome: 'do lápis', tam: 2.1, raio: .7, sombra: 1.3, alto: 11.2}
  };
  // As tampas do tubo: cada uma fecha um lado diferente da anterior.
  function poeTampas(r) {
    const [n, corte, gira] = r.tampas; let lado = Math.random() * 4 | 0;
    return Array.from({length: n}, (_, i) => { lado = r === RITMOS.calmo ? (lado + 2) % 4 & 2 : (lado + 1 + (Math.random() * 3 | 0)) % 4; return {...Desafios.tampa(corte), u: .17 + .73 * i / (n - 1), ang: lado * Math.PI / 2, corte, gira: gira * (i % 2 ? 1 : -1), abre: 0}; });
  }
  function limpa() { S.portas.forEach(p => p.arcos.forEach(a => Mundo.solta(a.g))); for (const l of [S.ventos, S.sobem, S.pedras]) l.forEach(v => Mundo.cena.remove(v.g)); S.portas = []; S.ventos = []; S.sobem = []; S.pedras = []; S.tubos.forEach(t => { t.g.visible = false; t.tampas.forEach(q => Mundo.cena.remove(q.g)); }); S.chuvas.forEach(c => c.nuvens.forEach(n => Mundo.cena.remove(n.g))); S.tubos = []; S.chuvas = []; Cenario.pulaEm([]); }
  function decola() {
    Som.acorda(); Som.clique(); limpa();
    const r = RITMOS[S.ritmo], plano = [...r.plano], n = plano.length, extra = q => (q === 'T' ? TUBO : q === 'C' ? CHUVA : 0) * r.vel;
    const comeco = Math.max(55, r.vel * 3.6), fim = (DESCE + FREIA / 2) * r.vel + 6, passo = ((DURA - PERDE) * r.vel - comeco - fim - plano.reduce((a, q) => a + extra(q), 0)) / (n - 1);
    Object.assign(S, {modo: 'voo', fase: 'sai', saiT: 0, x: 0, y: CARONA, vx: 0, vy: 0, incl: 0, inclV: 0, nariz: 0, narizV: 0, sobe: false, amassa: 0, tonto: 0, turbo: 0, serie: 0, certos: 0, feitos: 0, sopro: 0, eleva: 0, ex: 0, ey: 0, energia: 0, giro: 0, treme: 0, voado: 0, ajuste: 1, embalo: 0, molhado: 0, queda: 0, imune: 0, chuva: 0, arcoiris: 0, r});
    if (S.z < -VOLTA) S.z += VOLTA;
    let z = S.z - comeco + passo;
    S.erros = []; S.avisou = {}; S.portas = roteiro(n).map((p, i) => {
      z -= passo + extra(plano[i]);
      return {z, alvo: p.alvo, arcos: p.arcos.map(a => { const g = Mundo.arco(a.tipo, r.raio, Hardware.peca(a.hw)); g.position.set(a.x, a.y, z); return {...a, x0: a.x, y0: a.y, g, gira: 0, tremor: 0}; }), anda: i >= r.balanca[0] && i % 2 === 0 ? r.balanca[1] : 0, deLado: i % 4 === 0};
    });
    // O que vem antes de cada par de arcos. Fica logo depois do arco anterior: sobra tempo para procurar o próximo hardware.
    const tipos = mistura(['balao', 'pipa', 'lapisao']), tubos = mistura(['cabo', 'rolo']); let vento = Math.random() < .5 ? 1 : -1, np = 0;
    plano.forEach((q, i) => {
      const antes = k => S.portas[i].z + passo * (1 - k);
      if (q === 's') { const g = Mundo.ventoinha(), x = [-3, 0, 3][Math.random() * 3 | 0]; g.position.set(x, .06, antes(.45)); S.sobem.push({g, x, z: antes(.45)}); }
      if (q === 'v') { const g = Mundo.ventilador(); vento = -vento; g.position.set(-vento * 15, 8, antes(.5)); g.rotation.y = vento * Math.PI / 2; S.ventos.push({g, z: antes(.5), meio: passo * .3, lado: vento}); }
      if (q === 'o' || q === 'O') for (let k = 0; k < (q === 'O' ? 2 : 1); k++) {
        const tipo = tipos[np++ % 3], P = PEDRAS[tipo], g = Mundo.obstaculo(Cenario.malha(tipo), P.sombra), lado = k ? -S.pedras.at(-1).lado : Math.random() < .5 ? -1 : 1;
        g.userData.malha.scale.setScalar(P.tam); S.pedras.push({g, tipo, lado, x: tipo === 'lapisao' ? lado * 5.4 : lado * (1.5 + Math.random() * 2.5), y: tipo === 'lapisao' ? 0 : 6.5 + Math.random() * 2.5, z: antes(k ? .62 : .45), fase: Math.random() * 6, bateu: 0});
      }
      const inicio = antes(.42) + extra(q);
      if (q === 'T') S.tubos.push({...Desafios.tubo(tubos[S.tubos.length % 2], inicio, extra(q), Math.random() < .5 ? 1 : -1), raspas: 0, raspou: 0, tampas: poeTampas(r)});
      if (q === 'C') {
        const c = {z: inicio, L: extra(q), nuvens: []}, pula = r.linhas * r.vel; let vao = Math.random() * 3 | 0, lado = Math.random() < .5 ? 1 : -1;
        for (let d = 14; d < c.L - 12; d += pula) {
          // Calmo: a chuva cobre meia pista, ora de um lado, ora do outro. Nos outros, sobra uma passagem de três.
          if (S.ritmo === 'calmo') { c.nuvens.push([lado * 5, 4.7]); lado = -lado; } else { for (let k = 0; k < 3; k++) if (k !== vao) c.nuvens.push([(k - 1) * 6, 3]); vao = vao === 1 ? (Math.random() < .5 ? 0 : 2) : 1; }
          for (const v of c.nuvens) if (Array.isArray(v)) { const [x, rx] = v, i = c.nuvens.indexOf(v); c.nuvens[i] = {x, rx, rz: 4.5, z: c.z - d, g: Desafios.chuvisco(x, c.z - d, rx, 4.5)}; }
        }
        S.chuvas.push(c);
      }
    });
    Cenario.pulaEm(S.sobem.map(v => v.z));
    vel = 0; S.iniZ = S.z; S.fimZ = S.portas.at(-1).z - fim; S.tocaZ = S.portas.at(-1).z - 6 - DESCE * r.vel; Cenario.marca(S.z - 4, S.tocaZ); aviso('Preparar...');
    corpo.classList.add('joga'); corpo.classList.remove('acabou'); $('fim').hidden = true; for (const id of ['pausa', 'manche']) $(id).hidden = true;
    $('trilha').innerHTML = S.portas.map(() => '<i></i>').join(''); placar(); pede();
    dica((Manche.placas().length ? 'Use o manche para voar.' : matchMedia('(pointer:coarse)').matches ? 'Arraste o dedo para voar.' : 'Use as setas para voar.'), 4);
    document.activeElement?.blur?.();
  }
  function placar() {
    $('conta').innerHTML = `${S.certos}<small> / ${S.portas.length}</small>`; $('serie').textContent = S.serie > 1 ? S.serie + ' seguidos' : '';
    $('trilha').children[S.feitos]?.classList.add('vez');
  }
  function pede() { const h = S.portas[S.feitos]?.alvo; $('alvo').innerHTML = h ? `Passe ${no(h)}<b>${H[h].nome}</b>` : ''; }
  let ta, td, cheio = -1;
  function medidor(mostra) { const v = Math.round(lim(S.molhado, 0, 1) * 50); if (v !== cheio) { cheio = v; $('agua').querySelector('b').style.transform = `scaleX(${v / 50})`; $('agua').classList.toggle('muito', v > 30); } $('agua').classList.toggle('vem', !!mostra); }
  function aviso(t) { $('aviso').textContent = t; $('aviso').classList.add('vem'); clearTimeout(ta); ta = setTimeout(() => $('aviso').classList.remove('vem'), 1300); }
  function dica(t, s) { $('dica').textContent = t; $('dica').classList.add('vem'); clearTimeout(td); td = setTimeout(() => $('dica').classList.remove('vem'), s * 1000); }

  // Errar não acaba o voo: o papel amassa, o avião desce um pouco e volta ao normal.
  // Papel molhado demais: o avião cai na pista, escorrega, seca e decola de novo.
  function cai() { S.queda = .01; S.sobe = false; S.giro = 0; aviso('Molhou demais!'); Som.vira(1); }
  function amassa(forca) { S.amassa = Math.max(S.amassa, forca); S.tonto = .7 * forca; S.vy = -9 * forca; S.vx *= .4; S.energia = -.12 * forca; S.treme = forca; S.giro = 0; Som.amassa(forca, S.x / 14); }
  function passa(p) {
    const r = S.r.raio, i = S.feitos;
    let a = null, d = 1e9; for (const q of p.arcos) { const k = Math.hypot(S.x - q.x, S.y - q.y); if (k < d) { d = k; a = q; } }
    const dentro = d < r * .97, bom = dentro && a.hw === p.alvo;
    p.arcos.forEach(q => { q.g.userData.aura.visible = false; if (!(bom && q === a)) q.some = .3; });
    if (bom) {
      S.serie++; S.certos++; S.turbo = 1; S.energia = Math.min(.4, S.energia + .2); if (S.serie % 3 === 0 && !parado.matches) { S.giro = 1; S.giroLado = S.vx > 0 ? -1 : 1; Som.vira(-S.giroLado); } a.gira = 1; a.pega = 1; Som.arco(S.serie - 1, a.hw, a.x / 14);
      if (d < r * .28) Som.mosca();
      aviso(['Boa!', 'Isso!', 'Achou!'][i % 3]);
      if (!parado.matches) for (let k = 0; k < 22; k++) { const g = k / 22 * Math.PI * 2; Mundo.solto(a.x + Math.cos(g) * r, a.y + Math.sin(g) * r, p.z, Math.cos(g) * 4, Math.sin(g) * 4 + 2, -vel * .75, 1.1); }
    } else { S.serie = 0; a.tremor = 1; if (dentro) a.gira = 1; S.erros.push(p.alvo); const bateu = !dentro && d < r * 1.4; amassa(bateu ? 1 : .55); aviso(bateu ? 'Raspou!' : dentro ? `${H[a.hw].a === 'a' ? 'Essa é a' : 'Esse é o'} ${H[a.hw].nome}` : 'Quase!'); }
    const b = $('trilha').children[i]; b?.classList.remove('vez'); b?.classList.add(bom ? 'sim' : 'nao');
    S.feitos++; placar(); pede();
  }
  function acaba() {
    S.modo = 'fim'; S.fase = 'freia'; S.fimT = 0; corpo.classList.remove('joga'); corpo.classList.add('acabou'); $('aviso').classList.remove('vem'); armaPronto = false;
    const n = S.portas.length, c = S.certos, e = c >= n * .9 ? 3 : c >= n * .6 ? 2 : c >= n * .3 ? 1 : 0;
    $('estrelas').innerHTML = [1, 2, 3].map(k => `<svg viewBox="0 0 24 24" class="${k <= e ? 'sim' : ''}"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>`).join('');
    $('ftit').textContent = ['Bom começo!', 'Bom voo!', 'Que voo!', 'Voo perfeito!'][c === n ? 3 : Math.min(e, 2)];
    const rever = [...new Set(S.erros)]; let melhor = 0; const ch = 'papelino.melhor.' + S.ritmo; try { melhor = +localStorage.getItem(ch) || 0; if (c > melhor) localStorage.setItem(ch, c); } catch {}
    $('ftxt').textContent = `${c} de ${n} peças` + (c > melhor && melhor ? '. Novo recorde!' : melhor > c ? `. Recorde: ${melhor}` : '');
    $('frev').textContent = rever.length ? 'Para rever: ' + rever.slice(0, 4).map(h => H[h].nome).join(', ') + (rever.length > 4 ? '...' : '') : '';
    S.festa = 2 + e * 2; S.proxima = .3; $('fim').hidden = false; $('bnovo').focus({preventScroll: true}); Som.fim(e); $('dica').classList.remove('vem');
  }
  function inicio() { limpa(); S.modo = 'inicio'; S.fase = 'ar'; corpo.classList.remove('joga', 'acabou'); $('fim').hidden = $('pausa').hidden = true; $('dica').classList.remove('vem'); $('aviso').classList.remove('vem'); armaPronto = false; telaInicio(); $('bjoga').focus({preventScroll: true}); }
  // Troca de avião: ele dá uma pirueta e já aparece o outro.
  function escolhe(k) { if (k === S.aviao) return; S.aviao = k; try { localStorage.setItem('papelino.aviao', k ? 'turbinado' : 'simples'); } catch {} Som.acorda(); Som.vira(k ? 1 : -1); if (!parado.matches) { S.giro = 1; S.giroLado = k ? -1 : 1; } telaInicio(); }
  function telaInicio() {
    document.querySelectorAll('#ritmo button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === S.ritmo));
    document.querySelectorAll('#aviao button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === S.aviao)); av.troca(S.aviao);
    let m = 0; try { m = +localStorage.getItem('papelino.melhor.' + S.ritmo) || 0; } catch {} $('rec').textContent = m ? `Recorde: ${m} de ${RITMOS[S.ritmo].plano.length} peças` : '';
  }
  function pausa(t = '') { if (S.modo !== 'voo') return; S.modo = 'pausa'; $('ptxt').textContent = t; $('pausa').hidden = false; armaPronto = false; $('bvolta').focus(); Som.voo(0); Som.chuva(0); }
  function volta() { if (S.modo !== 'pausa') return; $('pausa').hidden = true; S.modo = 'voo'; document.activeElement?.blur?.(); Som.acorda(); }

  // ---- um passo do mundo ----
  function passo(dt) {
    S.t += dt; S.fimT += dt; const voo = S.modo === 'voo';
    // Energia: descer dá embalo, subir e fazer curva gastam. O embalo dura um pouco, como em um planador.
    S.energia = voo ? lim(S.energia + (-S.vy * .1 - Math.abs(S.incl) * .1 - S.energia * 1.1) * dt, -.22, .4) : 0;
    // A rodada dura sempre o mesmo: quem se atrasa ganha um pouco de velocidade, e quem se adianta perde.
    if (voo) { S.voado += dt; const falta = DURA - S.voado - FREIA / 2 - PARADO; if (falta > 3 && S.saiT > ESPERA + CORRIDA) { S.embalo += (S.energia - S.embalo) * dt / 12; S.ajuste = perto(S.ajuste, lim((S.z - S.fimZ) / falta / S.r.vel / (1 + S.embalo), .7, 1.2), 1, dt); } }
    const pousado = S.queda > 0 && S.y < 1.3;
    vel = perto(vel, voo ? S.r.vel * S.ajuste * (pousado ? .45 : 1 + S.energia) : S.modo === 'fim' ? 0 : 13, voo ? 6 : 2.5, dt);
    // decolagem: o carrinho corre com o avião em cima até ele subir
    if (voo) {
      const antes = S.saiT; S.saiT += dt; const k = lim((S.saiT - ESPERA) / CORRIDA, 0, 1); if (k < 1) vel = S.r.vel * k * k * (3 - 2 * k);
      if (antes < ESPERA && S.saiT >= ESPERA) { aviso('Já!'); Som.vira(1); }
      if (S.fase === 'sai' && k > .72) { S.fase = 'ar'; S.sobe = true; S.vy = 5; aviso('Decolou!'); Som.decola(); }
      if (S.fase === 'freia') { S.parou += dt; const f = lim(S.parou / FREIA, 0, 1); vel = S.velToca * (1 - f * f * (3 - 2 * f)); if (S.parou > FREIA + PARADO) acaba(); }
    }
    S.z -= vel * dt;
    let e = {x: 0, y: 0};
    if (voo) { e = Manche.ler(); if (S.tonto > 0) { S.tonto -= dt; e = {x: e.x * .25, y: e.y * .25}; } if (S.queda) e = {x: 0, y: -.6}; if (S.sobe) { if (S.y > 6.5 || e.y < 0) S.sobe = false; else e = {x: e.x, y: Math.max(e.y, .9)}; } }
    else { e.x = lim((Math.sin(S.t * .45) - S.x) * .3, -1, 1); e.y = lim(((S.modo === 'fim' ? 4 : 8) + Math.sin(S.t * .8) * .6 - S.y) * .4, -1, 1); }
    // Toque curto corrige pouco; segurar vai até o fim. O manche de fliperama só diz sim ou não, e assim dá para mirar.
    const cresce = (a, b) => b && a * b >= 0 && Math.abs(b) > Math.abs(a) ? Math.sign(b) * Math.min(Math.abs(b), Math.max(Math.abs(a), Math.abs(b) * .55) + dt * 2) : b;
    if (voo) { S.ex = cresce(S.ex, e.x); S.ey = cresce(S.ey, e.y); e = {x: S.ex, y: S.ey}; }
    if (voo && Math.sign(e.x) !== S.virou) { S.virou = Math.sign(e.x); if (S.virou) Som.vira(S.virou); }
    // vento do ventilador
    let sopro = 0, zumbe = 0;
    for (const v of S.ventos) {
      v.g.userData.helice.rotation.z += dt * 16;
      const d = Math.abs(S.z - v.z);
      if (d < 75 && Math.random() < dt * 26) Mundo.solto(-v.lado * 13.5, v.g.position.y + (Math.random() - .5) * 7, v.z + (Math.random() - .5) * v.meio * 1.6, v.lado * (12 + Math.random() * 5), (Math.random() - .5) * 2, 0, 1.9, .6);
      if (d < v.meio) sopro = v.lado; zumbe = Math.max(zumbe, 1 - d / 34);
    }
    S.sopro = perto(S.sopro, sopro, 6, dt);
    // ventoinhas: dentro da coluna de ar, o avião sobe
    let eleva = 0;
    for (const v of S.sobem) {
      const d = S.z - v.z, u = v.g.userData; v.g.visible = d > -14 && d < 170; if (!v.g.visible) continue;
      u.helice.rotation.y += dt * 20; const abre = lim((d - 5) / 14, 0, 1), treme = parado.matches ? 0 : .03; u.coluna.visible = abre > 0; u.coluna.scale.set(1 + Math.sin(S.t * 9) * treme, abre || 1, 1 + Math.cos(S.t * 9) * treme); u.coluna.position.y = 1.1 + 5.5 * abre; // some quando a câmera chega perto
      if (d < 75 && Math.random() < dt * 30) { const a = Math.random() * 7, q = Math.random() * 3; Mundo.solto(v.x + Math.cos(a) * q, 1.4, v.z + Math.sin(a) * q, Math.cos(a), 9 + Math.random() * 5, Math.sin(a), 1.5, 2); }
      if (Math.abs(d) < 6.5 && Math.abs(S.x - v.x) < 5) eleva = 1;
      zumbe = Math.max(zumbe, 1 - Math.abs(d) / 34);
      if (voo && d < 50 && d > 10 && !S.avisou.sobe) { S.avisou.sobe = 1; dica('A ventoinha joga você para cima.', 2.6); }
    }
    S.eleva = perto(S.eleva, eleva, 7, dt);
    // obstáculos: balão sobe e desce, pipa vai de um lado ao outro, lápis fica em pé
    for (const o of S.pedras) {
      const d = S.z - o.z, P = PEDRAS[o.tipo], {malha, sombra} = o.g.userData; o.g.visible = d > -12 && d < 170; if (!o.g.visible) continue;
      const anda = Math.sin(S.t * 1.15 + o.fase) * S.r.mexe, x = o.x + (o.tipo === 'pipa' ? anda : 0), y = o.y + (o.tipo === 'balao' ? anda * .8 : 0), k = o.bateu;
      if (k) o.bateu += dt * 1.6; // depois da batida, sai da frente
      o.g.position.set(x, 0, o.z); sombra.position.set(y * .3, .13, 0); sombra.visible = !k;
      malha.position.set(o.foge * k * 3 || 0, y + (k && o.tipo !== 'lapisao' ? k * k * 4 : 0), -k * 5);
      malha.rotation.set(0, 0, o.tipo === 'lapisao' ? -(o.foge || 0) * Math.min(1.5, k * k) : Math.sin(S.t * 1.7 + o.fase) * .1 + k * 3 * (o.tipo === 'pipa' ? 1 : .2));
      if (voo && d < 45 && d > 10 && !S.avisou.pedra) { S.avisou.pedra = 1; dica(`Desvie ${P.nome}!`, 2.2); }
      if (!voo || k || Math.abs(d) > 1.4) continue;
      const dx = S.x - x, dy = S.y - y, toca = P.alto ? Math.abs(dx) < P.raio + 1.2 && S.y < P.alto : (dx / (P.raio + 1.2)) ** 2 + (dy / (P.raio + .5)) ** 2 < 1;
      if (toca) { const l = Math.sign(dx) || 1; o.bateu = .01; o.foge = -l; amassa(.7); S.vx = l * 7; aviso('Bateu!'); }
    }
    // chuva: embaixo da nuvem o papel molha e pesa; fora dela, seca devagar
    let zona = 0, molhando = 0, pertoAgua = 0;
    for (const c of S.chuvas) {
      if (voo && S.z < c.z + 26 && S.z > c.z - c.L + 4) { zona = 1; if (!S.avisou.chuva) { S.avisou.chuva = 1; dica('Desvie da chuva!', 3.4); } }
      if (voo && !c.passou && S.z < c.z - c.L + 4) { c.passou = 1; S.arcoiris = 1.6; if (!c.molhou) aviso('Sequinho!'); }
      for (const n of c.nuvens) {
        const d = S.z - n.z; n.g.visible = d > -14 && d < 190; if (!n.g.visible) continue;
        n.g.userData.cortina.visible = d > 9; n.g.userData.nuvem.position.y = 17.6 + Math.sin(S.t * 1.6 + n.z) * .3;
        pertoAgua = Math.max(pertoAgua, 1 - Math.hypot(d, S.x - n.x) / 26);
        if (voo && !S.queda && S.t > S.imune && ((S.x - n.x) / n.rx) ** 2 + (d / n.rz) ** 2 < 1) { molhando = 1; c.molhou = 1; S.molhado += S.r.molha * vel * dt / (n.rz * 1.7); }
      }
    }
    if (!molhando) S.molhado = Math.max(0, S.molhado - dt * (zona ? .035 : .3));
    if (S.molhado >= 1 && !S.queda && S.fase === 'ar') cai();
    if (S.queda) { S.molhado = Math.max(0, S.molhado - dt * .3); if (S.y < 1.3) { if (S.queda < .02) { amassa(.9); S.tonto = 0; } S.queda += dt; if (S.queda > 1.2) { S.queda = 0; S.sobe = true; S.molhado = 0; S.imune = S.t + 2; aviso('Secou! Lá vai!'); Som.decola(); } } }
    S.chuva = perto(S.chuva, zona, 1.6, dt); S.arcoiris = Math.max(0, S.arcoiris - dt * .11); if (S.chuvas.length) Desafios.chove(S.t);
    Som.chuva(voo ? S.chuva * .3 + Math.max(0, pertoAgua) * .7 : 0); medidor(zona || S.queda || S.molhado > .06);
    const ax = S.vx;
    // Primeiro o avião inclina, com um pequeno balanço de mola. Depois a inclinação puxa a curva.
    S.inclV += ((e.x - S.incl) * 100 - S.inclV * 15) * dt; S.incl += S.inclV * dt;
    S.narizV += ((e.y - S.nariz) * 90 - S.narizV * 15) * dt; S.nariz += S.narizV * dt;
    const freio = (v, q) => q ? (v * q < 0 ? 7.5 : 4.6) : 3.8; // virar para o outro lado responde mais rápido
    S.vx = perto(S.vx, S.incl * VLADO * (1 - S.molhado * .25) + S.sopro * VENTO, freio(S.vx, e.x), dt); S.vy = perto(S.vy, S.nariz * VLADO * .85 * (1 + S.energia * .7) - Math.abs(S.incl) * .7 + (voo ? Math.sin(S.t * 1.9) * Math.sin(S.t * .7) * .6 : 0) + S.eleva * LEVANTA - S.molhado * 2.6 - (S.queda && !pousado ? 5 : 0), freio(S.vy, e.y), dt);
    // Bem perto do arco escolhido, um empurrãozinho para o meio.
    const pv = voo && S.portas[S.feitos];
    if (pv && S.z - pv.z < 16) for (const a of pv.arcos) { const dx = a.x - S.x, dy = a.y - S.y, d = Math.hypot(dx, dy); if (d < S.r.raio * 1.25 && d > .2) { S.vx += dx * 7 * dt; S.vy += dy * 7 * dt; } }
    // Nas beiradas o ar segura aos poucos, e perto da pista há um colchão de ar.
    const fora = Math.abs(S.x) - (X - 1.8); if (fora > 0) S.vx -= Math.sign(S.x) * fora * 20 * dt;
    const chao = S.queda ? 1.1 : YMIN; if (voo && !S.queda && S.y < YMIN + 1.3) S.vy += (YMIN + 1.3 - S.y) * 16 * dt;
    S.x += S.vx * dt; S.y += S.vy * dt;
    if (Math.abs(S.x) > X) { S.x = Math.sign(S.x) * X; S.vx *= .5; }
    if (S.y < chao) { S.y = S.queda || S.sobe ? chao === YMIN ? perto(S.y, YMIN, 6, dt) : chao : YMIN; S.vy = Math.max(0, S.vy); } if (S.y > YMAX) { S.y = YMAX; S.vy = Math.min(0, S.vy); }
    // na pista e no pouso, o avião segue o carrinho
    if (voo && S.fase === 'sai') { S.x = 0; S.vx = 0; S.y = CARONA; S.vy = 0; }
    if (voo && S.fase === 'ar' && S.feitos >= S.portas.length && S.z < S.portas.at(-1).z - 6) { S.fase = 'pousa'; S.sobe = false; S.queda = 0; S.deY = S.y; S.deZ = S.z; dica('Pouse no alvo!', 3); }
    if (voo && S.fase === 'pousa') {
      const u = lim((S.deZ - S.z) / (S.deZ - S.tocaZ), 0, 1), y = CARONA + (S.deY - CARONA) * (1 - u * u * (3 - 2 * u)), folga = 2.4 + 7 * (1 - u);
      S.vy = lim((y - S.y) / Math.max(dt, .001), -9, 6); S.y = y; if (Math.abs(S.x) > folga) { S.x = Math.sign(S.x) * folga; S.vx *= .5; }
      if (u >= 1) { S.fase = 'freia'; S.parou = 0; S.velToca = vel; S.vy = 0; S.treme = .5; Som.pousa(); aviso(Math.abs(S.x) < 1.2 ? 'Pouso perfeito!' : 'Pousou!'); if (!parado.matches) for (let i = 0; i < 14; i++) Mundo.solto(S.x + (Math.random() - .5) * 4, .8, S.z + Math.random() * 3, (Math.random() - .5) * 9, 2 + Math.random() * 4, -vel * .5, .9); }
    }
    if (S.fase === 'freia' && S.modo !== 'inicio') { S.y = perto(S.y, CARONA, 8, dt); S.vy = 0; S.vx = 0; S.x = perto(S.x, 0, .8, dt); }
    carona = S.modo === 'inicio' ? perto(carona, 0, 2, dt) : S.fase === 'ar' ? perto(carona, 0, 1.3, dt) : S.fase === 'pousa' ? perto(carona, 1, 1.7, dt) : perto(carona, 1, S.fase === 'sai' && S.saiT < .1 ? 999 : 6, dt);
    Cenario.carona(carona, S.x);
    // tubos: a boca puxa o avião para dentro, a parede segura, e o ar leva um pouco pelas curvas
    for (const t of S.tubos) {
      const d = S.z - t.z; t.g.visible = d > -t.L - 16 && d < 200; tampasDo(t, voo, dt); if (!voo || d > 30 || d < -t.L) { if (voo && d < -t.L && !t.passou) { t.passou = 1; if (!t.raspas) { aviso('Nem raspou!'); S.energia = .4; } } continue; }
      if (!S.avisou[t.nome]) { S.avisou[t.nome] = 1; dica(t.dica, 3); }
      const [cx, cy] = Desafios.centro(t, S.z), [px, py] = Desafios.centro(t, S.z + vel * dt), folga = 3.2 + Math.max(0, d) * .3, foge = [(cx - px) / dt * (1 - S.r.leva), (cy - py) / dt * (1 - S.r.leva)];
      S.x += (cx - px) * S.r.leva; S.y += (cy - py) * S.r.leva;
      const dx = S.x - cx, dy = S.y - cy, q = Math.hypot(dx, dy) || 1; if (d > 0) { S.vx -= dx * 5 * dt; S.vy -= dy * 5 * dt; }
      if (q > folga) {
        const nx = dx / q, ny = dy / q, v = S.vx * nx + S.vy * ny; S.x = cx + nx * folga; S.y = cy + ny * folga; if (v > 0) { S.vx -= nx * v * 1.35; S.vy -= ny * v * 1.35; }
        if (d < 0 && S.t - t.raspou > .9 && v + foge[0] * nx + foge[1] * ny > 3.2) { // só conta batida de verdade; encostar de leve não custa nada
           t.raspou = S.t; t.raspas++; S.treme = Math.max(S.treme, .4); S.amassa = Math.max(S.amassa, .5); S.energia = Math.min(S.energia, -.16); Som.raspa(nx); }
      }
      if (d < 0) { Desafios.acende(t, S.z); if (!parado.matches && Math.random() < dt * 22) { const a = Math.random() * 7, [fx, fy] = Desafios.centro(t, S.z - 6); Mundo.solto(fx + Math.cos(a) * 3.6, fy + Math.sin(a) * 3.6, S.z + 5, 0, .8, -vel * 1.9, .9, .8); } } // pedacinhos de dados correndo
    }
    const tc = voo && S.tubos.find(t => S.z < t.z + 16 && S.z > t.z - t.L - 9); S.tuboCam = tc || S.tuboCam; S.noTubo = perto(S.noTubo, tc ? 1 : 0, tc ? 5 : 3, dt);
    // Alguns arcos sobem e descem ou balançam no fio.
    for (const p of S.portas) if (p.anda && p.z > S.z - 150 && p.z < S.z + 2) for (const a of p.arcos) {
      const f = Math.sin(S.t * 1.05 + p.z) * p.anda; if (a.pega || a.gira) continue;
      if (p.deLado) { a.x = a.x0 + f; if (!a.tremor) a.g.rotation.z = f * .07; } else a.y = a.y0 + f * Math.sign(a.x0);
      a.g.position.x = a.x; a.g.position.y = a.y;
    }
    // O dia passa durante o voo.
    S.hora = perto(S.hora, voo ? lim((S.iniZ - S.z) / (S.iniZ - S.fimZ), 0, 1) * 2.15 : S.modo === 'fim' ? 2 : 0, 1.2, dt); Cenario.pinta(S.hora, S.chuva, lim(S.arcoiris, 0, 1) * (1 - S.chuva));
    // Festa no fim: papel picado em volta do avião.
    if (S.modo === 'fim' && S.festa > 0 && !parado.matches && (S.proxima -= dt) < 0) { S.festa--; S.proxima = .45; const x = S.x + (Math.random() - .5) * 16, y = S.y + 1 + Math.random() * 5; for (let k = 0; k < 24; k++) { const g = Math.random() * 7, f = 2 + Math.random() * 5; Mundo.solto(x, y, S.z + 9, Math.cos(g) * f, Math.sin(g) * f + 2, -vel, 1.6, 4); } }
    // arcos
    if (voo) {
      const p = S.portas[S.feitos];
      if (p) {
        for (const a of p.arcos) { const u = a.g.userData.aura; u.visible = true; const dentro = Math.hypot(S.x - a.x, S.y - a.y) < S.r.raio * .9; u.material.color.setHex(dentro ? 0xffe14a : 0xffffff); u.scale.setScalar(1 + (parado.matches ? 0 : Math.sin(S.t * 7) * .012)); }
        if (S.z <= p.z) passa(p);
      } else if (S.z < S.fimZ - 8) acaba(); // garantia: nunca passa do fim
    }
    S.portas.forEach((p, i) => p.arcos.forEach(a => {
      // Só a passagem da vez mostra as peças, para não confundir. A peça certa entra no avião.
      const q = a.g.userData.peca; q.visible = i === S.feitos || a.pega > 0 || a.some > 0;
      if (a.some > 0) { a.some -= dt; q.scale.setScalar(Math.max(.001, .74 * a.some / .3)); } // a peça que ficou para trás encolhe e libera a vista
      q.rotation.y = Math.sin(S.t * 1.6 + a.x) * .38; if (!a.pega) q.position.y = Math.sin(S.t * 2 + a.x) * .03;
      if (a.pega > 0) { a.pega = Math.max(0, a.pega - dt * 2.2); q.scale.setScalar(.74 * a.pega / (a.g.scale.x / S.r.raio)); q.position.set((S.x - a.g.position.x) / a.g.scale.x, (S.y - a.g.position.y) / a.g.scale.x, (S.z - 1 - a.g.position.z) / a.g.scale.x); }
      if (a.gira > 0) { a.gira = Math.max(0, a.gira - dt * 1.6); const k = 1 - a.gira; a.g.userData.corpo.rotation.z = k * 2; a.g.scale.setScalar(S.r.raio * (1 + k * 2.6)); }
      if (a.tremor > 0) { a.tremor = Math.max(0, a.tremor - dt); a.g.rotation.z = Math.sin(a.tremor * 26) * .16 * a.tremor; }
      a.g.visible = i <= S.feitos + 1 && a.g.position.z < S.z + 10;
    }));
    // corpo do avião
    S.amassa = Math.max(0, S.amassa - dt * .75);
    S.rola = perto(S.rola, -(S.incl * .74 + S.vx / VLADO * .26), 16, dt); S.giro = Math.max(0, S.giro - dt * 1.3); S.treme = Math.max(0, S.treme - dt * 2.2);
    const parafuso = S.giro > 0 ? S.giroLado * Math.PI * 2 * (1 - S.giro) ** 2 * (1 + 2 * S.giro) : 0; // a cada três acertos seguidos, uma pirueta
    const n = av.nave; n.position.set(S.x, S.y + Math.sin(S.t * 2.3) * .1 * (1 - carona), S.z);
    S.pose = perto(S.pose, S.modo === 'voo' || S.modo === 'pausa' ? 0 : S.modo === 'fim' ? .5 : 1, 3, dt); // nas telas ele se mostra de cima
    n.rotation.set(S.pose * -.46 + .16 + S.nariz * .16 + (voo ? Math.atan2(S.vy, vel) * .5 : S.vy * .02) + Math.sin(S.t * 1.7) * .02, voo ? -Math.atan2(S.vx, vel) * .7 : -S.vx * .022, S.rola + parafuso + S.pose * .12 + Math.sin(S.t * 1.3) * .03 + (S.tonto > 0 ? Math.sin(S.t * 22) * .25 * S.tonto : 0), 'YXZ');
    av.dobra(.22 + Math.sin(S.t * 11) * .035 + S.vy * -.022 + Math.abs(S.vx) * .012 - S.molhado * .55, (S.vx - ax) / Math.max(dt, .001) * -.0058 + Math.sin(S.t * 8) * .02, S.amassa);
    av.molha(S.molhado);
    // O fogo das turbinas cresce na decolagem, no embalo e a cada acerto. Papel molhado apaga o fogo.
    S.turbo = Math.max(0, S.turbo - dt * .9); const fogo = !voo ? .22 : S.fase === 'sai' ? .15 + vel / S.r.vel * 1.4 : S.fase === 'freia' ? vel / S.r.vel * .4 : S.sobe ? 1.2 : .5 + Math.max(0, S.energia) * 1.2 + S.turbo * .8;
    av.turbo(S.queda ? 0 : S.fogo = perto(S.fogo || 0, fogo * (1 - S.molhado * .8), 9, dt), S.t, dt);
    Mundo.rastro(n, voo && S.fase !== 'sai' ? lim(Math.abs(S.incl) * 1.1 + Math.max(0, -S.vy) * .06 - .25 + (S.giro > 0 ? 1 : 0) + S.turbo * .9, 0, 1) : 0, dt);
    Mundo.brisa(S.x, S.y, S.z, voo && !parado.matches ? lim(S.energia * 5 - .15, 0, 1) * (1 - S.noTubo) : 0, dt);
    Mundo.andaBits(dt); foco(dt); Cenario.acompanha(S.z, S.t, cam.getWorldDirection(A).z > 0 ? 170 : 24);
    Som.voo(voo ? .35 + Math.hypot(S.vx, S.vy) / VLADO * .5 + Math.max(0, vel / S.r.vel - 1) + (Math.abs(S.sopro) + S.eleva) * .5 + S.noTubo * .5 : .1, voo ? Math.max(zumbe, S.noTubo * .45, S.fase === 'ar' ? 0 : .55 * vel / S.r.vel) : 0);
  }

  // ---- câmera: atrás no voo, de frente no início e no fim ----
  const cam = Mundo.camera, A = new T.Vector3(), B = new T.Vector3(), olho = new T.Vector3(3, 11, -9), alvo = new T.Vector3(0, 8, 0);
  function foco(dt) {
    const pe = cam.aspect < 1, z = S.z;
    if (S.modo === 'voo' || S.modo === 'pausa') { const m = parado.matches ? 0 : 1; A.set(S.x * .82 - S.vx * .1 * m, S.y * .84 + 5 - S.vy * .07 * m - carona * 1.5, (pe ? 13 : 11) + S.energia * 7 * m - carona); B.set(S.x * .86 + S.vx * .16 * m, S.y * .88 + .9 + S.vy * .1 * m, -14); // atrasa na curva e olha para onde o avião vai
      if (S.noTubo > .01 && S.tuboCam) { // no tubo, a câmera entra atrás do avião e fica perto do meio
        const k = S.noTubo, t = S.tuboCam, [cx, cy] = Desafios.centro(t, z + 9.5), [px, py] = Desafios.centro(t, z), [fx, fy] = Desafios.centro(t, z - 14), m = (a, b) => a + (b - a) * k;
        A.set(m(A.x, cx + (S.x - px) * .3), m(A.y, cy + 2.3 + (S.y - py) * .2), m(A.z, 9.5)); B.set(m(B.x, fx + (S.x - px) * .35), m(B.y, fy + (S.y - py) * .3), B.z);
      }
    }
    else if (S.modo === 'fim') { const g = parado.matches ? 0 : Math.sin(S.t * .5) * .45; A.set(S.x + Math.sin(g) * 8, S.y + 1.7, -Math.cos(g) * (pe ? 11 : 8)); B.set(S.x, S.y - (pe ? 1 : 1.5), 0); }
    else if (pe) { A.set(3.4, 10, -9.6); B.set(S.x - .2, 7.6, 0); }
    else { A.set(4.4, 9.7, -6.6); B.set(S.x + 2.9, 7.9, 0); }
    // olho e alvo são relativos ao z do avião
    const q = S.modo === 'voo' ? 5 : 3;
    olho.x = perto(olho.x, A.x, q, dt); olho.y = perto(olho.y, A.y, q, dt); olho.z = perto(olho.z, A.z, q, dt);
    alvo.x = perto(alvo.x, B.x, q, dt); alvo.y = perto(alvo.y, B.y, q, dt); alvo.z = perto(alvo.z, B.z, q, dt);
    cam.position.set(olho.x, olho.y, olho.z + z); cam.lookAt(alvo.x, alvo.y, alvo.z + z);
    if (S.modo === 'voo' && !parado.matches) cam.rotateZ(S.rola * .2 + Math.sin(S.t * 41) * .012 * S.treme);
    // Mais rápido, a vista abre um pouco.
    const abre = (cam.aspect < 1 ? 74 : 58) + (S.modo === 'voo' && !parado.matches ? lim((vel / S.r.vel - 1) * 48, -5, 12) : 0);
    if (Math.abs(abre - cam.fov) > .05) { cam.fov = perto(cam.fov, abre, 4, dt); cam.updateProjectionMatrix(); }
  }

  // ---- manche nas telas: um botão começa. Sem botão ligado, segurar o manche para cima também ----
  let armaPronto = false, segura = 0, deLado = 0, tinha = 0, mostrado = null;
  function mancheNasTelas(dt) {
    const ps = Manche.placas(), on = ps.length > 0; if (on !== mostrado) { mostrado = on; $('luz').classList.toggle('on', on); $('tmanche').textContent = on ? 'Ajustar o manche' : 'Ligar o manche'; }
    if (tinha && !on && S.modo === 'voo') pausa('O manche soltou. Confira o cabo.'); tinha = on;
    if (!$('manche').hidden) { armaPronto = false; segura = 0; return telaManche(); }
    if (S.modo === 'voo') return;
    if (S.modo === 'fim' && S.fimT < 1.5) { armaPronto = false; return; } // dá tempo de ver as estrelas
    const b = Manche.botao(), [x, y] = Manche.cru();
    if (!armaPronto) { if (!b && !x && !y) armaPronto = true; segura = 0; return; }
    if (S.modo === 'inicio') { const l = Math.abs(x) > .5 ? Math.sign(x) : 0; if (l && l !== deLado) escolhe(l > 0 ? 1 : 0); deLado = l; } // manche para os lados troca o avião
    segura = Math.abs(y) > .5 && Math.abs(x) < .5 ? segura + dt : 0;
    if (b || segura > 1) { armaPronto = false; segura = 0; S.modo === 'pausa' ? volta() : decola(); }
  }
  const GIRO = {cima: 0, 'a direita': 90, baixo: 180, 'a esquerda': 270};
  let ensinado = false;
  function telaManche() {
    const ps = Manche.placas(), antes = Manche.ensinando, s = Manche.anda(), i = s ? s.passo : -2, T_ = $('teste');
    if (antes && !s) ensinado = true;
    let t;
    if (s) t = i < 0 ? 'Solte o manche e espere.' : !s.solto && !s.recado ? 'Isso! Agora solte.' : i < 4 ? `${s.recado}Empurre para ${Manche.DIR[i]}.` : 'Aperte o botão de começar.';
    else t = Manche.bloqueado ? 'Esta página não pode ler o manche aqui. Abra o jogo direto no navegador.' : !ps.length ? 'Ligue o cabo USB. Depois mexa o manche ou aperte um botão.' : ensinado || Manche.ensinado ? 'Tudo certo! Mexa o manche: a bola vermelha segue.' : 'Achei o manche! Se a bola vermelha seguir certo, é só jogar.';
    if ($('mtxt').textContent !== t) $('mtxt').textContent = t;
    const pede = s && i >= 0 && i < 4 && s.solto; T_.classList.toggle('pede', !!pede); if (pede) T_.querySelector('svg').style.transform = `rotate(${GIRO[Manche.DIR[i]]}deg)`;
    const [x, y] = s ? [0, 0] : Manche.cru(), m = Math.max(1, Math.hypot(x, y)); T_.querySelector('b').style.transform = `translate(${x / m * 2.6}rem,${-y / m * 2.6}rem)`;
    const h = s ? [0, 1, 2, 3, 4].map(k => `<li class="${k < i ? 'ok' : ''}"></li>`).join('') : ''; if ($('passos').innerHTML !== h) $('passos').innerHTML = h;
    $('bensina').hidden = !!s || !ps.length; $('bensina').textContent = Manche.ensinado ? 'Ensinar de novo' : 'Ensinar as direções'; $('binverte').hidden = !!s; $('bpula').hidden = i !== 4; $('bfecha').textContent = s ? 'Cancelar' : 'Pronto';
    $('binverte').setAttribute('aria-checked', Manche.inverte);
  }

  // ---- botões da tela ----
  $('bjoga').onclick = $('bnovo').onclick = decola; $('binicio').onclick = $('bsai').onclick = inicio; $('bpausa').onclick = () => pausa(); $('bvolta').onclick = volta;
  document.querySelectorAll('#ritmo button').forEach(b => b.onclick = () => { S.ritmo = b.dataset.r; try { localStorage.setItem('papelino.ritmo', S.ritmo); } catch {} telaInicio(); });
  document.querySelectorAll('#aviao button').forEach(b => b.onclick = () => escolhe(+b.dataset.a));
  $('bsom').setAttribute('aria-pressed', Som.ligado); $('bsom').onclick = () => $('bsom').setAttribute('aria-pressed', Som.troca());
  $('bcheia').hidden = !document.documentElement.requestFullscreen; $('bcheia').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  const fechaManche = () => { if (Manche.ensinando) return Manche.cancela(); $('manche').hidden = true; armaPronto = false; $('bmanche').focus(); };
  $('bmanche').onclick = () => { ensinado = false; $('manche').hidden = false; telaManche(); $('bfecha').focus(); };
  $('bfecha').onclick = fechaManche; $('bensina').onclick = () => { Manche.comeca(); telaManche(); }; $('bpula').onclick = () => { Manche.pulaBotao(); ensinado = true; }; $('binverte').onclick = () => { Manche.viraVertical(); telaManche(); };
  addEventListener('keydown', e => { if (e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP')) return; if (!$('manche').hidden) fechaManche(); else S.modo === 'voo' ? pausa() : volta(); });
  addEventListener('keydown', e => { if (S.modo === 'inicio' && $('manche').hidden && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) escolhe(e.code === 'ArrowRight' ? 1 : 0); }); // setas também trocam o avião
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pausa(); Som.dorme(); } else Som.volta(); });
  addEventListener('pointerdown', () => Som.acorda()); addEventListener('keydown', () => Som.acorda());

  $('topo').addEventListener('click', () => S.modo === 'voo' && document.activeElement?.blur?.()); // para a barra de espaço não apertar o botão de novo

  // ---- laço ----
  let ant = 0, manual = false, ritmo = 1 / 60, divida = 0;
  // O navegador entrega os quadros com pequenos atrasos. O passo segue o ritmo médio e devolve a diferença aos poucos: o voo desliza sem tremer.
  function liso(bruto) {
    if (bruto > .1) { divida = 0; return .05; }
    ritmo += (bruto - ritmo) * .12; divida += bruto - ritmo; const paga = divida * .15; divida -= paga; return lim(ritmo + paga, 0, .05);
  }
  function quadro(agora) {
    if (!manual) {
      const bruto = (agora - ant) / 1000, dt = liso(bruto); ant = agora;
      mancheNasTelas(dt); if (S.modo !== 'pausa') { passo(dt); Mundo.render(); Mundo.mede(bruto); } // na pausa, a imagem fica parada e o aparelho descansa
    }
    requestAnimationFrame(quadro);
  }
  addEventListener('resize', () => S.modo === 'pausa' && Mundo.render());
  telaInicio(); foco(9); { const extras = ['balao', 'pipa', 'lapisao'].map(n => Mundo.obstaculo(Cenario.malha(n), 1)); extras.push(Desafios.chuvisco(0, 0, 3, 3)); Mundo.aquece(Hardware.lista.map(Hardware.peca)); extras.forEach(Mundo.solta); } requestAnimationFrame(quadro);

  // Porta para testes.
  window.Papelino = {S, passo, telas: mancheNasTelas, decola, render: Mundo.render, manual(v) { manual = v; }};
})();
