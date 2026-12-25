// A base do mundo: cena, luz, arcos e o avião de papel. O cenário fica em cenario.js. Tudo é desenhado por código.
const Mundo = (() => {
  const T = THREE, COR = {azul: 0x1266e3, verm: 0xdf2a22, amar: 0xf7b500, verde: 0x139a58, laranja: 0xf4661b, roxo: 0x6b4be6,
    branco: 0xf6f7f3, papel: 0xfbf9f1, tinta: 0x14161b, pau: 0xe9c59a, madeira: 0xe0a868, grafite: 0x2b2d33, rosa: 0xee6f8d, metal: 0xc9d1da};
  const ORDEM = ['azul', 'amar', 'verm', 'verde'], CEU = 0xb4cffb;
  let r;
  try { r = new T.WebGLRenderer({canvas: document.getElementById('cena'), antialias: true, powerPreference: 'high-performance'}); }
  catch { document.getElementById('sem3d').hidden = false; return null; }
  r.debug.checkShaderErrors = false; // sem esta conferência, o jogo abre mais rápido
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(58, 1, .5, 310);
  cena.fog = new T.Fog(CEU, 90, 235);

  function tela(w, h, pinta, repete) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 2;
    if (repete) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  cena.background = new T.Color(CEU);
  const abobada = new T.HemisphereLight(0xffffff, 0x8f9fd8, 1.9); cena.add(abobada);
  const sol = new T.DirectionalLight(0xfff4e2, 2.3); sol.position.set(-26, 62, 4);
  cena.add(sol);
  const frente = new T.DirectionalLight(0xffffff, .9); frente.position.set(-.3, .5, 1); cena.add(frente); // clareia o lado que a criança vê

  // ---- juntar peças em uma malha só, com a cor em cada vértice (leve para computador simples) ----
  // Texturas de material, todas em uma pilha só. Cada peça escolhe a sua pela cor, ou por usa(n).
  const [PLASTICO, MADEIRA, FOLHAS, ALGODAO, METAL, PAPELAO, TECIDO, CARTOLINA] = [0, 1, 2, 3, 4, 5, 6, 7];
  // No vermelho vai a cor (128 não muda nada) e no verde, o brilho.
  const LADO = 256, pilha = (() => {
    const n = 8, d = new Uint8Array(LADO * LADO * 4 * n), sorte = Float32Array.from({length: 4096}, () => Math.random()), V = Math.PI * 2 / LADO;
    const f = k => k * k * (3 - 2 * k), r = (p, q, s) => sorte[(p * 57 + q * 131 + s * 977) & 4095];
    const ruido = (x, y, px, py, s) => { const a = x / LADO * px, b = y / LADO * py, i = a | 0, j = b | 0, u = f(a - i), v = f(b - j), i1 = (i + 1) % px, j1 = (j + 1) % py, c = r(i, j, s), e = r(i, j1, s); return (c + (r(i1, j, s) - c) * u) * (1 - v) + (e + (r(i1, j1, s) - e) * u) * v - .5; };
    const fio = Array.from({length: LADO}, () => Math.random() - .5), sulco = (v, a, b) => f(Math.max(0, Math.min(1, (v - a) / (b - a))));
    // h: altura em cada ponto. t: quanto a altura muda o tom. r: força do relevo. b: brilho. bh: brilho que segue a altura.
    const F = [];
    F[PLASTICO] = {h: (x, y) => ruido(x, y, 90, 90, 1) * .5 + ruido(x, y, 9, 9, 2) * .5, t: .1, r: .16, b: 1, bh: .5};
    F[MADEIRA] = {h: (x, y) => { const o = y + ruido(x, y, 3, 4, 3) * 60, v = Math.sin(o * V * 7) * .5 + Math.sin(o * V * 15 + 1) * .2; return v * .5 - sulco(v, .5, .7) * .5 + ruido(x, y, 7, 128, 4) * .8 - (ruido(x, y, 24, 128, 12) > .36 ? .5 : 0); }, t: .2, r: .12, b: .3, bh: .3};
    F[FOLHAS] = {h: (x, y) => (y % 8 < 2 ? -.8 : fio[y >> 3] * .5) + ruido(x, y, 32, 128, 5) * .35, t: .16, r: .06, b: .05, bh: 0};
    F[ALGODAO] = {h: (x, y) => { const a = ruido(x, y, 5, 5, 6), w = a * 40; return a * .9 + Math.abs(ruido(x + w + 40 & 255, y + 2 * w + 80 & 255, 13, 13, 7)) * 1.3 + ruido(x, y, 64, 64, 8) * .35; }, t: .2, r: .5, b: 0, bh: 0};
    F[METAL] = {h: (x, y) => fio[y] * .8 + ruido(x, y, 3, 128, 9) * .9 + ruido(x, y, 3, 3, 13) * .4, t: .17, r: .05, b: 1.3, bh: .9};
    F[PAPELAO] = {h: (x, y) => Math.sin(x * V * 22) * .32 + ruido(x, y, 120, 50, 10) * .7 + ruido(x, y, 8, 8, 11) * .4 - (ruido(x, y, 60, 90, 14) > .42 ? .8 : 0), t: .14, r: .2, b: .06, bh: 0};
    F[TECIDO] = {h: (x, y) => { const a = x >> 2, b = y >> 2, p = (a + b) & 1; return Math.sin((p ? x : y) % 4 / 4 * Math.PI) * .7 + (p ? .12 : -.12) + ruido(x, y, 10, 60, 15) * .3; }, t: .22, r: .12, b: .08, bh: 0};
    F[CARTOLINA] = {h: (x, y) => ruido(x, y, 100, 60, 16) * .6 + ruido(x, y, 40, 110, 17) * .5 + ruido(x, y, 5, 5, 18) * .4, t: .13, r: .2, b: .05, bh: 0};
    const alt = new Float32Array(LADO * LADO), por = v => Math.max(0, Math.min(255, v));
    F.forEach(({h, t, r, b, bh}, k) => {
      for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) alt[y * LADO + x] = h(x, y);
      let i = k * LADO * LADO * 4; // o relevo é a diferença para o vizinho do lado da luz
      for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++, i += 4) { const a = alt[y * LADO + x], z = alt[(y + 1 & 255) * LADO + (x + 1 & 255)]; d[i] = por(128 * (1 + a * t + (a - z) * r)); d[i + 1] = por(128 * (b + a * bh)); d[i + 3] = 255; }
    });
    const t = new T.DataArrayTexture(d, LADO, LADO, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  const camada = {[COR.pau]: MADEIRA, 0xb8692e: MADEIRA, 0xc67f3a: MADEIRA, 0xf0c485: MADEIRA, [COR.papel]: FOLHAS, 0xffffff: ALGODAO, [COR.metal]: METAL, 0xdfe5ea: METAL, 0xc98f52: PAPELAO};
  function comTextura(m, contorno = 0, vitrine = false) { // vitrine: reflexo de janela e partes acesas, para as peças dos arcos; contorno: o céu refletido na beirada das peças que brilham
    m.onBeforeCompile = s => {
      s.uniforms.pilha = {value: pilha};
      s.vertexShader = 'attribute vec3 grao; varying vec3 vGrao;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGrao = grao;');
      s.fragmentShader = 'precision mediump sampler2DArray; uniform sampler2DArray pilha; varying vec3 vGrao;\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n vec2 toque = texture(pilha, vec3(vGrao.xy, floor(vGrao.z + .5))).rg * 1.992; diffuseColor.rgb *= toque.r;')
        .replace('#include <specularmap_fragment>', 'float specularStrength = toque.g;');
      if (contorno) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += vec3(.62, .74, 1.) * (${contorno.toFixed(2)} * toque.g * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.));\n#include <opaque_fragment>`);
      if (vitrine) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `vec3 rf = reflect(-normalize(vViewPosition), normal); float janela = smoothstep(.3, .42, rf.y) * smoothstep(.86, .74, rf.y) * smoothstep(.46, .36, abs(rf.x + .22));
 outgoingLight += (vec3(.6, .75, 1.) * .1 * smoothstep(-.1, .9, rf.y) + .3 * janela) * toque.g; outgoingLight = mix(outgoingLight, vColor.rgb * 1.04, step(7.5, vGrao.z));
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'pecas' + contorno + vitrine; return m;
  }
  const plast = comTextura(new T.MeshPhongMaterial({vertexColors: true, shininess: 55, specular: 0x4a4a4a, side: T.DoubleSide}), .5);
  const vitrine = comTextura(new T.MeshPhongMaterial({vertexColors: true, shininess: 80, specular: 0x5a5a5a, side: T.DoubleSide}), .55, true), PECA = .86; // PECA: tamanho do hardware dentro do arco
  const o3 = new T.Object3D(), cx = new T.Color();
  class Pecas {
    constructor(dens = .3) { this.g = []; this.dens = dens; this.mat = null; } // dens: quantas vezes a textura cabe em uma unidade
    usa(n = null) { this.mat = n; return this; } // material das próximas peças; vazio volta a escolher pela cor
    por(geo, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
      const g = geo.clone(), p = g.attributes.position, nn = g.attributes.normal, t = new Float32Array(p.count * 3), cam = this.mat ?? camada[cor] ?? PLASTICO; g.deleteAttribute('uv');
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
    espiral: () => { class Mola extends T.Curve { getPoint(t, v = new T.Vector3()) { const a = t * Math.PI * 2, b = a * 26, k = 1.17 + .15 * Math.cos(b); return v.set(Math.cos(a) * k, Math.sin(a) * k, .17 * Math.sin(b)); } } return new Pecas(1).por(new T.TubeGeometry(new Mola(), 286, .035, 4, true), COR.verm).por(new T.TorusGeometry(1.17, .05, 8, 56), COR.branco).malha(); },
    regua: () => { const p = new Pecas(1).por(giro([[1, -.05], [1.34, -.05], [1.34, .05], [1, .05], [1, -.05]], 64), COR.verde, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = i % 5 ? .09 : .19, d = 1.33 - l / 2; p.por(caixa(l, .022, .115), COR.branco, Math.cos(a) * d, Math.sin(a) * d, 0, 0, 0, a); } return p.malha(); },
    tampinha: () => { const g = giro([[1, -.3], [1.2, -.3], [1.24, -.24], [1.24, -.14], [1.2, -.1], [1.27, -.06], [1.27, .24], [1.2, .3], [1, .3], [1, -.3]], 144), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); if (d < 1.25) continue; const k = 1 - .04 * (.5 + .5 * Math.cos(Math.atan2(z, x) * 36)); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return new Pecas(1).por(g, COR.azul, 0, 0, 0, Math.PI / 2).por(giro([[1, -.31], [1.1, -.31], [1.1, .31], [1, .31]], 56), COR.branco, 0, 0, 0, Math.PI / 2).malha(); }
  };
  const TIPOS = Object.keys(ARCOS), moldes = {}, AURA = new T.TorusGeometry(.955, .04, 8, 56);
  function arco(tipo, raio, peca) {
    const g = new T.Group(), corpo = (moldes[tipo] ||= ARCOS[tipo]()).clone();
    const aura = new T.Mesh(AURA, new T.MeshBasicMaterial({color: 0xffffff, fog: false})); aura.visible = false;
    peca.scale.setScalar(PECA); peca.rotation.x = .1; g.add(corpo, aura, peca);
    g.scale.setScalar(raio); g.userData = {corpo, aura, peca}; cena.add(g); return g;
  }
  function solta(g) { cena.remove(g); g.traverse(m => { if (m.isMesh && m.geometry === AURA) m.material.dispose(); }); }

  // ---- ventoinha de computador, deitada na pista: sopra para cima ----
  let moldeSobe;
  function ventoinha() {
    if (!moldeSobe) {
      const p = new Pecas(1), h = new Pecas(1).por(cil(1.15, 1.25, .9, 24), COR.tinta).por(cil(.8, .8, .06, 24), COR.amar, 0, .48).por(cil(.3, .3, .08, 16), COR.verm, 0, .5);
      for (const l of [-1, 1]) p.por(caixa(8.6, 1.1, .7), COR.grafite, 0, .55, l * 3.95).por(caixa(.7, 1.1, 7.2), COR.grafite, l * 3.95, .55, 0);
      for (const x of [-1, 1]) for (const z of [-1, 1]) p.por(caixa(1.9, 1, 1.9), COR.grafite, x * 3.1, .52, z * 3.1, 0, Math.PI / 4).por(cil(.32, .32, .12, 14), COR.metal, x * 3.7, 1.14, z * 3.7);
      p.por(new T.TorusGeometry(3.45, .13, 8, 44), COR.amar, 0, 1.12, 0, Math.PI / 2).por(caixa(7.4, .12, .3), COR.grafite, 0, .12, 0).por(caixa(.3, .12, 7.4), COR.grafite, 0, .12, 0);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; h.por(new T.SphereGeometry(1, 14, 8), COR.azul, Math.cos(a) * 2.1, 0, -Math.sin(a) * 2.1, .5, a, 0, [1.25, .07, .75]); }
      const coluna = new T.Mesh(new T.CylinderGeometry(4.4, 3.3, 11, 28, 1, true), new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide})); coluna.position.y = 6.6;
      moldeSobe = [p.malha(), h.malha(), coluna]; moldeSobe[1].position.y = .6;
    }
    const g = new T.Group(), [a, b, c] = moldeSobe.map(m => m.clone()); g.add(a, b, c); g.userData = {helice: b, coluna: c}; cena.add(g); return g;
  }
  // ---- obstáculo: a peça e uma sombra redonda no chão, que ajuda a ver a distância ----
  const REDONDA = new T.CircleGeometry(1, 24);
  function obstaculo(malha, raio) { const g = new T.Group(), s = new T.Mesh(REDONDA, sombraNave.material); s.rotation.x = -Math.PI / 2; s.scale.setScalar(raio); g.add(malha, s); g.userData = {malha, sombra: s}; cena.add(g); return g; }

  // Pintura do avião borboleta: papel rosa e lilás, com flores, corações e renda na cauda. O nariz fica embaixo na folha.
  function borboleta(c, w, h) {
    const m = c.createRadialGradient(w / 2, h, 60, w / 2, h, h * 1.05); m.addColorStop(0, '#fff3f9'); m.addColorStop(.45, '#ffb9da'); m.addColorStop(1, '#c79bff'); c.fillStyle = m; c.fillRect(0, 0, w, h);
    const Y = t => h * (.95 - .9 * t), X = (u, t) => w / 2 + u * t * 457;
    const coracao = (x, y, r, cor) => { c.save(); c.translate(x, y); c.rotate(Math.PI); c.scale(r, r); c.fillStyle = cor; c.beginPath(); c.moveTo(0, .95); c.bezierCurveTo(-1.5, -.05, -.85, -1.15, 0, -.4); c.bezierCurveTo(.85, -1.15, 1.5, -.05, 0, .95); c.fill(); c.restore(); };
    const flor = (x, y, r, cor, meio = '#ffd23f') => { c.fillStyle = cor; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .3; c.beginPath(); c.arc(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .42, 0, 7); c.fill(); } c.fillStyle = meio; c.beginPath(); c.arc(x, y, r * .36, 0, 7); c.fill(); };
    for (const l of [-1, 1]) {
      c.strokeStyle = '#ffffffb0'; c.lineWidth = 7; c.lineCap = 'round'; for (const u of [.3, .5, .7]) { c.beginPath(); c.moveTo(X(l * u * .5, .3), Y(.3)); c.quadraticCurveTo(X(l * u * .8, .7), Y(.7), X(l * u * 1.05, 1), Y(1)); c.stroke(); } // nervuras da asa
      c.fillStyle = '#ee3f8e'; c.beginPath(); c.moveTo(X(l * .86, .02), Y(.02)); c.lineTo(X(l * 1.1, .02), Y(.02)); c.lineTo(X(l * 1.1, 1.05), Y(1.05)); c.lineTo(X(l * .86, 1.05), Y(1.05)); c.fill(); // barra rosa forte
      c.fillStyle = '#fff'; for (let t = .3; t < 1; t += .085) { c.beginPath(); c.arc(X(l * .93, t), Y(t), 5 + t * 6, 0, 7); c.fill(); } // bolinhas
      flor(X(l * .68, .82), Y(.82), 78, '#fffdfd'); coracao(X(l * .7, .56), Y(.56), 44, '#ee3f8e'); flor(X(l * .4, .9), Y(.9), 36, '#ffe27a', '#ee3f8e');
    }
    c.fillStyle = '#fff'; for (let i = 0; i <= 20; i++) { c.beginPath(); c.arc(i * w / 20, Y(1) - 8, 30, 0, 7); c.fill(); } c.fillStyle = '#ee3f8e'; for (let i = 0; i <= 20; i++) { c.beginPath(); c.arc(i * w / 20, Y(1) + 4, 7, 0, 7); c.fill(); } // renda na cauda
    c.fillStyle = '#a874f0'; c.fillRect(0, 690, 290, 334); c.fillStyle = '#ffffff70'; for (let y = 700; y < h; y += 34) for (let x = 14; x < 290; x += 34) { c.beginPath(); c.arc(x + (y / 34 & 1) * 17, y, 5, 0, 7); c.fill(); } c.fillStyle = '#fff'; c.fillRect(24, 690, 14, 334); coracao(124, 800, 46, '#fff'); // dobra lilás
    ['#ee3f8e', '#ffd23f', '#a874f0', '#fffef8'].forEach((k, i) => { c.fillStyle = k; c.fillRect(768 + i * 64, 896, 64, 128); });
  }
  // ---- os aviões: simples (0), turbinado (1) e borboleta (2) ----
  const folhas = [0, 1, 2].map(jato => tela(1024, 1024, (c, w, h) => {
    if (jato === 2) return borboleta(c, w, h);
    c.fillStyle = '#fffef8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#7fb2ee'; for (let y = 30; y < h; y += 62) c.fillRect(0, y, w, 7);
    c.fillStyle = '#ef6a6a'; c.fillRect(118, 0, 9, h);
    for (let i = 0; i < 900; i++) { c.strokeStyle = i % 2 ? '#8a7f6a1c' : '#ffffff55'; c.lineWidth = 1.5; const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16); c.stroke(); } // fibras do papel
    for (let i = 0; i < 46; i++) { let x = Math.random() * w, y = Math.random() * h, a = Math.random() * 7; const p = [[x, y]]; for (let k = 0; k < 4; k++) { a += Math.random() - .5; p.push([x += Math.cos(a) * 46, y += Math.sin(a) * 46]); } for (const [cor, d] of [['#6d7aa02e', 0], ['#ffffffb0', 3]]) { c.strokeStyle = cor; c.lineWidth = 3; c.beginPath(); p.forEach(([q, z], k) => k ? c.lineTo(q + d, z + d) : c.moveTo(q + d, z + d)); c.stroke(); } } // vincos de papel usado
    if (!jato) {
      for (const [cor, xs] of [['#f4661b', [22, 92]], ['#1266e3', [w - 92, w - 22]]]) { c.strokeStyle = cor + 'cc'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); for (let y = 40; y < h * .5; y += 13) { c.moveTo(xs[0] + Math.random() * 10, y); c.lineTo(xs[1] - Math.random() * 10, y - 20); } c.stroke(); } // lápis de cor na ponta das asas
      // Desenhos de giz de cera: uma estrela em uma asa, um sol na outra.
      const cera = (cor, l, f) => { for (let k = 0; k < 4; k++) { c.strokeStyle = cor; c.globalAlpha = .4; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; c.beginPath(); f(() => (Math.random() - .5) * 5); c.stroke(); } c.globalAlpha = 1; };
      cera('#f7a800', 10, q => { for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, t = i % 2 ? 26 : 62; c.lineTo(225 + Math.cos(a) * t + q(), 300 + Math.sin(a) * t + q()); } });
      cera('#df2a22', 10, q => { c.arc(800 + q(), 300 + q(), 30, 0, 7); for (let i = 0; i < 9; i++) { const a = i * .698; c.moveTo(800 + Math.cos(a) * 44 + q(), 300 + Math.sin(a) * 44 + q()); c.lineTo(800 + Math.cos(a) * 66 + q(), 300 + Math.sin(a) * 66 + q()); } });
      return;
    }
    // Pintura de corrida. Nesta folha, o nariz fica embaixo e a cauda em cima.
    const Y = t => h * (.95 - .9 * t), X = (u, t) => w / 2 + u * t * 457, faixa = (cor, u0, u1, t0 = 0, t1 = 1.05) => { c.fillStyle = cor; for (const l of [-1, 1]) { c.beginPath(); c.moveTo(X(l * u0, t0), Y(t0)); c.lineTo(X(l * u1, t0), Y(t0)); c.lineTo(X(l * u1, t1), Y(t1)); c.lineTo(X(l * u0, t1), Y(t1)); c.fill(); } };
    faixa('#1266e3', .87, 1.1); faixa('#f7b500', .8, .87); faixa('#df2a22', .745, .775, .3);
    for (let i = 0; i < 26; i++) for (let k = 0; k < 2; k++) { c.fillStyle = (i + k) % 2 ? '#14161b' : '#fffef8'; c.fillRect(i * w / 26, Y(1) - 16 + k * 27, w / 26 + 1, 27); } // xadrez na cauda
    c.font = '900 92px Gabarito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const l of [-1, 1]) { c.save(); c.translate(w / 2 + l * 268, Y(.86)); c.rotate(Math.PI + l * .12); c.fillStyle = '#14161b'; c.fillText(l < 0 ? '0' : '1', 0, 0); c.restore(); } // 0 e 1: a língua do computador
    // Cantos livres da folha: a cor da dobra de cima e das peças pequenas.
    c.fillStyle = '#1266e3'; c.fillRect(0, 690, 290, 334); c.fillStyle = '#0b4fc0'; for (let y = 700; y < h; y += 26) c.fillRect(0, y, 290, 5); c.fillStyle = '#fffef8'; c.fillRect(24, 690, 14, 334);
    c.fillStyle = '#f7b500'; c.beginPath(); for (const [x, y] of [[108, 716], [168, 716], [132, 792], [172, 792], [84, 930], [108, 832], [68, 832]]) c.lineTo(x, y); c.fill(); // raio
    ['#df2a22', '#f7b500', '#1266e3', '#fffef8'].forEach((k, i) => { c.fillStyle = k; c.fillRect(768 + i * 64, 896, 64, 128); });
  }));
  const ESP = 2.35, COMP = 5.2, NARIZ = -2.9; // meia envergadura, comprimento, ponta
  function aviaoGeo(jato = 1) {
    const P = [], U = [], C = [], ponto = [];
    // u: do meio para a ponta da asa. t: da ponta do nariz para trás.
    const asa = (lado, u, t, y) => [lado * (.09 * t + (ESP - .09) * u * t), y, NARIZ + COMP * t - u * u * t * .25];
    const tinta = k => [(800 + k * 64) / 1024, .06]; // cor lisa, dos quadradinhos no canto da folha
    const quad = (f, u0, u1, v0, v1, n, m, cor, uv) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => { const u = u0 + (u1 - u0) * a / n, v = v0 + (v1 - v0) * b / m; return [u, v, f(u, v)]; }); for (const k of [0, 1, 2, 0, 2, 3]) { const [u, v, p] = q[k]; P.push(...p); U.push(...uv(u, v, p)); C.push(...cor); } } };
    for (const l of [-1, 1]) {
      quad((u, t) => asa(l, u, t, .16 * u * t), 0, 1, 0, 1, 6, 8, [1, 1, 1], (u, t, p) => [.5 + p[0] * .19, .05 + t * .9]);           // asa
      quad((u, t) => asa(l, u, t, .035 + .16 * u * t), .5, .57, 0, .86, 1, 8, [.5, .55, .7], () => [.03, .985]);                         // sombra da dobra
      quad((u, t) => asa(l, u, t * (1 - .3 * u), .06 + .16 * u * t), 0, .52, 0, .84, 4, 8, [.9, .925, 1], (u, t, p) => { const x = p[0] * l * .14, z = (p[2] - NARIZ) * .14; return jato ? [.03 + x * 1.05, .02 + z * .5] : [.3 + (x + z) * .7, .1 + (z - x) * .7]; }); // aba dobrada: azul com um raio, ou a pauta em outra direção
      quad((u, t) => [l * .09 * t * (1 - u), -.95 * u * t, NARIZ + COMP * t + u * t * -.35], 0, 1, 0, 1, 2, 8, [.9, .92, .98], (u, t) => jato ? tinta(0) : [.2 + u * .25, .05 + t * .9]); // quilha
      if (!jato) continue;
      if (jato === 2) { // duas pétalas em cada asa: na ponta e atrás, como em uma borboleta
        const cor = u => tinta(u > .7 ? 1 : u > .45 ? 3 : 0), roda = t => Math.sin(Math.PI * t) ** .6;
        quad((u, t) => [l * (ESP * (.6 + t * .39) + u * roda(t) * .62), .17 * (.6 + t * .4) + u * roda(t) * .34, NARIZ + COMP * (.6 + t * .36) + u * roda(t) * -.12], 0, 1, 0, 1, 4, 8, [1, 1, 1], cor);
        quad((u, t) => [l * (.35 + t * 1.75), .06 + t * .08 + u * roda(t) * .12, NARIZ + COMP * (.99 - t * t * .03) + u * roda(t) * .72], 0, 1, 0, 1, 4, 8, [1, 1, 1], u => tinta(u > .7 ? 1 : u > .45 ? 3 : 2));
        continue;
      }
      quad((u, t) => [l * (ESP * .985 + u * .16), .16 + u * .62 * (.45 + t * .55), NARIZ + COMP * (.8 + t * .15 + u * .06)], 0, 1, 0, 1, 1, 2, [1, 1, 1], u => tinta(u < .5 ? 0 : 1)); // ponta da asa virada para cima
      quad((u, t) => [l * (.2 + u * .3), .06 + u * .95, NARIZ + COMP * (.7 + t * .27 + u * (1 - t) * .16)], 0, 1, 0, 1, 3, 2, [1, 1, 1], u => tinta(u > .6 ? 1 : 2)); // leme
    }
    const g = new T.BufferGeometry(); const pos = new T.BufferAttribute(new Float32Array(P), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', pos); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length).fill(1), 3));
    return {g, base: new Float32Array(P)};
  }
  const matPapel = folhas.map(map => new T.MeshPhongMaterial({map, vertexColors: true, flatShading: true, side: T.DoubleSide, shininess: 4, specular: 0x111111, emissive: 0x2a2c36}));
  function aviao() {
    const nave = new T.Group(), extras = new T.Group(), modelos = [0, 1, 2].map(k => { const {g, base} = aviaoGeo(k), m = new T.Mesh(g, matPapel[k]); m.frustumCulled = m.visible = false; nave.add(m); return {m, base, pos: g.attributes.position}; }); let qual = 1;
    // Turbinas de cooler, cabine e fogo de papel.
    const TX = .98, TY = .56, TZ = 1.15, corpo = new Pecas(1), pa = new Pecas(1).por(cil(.11, .11, .14, 10), COR.amar, 0, 0, 0, Math.PI / 2), fogo = [];
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; pa.por(caixa(.13, .24, .03), COR.branco, Math.cos(a) * .2, Math.sin(a) * .2, 0, 0, .6, a - Math.PI / 2); }
    for (const l of [-1, 1]) {
      const x = l * TX; corpo.por(cil(.3, .4, 1.25, 18, true), COR.verm, x, TY, TZ, Math.PI / 2).por(cil(.372, .388, .2, 18, true), COR.branco, x, TY, TZ - .22, Math.PI / 2).por(caixa(.1, .3, .8), COR.grafite, x, TY - .42, TZ).por(new T.TorusGeometry(.4, .05, 6, 20), COR.metal, x, TY, TZ - .62).por(new T.TorusGeometry(.3, .055, 6, 20), COR.grafite, x, TY, TZ + .62);
      for (const [cor, r, k] of [[0xff5a14, .28, .55], [0xffa51f, .2, .8], [0xffe98a, .11, 1]]) fogo.push(new Pecas().por(cil(.01, r, k, 9, true), cor, x, TY, k / 2 + (1 - k) * .02, Math.PI / 2).g[0]);
    }
    corpo.por(bola(1, 16), 0x2f7dff, 0, .13, -.75, .1, 0, 0, [.2, .24, .72]).por(bola(1, 10), 0xd9ecff, -.07, .29, -.95, .1, 0, 0, [.05, .05, .24]);
    const helices = [-1, 1].map(l => { const m = pa.malha(); m.position.set(l * TX, TY, TZ - .5); extras.add(m); return m; }), chama = new T.Mesh(T.mergeGeometries(fogo), new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide, fog: false})); chama.position.z = TZ + .6;
    extras.add(corpo.malha(), chama);
    // Borboleta: duas flores que giram, laço de fita na cauda, antenas e um rastro cor-de-rosa.
    const flores = new T.Group(), ROSA = 0xf0458f, LILAS = 0xa874f0, FX = 1.02, FY = .5, FZ = 1.25, petala = new Pecas(1).usa(CARTOLINA), fita = new Pecas(1).usa(TECIDO), brilhos = [];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; petala.por(bola(1, 9), i % 2 ? 0xff8fc0 : 0xffd3e6, Math.cos(a) * .31, Math.sin(a) * .31, 0, .25, 0, a, [.24, .17, .05]); } petala.usa(PLASTICO).por(bola(.19, 10), COR.amar, 0, 0, 0, 0, 0, 0, [1, 1, .8]);
    for (const l of [-1, 1]) {
      fita.usa(TECIDO).por(bola(1, 14), ROSA, l * .42, .62, 1.72, 0, 0, l * .42, [.42, .25, .16]).por(bola(1, 12), 0xc92a70, l * .46, .63, 1.8, 0, 0, l * .42, [.24, .12, .12]).por(caixa(.17, .62, .04), ROSA, l * .22, .3, 1.98, .5, 0, l * .42); // laço
      fita.usa(PLASTICO).por(cil(.022, .03, .95, 6), LILAS, l * .2, .42, -2.15, -.75, 0, l * -.4).por(bola(.085, 8), COR.amar, l * .4, .76, -2.47).por(cil(.045, .06, .5, 8), 0xffd3e6, l * FX, FY - .3, FZ - .02); // antenas e hastes
      for (const [cor, r, k] of [[ROSA, .13, .6], [0xff9ccb, .09, .85], [0xfff0f8, .05, 1]]) brilhos.push(new Pecas().por(cil(.01, r, k, 9, true), cor, l * FX, FY, k / 2 + (1 - k) * .02, Math.PI / 2).g[0]);
    }
    fita.por(bola(.15, 10), 0xffd3e6, 0, .6, 1.76).por(bola(1, 16), 0xff7fb8, 0, .13, -.75, .1, 0, 0, [.2, .24, .72]).por(bola(1, 10), 0xffffff, -.07, .29, -.95, .1, 0, 0, [.05, .05, .24]);
    const viva = comTextura(new T.MeshPhongMaterial({vertexColors: true, shininess: 20, specular: 0x222222, emissive: 0x66405a})); // cor viva mesmo na sombra: no voo, a flor é vista por trás
    const giros = [-1, 1].map(l => { const m = petala.malha(viva); m.position.set(l * FX, FY, FZ); flores.add(m); return m; }), rosada = new T.Mesh(T.mergeGeometries(brilhos), chama.material); rosada.position.z = FZ + .08;
    flores.add(fita.malha(viva), rosada);
    const enfeites = [null, {g: extras, helices, chama, gira: 1}, {g: flores, helices: giros, chama: rosada, gira: .3}], RISCO = [[0xffffff, 0xffffff], [0xffd23f, 0x7fe0ff], [0xff8fc0, 0xd9b8ff]];
    nave.add(extras, flores); cena.add(nave);
    const chao = (x, y, z) => Math.sin(x * 5.3 + z * 3.1) * Math.sin(z * 4.7 - x * 2.2) + .6 * Math.sin(x * 9.1 - z * 6.3);
    return {nave,
      // 0: simples, só papel. 1: turbinado. 2: borboleta. Todos voam igual.
      troca(k) { qual = k; modelos.forEach(({m}, i) => m.visible = i === k); enfeites.forEach((e, i) => { if (e) e.g.visible = i === k; }); riscos.forEach(r => r.m.material.color.setHex(RISCO[k][r.l < 0 ? 0 : 1])); },
      // forca: 0 apagada, 1 a toda. O fogo treme como papel de seda.
      turbo(forca, t, dt) { if (!qual) return; const {helices, chama, gira} = enfeites[qual]; helices.forEach((m, i) => m.rotation.z += (6 + forca * 30) * gira * dt * (i ? 1 : -1)); chama.visible = forca > .04; chama.scale.set(1, 1, Math.max(.01, forca * 1.9 * (1 + Math.sin(t * 47) * .1 + Math.sin(t * 31) * .08))); },
      // flexao: quanto as asas sobem. torcao: uma sobe mais que a outra. amassa: 0 liso, 1 bem amassado.
      dobra(flexao, torcao, amassa) {
        const {pos, base} = modelos[qual], a = pos.array;
        for (let i = 0; i < a.length; i += 3) {
          const x = base[i], y = base[i + 1], z = base[i + 2], u = Math.abs(x) / ESP, k = amassa ? chao(x, y, z) * amassa : 0;
          a[i] = x * (1 - amassa * .16 * u) + k * .06; a[i + 1] = y + u * u * (flexao + Math.sign(x) * torcao) + k * .2 * Math.min(1, u * 3 + .15); a[i + 2] = z + k * .1;
        }
        pos.needsUpdate = true;
      }};
  }
  // ---- sombra do avião e risco de ar na ponta das asas ----
  const sombraNave = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, NARIZ, -ESP, 0, NARIZ + COMP * .95, 0, 0, NARIZ + COMP, 0, 0, NARIZ, 0, 0, NARIZ + COMP, ESP, 0, NARIZ + COMP * .95]), 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({color: 0x10233f, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide})); m.frustumCulled = false; cena.add(m); return m; })();
  const PONTOS = 26, riscos = [-1, 1].map(l => { const g = new T.BufferGeometry(), idx = []; for (let i = 0; i < PONTOS - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(new Float32Array(PONTOS * 6), 3).setUsage(T.DynamicDrawUsage)); const m = new T.Mesh(g, new T.MeshBasicMaterial({color: l < 0 ? 0xffd23f : 0x7fe0ff, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide})); m.frustumCulled = false; cena.add(m); return {l, m, h: []}; });
  const ponta = new T.Vector3(); let relogio = 0, agora = 0;
  function rastro(nave, forca, dt) {
    sombraNave.position.set(nave.position.x + nave.position.y * .3, .12, nave.position.z); sombraNave.rotation.y = nave.rotation.y; sombraNave.scale.setScalar(1 - nave.position.y * .02);
    relogio += dt; agora += dt; const novo = relogio >= 1 / 65; if (novo) relogio = 0; // o risco some pela idade: mesmo comprimento em qualquer tela
    for (const {l, m, h} of riscos) {
      ponta.set(l * ESP * .97, .35, NARIZ + COMP * .78); nave.updateMatrixWorld(); ponta.applyMatrix4(nave.matrixWorld);
      if (h.length && Math.abs(h[0][2] - ponta.z) > 50) h.length = 0;
      if (novo || !h.length) h.unshift([ponta.x, ponta.y, ponta.z, forca, agora]); else h[0] = [ponta.x, ponta.y, ponta.z, forca, agora]; if (h.length > PONTOS) h.length = PONTOS;
      const a = m.geometry.attributes.position; for (let i = 0; i < PONTOS; i++) { const [x, y, z, f, t] = h[Math.min(i, h.length - 1)], w = .11 * f * Math.max(0, 1 - (agora - t) / .36); a.setXYZ(i * 2, x, y + w, z); a.setXYZ(i * 2 + 1, x, y - w, z); } a.needsUpdate = true; m.visible = forca > .02 || h.some(p => p[3] > .02);
    }
  }
  // Antes do primeiro voo, desenha uma vez tudo o que vai aparecer. Assim nada engasga no meio do jogo.
  function aquece(pecas) {
    const g = TIPOS.map((t, i) => arco(t, 1, pecas[i])); pecas.slice(TIPOS.length).forEach(p => g[0].add(p)); g.push(ventoinha());
    const antes = []; cena.traverse(o => { antes.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    r.compile(cena, camera); r.render(cena, camera); antes.forEach(([o, v, f]) => { o.visible = v; o.frustumCulled = f; }); g.forEach(solta);
  }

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
  const NIVEIS = [...new Set([1.5, 1, .8, .6].map(v => Math.min(devicePixelRatio || 1, v)))];
  let nivel = 0, soma = 0, n = 0, pula = 30, boas = 0, voltas = 0, lento = 0, trava = false, empe = null;
  function tamanho() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), pe = w < h;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[nivel])); r.setSize(w, h, false); camera.aspect = w / h;
    if (pe !== empe) { empe = pe; camera.fov = pe ? 74 : 58; } camera.updateProjectionMatrix();
  }
  addEventListener('resize', tamanho); tamanho();
  function muda(k) { nivel = k; boas = 0; pula = 10; tamanho(); }
  function mede(dt) {
    if (dt > .25 || pula-- > 0) return; soma += dt; if (++n < 45) return;
    const m = soma / n, fim = NIVEIS.length - 1; soma = n = 0; boas = m < 1 / 49 ? boas + 1 : 0;
    if (m > 1 / 45 && !trava) {
      if (nivel === 0) lento = m;
      if (nivel < fim) muda(nivel + 1);
      else if (fim && m > lento * .9) { trava = true; muda(0); } // baixar não ajudou (tela de 30 quadros, por exemplo): fica bonito
    } else if (boas > 6 && nivel > 0 && voltas < 2) { voltas++; muda(nivel - 1); }
  }

  return {T, COR, Pecas, caixa, cil, bola, giro, tela, TAMPA: TAMPALEVE, MAT: {PLASTICO, MADEIRA, FOLHAS, ALGODAO, METAL, PAPELAO, TECIDO, CARTOLINA, LUZ: 8}, vitrine, PECA, comTextura, aviaoGeo, sol, frente, abobada, pilha, rastro, aquece, TIPOS, cena, camera, render: () => r.render(cena, camera), arco, solta, ventoinha, obstaculo, aviao, solto, andaBits, mede, tamanho, get nivel() { return nivel; }, info: r.info};
})();
