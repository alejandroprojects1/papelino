// A base do mundo: cena, luz, arcos e o avião de papel. O cenário fica em cenario.js. Tudo é desenhado por código.
const Mundo = (() => {
  const T = THREE, COR = {azul: 0x1266e3, verm: 0xdf2a22, amar: 0xf7b500, verde: 0x139a58, laranja: 0xf4661b, roxo: 0x6b4be6,
    branco: 0xf6f7f3, papel: 0xfbf9f1, tinta: 0x14161b, pau: 0xe9c59a, madeira: 0xe0a868, grafite: 0x2b2d33, rosa: 0xee6f8d, metal: 0xc9d1da};
  const ORDEM = ['azul', 'amar', 'verm', 'verde'], CEU = 0x8fa2ee;
  let r;
  try { r = new T.WebGLRenderer({canvas: document.getElementById('cena'), antialias: true, powerPreference: 'high-performance'}); }
  catch { document.getElementById('sem3d').hidden = false; return null; }
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(58, 1, .5, 310);
  cena.fog = new T.Fog(CEU, 110, 290);

  function tela(w, h, pinta, repete) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    if (repete) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  cena.background = tela(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6582e6'); g.addColorStop(.6, '#8fa2ee'); g.addColorStop(1, '#8fa2ee'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  cena.add(new T.HemisphereLight(0xffffff, 0x8f9fd8, 1.9));
  const sol = new T.DirectionalLight(0xfff4e2, 2.3); sol.position.set(-26, 62, 4);
  cena.add(sol);
  const frente = new T.DirectionalLight(0xffffff, .9); frente.position.set(-.3, .5, 1); cena.add(frente); // clareia o lado que a criança vê

  // ---- juntar peças em uma malha só, com a cor em cada vértice (leve para computador simples) ----
  // Texturas de material, todas em uma pilha só: 0 plástico, 1 madeira, 2 folhas de papel, 3 algodão, 4 metal escovado, 5 papelão.
  // Cada peça escolhe a sua pela cor. O valor do meio (128) não muda a cor.
  const LADO = 256, pilha = (() => {
    const n = 6, d = new Uint8Array(LADO * LADO * 4 * n), sorte = Float32Array.from({length: 4096}, () => Math.random());
    const ruido = (x, y, px, py, s) => { const a = x / LADO * px, b = y / LADO * py, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, f = k => k * k * (3 - 2 * k), r = (p, q) => sorte[((p % px) * 57 + (q % py) * 131 + s * 977) & 4095]; const c = r(i, j) + (r(i + 1, j) - r(i, j)) * f(u), e = r(i, j + 1) + (r(i + 1, j + 1) - r(i, j + 1)) * f(u); return c + (e - c) * f(v) - .5; };
    const fio = Array.from({length: LADO}, () => Math.random() - .5);
    const F = [
      (x, y) => ruido(x, y, 128, 128, 1) * .10 + ruido(x, y, 8, 8, 2) * .07,
      (x, y) => { const o = x + ruido(x, y, 4, 3, 3) * 26, v = Math.sin(o / LADO * Math.PI * 2 * 9); return v * .09 + (v > .82 ? -.16 : 0) + ruido(x, y, 128, 6, 4) * .22; },
      (x, y) => (y % 8 < 2 ? -.17 : .02) + ruido(x, y, 32, 128, 5) * .08,
      (x, y) => ruido(x, y, 6, 6, 6) * .16 + ruido(x, y, 20, 20, 7) * .12 + ruido(x, y, 90, 90, 8) * .08,
      (x, y) => fio[y] * .16 + ruido(x, y, 4, 64, 9) * .10,
      (x, y) => Math.sin(x / LADO * Math.PI * 2 * 24) * .05 + ruido(x, y, 100, 40, 10) * .16 + ruido(x, y, 12, 12, 11) * .08
    ];
    F.forEach((f, k) => { for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) { const i = ((k * LADO + y) * LADO + x) * 4, v = 128 * (1 + f(x, y)); d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v)); d[i + 3] = 255; } });
    const t = new T.DataArrayTexture(d, LADO, LADO, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  const camada = {[COR.pau]: 1, 0xb8692e: 1, 0xc67f3a: 1, 0xf0c485: 1, [COR.papel]: 2, 0xffffff: 3, [COR.metal]: 4, 0xdfe5ea: 4, 0xc98f52: 5};
  function comTextura(m) {
    m.onBeforeCompile = s => {
      s.uniforms.pilha = {value: pilha};
      s.vertexShader = 'attribute vec3 grao; varying vec3 vGrao;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGrao = grao;');
      s.fragmentShader = 'precision mediump sampler2DArray; uniform sampler2DArray pilha; varying vec3 vGrao;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= texture(pilha, vec3(vGrao.xy, floor(vGrao.z + .5))).r * 1.992;');
    };
    return m;
  }
  const plast = comTextura(new T.MeshPhongMaterial({vertexColors: true, shininess: 55, specular: 0x3a3a3a, side: T.DoubleSide}));
  const caraMat = new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide});
  const o3 = new T.Object3D(), cx = new T.Color();
  class Pecas {
    constructor(dens = .3) { this.g = []; this.dens = dens; } // dens: quantas vezes a textura cabe em uma unidade
    por(geo, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
      const g = geo.clone(), p = g.attributes.position, nn = g.attributes.normal, t = new Float32Array(p.count * 3), cam = camada[cor] ?? 0; g.deleteAttribute('uv');
      const e = Array.isArray(s) ? s : [s, s, s];
      for (let i = 0; i < p.count; i++) { // a textura vem de cima, da frente ou do lado, conforme a face
        const X = p.getX(i) * e[0], Y = p.getY(i) * e[1], Z = p.getZ(i) * e[2], a = Math.abs(nn.getX(i)), b = Math.abs(nn.getY(i)), c = Math.abs(nn.getZ(i)), d = this.dens;
        t[i * 3] = (b > a && b > c ? X : a > c ? Z : X) * d; t[i * 3 + 1] = (b > a && b > c ? Z : Y) * d; t[i * 3 + 2] = cam;
      }
      g.setAttribute('grao', new T.BufferAttribute(t, 3));
      o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz); Array.isArray(s) ? o3.scale.set(...s) : o3.scale.setScalar(s); o3.updateMatrix();
      g.applyMatrix4(o3.matrix); cx.set(cor);
      const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) cx.toArray(c, i * 3);
      g.setAttribute('color', new T.BufferAttribute(c, 3)); this.g.push(g); return this;
    }
    junto(outra, x = 0, y = 0, z = 0, rx = 0, s = 1, rz = 0, ry = 0) { // copia outro conjunto de peças para dentro deste
      o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz); o3.scale.setScalar(s); o3.updateMatrix(); const m = o3.matrix.clone();
      for (const g of outra.g) this.g.push(g.clone().applyMatrix4(m)); return this;
    }
    malha(mat = plast) { return new T.Mesh(T.mergeGeometries(this.g), mat); }
  }
  const caixa = (a, b, c) => new T.BoxGeometry(a, b, c), cil = (a, b, h, n = 24, aberto) => new T.CylinderGeometry(a, b, h, n, 1, !!aberto), bola = (a, n = 20) => new T.SphereGeometry(a, n, n * .7 | 0);
  const giro = (pts, n = 40) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);

  // ---- tampinha: a peça da família ----
  function tampaGeo(n) {
    const g = giro([[.01, .44], [.86, .44], [.95, .41], [1, .3], [1, -.24], [.93, -.26], [.93, -.29], [.97, -.32], [.97, -.43], [.88, -.44], [.87, -.4], [.87, .3], [.01, .33]], n);
    if (n > 60) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); if (d < .985 || y < -.25) continue; const k = 1 - .035 * (.5 + .5 * Math.cos(Math.atan2(z, x) * 36)); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); }
    return g;
  }
  const TAMPA = tampaGeo(36), TAMPALEVE = tampaGeo(18);

  // ---- arcos de material escolar. Raio de dentro = 1 ----
  const ARCOS = {
    fita: () => new Pecas(1).por(giro([[1, -.26], [1.09, -.26], [1.09, .26], [1, .26], [1, -.26]], 56), 0xc98f52, 0, 0, 0, Math.PI / 2).por(giro([[1.09, -.25], [1.36, -.25], [1.36, .25], [1.09, .25]], 56), COR.amar, 0, 0, 0, Math.PI / 2).malha(),
    bastidor: () => new Pecas(1).por(new T.TorusGeometry(1.06, .07, 10, 56), 0xf0c485, 0, 0, 0, 0, 0, 0, [1, 1, 2.2]).por(new T.TorusGeometry(1.19, .07, 10, 56), 0xc67f3a, 0, 0, 0, 0, 0, 0, [1, 1, 1.9]).por(caixa(.12, .24, .24), COR.metal, -.1, 1.33).por(caixa(.12, .24, .24), COR.metal, .1, 1.33).por(cil(.045, .045, .56, 10), COR.metal, 0, 1.36, 0, 0, 0, Math.PI / 2).por(cil(.1, .1, .12, 14), COR.metal, .32, 1.36, 0, 0, 0, Math.PI / 2).malha(),
    espiral: () => { class Mola extends T.Curve { getPoint(t, v = new T.Vector3()) { const a = t * Math.PI * 2, b = a * 26, k = 1.17 + .15 * Math.cos(b); return v.set(Math.cos(a) * k, Math.sin(a) * k, .17 * Math.sin(b)); } } return new Pecas(1).por(new T.TubeGeometry(new Mola(), 460, .035, 5, true), COR.verm).por(new T.TorusGeometry(1.17, .05, 8, 56), COR.branco).malha(); },
    regua: () => { const p = new Pecas(1).por(giro([[1, -.05], [1.34, -.05], [1.34, .05], [1, .05], [1, -.05]], 64), COR.verde, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = i % 5 ? .09 : .19, d = 1.33 - l / 2; p.por(caixa(l, .022, .115), COR.branco, Math.cos(a) * d, Math.sin(a) * d, 0, 0, 0, a); } return p.malha(); },
    tampinha: () => { const g = giro([[1, -.3], [1.2, -.3], [1.24, -.24], [1.24, -.14], [1.2, -.1], [1.27, -.06], [1.27, .24], [1.2, .3], [1, .3], [1, -.3]], 144), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); if (d < 1.25) continue; const k = 1 - .04 * (.5 + .5 * Math.cos(Math.atan2(z, x) * 36)); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return new Pecas(1).por(g, COR.azul, 0, 0, 0, Math.PI / 2).por(giro([[1, -.31], [1.1, -.31], [1.1, .31], [1, .31]], 56), COR.branco, 0, 0, 0, Math.PI / 2).malha(); }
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
    const g = new T.Group(), p = new Pecas(1).por(cil(3, 3.4, .8, 32), COR.branco, 0, .4).por(cil(.35, .45, 40, 14), COR.branco, 0, -19).por(bola(1.1), COR.branco, 0, 0, -.9);
    for (const k of [1, 2, 3, 4]) p.por(new T.TorusGeometry(k, k === 4 ? .22 : .06, 8, 40), k === 4 ? COR.azul : COR.branco, 0, 0, 1.1);
    for (let i = 0; i < 12; i++) p.por(cil(.05, .05, 4, 5), COR.branco, Math.cos(i * Math.PI / 6) * 2, Math.sin(i * Math.PI / 6) * 2, 1.1, 0, 0, i * Math.PI / 6 + Math.PI / 2);
    p.g.splice(0, 1);
    const h = new Pecas(1).por(cil(.7, .7, .7, 20), COR.verm, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; h.por(bola(1, 14), COR.amar, Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0, .35, 0, a, [1.7, .85, .12]); }
    const helice = h.malha(); g.add(p.malha(), helice); g.userData.helice = helice; cena.add(g); return g;
  }

  // ---- avião: folha de caderno dobrada ----
  const folha = tela(1024, 1024, (c, w, h) => {
    c.fillStyle = '#fffef8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#7fb2ee'; for (let y = 30; y < h; y += 62) c.fillRect(0, y, w, 7);
    c.fillStyle = '#ef6a6a'; c.fillRect(118, 0, 9, h);
    for (let i = 0; i < 900; i++) { c.strokeStyle = i % 2 ? '#8a7f6a1c' : '#ffffff55'; c.lineWidth = 1.5; const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16); c.stroke(); } // fibras do papel
    for (const [cor, xs] of [['#f4661b', [22, 92]], ['#1266e3', [w - 92, w - 22]]]) { c.strokeStyle = cor + 'cc'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); for (let y = 40; y < h * .5; y += 13) { c.moveTo(xs[0] + Math.random() * 10, y); c.lineTo(xs[1] - Math.random() * 10, y - 20); } c.stroke(); } // lápis de cor na ponta das asas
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
    const {g, base} = aviaoGeo(), nave = new T.Group(), papel = new T.Mesh(g, matPapel); papel.frustumCulled = false; nave.add(papel);
    const rosto = new T.Group(), olhos = [];
    for (const l of [-1, 1]) {
      const o = new T.Group(); o.position.set(l * .41, .5, -1.05); o.rotation.order = 'YXZ'; o.rotation.y = -l * .1;
      const fundo = new Pecas(1).por(cil(.44, .44, .12, 32), COR.branco, 0, 0, 0, Math.PI / 2).por(new T.TorusGeometry(.44, .035, 8, 36), COR.tinta, 0, 0, -.05).malha(caraMat);
      const pup = new Pecas(1).por(cil(.23, .23, .06, 24), COR.tinta, 0, 0, -.08, Math.PI / 2).por(cil(.075, .075, .03, 14), COR.branco, .08, .09, -.12, Math.PI / 2).malha();
      o.add(fundo, pup); o.userData.pup = pup; rosto.add(o); olhos.push(o);
    }
    const boca = new Pecas(1).por(new T.TorusGeometry(.23, .05, 8, 22, Math.PI), COR.tinta, 0, 0, 0, 0, 0, Math.PI).malha(); boca.position.set(0, .3, -1.72); boca.rotation.x = .55; rosto.add(boca);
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
  // ---- sombra do avião e risco de ar na ponta das asas ----
  const sombraNave = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, NARIZ, -ESP, 0, NARIZ + COMP * .95, 0, 0, NARIZ + COMP, 0, 0, NARIZ, 0, 0, NARIZ + COMP, ESP, 0, NARIZ + COMP * .95]), 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({color: 0x10233f, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide})); m.frustumCulled = false; cena.add(m); return m; })();
  const PONTOS = 16, riscos = [-1, 1].map(l => { const g = new T.BufferGeometry(), idx = []; for (let i = 0; i < PONTOS - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(new Float32Array(PONTOS * 6), 3).setUsage(T.DynamicDrawUsage)); const m = new T.Mesh(g, new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .55, depthWrite: false, side: T.DoubleSide})); m.frustumCulled = false; cena.add(m); return {l, m, h: []}; });
  const ponta = new T.Vector3();
  function rastro(nave, forca, dt) {
    sombraNave.position.set(nave.position.x + nave.position.y * .3, .12, nave.position.z); sombraNave.rotation.y = nave.rotation.y; sombraNave.scale.setScalar(1 - nave.position.y * .02);
    for (const {l, m, h} of riscos) {
      ponta.set(l * ESP * .97, .35, NARIZ + COMP * .78); nave.updateMatrixWorld(); ponta.applyMatrix4(nave.matrixWorld);
      h.unshift([ponta.x, ponta.y, ponta.z, forca]); if (h.length > PONTOS) h.length = PONTOS;
      const a = m.geometry.attributes.position; for (let i = 0; i < PONTOS; i++) { const [x, y, z, f] = h[Math.min(i, h.length - 1)], w = .09 * f * (1 - i / (PONTOS - 1)); a.setXYZ(i * 2, x, y + w, z); a.setXYZ(i * 2 + 1, x, y - w, z); } a.needsUpdate = true; m.visible = forca > .02 || h.some(p => p[3] > .02);
    }
  }
  // Prepara arcos e materiais antes do primeiro voo, para não travar no "Jogar".
  function aquece(pecas) { const g = TIPOS.map((t, i) => arco(t, 1, pecas[i])); pecas.slice(TIPOS.length).forEach(p => g[0].add(p)); g.forEach(x => { x.position.set(0, 8, camera.position.z + (camera.getWorldDirection(ponta).z > 0 ? 200 : -200)); }); r.compile(cena, camera); g.forEach(solta); }

  // ---- papel picado ----
  const MAX = 170, picado = new T.InstancedMesh(new T.PlaneGeometry(.34, .24), new T.MeshLambertMaterial({side: T.DoubleSide, emissive: 0x333333}), MAX), bits = [];
  picado.frustumCulled = false; for (let i = 0; i < MAX; i++) { bits.push({v: 0}); picado.setColorAt(i, cx.set([COR.verm, COR.amar, COR.verde, COR.azul, COR.branco, COR.laranja][i % 6])); } cena.add(picado);
  let vez = 0, vivos = false;
  function solto(x, y, z, vx, vy, vz, vida, peso = 5) { Object.assign(bits[vez = (vez + 1) % MAX], {x, y, z, vx, vy, vz, v: vida, peso, a: Math.random() * 6}); vivos = true; }
  function andaBits(dt) {
    if (!vivos) { picado.visible = false; return; }
    picado.visible = true; vivos = false;
    bits.forEach((b, i) => {
      if (b.v > 0) { vivos = true; b.v -= dt; b.vy -= b.peso * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += dt * 7; o3.position.set(b.x, b.y, b.z); o3.rotation.set(b.a, b.a * .7, 0); o3.scale.setScalar(Math.min(1, b.v * 3)); }
      else { o3.position.set(0, -99, 0); o3.scale.setScalar(0); }
      o3.updateMatrix(); picado.setMatrixAt(i, o3.matrix);
    });
    picado.instanceMatrix.needsUpdate = true;
  }

  // ---- qualidade: a nitidez baixa sozinha se o aparelho não der conta, e volta se sobrar folga ----
  let nivel = 0, soma = 0, n = 0, teto = 0, pula = 30;
  const NIVEIS = [1.5, 1, .8, .6];
  function tamanho() { r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[nivel])); r.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 74 : 58; camera.updateProjectionMatrix(); }
  addEventListener('resize', tamanho); tamanho();
  function mede(dt) {
    if (dt > .25 || pula-- > 0) return; soma += dt; if (++n < 45) return;
    const m = soma / n; soma = n = 0;
    if (m > 1 / 45 && nivel < 3) { nivel++; teto = nivel; tamanho(); pula = 10; }
    else if (m < 1 / 57 && nivel > teto) { nivel--; tamanho(); pula = 10; }
  }

  return {T, COR, Pecas, caixa, cil, bola, giro, tela, TAMPA: TAMPALEVE, comTextura, matPapel, aviaoGeo, rastro, aquece, TIPOS, cena, camera, render: () => r.render(cena, camera), arco, solta, ventilador, aviao, solto, andaBits, mede, tamanho, get nivel() { return nivel; }, info: r.info};
})();
