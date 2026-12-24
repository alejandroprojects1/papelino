// O mundo de mesa escolar: cena, objetos, arcos e o avião de papel. Tudo é desenhado por código.
const Mundo = (() => {
  const T = THREE, COR = {azul: 0x1266e3, verm: 0xdf2a22, amar: 0xf7b500, verde: 0x139a58, laranja: 0xf4661b, roxo: 0x6b4be6,
    branco: 0xf6f7f3, papel: 0xfbf9f1, tinta: 0x14161b, pau: 0xe9c59a, madeira: 0xe0a868, grafite: 0x2b2d33, rosa: 0xee6f8d, metal: 0xc9d1da};
  const ORDEM = ['azul', 'amar', 'verm', 'verde'], CEU = 0x8fa2ee;
  let r;
  try { r = new T.WebGLRenderer({canvas: document.getElementById('cena'), antialias: true, powerPreference: 'high-performance'}); }
  catch { document.getElementById('sem3d').hidden = false; return null; }
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(58, 1, .3, 330);
  cena.fog = new T.Fog(CEU, 110, 290);

  function tela(w, h, pinta, repete) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    if (repete) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  cena.background = tela(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6582e6'); g.addColorStop(.6, '#8fa2ee'); g.addColorStop(1, '#8fa2ee'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  cena.add(new T.HemisphereLight(0xffffff, 0x8f9fd8, 1.9));
  const sol = new T.DirectionalLight(0xfff4e2, 2.3); sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0015; sol.shadow.normalBias = .06;
  Object.assign(sol.shadow.camera, {left: -42, right: 42, top: 50, bottom: -50, near: 1, far: 150});
  cena.add(sol, sol.target);
  const frente = new T.DirectionalLight(0xffffff, .9); frente.position.set(-.3, .5, 1); cena.add(frente); // clareia o lado que a criança vê

  // ---- juntar peças em uma malha só, com a cor em cada vértice (leve para computador simples) ----
  const plast = new T.MeshPhongMaterial({vertexColors: true, shininess: 55, specular: 0x3a3a3a, side: T.DoubleSide});
  const fosco = new T.MeshPhongMaterial({vertexColors: true, shininess: 5, specular: 0x111111, side: T.DoubleSide});
  const caraMat = new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide});
  const o3 = new T.Object3D(), cx = new T.Color();
  class Pecas {
    constructor() { this.g = []; }
    por(geo, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
      const g = geo.clone(); g.deleteAttribute('uv');
      o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz); Array.isArray(s) ? o3.scale.set(...s) : o3.scale.setScalar(s); o3.updateMatrix();
      g.applyMatrix4(o3.matrix); cx.set(cor);
      const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) cx.toArray(c, i * 3);
      g.setAttribute('color', new T.BufferAttribute(c, 3)); this.g.push(g); return this;
    }
    malha(mat = plast, sombra = true) { const m = new T.Mesh(T.mergeGeometries(this.g), mat); m.castShadow = sombra; return m; }
  }
  const caixa = (a, b, c) => new T.BoxGeometry(a, b, c), cil = (a, b, h, n = 24, aberto) => new T.CylinderGeometry(a, b, h, n, 1, !!aberto), bola = (a, n = 20) => new T.SphereGeometry(a, n, n * .7 | 0);
  const giro = (pts, n = 40) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);

  // ---- tampinha: a peça da família ----
  function tampaGeo(n) {
    const g = giro([[.01, .44], [.86, .44], [.95, .41], [1, .3], [1, -.24], [.93, -.26], [.93, -.29], [.97, -.32], [.97, -.43], [.88, -.44], [.87, -.4], [.87, .3], [.01, .33]], n);
    if (n > 60) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); if (d < .985 || y < -.25) continue; const k = 1 - .035 * (.5 + .5 * Math.cos(Math.atan2(z, x) * 36)); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); }
    return g;
  }
  const TAMPA = tampaGeo(36), TAMPAFINA = tampaGeo(144);

  // ---- objetos da mesa ----
  const lapis = (p, cor, x, y, z, h, rx = 0, rz = 0) => {
    const g = new Pecas(); g.por(cil(.34, .34, h, 6), cor).por(cil(.1, .34, .9, 6), COR.pau, 0, h / 2 + .45).por(cil(.02, .11, .28, 6), COR.grafite, 0, h / 2 + 1.02).por(cil(.36, .36, .4, 12), COR.metal, 0, -h / 2 - .2).por(cil(.34, .34, .5, 12), COR.rosa, 0, -h / 2 - .6);
    const j = T.mergeGeometries(g.g); o3.position.set(x, y, z); o3.rotation.set(rx, 0, rz); o3.scale.setScalar(1); o3.updateMatrix(); j.applyMatrix4(o3.matrix); p.g.push(j);
  };
  const OBJ = {
    pote() { const p = new Pecas(); p.por(giro([[.01, 0], [2.4, 0], [2.6, .2], [3.1, 6.6], [2.85, 6.6], [2.4, .5], [.01, .5]]), COR.verde); [[0, 1.2, .1, COR.amar], [1.2, -.7, -.16, COR.verm], [-1.2, -.5, .17, COR.azul], [.2, -1.4, -.05, COR.laranja]].forEach(([x, z, i, c]) => lapis(p, c, x, 5.6, z, 8, i * .5, -i)); return p.malha(); },
    livros() { const p = new Pecas(); let y = 0; [COR.azul, COR.branco, COR.verde, COR.roxo, COR.laranja].forEach((c, i) => { const h = 1 + i * 7 % 3 * .28, w = 7.4 - i % 2 * .8, a = [.06, -.12, .16, -.05, .1][i]; p.por(caixa(w, .18, 5.6), c, 0, y + .09, 0, 0, a).por(caixa(w, .18, 5.6), c, 0, y + h - .09, 0, 0, a).por(caixa(w - .5, h - .3, 5.2), COR.papel, .1, y + h / 2, 0, 0, a).por(caixa(.24, h, 5.6), c, -w / 2 * Math.cos(a), y + h / 2, w / 2 * Math.sin(a), 0, a); y += h; }); return p.malha(); },
    torre() { const p = new Pecas(); ['azul', 'amar', 'verm', 'verde', 'azul', 'amar'].forEach((c, i) => p.por(TAMPA, COR[c], Math.sin(i * 2.1) * .22, 1.1 + i * 2.18, Math.cos(i * 3) * .2, 0, i, 0, 2.5)); return p.malha(); },
    tampa(c = 'amar') { return new Pecas().por(TAMPAFINA, COR[c], 0, 1.7, 0, Math.PI, 0, 0, 4).malha(); },
    lapisao() { const p = new Pecas(); lapis(p, COR.amar, 0, 8.6, 0, 15); const m = p.malha(); return m; },
    borracha() { return new Pecas().por(caixa(5.6, 2.4, 3.4), COR.branco, 0, 1.2).por(caixa(3.4, 2.5, 3.5), COR.azul, -.9, 1.22).malha(); },
    garrafa() {
      const g = new T.Group(), p = new Pecas().por(cil(2.62, 2.62, 3, 36, true), COR.verm, 0, 6.2).por(TAMPA, COR.verm, 0, 15.6, 0, 0, 0, 0, 1.3);
      const v = new T.Mesh(giro([[.01, 0], [2.2, 0], [2.6, .4], [2.6, 3.6], [2.36, 4], [2.6, 4.4], [2.6, 8.4], [2.36, 8.8], [2.6, 9.2], [2.5, 11], [1.9, 13], [1.1, 14.4], [1, 15.2]], 32), new T.MeshPhongMaterial({color: 0xd9f2ff, transparent: true, opacity: .4, shininess: 120, depthWrite: false}));
      g.add(p.malha(), v); return g;
    },
    esquadro() { const p = new Pecas(), H = 13, W = 9, e = 1.5, q = .35; p.por(caixa(e, H, q), COR.laranja, -W / 2, H / 2).por(caixa(W, e, q), COR.laranja, 0, e / 2).por(caixa(e, Math.hypot(H, W) - .6, q), COR.laranja, 0, H / 2, 0, 0, 0, Math.atan2(W, H)); return p.malha(); },
    regua() { const p = new Pecas().por(caixa(3, 16, .3), COR.verde, 0, 8); for (let i = 1; i < 32; i++) p.por(caixa(i % 5 ? .7 : 1.4, .1, .34), COR.branco, -1.5 + (i % 5 ? .35 : .7), i * .5); return p.malha(); }
  };

  // ---- chão: mar de EVA e pista de madeira ----
  const eva = tela(512, 512, (c, w, h) => {
    c.fillStyle = '#2f73f2'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = i * 197 % w, y = i * 311 % h, a = 9 + i * 7 % 15; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { c.fillStyle = '#1f5cd6'; c.beginPath(); c.ellipse(x + dx, y + dy, a, a * .72, 0, 0, 7); c.fill(); c.fillStyle = '#3b7ef6'; c.beginPath(); c.ellipse(x + dx + 1, y + dy + 4, a * .9, a * .6, 0, 0, 7); c.fill(); } }
  }, true); eva.repeat.set(16, 16);
  const mar = new T.Mesh(new T.PlaneGeometry(700, 700), new T.MeshLambertMaterial({map: eva})); mar.rotation.x = -Math.PI / 2; mar.receiveShadow = true; cena.add(mar);
  const madeira = tela(512, 512, (c, w, h) => {
    c.fillStyle = '#ecc28a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) { const x = i * 89 % w; c.strokeStyle = i % 3 ? '#d9a86a44' : '#f8d9a855'; c.lineWidth = 1 + i % 4; c.beginPath(); for (const d of [0]) { c.moveTo(x, -5); for (let y = 0; y <= h; y += 32) c.lineTo(x + Math.sin(y / h * Math.PI * 2 + i) * 6 + d, y); } c.stroke(); }
    c.fillStyle = '#b98547'; for (const x of [w / 3, w * 2 / 3]) c.fillRect(x - 2, 0, 4, h); c.fillRect(0, 0, w, 5);
  }, true); madeira.repeat.set(1, 28);
  const pista = new T.Group(), LARG = 12;
  const tabua = new T.Mesh(new T.PlaneGeometry(LARG, 392), new T.MeshLambertMaterial({map: madeira})); tabua.rotation.x = -Math.PI / 2; tabua.position.y = .5; tabua.receiveShadow = true;
  pista.add(tabua, new Pecas().por(caixa(.8, 1.5, 392), 0xe8893a, -LARG / 2, .4).por(caixa(.8, 1.5, 392), 0xe8893a, LARG / 2, .4).malha(plast, false)); cena.add(pista);

  // Lá embaixo passa um carrinho de tampinhas: é o mesmo mundo.
  const carro = (() => { const p = new Pecas().por(TAMPA, COR.verm, 0, 1.2, -.8, 0, 0, 0, 1.15).por(TAMPA, COR.verm, 0, 1.2, .8, 0, 0, 0, 1.15).por(TAMPA, COR.amar, 0, 2.2, .7, .9, 0, 0, .9); for (const x of [-1.3, 1.3]) for (const z of [-1, 1]) p.por(TAMPA, COR.azul, x, .75, z, 0, 0, Math.PI / 2, .72); for (const x of [-.5, .5]) p.por(cil(.42, .42, .2), COR.branco, x, 1.9, -1.6, -1.2); return p.malha(); })();
  cena.add(carro);

  // ---- objetos dos lados, que voltam para a frente quando ficam para trás ----
  const lados = [], fila = ['pote', 'torre', 'livros', 'garrafa', 'tampa', 'lapisao', 'borracha', 'esquadro', 'regua', 'torre', 'pote', 'garrafa', 'livros', 'tampa'];
  const PASSO = 21, FUNDO = PASSO * fila.length;
  [-1, 1].forEach((lado, k) => fila.forEach((_, i) => {
    const nome = fila[(i * (k ? 3 : 1) + k * 5) % fila.length], m = OBJ[nome](nome === 'tampa' ? ORDEM[(i + k * 2) % 4] : undefined);
    m.position.set(lado * (22 + (i * 13 + k * 5) % 24), 0, 30 - i * PASSO - k * 9); m.rotation.y = nome === 'lapisao' ? 0 : ((i * 7 + k) % 10 - 5) * .12; m.scale.setScalar(1 + (i * 5 + k) % 4 * .16);
    lados.push(m); cena.add(m);
  }));

  // ---- arcos de material escolar. Raio de dentro = 1 ----
  const ARCOS = {
    fita: () => new Pecas().por(giro([[1, -.26], [1.09, -.26], [1.09, .26], [1, .26], [1, -.26]], 56), 0xc98f52, 0, 0, 0, Math.PI / 2).por(giro([[1.09, -.25], [1.36, -.25], [1.36, .25], [1.09, .25]], 56), COR.amar, 0, 0, 0, Math.PI / 2).malha(),
    bastidor: () => new Pecas().por(new T.TorusGeometry(1.06, .07, 10, 56), 0xf0c485, 0, 0, 0, 0, 0, 0, [1, 1, 2.2]).por(new T.TorusGeometry(1.19, .07, 10, 56), 0xc67f3a, 0, 0, 0, 0, 0, 0, [1, 1, 1.9]).por(caixa(.12, .24, .24), COR.metal, -.1, 1.33).por(caixa(.12, .24, .24), COR.metal, .1, 1.33).por(cil(.045, .045, .56, 10), COR.metal, 0, 1.36, 0, 0, 0, Math.PI / 2).por(cil(.1, .1, .12, 14), COR.metal, .32, 1.36, 0, 0, 0, Math.PI / 2).malha(),
    espiral: () => { class Mola extends T.Curve { getPoint(t, v = new T.Vector3()) { const a = t * Math.PI * 2, b = a * 26, k = 1.17 + .15 * Math.cos(b); return v.set(Math.cos(a) * k, Math.sin(a) * k, .17 * Math.sin(b)); } } return new Pecas().por(new T.TubeGeometry(new Mola(), 460, .035, 5, true), COR.verm).por(new T.TorusGeometry(1.17, .05, 8, 56), COR.branco).malha(); },
    regua: () => { const p = new Pecas().por(giro([[1, -.05], [1.34, -.05], [1.34, .05], [1, .05], [1, -.05]], 64), COR.verde, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = i % 5 ? .09 : .19, d = 1.33 - l / 2; p.por(caixa(l, .022, .115), COR.branco, Math.cos(a) * d, Math.sin(a) * d, 0, 0, 0, a); } return p.malha(); },
    tampinha: () => { const g = giro([[1, -.3], [1.2, -.3], [1.24, -.24], [1.24, -.14], [1.2, -.1], [1.27, -.06], [1.27, .24], [1.2, .3], [1, .3], [1, -.3]], 144), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); if (d < 1.25) continue; const k = 1 - .04 * (.5 + .5 * Math.cos(Math.atan2(z, x) * 36)); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return new Pecas().por(g, COR.azul, 0, 0, 0, Math.PI / 2).por(giro([[1, -.31], [1.1, -.31], [1.1, .31], [1, .31]], 56), COR.branco, 0, 0, 0, Math.PI / 2).malha(); }
  };
  const TIPOS = Object.keys(ARCOS), moldes = {}, FIO = cil(.012, .012, 9, 5), AURA = new T.TorusGeometry(.955, .04, 8, 56);
  const matFio = new T.MeshBasicMaterial({color: 0xffffff});
  function arco(tipo, raio, peca) {
    const g = new T.Group(), corpo = (moldes[tipo] ||= ARCOS[tipo]()).clone();
    const aura = new T.Mesh(AURA, new T.MeshBasicMaterial({color: 0xffffff, fog: false})); aura.visible = false;
    const fio = new T.Mesh(FIO, matFio); fio.position.y = 5.7;
    peca.scale.setScalar(.74); g.add(corpo, aura, fio, peca);
    g.scale.setScalar(raio); g.userData = {corpo, aura, peca}; cena.add(g); return g;
  }
  function solta(g) { cena.remove(g); g.traverse(m => { if (m.isMesh && m.geometry === AURA) m.material.dispose(); }); }

  // ---- ventilador ----
  function ventilador() {
    const g = new T.Group(), p = new Pecas().por(cil(3, 3.4, .8, 32), COR.branco, 0, .4).por(cil(.35, .45, 40, 14), COR.branco, 0, -19).por(bola(1.1), COR.branco, 0, 0, -.9);
    for (const k of [1, 2, 3, 4]) p.por(new T.TorusGeometry(k, k === 4 ? .22 : .06, 8, 40), k === 4 ? COR.azul : COR.branco, 0, 0, 1.1);
    for (let i = 0; i < 12; i++) p.por(cil(.05, .05, 4, 5), COR.branco, Math.cos(i * Math.PI / 6) * 2, Math.sin(i * Math.PI / 6) * 2, 1.1, 0, 0, i * Math.PI / 6 + Math.PI / 2);
    p.g.splice(0, 1);
    const h = new Pecas().por(cil(.7, .7, .7, 20), COR.verm, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; h.por(bola(1, 14), COR.amar, Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0, .35, 0, a, [1.7, .85, .12]); }
    const helice = h.malha(); g.add(p.malha(), helice); g.userData.helice = helice; cena.add(g); return g;
  }

  // ---- avião: folha de caderno dobrada ----
  const folha = tela(1024, 1024, (c, w, h) => {
    c.fillStyle = '#fffef8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#7fb2ee'; for (let y = 30; y < h; y += 62) c.fillRect(0, y, w, 7);
    c.fillStyle = '#ef6a6a'; c.fillRect(118, 0, 9, h);
  });
  const ESP = 2.35, COMP = 5.2, NARIZ = -2.9; // meia envergadura, comprimento, ponta
  function aviaoGeo() {
    const P = [], U = [], C = [], ponto = [];
    // u: do meio para a ponta da asa. t: da ponta do nariz para trás.
    const asa = (lado, u, t, y) => [lado * (.09 * t + (ESP - .09) * u * t), y, NARIZ + COMP * t - u * u * t * .25];
    const quad = (f, u0, u1, v0, v1, n, m, cor, uv) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => { const u = u0 + (u1 - u0) * a / n, v = v0 + (v1 - v0) * b / m; return [u, v, f(u, v)]; }); for (const k of [0, 1, 2, 0, 2, 3]) { const [u, v, p] = q[k]; P.push(...p); U.push(...uv(u, v, p)); C.push(...cor); } } };
    for (const l of [-1, 1]) {
      quad((u, t) => asa(l, u, t, .16 * u * t), 0, 1, 0, 1, 6, 8, [1, 1, 1], (u, t, p) => [.5 + p[0] * .19, .05 + t * .9]);           // asa
      quad((u, t) => asa(l, u, t, .035 + .16 * u * t), .5, .57, 0, .86, 1, 8, [.5, .55, .7], () => [.03, .985]);                         // sombra da dobra
      quad((u, t) => asa(l, u, t * (1 - .3 * u), .06 + .16 * u * t), 0, .52, 0, .84, 4, 8, [.9, .925, 1], (u, t, p) => { const x = p[0] * l * .14, z = (p[2] - NARIZ) * .14; return [.3 + (x + z) * .7, .1 + (z - x) * .7]; }); // aba dobrada, com a pauta em outra direção
      quad((u, t) => [l * .09 * t * (1 - u), -.95 * u * t, NARIZ + COMP * t + u * t * -.35], 0, 1, 0, 1, 2, 8, [.9, .92, .98], (u, t) => [.2 + u * .25, .05 + t * .9]); // quilha
    }
    const g = new T.BufferGeometry(); const pos = new T.BufferAttribute(new Float32Array(P), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', pos); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length).fill(1), 3));
    return {g, base: new Float32Array(P)};
  }
  const matPapel = new T.MeshPhongMaterial({map: folha, vertexColors: true, flatShading: true, side: T.DoubleSide, shininess: 4, specular: 0x111111, emissive: 0x2a2c36});
  function aviao() {
    const {g, base} = aviaoGeo(), nave = new T.Group(), papel = new T.Mesh(g, matPapel); papel.castShadow = true; papel.frustumCulled = false; nave.add(papel);
    const rosto = new T.Group(), olhos = [];
    for (const l of [-1, 1]) {
      const o = new T.Group(); o.position.set(l * .41, .5, -1.05); o.rotation.order = 'YXZ'; o.rotation.y = -l * .1;
      const fundo = new Pecas().por(cil(.44, .44, .12, 32), COR.branco, 0, 0, 0, Math.PI / 2).por(new T.TorusGeometry(.44, .035, 8, 36), COR.tinta, 0, 0, -.05).malha(caraMat);
      const pup = new Pecas().por(cil(.23, .23, .06, 24), COR.tinta, 0, 0, -.08, Math.PI / 2).por(cil(.075, .075, .03, 14), COR.branco, .08, .09, -.12, Math.PI / 2).malha(plast, false);
      o.add(fundo, pup); o.userData.pup = pup; rosto.add(o); olhos.push(o);
    }
    const boca = new Pecas().por(new T.TorusGeometry(.23, .05, 8, 22, Math.PI), COR.tinta, 0, 0, 0, 0, 0, Math.PI).malha(plast, false); boca.position.set(0, .3, -1.72); boca.rotation.x = .55; rosto.add(boca);
    nave.add(rosto); cena.add(nave);
    const pos = g.attributes.position, chao = (x, y, z) => Math.sin(x * 5.3 + z * 3.1) * Math.sin(z * 4.7 - x * 2.2) + .6 * Math.sin(x * 9.1 - z * 6.3);
    return {nave, rosto, olhos, boca,
      // flexao: quanto as asas sobem. torcao: uma sobe mais que a outra. amassa: 0 liso, 1 bem amassado.
      dobra(flexao, torcao, amassa) {
        const a = pos.array;
        for (let i = 0; i < a.length; i += 3) {
          const x = base[i], y = base[i + 1], z = base[i + 2], u = Math.abs(x) / ESP, k = amassa ? chao(x, y, z) * amassa : 0;
          a[i] = x * (1 - amassa * .16 * u) + k * .06; a[i + 1] = y + u * u * (flexao + Math.sign(x) * torcao) + k * .2 * Math.min(1, u * 3 + .15); a[i + 2] = z + k * .1;
        }
        pos.needsUpdate = true;
      }};
  }
  // Amigos ao longe, como os do céu do Bincarro.
  const amigos = [0, 1, 2].map(i => { const m = new T.Mesh(aviaoGeo().g, matPapel); m.userData = {x: [-26, 30, -40][i], y: [21, 25, 30][i], z: [-70, -95, -120][i], f: i * 2}; cena.add(m); return m; });

  // ---- papel picado ----
  const MAX = 170, picado = new T.InstancedMesh(new T.PlaneGeometry(.34, .24), new T.MeshLambertMaterial({side: T.DoubleSide, emissive: 0x333333}), MAX), bits = [];
  picado.frustumCulled = false; for (let i = 0; i < MAX; i++) { bits.push({v: 0}); picado.setColorAt(i, cx.set([COR.verm, COR.amar, COR.verde, COR.azul, COR.branco, COR.laranja][i % 6])); } cena.add(picado);
  let vez = 0;
  function solto(x, y, z, vx, vy, vz, vida, peso = 5) { Object.assign(bits[vez = (vez + 1) % MAX], {x, y, z, vx, vy, vz, v: vida, peso, a: Math.random() * 6}); }
  function andaBits(dt) {
    bits.forEach((b, i) => {
      if (b.v > 0) { b.v -= dt; b.vy -= b.peso * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += dt * 7; o3.position.set(b.x, b.y, b.z); o3.rotation.set(b.a, b.a * .7, 0); o3.scale.setScalar(Math.min(1, b.v * 3)); }
      else { o3.position.set(0, -99, 0); o3.scale.setScalar(0); }
      o3.updateMatrix(); picado.setMatrixAt(i, o3.matrix);
    });
    picado.instanceMatrix.needsUpdate = true;
  }

  // Move o mundo com o avião: só o que fica para trás volta para a frente.
  function acompanha(z, t, tras = 24) {
    mar.position.z = z - 150; eva.offset.y = -mar.position.z / (700 / 16) % 1;
    pista.position.z = z - 160; madeira.offset.y = -pista.position.z / 14 % 1;
    for (const m of lados) { while (m.position.z > z + tras) m.position.z -= FUNDO; while (m.position.z < z + tras - FUNDO) m.position.z += FUNDO; }
    carro.position.set(Math.sin(t * .5) * 2.8, .5, z - 46 + Math.sin(t * .23) * 14); carro.rotation.y = -Math.cos(t * .5) * .16;
    for (const m of amigos) { const d = m.userData; m.position.set(d.x + Math.sin(t * .3 + d.f) * 7, d.y + Math.sin(t * .7 + d.f) * 2, z + d.z); m.rotation.set(0, Math.cos(t * .3 + d.f) * -.4, Math.cos(t * .3 + d.f) * -.4); }
    sol.target.position.set(0, 0, z - 26); sol.position.set(-26, 62, z + 4);
  }

  // ---- qualidade: baixa sozinha se o aparelho não der conta ----
  let nivel = 0, soma = 0, n = 0;
  const NIVEIS = [{pr: 2, s: 1}, {pr: 1.25, s: 1}, {pr: 1, s: 0}, {pr: .7, s: 0}];
  function tamanho() { const q = NIVEIS[nivel]; r.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr)); r.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 74 : 58; camera.updateProjectionMatrix(); sol.castShadow = !!q.s; }
  addEventListener('resize', tamanho); tamanho();
  function mede(dt) { if (dt > .25) return; soma += dt; if (++n < 75) return; if (soma / n > 1 / 40 && nivel < 3) { nivel++; tamanho(); } soma = n = 0; }

  return {T, COR, Pecas, caixa, cil, bola, TIPOS, cena, camera, render: () => r.render(cena, camera), arco, solta, ventilador, aviao, solto, andaBits, acompanha, mede, get nivel() { return nivel; }, info: r.info};
})();
