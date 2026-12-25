// O cenário: um aeroporto de papel em cima da mesa, com hardware gigante no lugar dos prédios.
// Para ficar leve, cada trecho do chão vira uma malha só, com luz e sombra já calculadas nas cores.
const Cenario = Mundo && (() => {
  const {T, COR, Pecas, caixa, cil, bola, giro, tela, cena, TAMPA, matPapel, aviaoGeo, comTextura, comManchas, MAT} = Mundo, G = Math.PI / 2;
  const CINZA = 0x59616e, CLARO = 0xdfe5ea, basico = comTextura(new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide}));

  // ---- luz pronta: a mesma conta das luzes da cena, feita uma vez só ----
  const SOL = new T.Vector3(-26, 62, 4).normalize(), FRENTE = new T.Vector3(-.3, .5, 1).normalize(), QUENTE = new T.Color(0xfff4e2), BAIXO = new T.Color(0x8f9fd8);
  function assa(g) {
    const n = g.attributes.normal, c = g.attributes.color, p = g.attributes.position;
    for (let i = 0; i < n.count; i++) {
      const x = n.getX(i), y = n.getY(i), z = n.getZ(i), k = y * .5 + .5, s = 2.3 * Math.max(0, x * SOL.x + y * SOL.y + z * SOL.z), f = .9 * Math.max(0, x * FRENTE.x + y * FRENTE.y + z * FRENTE.z);
      const pe = Math.min(1, .7 + Math.max(0, p.getY(i)) * .07); // perto do chão fica mais escuro
      const luz = (b, q) => pe * Math.min(1.25, (1.9 * (b + (1 - b) * k) + s * q + f) / Math.PI);
      c.setXYZ(i, c.getX(i) * luz(BAIXO.r, QUENTE.r), c.getY(i) * luz(BAIXO.g, QUENTE.g), c.getZ(i) * luz(BAIXO.b, QUENTE.b));
    }
    g.deleteAttribute('normal'); return g;
  }

  // ---- peças do aeroporto ----
  const deHardware = (id, extra) => () => { const p = Hardware.dados[id].faz(); extra?.(p); return p; };
  const deitado = id => () => new Pecas().junto(Hardware.dados[id].faz(), 0, 0, 0, -G);
  const lapis = (cor, h) => new Pecas().por(cil(.34, .34, h, 6), cor, 0, h / 2 + 1).por(cil(.03, .34, 1.1, 6), COR.pau, 0, h + 1.5).por(cil(.02, .12, .34, 6), COR.grafite, 0, h + 1.9).por(cil(.36, .36, .4, 10), COR.metal, 0, .8).por(cil(.34, .34, .6, 10), COR.rosa, 0, .3);
  const P = {
    // hardware gigante
    monitor: deHardware('monitor', p => { p.por(caixa(1.62, .96, .04), 0x0e3b2e, 0, .27, .12); for (const r of [.14, .28, .42]) p.por(new T.TorusGeometry(r, .012, 4, 28), 0x37e08a, 0, .27, .145); p.por(caixa(.42, .025, .02), 0x37e08a, .17, .4, .15, 0, 0, .65).por(cil(.035, .035, .02, 10), COR.amar, -.18, .42, .15, G).por(cil(.035, .035, .02, 10), COR.verm, .22, .12, .15, G); p.por(caixa(1.1, .7, .14), CINZA, 0, .25, -.1).por(cil(.12, .12, .03, 20), COR.branco, 0, .42, -.18, G); for (let i = 0; i < 5; i++) p.por(caixa(.7, .025, .02), COR.tinta, 0, .2 - i * .06, -.175); }), // radar na frente; tampa com respiro atrás
    gabinete: deHardware('gabinete'), som: deHardware('som'), impressora: deHardware('impressora'), notebook: deHardware('notebook'), webcam: deHardware('webcam'), pendrive: deHardware('pendrive'), fone: deHardware('fone'), microfone: deHardware('microfone'),
    teclado: deitado('teclado'), mouse: deitado('mouse'),
    heliponto: () => new Pecas().junto(Hardware.dados.processador.faz(), 0, 0, 0, -G).por(caixa(.12, .06, .56), COR.tinta, -.18, .16).por(caixa(.12, .06, .56), COR.tinta, .18, .16).por(caixa(.36, .06, .12), COR.tinta, 0, .16),
    roteador() { const p = new Pecas().por(caixa(1.8, .3, 1), COR.tinta, 0, .15); for (const x of [-.75, 0, .75]) p.por(cil(.05, .07, 1.2, 8), CINZA, x, .85, -.4, 0, 0, x * -.25); for (let i = 0; i < 4; i++) p.por(cil(.05, .05, .04, 10), i ? COR.verde : COR.amar, -.5 + i * .2, .18, .51, G); return p; },
    // aviação
    torre() { const p = new Pecas().usa(MAT.CARTOLINA).por(cil(1.5, 2, 11, 24), COR.branco, 0, 5.5).por(cil(1.86, 1.92, 1.6, 24), COR.verm, 0, 2.6).por(cil(1.66, 1.72, 1.6, 24), COR.verm, 0, 6.4).usa().por(TAMPA, COR.azul, 0, 11.6, 0, 0, 0, 0, 2.7).por(cil(3, 2.3, 2, 10), 0x8fdcff, 0, 13.7).por(TAMPA, COR.verm, 0, 15.6, 0, 0, 0, 0, 3).por(cil(.08, .1, 3, 6), COR.branco, 0, 18).por(bola(.32, 10), COR.amar, 0, 19.6); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; p.por(caixa(.16, 2, .16), COR.branco, Math.sin(a) * 2.62, 13.7, Math.cos(a) * 2.62); } return p; },
    biruta() { const p = lapis(COR.amar, 9).usa(MAT.TECIDO); for (let i = 0; i < 5; i++) p.por(cil(.95 - i * .13, 1.08 - i * .13, 1.15, 14, true), i % 2 ? COR.branco : COR.laranja, 1 + i * 1.12, 9.6 - i * i * .09, 0, 0, 0, -G - i * .07); return p; },
    hangar() { const p = new Pecas(); for (const l of [-1, 1]) { p.usa(MAT.TECIDO).por(caixa(.3, 8.4, 9), l < 0 ? COR.verm : COR.roxo, l * 2.6, 3.4, 0, 0, 0, l * .66).usa().por(caixa(.5, 7.9, 8.6), COR.papel, l * 2.3, 3.3, 0, 0, 0, l * .66); } return p.junto(aviaozinho(), 0, 1.2, 5.6, 0, 1); },
    livros() { const p = new Pecas(); let y = 0; [COR.azul, COR.laranja, COR.verde].forEach((c, i) => { const h = 1.3 + i * .2, a = [.06, -.12, .16][i]; p.usa().por(caixa(6.8, h - .3, 5.2), COR.papel, .1, y + h / 2, 0, 0, a).usa(MAT.TECIDO).por(caixa(7.2, .2, 5.6), c, 0, y + .1, 0, 0, a).por(caixa(7.2, .2, 5.6), c, 0, y + h - .1, 0, 0, a).por(caixa(.24, h, 5.6), c, -3.6 * Math.cos(a), y + h / 2, 3.6 * Math.sin(a), 0, a); y += h; }); return p; },
    pote() { const p = new Pecas().por(giro([[.01, 0], [2.4, 0], [2.6, .2], [3.1, 6.2], [2.85, 6.2], [2.4, .5]], 28), COR.verde); [[0, 1.2, COR.amar], [1.2, -.7, COR.verm], [-1.2, -.5, COR.azul]].forEach(([x, z, c], i) => p.junto(lapis(c, 7), x, 1, z, 0, 1, (i - 1) * .13)); return p; },
    tampas() { const p = new Pecas(); ['azul', 'amar', 'verm', 'verde'].forEach((c, i) => p.por(TAMPA, COR[c], Math.sin(i * 2.1) * .3, 1.1 + i * 2.18, 0, 0, i, 0, 2.5)); return p; },
    // no céu
    nuvem() { const p = new Pecas(); [[0, 0, 0, 2.6], [2.6, -.4, .3, 1.9], [-2.7, -.5, 0, 1.8], [1.1, 1.2, -.4, 1.7], [-1.2, .9, .4, 1.6], [4.3, -.9, 0, 1.1], [-4.2, -.9, 0, 1]].forEach(([x, y, z, r]) => p.por(bola(r, 14), 0xffffff, x, y, z, 0, 0, 0, [1, .82, .8])); return p.por(cil(.03, .03, 46, 4), 0xffffff, 0, 24); },
    balao() { const p = new Pecas().usa(MAT.TECIDO); for (let i = 0; i < 10; i++) p.por(new T.SphereGeometry(3.4, 3, 14, i * Math.PI / 5, Math.PI / 5), [COR.verm, COR.branco][i % 2], 0, 0, 0, 0, 0, 0, [1, 1.12, 1]); p.usa(MAT.PAPELAO).por(cil(1.3, .8, 1.4, 20, true), COR.amar, 0, -4.1).usa(); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.por(cil(.04, .04, 1.7, 4), COR.tinta, x * .75, -5.2, z * .75); return p.por(TAMPA, COR.azul, 0, -6.4, 0, 0, 0, 0, 1.25); },
    pipa() { const p = new Pecas(), g = new T.CircleGeometry(2.6, 4); p.usa(MAT.CARTOLINA).por(g, COR.amar, 0, 0, 0, 0, 0, 0, [.8, 1.15, 1]).usa().por(caixa(.12, 5.9, .1), COR.pau).por(caixa(4.1, .12, .1), COR.pau).usa(MAT.CARTOLINA); for (let i = 0; i < 6; i++) p.por(caixa(.9, .4, .06), [COR.verm, COR.verde][i % 2], Math.sin(i) * .6, -3.8 - i * .95, 0, 0, 0, .4 * Math.cos(i)); return p; }
  };
  function aviaozinho() { const g = aviaoGeo().g; g.deleteAttribute('uv'); g.computeVertexNormals(); g.setIndex([...Array(g.attributes.position.count).keys()]); g.setAttribute('grao', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(5), 3)); const p = new Pecas(); p.g.push(g); return p; }

  // Trechos: [peça, x, z dentro do trecho, tamanho, giro]. No céu entra também a altura.
  const TRECHO = 80, CHAO = [
    [['torre', -24, 14, 1, 0], ['monitor', 25, 20, 7, -.45], ['teclado', -21, 40, 5, .3], ['biruta', 15, 48, .8, 0], ['gabinete', -34, 60, 8, .4], ['mouse', 20, 66, 3.4, .5], ['livros', 38, 48, 1.2, .3], ['pendrive', -18, 72, 2.8, .3]],
    [['som', 24, 12, 6, -.4], ['hangar', -24, 24, 1, .5], ['heliponto', 22, 38, 5, .3], ['impressora', -27, 52, 6, .5], ['pote', 36, 60, 1.1, 0], ['tampas', -18, 70, .8, 0], ['roteador', 20, 72, 4, -.4]],
    [['gabinete', 24, 10, 7, -.35], ['gabinete', 33, 16, 9, -.5], ['microfone', -22, 18, 6, .2], ['notebook', -26, 42, 6.5, .5], ['biruta', 15, 40, .8, 0], ['fone', 26, 54, 6, -.4], ['teclado', 24, 72, 5, -.3], ['pote', -36, 68, 1.2, 0]],
    [['webcam', -21, 12, 4.6, .4], ['hangar', 25, 22, 1, -.5], ['som', -26, 34, 7, .45], ['mouse', -19, 52, 3.6, -.4], ['monitor', -28, 70, 7, .5], ['livros', 23, 50, 1.1, -.2], ['torre', 27, 72, .9, 0]]
  ], CEU = [
    [['nuvem', -30, 24, 30, 1.2], ['nuvem', 40, 28, 62, 1.6], ['balao', 26, 21, 42, 1], ['nuvem', 17, 23, 6, .7]],
    [['nuvem', 32, 25, 20, 1.3], ['nuvem', -46, 30, 50, 1.8], ['pipa', -22, 20, 66, 1]],
    [['nuvem', -26, 25, 14, 1.1], ['nuvem', 46, 27, 44, 1.5], ['balao', -27, 20, 56, 1.1]],
    [['nuvem', 28, 24, 12, 1], ['nuvem', -40, 27, 40, 1.6], ['pipa', 21, 21, 40, .9], ['nuvem', -18, 24, 70, .8]]
  ];
  const feitas = {}, caixaDe = p => { let m = 1e9; for (const g of p.g) { g.computeBoundingBox(); m = Math.min(m, g.boundingBox.min.y); } return m; };
  const peca = n => (feitas[n] ||= P[n]());
  // Os trechos dividem o mesmo material: cada um custa dois desenhos por quadro.
  const matSombra = new T.MeshBasicMaterial({color: 0x23894f, side: T.DoubleSide});
  const trechos = CHAO.map((lista, k) => {
    const chao = new Pecas(), g = new T.Group();
    for (const [n, x, z, s, ry] of lista) chao.junto(peca(n), x, -caixaDe(peca(n)) * s, -z, 0, s, 0, ry);
    const base = T.mergeGeometries(chao.g), sombra = base.clone(), ceu = new Pecas(); for (const a of ['normal', 'color', 'grao']) sombra.deleteAttribute(a);
    const q = sombra.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setXYZ(i, q.getX(i) + y * .3, .05, q.getZ(i) - y * .08); }
    for (let i = 0; i < 8; i++) for (const l of [-1, 1]) ceu.por(cil(.5, .62, .5, 12), l < 0 ? COR.verm : COR.amar, l * 9.3, .25, -i * 10 - 5); // luzes da pista
    for (const [n, x, y, z, s] of CEU[k]) ceu.junto(peca(n), x, y, -z, 0, s);
    g.add(new T.Mesh(assa(T.mergeGeometries([base, ...ceu.g])), basico), new T.Mesh(sombra, matSombra));
    cena.add(g); return g;
  });

  // ---- chão: mar de EVA, gramado de EVA e pista de pouso ----
  const graos = (c, w, h, q, forca) => { for (let i = 0; i < q; i++) { c.fillStyle = i % 2 ? `rgba(255,255,255,${forca})` : `rgba(10,30,70,${forca})`; const s = 1 + Math.random() * 2.4; c.fillRect(Math.random() * w, Math.random() * h, s, s); } };
  const emVolta = (w, h, f) => { for (const x of [-w, 0, w]) for (const y of [-h, 0, h]) f(x, y); }; // repete nas beiradas, para a emenda não aparecer
  const relevo = (c, w, h, n, fundo, brilho) => { for (let i = 0; i < n; i++) { const q = Math.ceil(Math.sqrt(n)), x = (i % q + .25 + Math.random() * .5) * w / q, y = ((i / q | 0) + .25 + Math.random() * .5) * h / q, a = (9 + i * 7 % 15) * w / 512; emVolta(w, h, (dx, dy) => { c.fillStyle = fundo; c.beginPath(); c.ellipse(x + dx, y + dy, a, a * .72, 0, 0, 7); c.fill(); c.fillStyle = brilho; c.beginPath(); c.ellipse(x + dx + 1, y + dy + a * .24, a * .9, a * .6, 0, 0, 7); c.fill(); }); } };
  // Tapete de EVA de encaixar, em dois verdes, com capim e flores de papel recortado.
  const gramado = tela(1024, 1024, (c, w, h) => {
    const m = w / 2, r = 46, sorte = n => Array.from({length: n * n}, (_, i) => [(i % n + .2 + Math.random() * .6) * w / n, ((i / n | 0) + .2 + Math.random() * .6) * h / n]);
    c.fillStyle = '#47bd78'; c.fillRect(0, 0, w, h); c.fillStyle = '#3fb06e'; c.fillRect(0, 0, m, m); c.fillRect(m, m, m, m);
    for (let i = 0; i < 9000; i++) { const x = Math.random() * w, y = Math.random() * h, s = .8 + Math.random() * 1.6; c.fillStyle = '#23774633'; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); c.fillStyle = '#8bebb044'; c.beginPath(); c.arc(x + .9, y + 1.1, s * .7, 0, 7); c.fill(); } // poros da espuma
    const linha = (x0, y0, deitada) => { // beirada com quatro encaixes: um para cada lado, alternando
      const vai = (t, n, novo) => { const X = deitada ? x0 + t : x0 + n, Y = deitada ? y0 + n : y0 + t; novo ? c.moveTo(X, Y) : c.lineTo(X, Y); };
      c.beginPath(); vai(0, 0, true);
      for (let i = 0; i < 4; i++) { const t = (i + .5) * w / 4, s = i % 2 ? 1 : -1; for (let k = 0; k <= 22; k++) { const a = -2.42 - k / 22 * (Math.PI * 2 - 1.7); vai(t + Math.cos(a) * r, s * (r * .66 + Math.sin(a) * r)); } }
      vai(w, 0);
    };
    c.lineJoin = 'round'; for (const [cor, l, d] of [['#2b8d5355', 18, 2], ['#2b8d53', 7, 0], ['#7fe6aa', 3, 5]]) { c.strokeStyle = cor; c.lineWidth = l; for (const k of [0, m, w]) { linha(d, k + d, true); c.stroke(); linha(k + d, d, false); c.stroke(); } }
    sorte(6).forEach(([x, y], i) => emVolta(w, h, (dx, dy) => { // tufos: sombra, folha escura e folha clara
      for (const [cor, d] of [['#1f6f4155', 5], [i % 2 ? '#2f9c5b' : '#379f61', 0], [i % 2 ? '#74dd9d' : '#62cf8d', -2]]) { c.fillStyle = cor; c.beginPath(); for (let k = -2; k <= 2; k++) { const t = 34 - Math.abs(k) * 6 - (d < 0 ? 9 : 0), q = x + dx + d + k * 6, z = y + dy + d; c.moveTo(q - 4, z); c.quadraticCurveTo(q + k * 2, z - t * .6, q + k * 7, z - t); c.quadraticCurveTo(q + k * 2 + 4, z - t * .5, q + 4, z); } c.fill(); }
    }));
    sorte(3).forEach(([x, y], i) => emVolta(w, h, (dx, dy) => { const X = x + dx + 30, Y = y + dy + 20; for (const [cor, d, t] of [['#1f6f4155', 4, 10], [['#ffffff', '#ffd23f', '#ff9db0'][i % 3], 0, 10], ['#f4661b', 0, 0]]) { c.fillStyle = cor; c.beginPath(); if (t) for (let k = 0; k < 5; k++) { const a = k * 1.257 + i, q = X + d + Math.cos(a) * t, z = Y + d + Math.sin(a) * t; c.moveTo(q, z); c.arc(q, z, 7.5, 0, 7); } else c.arc(X, Y, 6, 0, 7); c.fill(); } }));
  }, true);
  const mar = tela(1024, 1024, (c, w, h) => {
    c.fillStyle = '#3a7ff5'; c.fillRect(0, 0, w, h); relevo(c, w, h, 30, '#2a66dd', '#4a8bf8');
    c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = i * 389 % w, y = i * 251 % h; emVolta(w, h, (dx, dy) => { for (const [cor, d] of [['#1f58c8', 5], ['#dcebff', 0]]) { c.strokeStyle = cor; c.lineWidth = 9; c.beginPath(); for (let k = 0; k < 3; k++) c.arc(x + dx + k * 44, y + dy + d, 22, Math.PI, 0); c.stroke(); } }); } // ondinhas recortadas
    graos(c, w, h, 12000, .05);
  }, true);
  // A pista é pintada primeiro e o mar por último: o que fica coberto não gasta desenho.
  function piso(larg, comp, tex, rx, y, nota, manchas) { tex.repeat.set(rx, comp / nota); const m = new T.Mesh(new T.PlaneGeometry(larg, comp), manchas ? comManchas(new T.MeshBasicMaterial({map: tex}), manchas) : new T.MeshBasicMaterial({map: tex})); m.rotation.x = -G; m.position.y = y; m.renderOrder = 3 - y; m.userData = {tex, nota, comp}; cena.add(m); return m; }
  const asfalto = tela(512, 1024, (c, w, h) => { // feltro cinza com riscos de giz
    c.fillStyle = '#5c6684'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { c.strokeStyle = i % 2 ? '#7a86aa38' : '#39425c38'; c.lineWidth = 1.4; const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); c.stroke(); }
    for (const x of [150, 178, 330, 358]) { const g = c.createLinearGradient(x, 0, x + 18, 0); g.addColorStop(0, '#2b334a00'); g.addColorStop(.5, '#2b334a38'); g.addColorStop(1, '#2b334a00'); c.fillStyle = g; c.fillRect(x, 0, 18, h); } // marcas de pneu
    for (const [x, l] of [[0, 1], [w, -1]]) { const g = c.createLinearGradient(x, 0, x + l * 22, 0); g.addColorStop(0, '#20283c'); g.addColorStop(1, '#20283c00'); c.fillStyle = g; c.fillRect(Math.min(x, x + l * 22), 0, 22, h); for (let y = 0; y < h; y += 32) { c.fillStyle = '#1c2336aa'; c.fillRect(x + l * 13 - 2, y + 3, 6, 19); c.fillStyle = '#ffe9a8'; c.fillRect(x + l * 13 - 3, y, 5, 19); } } // costura na beirada
    const giz = (cor, x, y, l, a) => { c.fillStyle = cor; c.fillRect(x, y, l, a); for (let i = 0; i < l * a / 26; i++) { c.fillStyle = '#5c668455'; c.beginPath(); c.arc(x + Math.random() * l, y + Math.random() * a, .4 + Math.random(), 0, 7); c.fill(); } for (let i = 0; i < a / 5; i++) { c.fillStyle = '#5c6684'; c.fillRect(x + (i % 2 ? -1 : l - 1.5), y + Math.random() * a, 1.6, 1 + Math.random() * 3); } };
    giz('#fff', 26, 0, 12, h); giz('#fff', w - 38, 0, 12, h); for (const y of [90, 602]) giz('#fff', w / 2 - 13, y, 26, 290); for (const x of [130, w - 156]) for (const y of [180, 692]) giz('#ffd23f', x, y, 26, 110);
  }, true);
  const pisos = [piso(700, 640, mar, 16, -1.2, 44, .7), piso(124, 640, gramado, 5, 0, 25, .8), piso(17, 640, asfalto, 1, .06, 40)];
  const beira = new T.Mesh(caixa(126, 1.2, 640), new T.MeshBasicMaterial({color: 0x2f9d5d})); beira.position.y = -.65; cena.add(beira);

  // Um carrinho de tampinhas guia o avião pela pista: é o mesmo mundo do Bincarro.
  const carro = (() => { const p = new Pecas().por(TAMPA, COR.verm, 0, 1.2, -.8, 0, 0, 0, 1.15).por(TAMPA, COR.verm, 0, 1.2, .8, 0, 0, 0, 1.15).por(TAMPA, COR.amar, 0, 2.2, .7, .9, 0, 0, .9); for (const x of [-1.3, 1.3]) for (const z of [-1, 1]) p.por(TAMPA, COR.azul, x, .75, z, 0, 0, G, .72); for (const x of [-.5, .5]) p.por(cil(.42, .42, .2), COR.branco, x, 1.9, -1.6, -1.2); return new T.Mesh(assa(T.mergeGeometries(p.g)), basico); })();
  cena.add(carro);
  const geoAmigo = aviaoGeo().g, amigos = [[-20, 19, -70], [27, 23, -95], [-34, 27, -125]].map(([x, y, z], i) => { const m = new T.Mesh(geoAmigo, matPapel); m.userData = {x, y, z, f: i * 2}; cena.add(m); return m; });

  // Só o que fica para trás volta para a frente. `tras` cresce quando a câmera olha para trás.
  function acompanha(z, t, tras = 24) {
    for (const m of pisos) { const d = m.userData; m.position.z = z; d.tex.offset.y = (-m.position.z / d.nota) % 1; }
    beira.position.z = pisos[0].position.z;
    trechos.forEach((g, i) => { const n = Math.ceil((-TRECHO * i - z - tras) / (TRECHO * 4)); g.position.z = -TRECHO * i - n * TRECHO * 4; g.visible = g.position.z > z - 300; });
    carro.position.set(Math.sin(t * .5) * 2.8, .1, z - 46 + Math.sin(t * .23) * 14); carro.rotation.y = -Math.cos(t * .5) * .16;
    for (const m of amigos) { const d = m.userData; m.position.set(d.x + Math.sin(t * .3 + d.f) * 7, d.y + Math.sin(t * .7 + d.f) * 2, z + d.z); m.rotation.set(0, Math.cos(t * .3 + d.f) * -.4, Math.cos(t * .3 + d.f) * -.4); }
  }
  acompanha(0, 0, 170);
  return {acompanha};
})();
