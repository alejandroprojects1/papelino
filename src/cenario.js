// O cenário: um aeroporto de papel em cima da mesa, com hardware gigante no lugar dos prédios.
// Para ficar leve, cada trecho do chão vira uma malha só, com luz e sombra já calculadas nas cores.
const Cenario = Mundo && (() => {
  const {T, COR, Pecas, caixa, cil, bola, giro, tela, cena, TAMPA, matPapel, aviaoGeo, comTextura, MAT, camera, pilha, sol: luzSol, frente: luzFrente, abobada} = Mundo, G = Math.PI / 2;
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
    lapisao: () => lapis(COR.amar, 3.2), // obstáculo
    biruta() { const p = lapis(COR.amar, 9).usa(MAT.TECIDO); for (let i = 0; i < 5; i++) p.por(cil(.95 - i * .13, 1.08 - i * .13, 1.15, 14, true), i % 2 ? COR.branco : COR.laranja, 1 + i * 1.12, 9.6 - i * i * .09, 0, 0, 0, -G - i * .07); return p; },
    hangar() { const p = new Pecas(); for (const l of [-1, 1]) { p.usa(MAT.TECIDO).por(caixa(.3, 8.4, 9), l < 0 ? COR.verm : COR.roxo, l * 2.6, 3.4, 0, 0, 0, l * .66).usa().por(caixa(.5, 7.9, 8.6), COR.papel, l * 2.3, 3.3, 0, 0, 0, l * .66); } p.usa(MAT.CARTOLINA); for (const l of [-1, 1]) { const n = [l * .79, .61], q = (t, h, a, z, cor, s) => p.por(caixa(.05, a, z), cor, l * 2.6 + n[0] * t - l * .61 * h, 3.4 + n[1] * t + .79 * h, s, 0, 0, l * .66); q(.17, 1, 2.6, 4.8, COR.branco, 0); q(.2, 1.4, .45, 3.4, COR.tinta, 0); q(.2, .5, .28, 2.2, 0x8a93a0, 0); } return p.usa().junto(aviaozinho(), 0, 1.2, 5.6, 0, 1); }, // capa com etiqueta
    livros() { const p = new Pecas(); let y = 0; [COR.azul, COR.laranja, COR.verde].forEach((c, i) => { const h = 1.3 + i * .2, a = [.06, -.12, .16][i]; p.usa().por(caixa(6.8, h - .3, 5.2), COR.papel, .1, y + h / 2, 0, 0, a).usa(MAT.TECIDO).por(caixa(7.2, .2, 5.6), c, 0, y + .1, 0, 0, a).por(caixa(7.2, .2, 5.6), c, 0, y + h - .1, 0, 0, a).por(caixa(.24, h, 5.6), c, -3.6 * Math.cos(a), y + h / 2, 3.6 * Math.sin(a), 0, a); y += h; }); return p; },
    pote() { const p = new Pecas().por(giro([[.01, 0], [2.4, 0], [2.6, .2], [3.1, 6.2], [2.85, 6.2], [2.4, .5]], 28), COR.verde); [[0, 1.2, COR.amar], [1.2, -.7, COR.verm], [-1.2, -.5, COR.azul]].forEach(([x, z, c], i) => p.junto(lapis(c, 7), x, 1, z, 0, 1, (i - 1) * .13)); return p; },
    tampas() { const p = new Pecas(); ['azul', 'amar', 'verm', 'verde'].forEach((c, i) => p.por(TAMPA, COR[c], Math.sin(i * 2.1) * .3, 1.1 + i * 2.18, 0, 0, i, 0, 2.5)); return p; },
    // no céu
    nuvem() { const p = new Pecas(); [[0, 0, 0, 2.6], [2.6, -.4, .3, 1.9], [-2.7, -.5, 0, 1.8], [1.1, 1.2, -.4, 1.7], [-1.2, .9, .4, 1.6], [4.3, -.9, 0, 1.1], [-4.2, -.9, 0, 1]].forEach(([x, y, z, r]) => p.por(bola(r, r > 2 ? 14 : 10), 0xffffff, x, y, z, 0, 0, 0, [1, .82, .8])); return p.por(cil(.03, .03, 46, 4), 0xffffff, 0, 24); },
    balao() { const p = new Pecas().usa(MAT.TECIDO); for (let i = 0; i < 10; i++) p.por(new T.SphereGeometry(3.4, 3, 14, i * Math.PI / 5, Math.PI / 5), [COR.verm, COR.branco][i % 2], 0, 0, 0, 0, 0, 0, [1, 1.12, 1]); p.usa(MAT.PAPELAO).por(cil(1.3, .8, 1.4, 20, true), COR.amar, 0, -4.1).usa(); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.por(cil(.04, .04, 1.7, 4), COR.tinta, x * .75, -5.2, z * .75); return p.por(TAMPA, COR.azul, 0, -6.4, 0, 0, 0, 0, 1.25); },
    pipa() { const p = new Pecas(), g = new T.CircleGeometry(2.6, 4); p.usa(MAT.CARTOLINA).por(g, COR.amar, 0, 0, 0, 0, 0, 0, [.8, 1.15, 1]).usa().por(caixa(.12, 5.9, .1), COR.pau).por(caixa(4.1, .12, .1), COR.pau).usa(MAT.CARTOLINA); for (let i = 0; i < 6; i++) p.por(caixa(.9, .4, .06), [COR.verm, COR.verde][i % 2], Math.sin(i) * .6, -3.8 - i * .95, 0, 0, 0, .4 * Math.cos(i)); return p; }
  };
  // Papel dobrado: cada linha é um triângulo.
  const dobradura = l => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(l.flat(2)), 3)); g.computeVertexNormals(); g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
  const estrela = (r, f = .45) => dobradura(Array.from({length: 10}, (_, i) => { const p = k => { const a = Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * f : r; return [Math.cos(a) * q, Math.sin(a) * q, 0]; }; return [[0, 0, r * .2], p(i), p(i + 1)]; }));
  const balao = (a, b) => () => { const p = new Pecas().usa(MAT.TECIDO); for (let i = 0; i < 10; i++) p.por(new T.SphereGeometry(3.4, 3, 10, i * Math.PI / 5, Math.PI / 5), i % 2 ? b : a, 0, 0, 0, 0, 0, 0, [1, 1.12, 1]); return p.usa(MAT.PAPELAO).por(cil(1.3, .8, 1.4, 14, true), COR.amar, 0, -4.1).usa().por(TAMPA, COR.verm, 0, -6.2, 0, 0, 0, 0, 1.25); };
  const ipe = cor => () => { const p = new Pecas().usa(MAT.MADEIRA).por(cil(.22, .4, 3.6, 6), 0x9a5f34, 0, 1.8).por(cil(.12, .2, 1.8, 5), 0x9a5f34, .6, 3.2, 0, 0, 0, -.7).usa(MAT.ALGODAO); for (const [x, y, z, r] of [[0, 5, 0, 1.9], [1.5, 4.3, .3, 1.25], [-1.4, 4.2, -.2, 1.35], [.3, 6.4, .1, 1.15]]) p.por(bola(r, 9), cor, x, y, z, 0, 0, 0, [1, .86, 1]); return p; };
  const led = cor => () => new Pecas().por(cil(.07, .07, 4.2, 5), COR.metal, -.26, 2.1).por(cil(.07, .07, 3.9, 5), COR.metal, .26, 1.95).por(cil(.86, .86, .24, 14), cor, 0, 4.2).por(cil(.7, .7, 1, 14, true), cor, 0, 4.8).por(new T.SphereGeometry(.7, 14, 5, 0, Math.PI * 2, 0, G), cor, 0, 5.3).por(caixa(.22, .5, .05), COR.branco, -.34, 5, .62, 0, -.5);
  const flor = cor => () => { const p = new Pecas().por(cil(.09, .11, 2.6, 5), COR.verde, 0, 1.3).usa(MAT.CARTOLINA).por(new T.CircleGeometry(.6, 6), 0x2fa564, .5, 1, 0, -.5, 0, .5, [1, .45, 1]); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; p.por(new T.CircleGeometry(.56, 7), cor, Math.cos(a) * .66, 2.8 + Math.sin(a) * .66, .1 * (i % 2), -.18); } return p.por(bola(.42, 8), cor === COR.amar ? COR.laranja : COR.amar, 0, 2.8, .16, 0, 0, 0, [1, 1, .5]); };
  Object.assign(P, {
    balaoAzul: balao(COR.azul, COR.amar), balaoRoxo: balao(COR.roxo, 0xffb3c8), ipeAmarelo: ipe(0xffc928), ipeRosa: ipe(0xf57fae), ipeRoxo: ipe(0x9a6bf0), arvore: ipe(0x2fa564),
    ledVerm: led(0xff4a3d), ledVerde: led(0x35d07a), ledAzul: led(0x4d9dff), ledAmar: led(0xffcf33), florRosa: flor(0xff7fa8), florAmar: flor(COR.amar), florBranca: flor(COR.branco), florAzul: flor(0x5aa2ff),
    pinheiro() { const p = new Pecas().usa(MAT.MADEIRA).por(cil(.3, .36, 1.4, 6), 0x9a5f34, 0, .7).usa(MAT.CARTOLINA); [[2.1, 2.6, 0x1d8a55], [1.65, 2.4, 0x27a064], [1.15, 2.1, 0x3dbb79]].forEach(([r, h, c], i) => p.por(cil(.02, r, h, 7), c, 0, 2.4 + i * 1.5, 0, 0, i * .4)); return p.por(estrela(.5), COR.amar, 0, 6.9); },
    capacitor: () => new Pecas().usa(MAT.PLASTICO).por(cil(1, 1, 3, 16), 0x27408f, 0, 1.6).por(cil(1.01, 1.01, 2.6, 5, true), COR.branco, 0, 1.6, 0, 0, 0, 0, [.35, 1, 1]).usa(MAT.METAL).por(cil(.9, .98, .16, 16), COR.metal, 0, 3.16).por(caixa(1.3, .03, .1), 0x8a93a0, 0, 3.25).por(caixa(.1, .03, 1.3), 0x8a93a0, 0, 3.25),
    barco() { const a = [-2.6, 1.2, 0], b = [2.6, 1.2, 0], c = [-1.4, 0, 0], d = [1.4, 0, 0], f = z => [[a, [0, 1, z], c], [c, [0, 1, z], d], [d, [0, 1, z], b]], v = z => [[[-1.3, .9, z * .2], [1.3, .9, z * .2], [0, 3, 0]]]; return new Pecas().usa(MAT.FOLHAS).por(dobradura([...f(1), ...f(-1)]), COR.papel).por(dobradura([...v(1), ...v(-1)]), COR.papel).usa(MAT.CARTOLINA).por(dobradura([[[0, 3, 0], [0, 3.9, 0], [1, 3.45, 0]]]), COR.verm); },
    farol() { const p = new Pecas().usa(MAT.PAPELAO).por(cil(6, 7.5, 1.2, 14), 0xf0d59a, 0, 0).usa(MAT.CARTOLINA); for (let i = 0; i < 5; i++) p.por(cil(1.9 - i * .2, 2.1 - i * .2, 2.4, 14), i % 2 ? COR.branco : COR.verm, 0, 1.8 + i * 2.4); return p.usa().por(TAMPA, COR.azul, 0, 13, 0, 0, 0, 0, 1.7).por(cil(.9, .9, 1.7, 10), 0xfff0a0, 0, 14).por(cil(.05, 1.5, 1.3, 10), COR.verm, 0, 15.5); },
    zepelim() { const p = new Pecas().usa(MAT.TECIDO); for (let i = 0; i < 8; i++) p.por(new T.SphereGeometry(2.6, 3, 12, i * Math.PI / 4, Math.PI / 4), i % 2 ? COR.branco : COR.laranja, 0, 0, 0, 0, 0, G, [1, 2.5, 1]); p.usa(MAT.CARTOLINA); for (let i = 0; i < 4; i++) p.por(caixa(2.2, 2.4, .12), COR.azul, 5.6, Math.cos(i * G) * 1.7, Math.sin(i * G) * 1.7, i * G); return p.usa(MAT.PAPELAO).por(caixa(3, .9, 1.2), COR.amar, -.4, -3).usa().por(cil(.03, .03, 40, 4), 0xffffff, 0, 22); },
    estrela: () => new Pecas().usa(MAT.CARTOLINA).por(estrela(1.5), COR.amar, 0, 0, 0, 0, 0, .1).por(estrela(.8), 0xffffff, 1.9, -1.9, .3, 0, 0, -.2).usa().por(cil(.03, .03, 40, 4), 0xffffff, 0, 21).por(cil(.02, .02, 42, 4), 0xffffff, 1.9, 20)
  });
  function aviaozinho() { const g = aviaoGeo(0).g; g.deleteAttribute('uv'); g.computeVertexNormals(); g.setIndex([...Array(g.attributes.position.count).keys()]); g.setAttribute('grao', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(5), 3)); const p = new Pecas(); p.g.push(g); return p; }

  // Trechos: [peça, x, z dentro do trecho, tamanho, giro]. No céu entra também a altura.
  const TRECHO = 80, CHAO = [
    [['torre', -24, 14, 1, 0], ['monitor', 25, 20, 7, -.45], ['teclado', -21, 40, 5, .3], ['biruta', 15, 48, .8, 0], ['gabinete', -34, 60, 8, .4], ['mouse', 20, 66, 3.4, .5], ['livros', 38, 48, 1.2, .3], ['pendrive', -18, 72, 2.8, .3]],
    [['som', 24, 12, 6, -.4], ['hangar', -24, 24, 1, .5], ['heliponto', 22, 38, 5, .3], ['impressora', -27, 52, 6, .5], ['pote', 36, 60, 1.1, 0], ['tampas', -18, 70, .8, 0], ['roteador', 20, 72, 4, -.4]],
    [['gabinete', 24, 10, 7, -.35], ['gabinete', 33, 16, 9, -.5], ['microfone', -22, 18, 6, .2], ['notebook', -26, 42, 6.5, .5], ['biruta', 15, 40, .8, 0], ['fone', 26, 54, 6, -.4], ['teclado', 24, 72, 5, -.3], ['pote', -36, 68, 1.2, 0]],
    [['webcam', -21, 12, 4.6, .4], ['hangar', 25, 22, 1, -.5], ['som', -26, 34, 7, .45], ['mouse', -19, 52, 3.6, -.4], ['monitor', -28, 70, 7, .5], ['livros', 23, 50, 1.1, -.2], ['torre', 27, 72, .9, 0]]
  ], CEU = [
    [['nuvem', -30, 24, 30, 1.2], ['nuvem', 40, 28, 62, 1.6], ['balao', 26, 21, 42, 1], ['nuvem', 17, 23, 6, .7], ['estrela', -15, 24, 58, 1], ['zepelim', -44, 27, 72, 1.1]],
    [['nuvem', 32, 25, 20, 1.3], ['nuvem', -46, 30, 50, 1.8], ['pipa', -22, 20, 66, 1], ['balaoAzul', 25, 20, 58, 1], ['estrela', 16, 25, 34, 1.1], ['balaoRoxo', 48, 25, 8, .9]],
    [['nuvem', -26, 25, 14, 1.1], ['nuvem', 46, 27, 44, 1.5], ['balaoRoxo', -27, 20, 56, 1.1], ['estrela', 15, 24, 70, 1]],
    [['nuvem', 28, 24, 12, 1], ['nuvem', -40, 27, 40, 1.6], ['pipa', 21, 21, 40, .9], ['nuvem', -18, 24, 70, .8], ['balaoAzul', -36, 22, 20, 1], ['zepelim', 46, 28, 60, 1], ['estrela', -14, 24, 44, .9]]
  ];
  const feitas = {}, caixaDe = p => { let m = 1e9; for (const g of p.g) { g.computeBoundingBox(); m = Math.min(m, g.boundingBox.min.y); } return m; };
  const peca = n => (feitas[n] ||= P[n]()), malhas = {}, malha = n => (malhas[n] ||= peca(n).malha()).clone();
  let rampas = []; // onde há ventoinha na pista: o carrinho passa voando por cima
  // Os trechos dividem o mesmo material: cada um custa dois desenhos por quadro.
  const matSombra = new T.MeshBasicMaterial({color: 0x23894f, side: T.DoubleSide});
  const LEDS = ['ledVerm', 'ledAmar', 'ledVerde', 'ledAzul'], CATA = [14.4, 54.4]; let semente = 11; const sorte = () => (semente = semente * 16807 % 2147483647) / 2147483647; // sempre o mesmo jardim
  const trechos = CHAO.map((lista, k) => {
    const chao = new Pecas(), g = new T.Group();
    for (const [n, x, z, s, ry] of lista) chao.junto(peca(n), x, -caixaDe(peca(n)) * s, -z, 0, s, 0, ry);
    const ceu = new Pecas();
    // Jardim: árvores longe, flores e componentes perto, sem encostar nas peças grandes.
    const ocupado = lista.map(([, x, z, s]) => [x, z, 5 + Math.min(4, s * .5)]), vagas = (n, nomes, x0, x1, folga, t0, t1) => {
      for (let i = 0, v = 0; i < n && v < 300; v++) { const x = (sorte() < .5 ? -1 : 1) * (x0 + sorte() * (x1 - x0)), z = 2 + sorte() * (TRECHO - 4), nome = nomes[sorte() * nomes.length | 0]; if (ocupado.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + folga)) continue; ocupado.push([x, z, folga]); chao.junto(peca(nome), x, 0, -z, 0, t0 + sorte() * (t1 - t0), 0, sorte() - .5); i++; }
    };
    vagas(6, ['ipeAmarelo', 'ipeRosa', 'ipeRoxo', 'arvore'], 28, 57, 3, 1, 1.6); vagas(6, ['pinheiro'], 24, 59, 2.4, .9, 1.5); vagas(2, ['capacitor'], 17, 34, 1.6, .8, 1.2); vagas(9, ['florRosa', 'florAmar', 'florBranca', 'florAzul'], 15.5, 30, 1, .7, 1.2);
    // Bandeirinhas de um lado ao outro da pista, bem acima do voo.
    for (const l of [-1, 1]) chao.junto(lapis(l < 0 ? COR.azul : COR.verm, 22), l * 15.6, 0, -30);
    ceu.usa(MAT.CARTOLINA); const varal = x => 23.4 - 2.6 * (1 - (x / 15.6) ** 2);
    for (let i = 0; i < 18; i++) { const x = -14.9 + i * 1.753; ceu.por(dobradura([[[-.72, 0, 0], [0, -1.7, 0], [.72, 0, 0]]]), [COR.verm, COR.amar, COR.verde, COR.branco, COR.azul, COR.rosa][i % 6], x, varal(x), -30, .12, 0, (varal(x + .5) - varal(x - .5)) * .9).por(caixa(1.8, .07, .07), COR.branco, x, varal(x), -30, 0, 0, varal(x + .5) - varal(x - .5)); }
    ceu.usa(); for (let i = 0; i < 4; i++) for (const l of [-1, 1]) chao.junto(peca(LEDS[(i + (l > 0 ? 2 : 0)) % 4]), l * 14.4, 0, -i * 20 - 4.4);
    for (const l of [-1, 1]) for (const z of CATA) ceu.por(cil(.09, .12, 4.6, 6), COR.branco, l * 14.6, 2.3, -z);
    for (const l of [-1, 1]) ceu.junto(peca('barco'), l * (76 + sorte() * 20), -.5, -12 - sorte() * 56, 0, 2 + sorte() * 1.4, 0, sorte() * 2 - 1); if (k % 2) ceu.junto(peca('farol'), k === 1 ? -84 : 86, -.4, -44, 0, 1.25);
    const base = T.mergeGeometries(chao.g), sombra = base.clone(); for (const a of ['normal', 'color', 'grao']) sombra.deleteAttribute(a);
    const q = sombra.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setXYZ(i, q.getX(i) + y * .3, .05, q.getZ(i) - y * .08); }
    const lado = sombra.index.array, luz = []; for (let i = 0; i < lado.length; i += 3) { const [a, b, d] = [lado[i], lado[i + 1], lado[i + 2]], ax = q.getX(a), az = q.getZ(a); if ((q.getZ(b) - az) * (q.getX(d) - ax) - (q.getX(b) - ax) * (q.getZ(d) - az) > .002) luz.push(a, b, d); } sombra.setIndex(luz); // só o lado que recebe luz faz sombra: metade do desenho, mesma forma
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
  function piso(larg, comp, tex, rx, y, nota) { tex.repeat.set(rx, comp / nota); const m = new T.Mesh(new T.PlaneGeometry(larg, comp), new T.MeshBasicMaterial({map: tex})); m.rotation.x = -G; m.position.y = y; m.renderOrder = 3 - y; m.userData = {tex, nota, comp}; cena.add(m); return m; }
  const asfalto = tela(512, 1024, (c, w, h) => { // feltro cinza com riscos de giz
    c.fillStyle = '#5c6684'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { c.strokeStyle = i % 2 ? '#7a86aa38' : '#39425c38'; c.lineWidth = 1.4; const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); c.stroke(); }
    for (const x of [150, 178, 330, 358]) { const g = c.createLinearGradient(x, 0, x + 18, 0); g.addColorStop(0, '#2b334a00'); g.addColorStop(.5, '#2b334a38'); g.addColorStop(1, '#2b334a00'); c.fillStyle = g; c.fillRect(x, 0, 18, h); } // marcas de pneu
    for (const [x, l] of [[0, 1], [w, -1]]) { const g = c.createLinearGradient(x, 0, x + l * 22, 0); g.addColorStop(0, '#20283c'); g.addColorStop(1, '#20283c00'); c.fillStyle = g; c.fillRect(Math.min(x, x + l * 22), 0, 22, h); for (let y = 0; y < h; y += 32) { c.fillStyle = '#1c2336aa'; c.fillRect(x + l * 13 - 2, y + 3, 6, 19); c.fillStyle = '#ffe9a8'; c.fillRect(x + l * 13 - 3, y, 5, 19); } } // costura na beirada
    const giz = (cor, x, y, l, a) => { c.fillStyle = cor; c.fillRect(x, y, l, a); for (let i = 0; i < l * a / 26; i++) { c.fillStyle = '#5c668455'; c.beginPath(); c.arc(x + Math.random() * l, y + Math.random() * a, .4 + Math.random(), 0, 7); c.fill(); } for (let i = 0; i < a / 5; i++) { c.fillStyle = '#5c6684'; c.fillRect(x + (i % 2 ? -1 : l - 1.5), y + Math.random() * a, 1.6, 1 + Math.random() * 3); } };
    giz('#fff', 26, 0, 12, h); giz('#fff', w - 38, 0, 12, h); for (const y of [90, 602]) giz('#fff', w / 2 - 13, y, 26, 290); for (const x of [130, w - 156]) for (const y of [180, 692]) giz('#ffd23f', x, y, 26, 110);
  }, true);
  const pisos = [piso(700, 640, mar, 16, -.36, 44), piso(124, 640, gramado, 5, 0, 25), piso(17, 640, asfalto, 1, .06, 40)];
  // O mar brilha: duas camadas de manchas correm uma contra a outra e acendem onde se encontram.
  const mare = {value: 0};
  pisos[0].material.onBeforeCompile = s => {
    s.uniforms.pilha = {value: pilha}; s.uniforms.mare = mare;
    s.vertexShader = 'varying vec2 vChao;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vChao = (modelMatrix * vec4(position, 1.)).xz * .0125;');
    s.fragmentShader = 'precision mediump sampler2DArray; uniform sampler2DArray pilha; uniform float mare; varying vec2 vChao;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float o1 = texture(pilha, vec3(vChao + vec2(mare, mare * 2.), 3.), 1.).r, o2 = texture(pilha, vec3(vChao.yx * 2. - vec2(mare * 3., mare), 3.), 1.).r; diffuseColor.rgb *= .62 + (o1 + o2) * .38; diffuseColor.rgb += vec3(.5, .55, .5) * smoothstep(1.12, 1.3, o1 + o2);');
  };
  // Dos dois lados da pista, uma placa de circuito com trilhas douradas.
  (() => {
    const placa = tela(256, 1024, (c, w, h) => {
      c.fillStyle = '#17794a'; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round';
      const trilha = (x, y, l, d, cor = '#e9b63a') => { for (const [k, q, e] of [['#0d5a35', 13, 3], [cor, 9, 0]]) { c.strokeStyle = k; c.lineWidth = q; c.beginPath(); c.moveTo(x + e, y + e); c.lineTo(x + e, y + l * .4 + e); c.lineTo(x + d + e, y + l * .4 + Math.abs(d) + e); c.lineTo(x + d + e, y + l + e); c.stroke(); } for (const [a, b] of [[x, y], [x + d, y + l]]) { c.fillStyle = '#ffdc7a'; c.beginPath(); c.arc(a, b, 13, 0, 7); c.fill(); c.fillStyle = '#0d5a35'; c.beginPath(); c.arc(a, b, 5.5, 0, 7); c.fill(); } };
      [[34, 30, 260, 40], [120, 60, 190, -44], [210, 24, 300, -36], [40, 380, 250, 60], [190, 400, 220, 30], [120, 690, 270, -70], [214, 700, 250, -48]].forEach(q => trilha(...q));
      for (const [x, y, a, b] of [[88, 300, 92, 66], [60, 660, 40, 26], [150, 640, 56, 40]]) { c.fillStyle = '#d5dbe4'; for (let i = 0; i < 6; i++) { c.fillRect(x + 6 + i * (a - 12) / 5 - 3, y - 9, 6, b + 18); } c.fillStyle = '#0a2c1c66'; c.fillRect(x + 4, y + 5, a, b); c.fillStyle = '#23262e'; c.fillRect(x, y, a, b); c.fillStyle = '#8a93a0'; c.beginPath(); c.arc(x + 11, y + 11, 4, 0, 7); c.fill(); }
      graos(c, w, h, 5000, .07); c.fillStyle = '#ffffffcc'; c.fillRect(0, 0, 5, h); c.fillRect(w - 5, 0, 5, h);
    }, true); placa.repeat.set(1, 32);
    const m = new T.Mesh(T.mergeGeometries([-1, 1].map(l => new T.PlaneGeometry(4.6, 640).translate(l * 10.8, 0, 0))), new T.MeshBasicMaterial({map: placa})); m.rotation.x = -G; m.position.y = .03; m.renderOrder = 2.96; m.userData = {tex: placa, nota: 20}; cena.add(m); pisos.push(m);
  })();
  // Espuma de papel recortado na beira do gramado.
  const espuma = tela(256, 512, (c, w, h) => { for (const [cor, d, a] of [['#cfe2ff88', 96, 26], ['#7fb0ffcc', 56, 20], ['#ffffff', 34, 20]]) { c.fillStyle = cor; c.beginPath(); c.moveTo(0, 0); for (let y = 0; y <= h; y += 4) c.lineTo(d + 40 + Math.abs(Math.sin(y / h * Math.PI * 4 + d)) * a * 2, y); c.lineTo(0, h); c.fill(); } }, true);
  (() => { const f = l => { const g = new T.PlaneGeometry(12, 640); if (l < 0) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); } return g.translate(l * 68.4, 0, 0); }; espuma.repeat.set(1, 32); const m = new T.Mesh(T.mergeGeometries([f(1), f(-1)]), new T.MeshBasicMaterial({map: espuma, transparent: true, depthWrite: false})); m.rotation.x = -G; m.position.y = -.24; m.userData = {tex: espuma, nota: 20}; cena.add(m); pisos.push(m); })();

  // ---- céu de aquarela e, no horizonte, uma cidade de hardware em camadas de papel ----
  const DENTRO = 1; // desenha o lado de dentro (BackSide do three.js)
  // A pintura guarda só as pinceladas, em cinza. As cores vêm da hora do dia.
  const dia = {topo: {value: new T.Color()}, meio: {value: new T.Color()}, base: {value: new T.Color()}};
  const ceu = new T.Mesh(new T.SphereGeometry(292, 36, 14, 0, Math.PI * 2, 0, Math.PI * .54), new T.MeshBasicMaterial({side: DENTRO, fog: false, map: tela(1024, 512, (c, w, h) => {
    c.fillStyle = '#bcbcbc'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = Math.random() * w, y = 60 + Math.random() * h * .72, l = 90 + Math.random() * 190, a = 9 + Math.random() * 26; for (const dx of [-w, 0, w]) { c.save(); c.translate(x + dx, y); c.scale(1, a / l); const m = c.createRadialGradient(0, 0, l * .3, 0, 0, l), k = i % 3 ? '255,255,255' : '96,96,110'; m.addColorStop(0, `rgba(${k},.13)`); m.addColorStop(.85, `rgba(${k},.17)`); m.addColorStop(1, `rgba(${k},0)`); c.fillStyle = m; c.fillRect(-l, -l, l * 2, l * 2); c.restore(); } } // pinceladas, mais fortes na borda, como tinta que secou
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? '#ffffff16' : '#50505a14'; c.fillRect(Math.random() * w, Math.random() * h * .9, 1 + Math.random() * 3, 1); }
  }, true)})); ceu.material.map.repeat.x = 3; ceu.renderOrder = 9; cena.add(ceu);
  ceu.material.onBeforeCompile = s => {
    Object.assign(s.uniforms, dia);
    s.fragmentShader = 'uniform vec3 topo, meio, base;\n' + s.fragmentShader.replace('#include <map_fragment>', 'float alto = vMapUv.y; diffuseColor.rgb = mix(base, mix(meio, topo, smoothstep(.3, .85, alto)), smoothstep(.09, .36, alto)) * mix(1., texture2D(map, vMapUv).r * 2., smoothstep(.08, .16, alto));');
  };
  // Sol de papel: desce durante o voo.
  const sol = new T.Mesh(new T.PlaneGeometry(86, 86), new T.MeshBasicMaterial({transparent: true, depthWrite: false, fog: false, map: tela(256, 256, c => {
    c.translate(128, 128); const g = c.createRadialGradient(0, 0, 30, 0, 0, 128); g.addColorStop(0, '#fff6d8aa'); g.addColorStop(1, '#fff6d800'); c.fillStyle = g; c.fillRect(-128, -128, 256, 256);
    for (const [cor, r1, r2, d] of [['#ffdf8c', 84, 62, 3], ['#fff0b8', 60, 60, 0]]) { c.save(); c.translate(d, d); c.shadowColor = '#c0702a55'; c.shadowBlur = 5; c.fillStyle = cor; c.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, q = r1 === r2 ? r1 : i % 4 < 2 ? r1 : r2; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.restore(); }
  })})); sol.renderOrder = 1; cena.add(sol);
  const cidade = tela(2048, 224, (c, w, h) => {
    c.translate(0, -32); h = 256; // o alto da folha ficava vazio
    let semente = 7; const s = () => (semente = semente * 16807 % 2147483647) / 2147483647;
    const camada = (cor, luz, base, alt, passo, pecas) => {
      c.save(); c.shadowColor = '#2c449c66'; c.shadowBlur = 7; c.shadowOffsetY = -2; c.fillStyle = cor; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) { const a = x / w * Math.PI * 2; c.lineTo(x, base - Math.abs(Math.sin(a * passo) * .6 + Math.sin(a * (passo + 3) + 1) * .4) * alt); } c.lineTo(w, h); c.fill(); c.restore();
      for (let x = 40; x < w - 90; x += pecas + s() * pecas) { const l = 26 + s() * 34, a = 40 + s() * alt * 1.5, y = base - a; c.fillStyle = cor; c.fillRect(x, y, l, a + 30); c.fillStyle = luz; c.fillRect(x, y, 2, a + 20); c.fillRect(x, y, l, 2);
        const t = s() * 3 | 0; if (t === 0) for (let k = 0; k < 4; k++) c.fillRect(x + 7, y + 10 + k * 7, l - 14, 2); else if (t === 1) { c.beginPath(); c.arc(x + l / 2, y + 18, l * .22, 0, 7); c.fill(); } else { c.fillRect(x + 6, y + 8, l - 12, 16); c.fillStyle = cor; c.fillRect(x + l / 2 - 1.5, y - 22, 3, 24); } } }; // gabinete, caixa de som ou antena
    camada('#7e94e8', '#a9b9f6', 205, 60, 3, 90); camada('#6c86dc', '#9db2f4', 222, 36, 4, 130); camada('#5f8fce', '#96bdf0', 236, 22, 5, 210);
    const g = c.createLinearGradient(0, 120, 0, h); g.addColorStop(0, '#8fa2ee00'); g.addColorStop(1, '#8fa2ee'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(0, 0, w, h);
  }, true); cidade.repeat.x = 4; cidade.wrapT = ceu.material.map.wrapT = espuma.wrapS = 1001; // sem repetir para cima (ClampToEdge): evita um fio na emenda
  const longe = new T.Mesh(new T.CylinderGeometry(286, 286, 49, 48, 1, true), new T.MeshBasicMaterial({map: cidade, side: DENTRO, transparent: true, depthWrite: false, fog: false})); longe.renderOrder = 2; cena.add(longe);
  const beira = new T.Mesh(T.mergeGeometries([-1, 1].map(l => caixa(1.2, 1, 640).translate(l * 62.5, 0, 0))), new T.MeshBasicMaterial({color: 0x2f9d5d})); beira.position.y = -.52; cena.add(beira); // só as duas bordas: o meio nunca aparece

  // Luzes da pista: acendem quando escurece.
  const brilho = (() => {
    const l = [], tom = new T.Color(), pinta = (g, k) => { tom.set(k); const n = g.attributes.position.count; g.setAttribute('color', new T.BufferAttribute(Float32Array.from({length: n * 3}, (_, i) => [tom.r, tom.g, tom.b][i % 3]), 3)); l.push(g); };
    for (let i = 0; i < 28; i++) for (const x of [-9.3, 9.3]) pinta(new T.PlaneGeometry(2.6, 2.6).translate(x, .95, -i * 10 - 4.4), 0xffffff);
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) pinta(new T.PlaneGeometry(6, 6).translate(s * 14.4, 5, -i * 20 - 3.6), [0xff8a80, 0xffe08a, 0x9dffc4, 0xa8ccff][(i + (s > 0 ? 2 : 0)) % 4]);
    const m = new T.Mesh(T.mergeGeometries(l), new T.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, fog: false, map: tela(64, 64, c => { const g = c.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, '#fff2c0'); g.addColorStop(.3, '#ffc861aa'); g.addColorStop(1, '#ff9a3000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); })})); m.frustumCulled = false; m.renderOrder = 3; cena.add(m); return m;
  })();

  // ---- hora do dia: 0 manhã, 1 tarde dourada, 2 pôr do sol ----
  const HORAS = [
    {topo: 0x4d6fdc, meio: 0x6f89e8, base: 0x8fa2ee, luz: [1, 1, 1], agua: [1, 1, 1], sol: 34, disco: 0xffffff},
    {topo: 0x5b96ea, meio: 0xa6c2ee, base: 0xffdca6, luz: [1.1, .99, .8], agua: [1.2, 1.05, .9], sol: 17, disco: 0xfff0c0},
    {topo: 0x4b43a8, meio: 0xc0659f, base: 0xff9d72, luz: [1.02, .8, .78], agua: [1.9, .82, .86], sol: 5, disco: 0xffc27a}
  ];
  const cor = (a, b, k, alvo) => alvo.setHex(a).lerp(aux.setHex(b), k), aux = new T.Color(), claro = new T.Color(), azul = new T.Color(0x8fa2ee), luzes = [[luzSol, luzSol.color.clone()], [luzFrente, luzFrente.color.clone()], [abobada, abobada.color.clone()]];
  const tingidos = [basico, matSombra, beira.material, pisos[1].material, pisos[2].material, pisos[3].material].map(m => [m, m.color.clone()]);
  // Arco-íris de papel, que aparece quando a chuva passa.
  const arcoiris = new T.Mesh(new T.PlaneGeometry(236, 118), new T.MeshBasicMaterial({transparent: true, depthWrite: false, fog: false, map: tela(1024, 512, (c, w, h) => { c.lineWidth = 21; ['#e8443a', '#f58a2e', '#ffd23f', '#3fb06e', '#3f7fe0', '#7a5ae0'].forEach((k, i) => { c.save(); c.shadowColor = '#2030604d'; c.shadowBlur = 5; c.strokeStyle = k; c.beginPath(); c.arc(w / 2, h, 480 - i * 20, Math.PI, 0); c.stroke(); c.restore(); }); })})); arcoiris.renderOrder = 1; arcoiris.visible = false; cena.add(arcoiris);
  const CINZA_CEU = {topo: new T.Color(0x54627f), meio: new T.Color(0x7685a0), base: new T.Color(0x9eabc0)};
  let hora = -1, altura = 34, cinza = 0, faixa = 0;
  // h: hora do dia. chuva: 0 a 1, quanto o céu fecha. arco: 0 a 1, o arco-íris.
  function pinta(h, chuva = 0, arco = 0) {
    if (Math.abs(arco - faixa) > .004) { faixa = arco; arcoiris.visible = arco > .01; arcoiris.material.opacity = arco * .9; }
    h = Math.max(0, Math.min(2, h)); if (Math.abs(h - hora) < .002 && Math.abs(chuva - cinza) < .004) return; hora = h; cinza = chuva;
    const i = Math.min(1, h | 0), k = h - i, a = HORAS[i], b = HORAS[i + 1], m = (p, q) => p + (q - p) * k;
    cor(a.topo, b.topo, k, dia.topo.value); cor(a.meio, b.meio, k, dia.meio.value); const n = cor(a.base, b.base, k, dia.base.value); for (const q in CINZA_CEU) dia[q].value.lerp(CINZA_CEU[q], chuva * .85);
    cena.fog.color.copy(n); cena.background.copy(n); longe.material.color.setRGB(n.r / azul.r, n.g / azul.g, n.b / azul.b);
    claro.setRGB(...a.luz.map((v, j) => m(v, b.luz[j]) * (1 - chuva * [.24, .19, .1][j]))); sol.material.opacity = 1 - chuva; for (const [o, c] of tingidos) o.color.copy(c).multiply(claro); for (const [o, c] of luzes) o.color.copy(c).multiply(claro);
    pisos[0].material.color.setRGB(...a.agua.map((v, j) => m(v, b.agua[j]))); cor(a.disco, b.disco, k, sol.material.color); altura = m(a.sol, b.sol);
    brilho.material.opacity = Math.max(0, h - .8) / 1.2; brilho.visible = h > .82;
  }

  // Um carrinho de tampinhas guia o avião pela pista: é o mesmo mundo do Bincarro.
  const carro = (() => { const p = new Pecas().por(TAMPA, COR.verm, 0, 1.2, -.8, 0, 0, 0, 1.15).por(TAMPA, COR.verm, 0, 1.2, .8, 0, 0, 0, 1.15).por(TAMPA, COR.amar, 0, 2.2, .7, .9, 0, 0, .9); for (const x of [-1.3, 1.3]) for (const z of [-1, 1]) p.por(TAMPA, COR.azul, x, .75, z, 0, 0, G, .72); for (const x of [-.5, .5]) p.por(cil(.34, .34, .2), 0xffd76a, x, 1.8, -1.6, -1.2); return new T.Mesh(assa(T.mergeGeometries(p.g)), basico); })();
  cena.add(carro);
  // Marcas na pista: a largada e o alvo do pouso.
  const [largada, pouso] = [
    c => { c.fillStyle = '#fff'; for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) c.fillRect(22 + i * 60, 250, 36, 240); for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#14161b'; c.fillRect(i * 32, 30 + j * 32, 32, 32); } c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(256, 170); c.lineTo(330, 300); c.lineTo(256, 262); c.lineTo(182, 300); c.fill(); },
    c => { [['#fff', 240], ['#df2a22', 196], ['#fff', 146], ['#df2a22', 96], ['#ffd23f', 46]].forEach(([k, r]) => { c.fillStyle = k; c.beginPath(); c.arc(256, 256, r, 0, 7); c.fill(); }); }
  ].map(f => { const m = new T.Mesh(new T.PlaneGeometry(15, 15), new T.MeshBasicMaterial({transparent: true, depthWrite: false, map: tela(512, 512, (c, w, h) => { f(c); c.globalCompositeOperation = 'source-atop'; graos(c, w, h, 5000, .16); })})); m.rotation.x = -G; m.position.y = .1; m.visible = false; tingidos.push([m.material, m.material.color.clone()]); cena.add(m); return m; });
  // Portais de papelão: um na largada, outro na chegada. Os dois lados têm o nome.
  const portais = ['PAPELINO', 'CHEGADA'].map((nome, k) => {
    const p = new Pecas(), g = new T.Group(), f = tela(1024, 192, (c, w, h) => { c.fillStyle = k ? '#df2a22' : '#1266e3'; c.fillRect(0, 0, w, h); if (k) for (let i = 0; i < 32; i++) for (const y of [0, 160]) { c.fillStyle = (i + (y ? 1 : 0)) % 2 ? '#fff' : '#14161b'; c.fillRect(i * 32, y, 32, 32); } else { c.fillStyle = '#f7b500'; c.fillRect(0, 0, w, 16); c.fillRect(0, h - 16, w, 16); } c.font = '900 118px Gabarito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#0a1a4055'; c.fillText(nome, w / 2 + 5, h / 2 + 9); c.fillStyle = '#fff'; c.fillText(nome, w / 2, h / 2 + 4); graos(c, w, h, 6000, .09); });
    for (const l of [-1, 1]) { p.usa(MAT.PAPELAO); for (let i = 0; i < 5; i++) p.por(caixa(1.7, 2.8, 1.7), i % 2 ? COR.amar : k ? COR.verm : COR.azul, l * 11.6, 1.4 + i * 2.8, 0, 0, i * .06 * l); p.usa(MAT.CARTOLINA).por(estrela(1.7), COR.amar, l * 11.6, 18.6, 0, 0, 0, l * .15).por(estrela(1.7), COR.amar, l * 11.6, 18.6, -.1, 0, Math.PI, l * .15); }
    p.usa(MAT.PAPELAO).por(caixa(25.4, 4.6, .8), 0xc98f52, 0, 15.6);
    const m = new T.MeshBasicMaterial({map: f}), faces = [1, -1].map(l => { const q = new T.PlaneGeometry(24, 4.1); if (l < 0) q.rotateY(Math.PI); return q.translate(0, 15.6, l * .45); }); tingidos.push([m, m.color.clone()]);
    g.add(new T.Mesh(assa(T.mergeGeometries(p.g)), basico), new T.Mesh(T.mergeGeometries(faces), m)); g.visible = false; cena.add(g); return g;
  });
  // Torcida de peões coloridos, que pula perto do avião. A mesma turma vai para a chegada.
  const FILA = 14, o3 = new T.Object3D(), torcida = (() => { const p = new Pecas().usa(MAT.PLASTICO).por(cil(.22, .56, 1.5, 9), 0xffffff, 0, .75).por(cil(.6, .6, .2, 9), 0xffffff, 0, .1).por(bola(.42, 9), 0xffffff, 0, 1.75), m = new T.InstancedMesh(assa(T.mergeGeometries(p.g)), basico, FILA * 4), c = new T.Color(); for (let i = 0; i < FILA * 4; i++) m.setColorAt(i, c.set([COR.verm, COR.amar, COR.azul, COR.verde, COR.laranja, COR.roxo, COR.rosa][i * 5 % 7])); m.frustumCulled = m.visible = false; cena.add(m); return m; })();
  // Cata-ventos de papel, girando na beira da pista.
  const cata = (() => { const p = new Pecas().usa(MAT.CARTOLINA); for (let i = 0; i < 4; i++) { const g = dobradura([[[0, 0, 0], [1.7, 0, .1], [1.25, 1.15, .5]], [[0, 0, 0], [1.25, 1.15, .5], [.25, .5, .55]]]); p.por(g, [COR.verm, COR.amar, COR.azul, COR.verde][i], 0, 0, 0, 0, 0, i * G); } p.usa().por(bola(.22, 8), COR.branco, 0, 0, .5); const m = new T.InstancedMesh(assa(T.mergeGeometries(p.g)), basico, 16); m.frustumCulled = false; cena.add(m); return m; })();
  function marca(a, b) { portais[0].position.z = a - 37; portais[1].position.z = b + 9; portais.forEach(p => p.visible = true); torcida.visible = true; largada.position.z = a; pouso.position.z = b; largada.visible = pouso.visible = true; }
  let junto = 0, juntoX = 0; // 1: o carrinho está embaixo do avião
  const geoAmigo = [0, 1].map(k => aviaoGeo(k).g), amigos = [[-20, 19, -70], [27, 23, -95], [-34, 27, -125]].map(([x, y, z], i) => { const m = new T.Mesh(geoAmigo[i & 1], matPapel[i & 1]); m.userData = {x, y, z, f: i * 2}; cena.add(m); return m; });

  // Só o que fica para trás volta para a frente. `tras` cresce quando a câmera olha para trás.
  function acompanha(z, t, tras = 24) {
    for (const m of pisos) { const d = m.userData; m.position.z = z; d.tex.offset.y = (-m.position.z / d.nota) % 1; }
    beira.position.z = pisos[0].position.z; mare.value = t * .006 % 1;
    const {x, y, z: cz} = camera.position; ceu.position.set(x, y, cz); arcoiris.position.set(x - 38, y + 47, cz - 270); longe.position.set(x, y + 20.5, cz);
    const e = altura * G / 90; const f = tras > 24 ? 1 : -1; sol.position.set(x + (f > 0 ? -70 : 92), y + Math.tan(e) * 262, cz + f * 262); sol.rotation.y = f > 0 ? Math.PI : 0; brilho.position.z = Math.ceil(z / 80) * 80;
    trechos.forEach((g, i) => { const n = Math.ceil((-TRECHO * i - TRECHO - z - tras) / (TRECHO * 4)); // só muda de lugar depois de passar inteiro
      g.position.z = -TRECHO * i - n * TRECHO * 4; g.visible = g.position.z > z - 255; });
    trechos.forEach((g, i) => CATA.forEach((v, k) => [-1, 1].forEach((l, j) => { o3.position.set(l * 14.6, 4.6, g.position.z - v + .2); o3.rotation.set(0, l * -.25, t * 2.6 * l + i + k); o3.updateMatrix(); cata.setMatrixAt(i * 4 + k * 2 + j, o3.matrix); }))); cata.instanceMatrix.needsUpdate = true;
    if (torcida.visible) { const [a, b] = portais.map(p => p.position.z), zt = Math.abs(z - a) < Math.abs(z - b) ? a : b, perto = Math.abs(z - zt) < 150; if (perto) for (let i = 0; i < FILA * 4; i++) { o3.position.set((i & 1 ? 1 : -1) * (i & 2 ? 12.2 : 10.8), .1 + Math.abs(Math.sin(t * 5 + i * 1.7)) * .9, zt + (zt === a ? 3 : -38) + (i >> 2) * 2.4 + (i & 2 ? 1.2 : 0)); o3.rotation.set(0, 0, Math.sin(t * 5 + i) * .12); o3.updateMatrix(); torcida.setMatrixAt(i, o3.matrix); } torcida.count = perto ? FILA * 4 : 0; torcida.instanceMatrix.needsUpdate = perto; }
    const zc = z - 46 + Math.sin(t * .23) * 14; let pulo = 0; for (const r of rampas) pulo = Math.max(pulo, 1 - ((zc - r) / 11) ** 2);
    const m = (a, b) => a + (b - a) * junto; carro.position.set(m(Math.sin(t * .5) * 2.8, juntoX), .1 + pulo * 3.4 * (1 - junto), m(zc, z)); carro.rotation.y = -Math.cos(t * .5) * .16 * (1 - junto);
    for (const m of amigos) { const d = m.userData; m.position.set(d.x + Math.sin(t * .3 + d.f) * 7, d.y + Math.sin(t * .7 + d.f) * 2, z + d.z); m.rotation.set(0, Math.cos(t * .3 + d.f) * -.4, Math.cos(t * .3 + d.f) * -.4); }
  }
  hora = -1; pinta(0); acompanha(0, 0, 170);
  return {marca, carona(k, x) { junto = k; juntoX = x; }, acompanha, malha, assa, basico, pinta, pulaEm(l) { rampas = l; }};
})();
