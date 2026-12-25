// Os trechos especiais do voo: tubos para atravessar e nuvens de chuva para desviar. Só o desenho; as regras ficam em jogo.js.
const Desafios = Mundo && (() => {
  const {T, COR, Pecas, caixa, bola, MAT, cena} = Mundo, {assa, basico} = Cenario, DOIS = Math.PI * 2;

  // ---- tubos ----
  // O tubo é feito com 110 de comprimento e esticado depois. `centro` diz por onde passa o meio dele.
  const RAIO = 4.7, NOMINAL = 110, VOLTAS = 32, FATIAS = 44;
  const meio = u => { u = Math.max(0, Math.min(1, u)); const b = Math.min(1, u / .2, (1 - u) / .2), e = b * b * (3 - 2 * b); return [4.2 * e * Math.sin(DOIS * 2 * u), 9 - 1.9 * e * Math.sin(DOIS * 1.5 * u)]; };
  const centro = (t, z) => { const [x, y] = meio((t.z - z) / t.L); return [x * t.lado, y]; };
  function casca({fora, dentro, furo, material}) {
    const P = [], N = [], C = [], Q = [], cor = new T.Color();
    const ponto = (i, j, r) => { const u = i / FATIAS, a = j / VOLTAS * DOIS, [x, y] = meio(u), k = i < 0 ? 1 + .6 * (i / 4) ** 2 : i > FATIAS ? 1 + .25 * ((i - FATIAS) / 2) ** 2 : 1; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, -u * NOMINAL]; };
    const face = (q, n, c) => { cor.set(c); for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k].p); N.push(...n); C.push(cor.r, cor.g, cor.b); Q.push(q[k].j / VOLTAS * 9, q[k].i / FATIAS * 30, material); } };
    const cheio = (i, j) => i < 0 || i >= FATIAS || !furo(i, (j + VOLTAS) % VOLTAS), G = RAIO + .28;
    for (let i = -4; i < FATIAS + 2; i++) for (let j = 0; j < VOLTAS; j++) {
      if (!cheio(i, j)) continue;
      const a = (j + .5) / VOLTAS * DOIS, c = Math.cos(a), s = Math.sin(a), v = (I, J, r) => ({p: ponto(I, J, r), i: I, j: J}), canto = r => [v(i, j, r), v(i + 1, j, r), v(i + 1, j + 1, r), v(i, j + 1, r)];
      face(canto(RAIO), [-c, -s, 0], dentro(i, j)); face(canto(G), [c, s, 0], fora);
      const borda = (A, B, n) => face([v(...A, RAIO), v(...B, RAIO), v(...B, G), v(...A, G)], n, COR.branco); // a espessura, nas janelas e nas bocas
      if (i === -4 || !cheio(i - 1, j)) borda([i, j], [i, j + 1], [0, 0, 1]); if (i === FATIAS + 1 || !cheio(i + 1, j)) borda([i + 1, j], [i + 1, j + 1], [0, 0, -1]);
      if (!cheio(i, j - 1)) borda([i, j], [i + 1, j], [s, -c, 0]); if (!cheio(i, j + 1)) borda([i, j + 1], [i + 1, j + 1], [-s, c, 0]);
    }
    const pes = new Pecas(); // pernas até o chão
    for (const i of [2, 14, 26, 38]) for (const l of [-1, 1]) { const [x, y] = meio((i + .5) / FATIAS); pes.por(caixa(.6, y - 1.2, .6), COR.branco, x + l * 4.75, (y - 1.2) / 2, -(i + .5) / FATIAS * NOMINAL); }
    const g = new T.BufferGeometry(); for (const [n, l] of [['position', P], ['normal', N], ['color', C], ['grao', Q]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(l), 3));
    g.setIndex(Array.from({length: P.length / 3}, (_, i) => i)); return assa(T.mergeGeometries([g, ...pes.g]));
  }
  // Cabo de rede: por dentro, os quatro pares de fios coloridos. Rolo de papelão: janelas em espiral.
  const FIOS = [COR.laranja, COR.branco, COR.verde, COR.branco, COR.azul, COR.branco, 0x8a5a33, COR.branco];
  const TIPOS = {
    cabo: {dica: 'Entre no cabo de rede!', luz: 0xffe14a, casca: () => casca({fora: COR.azul, dentro: (i, j) => FIOS[j >> 2 & 7], furo: (i, j) => i % 4 && (j > 0 && j < 6 || j > 9 && j < 15), material: MAT.PLASTICO})},
    rolo: {dica: 'Entre no rolo de papelão!', luz: 0xff8a3c, casca: () => casca({fora: 0xc98f52, dentro: () => 0xe2b983, furo: (i, j) => i % 11 && (j + i) % 16 < 5, material: MAT.PAPELAO})}
  };
  const APAGADA = new T.Color(0x9aa7c0), cor = new T.Color(), o3 = new T.Object3D(), prontos = {};
  // Cada tubo é feito uma vez e reaproveitado em todos os voos.
  for (const nome in TIPOS) {
    const g = new T.Group(), corpo = new T.Mesh(TIPOS[nome].casca(), basico), aneis = new T.InstancedMesh(new T.TorusGeometry(RAIO - .1, .13, 6, 36), new T.MeshBasicMaterial(), FATIAS / 4);
    corpo.renderOrder = -1; // vem primeiro: o que ele esconde não gasta desenho
    for (let i = 0; i < FATIAS / 4; i++) { const u = (i * 4 + .5) / FATIAS, [x, y] = meio(u); o3.position.set(x, y, -u * NOMINAL); o3.updateMatrix(); aneis.setMatrixAt(i, o3.matrix); aneis.setColorAt(i, APAGADA); }
    aneis.frustumCulled = corpo.frustumCulled = false; g.add(corpo, aneis); g.visible = false; cena.add(g); prontos[nome] = {g, aneis};
  }
  function tubo(nome, z, L, lado) { const {g, aneis} = prontos[nome], t = {nome, z, L, lado, g, aneis, luz: TIPOS[nome].luz, dica: TIPOS[nome].dica}; g.position.set(0, 0, z); g.scale.set(lado, 1, L / NOMINAL); acende(t, 1e9); return t; }
  // Os anéis acendem quando o avião passa.
  function acende(t, z) { for (let i = 0; i < FATIAS / 4; i++) { const d = t.z - (i * 4 + .5) / FATIAS * t.L - z, k = d > -4 ? Math.max(.25, 1 - Math.max(0, d) / 40) : 0; t.aneis.setColorAt(i, cor.setHex(t.luz).lerp(APAGADA, 1 - k)); } t.aneis.instanceColor.needsUpdate = true; }

  // Tampa: fecha um lado do tubo e abre para a frente, presa na beirada. `corte`: até onde ela vai (0 = metade).
  const tampas = {};
  function tampa(corte) {
    const R = RAIO - .04, alto = x => Math.sqrt(Math.max(0, R * R - x * x)), N = 11, larg = (R - corte) / N;
    tampas[corte] ??= (() => {
      const p = new Pecas(); for (let i = 0; i < N; i++) { const x = corte + larg * i, b = caixa(larg, 2, .24), q = b.attributes.position; for (let k = 0; k < q.count; k++) q.setY(k, Math.sign(q.getY(k)) * alto(x + larg / 2 + q.getX(k))); p.usa(MAT.CARTOLINA).por(b, i % 4 < 2 ? COR.verm : COR.branco, x + larg / 2); }
      p.usa(MAT.PLASTICO).por(caixa(.34, alto(corte) * 2, .5), COR.amar, corte);
      const g = T.mergeGeometries(p.g); g.translate(-R, 9, 0); assa(g); return g.translate(0, -9, 0);
    })();
    const g = new T.Group(), m = new T.Mesh(tampas[corte], basico); g.add(m); g.visible = false; cena.add(g);
    // ang: de que lado fica a tampa. abre: 0 fechada, 1 encostada na parede.
    return {g, poe(x, y, z, ang, abre) { g.position.set(x + Math.cos(ang) * R, y + Math.sin(ang) * R, z); g.rotation.z = ang; m.rotation.y = -1.6 * abre; m.scale.y = 1 - .55 * abre; }};
  }

  // ---- chuva: tiras de papel caindo de uma nuvem com cara de brava ----
  const ALTO = 17, tempo = {value: 0};
  const gotas = (() => {
    const l = [], N = 72; for (let i = 0; i < N; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / N), g = caixa(.038, 1.25, .03).translate(Math.cos(a) * r, 0, Math.sin(a) * r), n = g.attributes.position.count, c = new Float32Array(n * 3), f = new Float32Array(n); cor.set([0x1f6df0, 0xffffff, 0x7db4ff][i % 3]); for (let k = 0; k < n; k++) cor.toArray(c, k * 3); f.fill(Math.random()); for (const q of ['uv', 'normal']) g.deleteAttribute(q); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('fase', new T.BufferAttribute(f, 1)); l.push(g); }
    return T.mergeGeometries(l);
  })();
  const matGota = new T.MeshBasicMaterial({vertexColors: true});
  matGota.onBeforeCompile = s => { s.uniforms.tempo = tempo; s.vertexShader = 'attribute float fase; uniform float tempo;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed.y += fract(fase - tempo) * ${ALTO}.;`); };
  const nuvem = (() => {
    const p = new Pecas(.25), c = 0x8390a8; for (const [x, y, z, r] of [[0, 0, 0, 1], [.75, -.1, .1, .72], [-.75, -.12, 0, .7], [.35, .4, -.1, .62], [-.35, .34, .1, .6]]) p.usa(MAT.ALGODAO).por(bola(r, 12), c, x, y, z, 0, 0, 0, [1, .8, .75]);
    p.usa(); for (const l of [-1, 1]) p.por(bola(.17, 10), COR.branco, l * .3, 0, .72, 0, 0, 0, [1, 1, .4]).por(bola(.09, 8), COR.tinta, l * .28, -.03, .79, 0, 0, 0, [1, 1, .4]).por(caixa(.34, .07, .06), COR.tinta, l * .3, .19, .78, 0, 0, l * .35);
    return p.por(new T.TorusGeometry(.13, .035, 6, 14, Math.PI), COR.tinta, 0, -.36, .74).malha();
  })();
  const matPoca = new T.MeshBasicMaterial({color: 0x3f7fe0, transparent: true, opacity: .55, depthWrite: false}), matCortina = new T.MeshBasicMaterial({color: 0x6fa8ff, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide});
  const redonda = new T.CircleGeometry(1, 24), cortina = new T.CylinderGeometry(1, 1, ALTO, 24, 1, true);
  function chuvisco(x, z, rx, rz) {
    const g = new T.Group(), n = nuvem.clone(), q = new T.Mesh(gotas, matGota), p = new T.Mesh(redonda, matPoca), c = new T.Mesh(cortina, matCortina);
    n.position.y = ALTO + .6; n.scale.set(rx * .72, rx * .62, rx * .62); q.scale.set(rx, 1, rz); q.frustumCulled = false; p.rotation.x = -Math.PI / 2; p.scale.set(rx, rz, 1); p.position.y = .14; c.scale.set(rx, 1, rz); c.position.y = ALTO / 2;
    g.add(n, q, c, p); g.position.set(x, 0, z); g.userData = {cortina: c, nuvem: n}; cena.add(g); return g;
  }
  return {tubo, tampa, centro, acende, chuvisco, RAIO, chove(t) { tempo.value = t * 1.5 % 1; }};
})();
