// Lê o manche (Gamepad API), o teclado e o toque. Entrega um vetor {x, y}: x para a direita, y para cima.
//
// A placa USB de fliperama aparece como um joystick comum. Conforme o modelo, o manche chega como:
//   - dois eixos (0 e 1);
//   - quatro botões;
//   - um eixo só, com oito valores ("hat").
// O ensino guarda como cada direção chega. Sem ensino, tenta os jeitos mais comuns.
const Manche = (() => {
  const CHAVE = 'papelino.manche', DIR = ['cima', 'a direita', 'baixo', 'a esquerda'];
  const lim = v => Math.max(-1, Math.min(1, v)), folga = v => Math.abs(v) < .25 ? 0 : lim(v);
  const VET = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
  let mapa = null, inverte = false, bloqueado = false, ensino = null;
  try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g) { inverte = !!g.inverte; if (g.mapa?.d?.length === 4) mapa = g.mapa; } } catch {}
  const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify({mapa, inverte})); } catch {} };

  function placas() {
    try { bloqueado = false; return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected !== false); }
    catch { bloqueado = true; return []; }
  }
  // Muitas placas repetem o mesmo nome. Vale a que estiver sendo mexida.
  const doMapa = ps => mapa ? ps.filter(p => p.id === mapa.id) : [];

  const passoHat = v => Math.round((v + 1) * 3.5);
  function hat(v, k0 = 0, sentido = 1) {
    if (v < -1.05 || v > 1.05) return [0, 0];
    return VET[(((passoHat(v) - k0) * sentido) % 8 + 8) % 8];
  }
  function peloMapa(p) {
    const [c, d, b, e] = mapa.d;
    if (c.t === 'a' && d.t === 'a' && c.i === d.i) {
      const v = p.axes[c.i];
      if (v === undefined || Math.abs(v - c.r) < .06) return [0, 0];
      const k0 = passoHat(c.v);
      return hat(v, k0, (passoHat(d.v) - k0 + 8) % 8 < 4 ? 1 : -1);
    }
    const le = m => m.t === 'b' ? (p.buttons[m.i]?.pressed ? 1 : 0) : folga(Math.max(0, ((p.axes[m.i] ?? m.r) - m.r) / (m.v - m.r)));
    return [le(d) - le(e), le(c) - le(b)];
  }
  const hatVisto = new Set();
  function padrao(p) {
    const bt = i => p.buttons[i]?.pressed ? 1 : 0;
    let x = folga(p.axes[0] || 0), y = -folga(p.axes[1] || 0);
    if (!x && !y && p.mapping === 'standard') { x = bt(15) - bt(14); y = bt(12) - bt(13); }
    // O hat parado fica fora de -1..1. Só vale depois de ser visto assim.
    if (!x && !y && p.mapping !== 'standard' && p.axes.length > 9) {
      if (Math.abs(p.axes[9]) > 1.05) hatVisto.add(p.index);
      if (hatVisto.has(p.index)) [x, y] = hat(p.axes[9]);
    }
    return [x, y];
  }
  function cru() {
    const ps = placas(), meus = doMapa(ps);
    let melhor = [0, 0], f = 0;
    for (const p of meus.length ? meus : ps) {
      const v = meus.length ? peloMapa(p) : padrao(p), m = Math.hypot(...v);
      if (m > f) { f = m; melhor = v; }
    }
    return melhor;
  }
  // Botão de ação: o ensinado ou, sem ensino, qualquer um que não seja direção.
  function botao() {
    const ps = placas(), meus = doMapa(ps);
    if (meus.length && mapa.b != null) return meus.some(p => p.buttons[mapa.b]?.pressed);
    const dir = i => meus.length ? mapa.d.some(m => m.t === 'b' && m.i === i) : i >= 12 && i <= 15;
    return (meus.length ? meus : ps).some(p => p.buttons.some((b, i) => b.pressed && !dir(i)));
  }

  // ---- teclado ----
  const tecla = {}, T = {ArrowUp: 'c', KeyW: 'c', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'e', KeyA: 'e', ArrowRight: 'd', KeyD: 'd'};
  const jogando = () => document.body.classList.contains('joga');
  addEventListener('keydown', e => { if (T[e.code]) { tecla[T[e.code]] = 1; if (jogando()) e.preventDefault(); } });
  addEventListener('keyup', e => { if (T[e.code]) tecla[T[e.code]] = 0; });

  // ---- toque: o dedo vira um manche onde encostar ----
  let toque = null;
  const bola = document.getElementById('toque'), cena = document.getElementById('cena'), RAIO = 56;
  function mostraToque() {
    bola.hidden = !toque || !jogando(); if (!toque) return;
    bola.style.left = toque.x0 + 'px'; bola.style.top = toque.y0 + 'px';
    bola.firstElementChild.style.transform = `translate(${toque.x * RAIO * .8}px,${-toque.y * RAIO * .8}px)`;
  }
  cena.addEventListener('contextmenu', e => e.preventDefault());
  cena.addEventListener('pointerdown', e => { if (toque || e.button > 0) return; toque = {id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0}; try { cena.setPointerCapture(e.pointerId); } catch {} mostraToque(); });
  cena.addEventListener('pointermove', e => {
    if (!toque || e.pointerId !== toque.id) return;
    const x = (e.clientX - toque.x0) / RAIO, y = (toque.y0 - e.clientY) / RAIO, m = Math.max(1, Math.hypot(x, y));
    toque.x = x / m; toque.y = y / m; mostraToque();
  });
  for (const n of ['pointerup', 'pointercancel']) cena.addEventListener(n, e => { if (toque?.id === e.pointerId) { toque = null; mostraToque(); } });
  addEventListener('blur', () => { for (const k in tecla) tecla[k] = 0; toque = null; mostraToque(); });

  function ler() {
    let [x, y] = cru();
    if (!x && !y) { x = (tecla.d || 0) - (tecla.e || 0); y = (tecla.c || 0) - (tecla.b || 0); }
    if (inverte) y = -y;
    if (toque) { x = toque.x; y = toque.y; }
    const m = Math.max(1, Math.hypot(x, y));
    return {x: x / m, y: y / m};
  }

  // ---- ensino: solta, cima, direita, baixo, esquerda, botão ----
  const foto = () => placas().map(p => ({id: p.id, i: p.index, a: [...p.axes], b: p.buttons.map(b => b.pressed)}));
  const igual = (a, b) => a.length === b.length && a.every((p, k) => p.i === b[k].i && p.a.every((v, j) => Math.abs(v - b[k].a[j]) < .15) && p.b.every((v, j) => v === b[k].b[j]));
  function comeca() { ensino = {passo: -1, d: [], ant: foto(), t: performance.now(), solto: false, placa: null, recado: ''}; }
  function termina(b = null) { mapa = {id: ensino.id, d: ensino.d, b}; guarda(); ensino = null; }
  function anda(agora = performance.now()) {
    const s = ensino; if (!s) return null;
    const f = foto();
    if (s.passo < 0) { // espera ficar parado para guardar o repouso
      if (!f.length || !igual(f, s.ant)) { s.ant = f; s.t = agora; }
      else if (agora - s.t > 700) { s.repouso = f; s.passo = 0; s.solto = true; }
      return s;
    }
    const base = s.repouso;
    if (f.length !== base.length) { comeca(); return ensino; } // ligaram ou soltaram uma placa no meio
    // O hat pode dizer 0 antes do primeiro movimento e só depois mostrar o repouso de verdade.
    f.forEach((p, k) => p.a.forEach((v, j) => { if (Math.abs(v) > 1.05) base[k].a[j] = v; }));
    const parado = igual(f, base);
    if (!s.solto) { if (parado) s.solto = true; return s; }
    if (parado) return s;
    for (const p of f) {
      const r = base.find(q => q.i === p.i); if (!r || (s.placa != null && s.placa !== p.i)) continue;
      const b = p.b.findIndex((v, j) => v && !r.b[j] && !s.d.some(q => q.t === 'b' && q.i === j));
      if (s.passo === 4) { if (b >= 0) { termina(b); return null; } continue; }
      let a = -1, m = .5; p.a.forEach((v, j) => { const k = Math.abs(v - r.a[j]); if (k > m) { m = k; a = j; } });
      const n = a >= 0 ? {t: 'a', i: a, v: p.a[a], r: r.a[a]} : b >= 0 ? {t: 'b', i: b} : p.b.some((v, j) => v && !r.b[j]) ? 'repetida' : null;
      if (!n) continue;
      s.solto = false;
      if (n === 'repetida' || s.d.some(q => q.t === 'a' && n.t === 'a' && q.i === n.i && Math.abs(q.v - n.v) < .2)) { s.recado = 'Essa já foi. '; return s; }
      s.recado = ''; s.placa = p.i; s.id = p.id; s.d.push(n); s.passo++;
      return s;
    }
    return s;
  }

  return {
    ler, cru, botao, placas, comeca, anda, DIR,
    cancela() { ensino = null; }, pulaBotao() { if (ensino?.passo === 4) termina(); },
    get ensinando() { return !!ensino; }, get bloqueado() { return bloqueado; }, get inverte() { return inverte; }, get mapa() { return mapa; },
    get ensinado() { return doMapa(placas()).length > 0; },
    viraVertical() { inverte = !inverte; guarda(); return inverte; }
  };
})();
