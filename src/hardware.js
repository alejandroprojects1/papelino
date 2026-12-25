// As peças de hardware que ficam dentro dos arcos.
// Para pôr outra: nome, artigo ('o' ou 'a'), como desenhar e, se for parecida com outra, em `longe`.
// Medidas: a peça cabe em um círculo de raio 1 e fica de frente para quem joga.
const Hardware = Mundo && (() => {
  const {T, COR, Pecas, caixa, cil, bola, giro, MAT} = Mundo, {LUZ, METAL, TECIDO, PLASTICO} = MAT, G = Math.PI / 2, DOIS = Math.PI * 2;
  const CINZA = 0x59616e, ESCURO = 0x323844, PRETO = 0x1b1f27, CLARO = 0xdfe5ea, OURO = 0xffc53d, CEU = 0x4cc3ff;
  let leve = false; // versão com menos triângulos, para a decoração do cenário

  // ---- formas ----
  const rosca = (r, t, a, n = 8, v = 36) => new T.TorusGeometry(r, t, leve ? 4 : n, leve ? (r < .08 ? 7 : r < .3 ? 13 : 18) : v, a);
  // Caixa de cantos redondos: `r` é o tamanho do canto.
  function lisa(a, b, c, r = .06, n = 2) {
    if (leve) { if (Math.min(a, b, c) < .15) return caixa(a, b, c); n = 1; }
    const q = 2 * n + 1, g = new T.BoxGeometry(2, 2, 2, q, q, q), p = g.attributes.position, m = g.attributes.normal; r = Math.min(r, a / 2, b / 2, c / 2);
    const eixo = (s, d) => { const i = Math.round((s + 1) / 2 * q); return i <= n ? [r - d / 2, Math.tan((i / n - 1) * Math.PI / 4)] : [d / 2 - r, Math.tan((i - n - 1) / n * Math.PI / 4)]; };
    for (let i = 0; i < p.count; i++) { const x = eixo(p.getX(i), a), y = eixo(p.getY(i), b), z = eixo(p.getZ(i), c), l = Math.hypot(x[1], y[1], z[1]); m.setXYZ(i, x[1] / l, y[1] / l, z[1] / l); p.setXYZ(i, x[0] + x[1] / l * r, y[0] + y[1] / l * r, z[0] + z[1] / l * r); }
    return g;
  }
  const placa = (a, b, c, r = .08) => leve ? caixa(a, b, c) : lisa(a, b, 2 * r, r).scale(1, 1, c / 2 / r); // chapa fina com os quatro cantos redondos
  const botao = (r, h = .06) => leve ? cil(r, r, h, r > .1 ? 20 : 10) : giro([[.001, h / 2], [r * .78, h / 2], [r, h * .2], [r, -h / 2]], 24); // deitado: some G em rx para olhar para a frente
  const tecla = (a, b, c) => { const g = caixa(a, b, c), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setXY(i, p.getX(i) - Math.sign(p.getX(i)) * .016, p.getY(i) - Math.sign(p.getY(i)) * .014 + .004); g.computeVertexNormals(); return g; };
  function fio(pts, r = .035, n = 26) { // cabo: curva de Bézier por quatro pontos
    class Fio extends T.Curve { getPoint(t, v = new T.Vector3()) { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return v.set(...[0, 1, 2].map(e => pts.reduce((s, q, i) => s + (q[e] || 0) * k[i], 0))); } }
    return new T.TubeGeometry(new Fio(), leve ? 10 : n, r, leve ? 5 : 8);
  }
  const roda = (r, n = 28, a = DOIS) => new T.CircleGeometry(r, n, 0, a);
  // Tela acesa: céu, sol, morros e uma janela aberta. `w` e `h` são o tamanho dela.
  function tela(p, w, h, x, y, z) {
    p.usa(LUZ).por(caixa(w, h, .02), CEU, x, y, z); if (leve) return p.usa();
    const b = y - h / 2, c = k => z + .012 + k * .006;
    return p.por(roda(h * .15), 0xffe45c, x + w * .33, y + h * .27, c(0)).por(roda(1, 28, Math.PI), 0x37c978, x - w * .16, b, c(0), 0, 0, 0, [w * .34, h * .42, 1]).por(roda(1, 28, Math.PI), 0x16a35d, x + w * .2, b, c(1), 0, 0, 0, [w * .3, h * .34, 1])
      .por(caixa(w * .5, h * .5, .008), 0xffffff, x - w * .17, y + h * .1, c(1.6)).por(caixa(w * .5, h * .12, .008), 0xf4661b, x - w * .17, y + h * .3, c(2.4))
      .por(caixa(w * .1, h * .12, .008), 0x1266e3, x - w * .33, y - h * .03, c(2.4)).por(caixa(w * .1, h * .22, .008), 0xf7b500, x - w * .19, y + h * .02, c(2.4)).por(caixa(w * .1, h * .3, .008), 0xdf2a22, x - w * .05, y + h * .06, c(2.4))
      .por(caixa(w, h * .11, .008), 0x173a63, x, b + h * .055, c(2)).por(caixa(w * .06, h * .06, .008), 0xffffff, x - w * .44, b + h * .055, c(2.8)).por(caixa(w * .06, h * .06, .008), 0xffd23f, x - w * .34, b + h * .055, c(2.8)).por(caixa(w * .06, h * .06, .008), 0x5ee09a, x - w * .24, b + h * .055, c(2.8)).usa();
  }

  const L = {
    mouse: {nome: 'mouse', a: 'o', faz(p) {
      const n = leve ? [12, 8] : [18, 12], t = k => [.6 * k, .85 * k, .4 * k], Y = -.17;
      const casco = (f0, f1, t0, t1) => { // esfera puxada para os cantos: a forma de um mouse, e não de um ovo
        const g = new T.SphereGeometry(1, ...n, f0, f1 - f0, t0, t1 - t0), q = g.attributes.position, m = g.attributes.normal, e = 2.7, s = (v, k) => Math.sign(v) * Math.abs(v) ** k;
        for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = (Math.abs(x) ** e + Math.abs(y) ** e + Math.abs(z) ** e) ** (-1 / e), l = 1 + .06 * y; m.setXYZ(i, s(x, e - 1), s(y, e - 1), s(z, e - 1)); q.setXYZ(i, x * k * l, y * k, z * k); } return g;
      };
      p.por(casco(0, DOIS, 0, Math.PI), PRETO, 0, Y, 0, 0, 0, 0, t(.965)).usa(PLASTICO).por(casco(0, DOIS, 1.34, Math.PI), 0xffffff, 0, Y, 0, 0, 0, 0, t(1)).usa();
      for (const l of [0, 1]) p.por(casco(l ? G + .1 : -.7, l ? Math.PI + .7 : G - .1, .0, 1.27), COR.azul, 0, Y, 0, 0, 0, 0, t(1.015)); // os dois botões
      p.por(lisa(.2, .5, .14, .07), PRETO, 0, .28, .34, -.22).por(cil(.15, .15, .12, 22), COR.verm, 0, .3, .38, 0, 0, G); if (!leve) for (let i = 0; i < 7; i++) p.por(caixa(.125, .018, .03), 0xff8a7a, 0, .3 + Math.sin(i * .42 - .5) * .15, .38 + Math.cos(i * .42 - .5) * .15, -i * .42 + .5); // rodinha
      p.usa(LUZ).por(roda(.075, 18), 0x5ee0ff, 0, -.5, .403, .1).usa().por(lisa(.12, .2, .1, .04), PRETO, 0, .72, 0);
      p.por(fio([[0, .76], [0, 1.2], [.84, 1.12], [.78, .56]]), ESCURO).por(lisa(.2, .28, .12, .04), ESCURO, .775, .44).por(lisa(.14, .18, .07, .01), CLARO, .77, .24);
    }},
    teclado: {nome: 'teclado', a: 'o', longe: ['notebook'], faz(p) {
      p.por(placa(1.98, 1.06, .18, .12), ESCURO).por(placa(1.88, .96, .05, .09), PRETO, 0, 0, .085).por(fio([[.1, .5], [.1, .86], [.52, .6], [.6, .92]], .03, 18), PRETO);
      const T1 = .182, k = (x, y, a, cor) => p.usa(PLASTICO).por(tecla(a - .034, .148, .12), cor, x, y, .155).usa();
      for (let l = 0; l < 4; l++) for (let c = 0; c < 10; c++) if (!(l === 2 && c === 9)) k(-.819 + c * T1, .365 - l * T1, T1, l === 0 && c === 0 ? COR.verm : c === 0 || (l === 0 && c > 6) ? CEU : l === 3 && c === 9 ? COR.amar : 0xffffff);
      k(.819, 0, T1, COR.verde); k(-.819, -.365, T1, CEU); k(-.637, -.365, T1, CEU); k(-.091, -.365, T1 * 5, 0xffffff); for (const c of [7, 8, 9]) k(-.819 + c * T1, -.365, T1, COR.amar);
    }},
    monitor: {nome: 'monitor', a: 'o', longe: ['notebook'], faz(p) {
      p.por(placa(1.92, 1.28, .12, .08), PRETO, 0, .26); tela(p, 1.76, 1.08, 0, .29, .065);
      p.usa(LUZ).por(roda(.024, 12), 0x5ee09a, .84, -.315, .066).usa().por(caixa(.24, .022, .02), CINZA, 0, -.315, .06);
      p.por(lisa(.26, .5, .12, .05), CLARO, 0, -.52, -.06).por(giro([[.001, .045], [.4, .045], [.46, .02], [.47, -.03], [.001, -.03]], leve ? 18 : 36), CLARO, 0, -.77, .02, 0, 0, 0, [1.15, 1, .75]);
    }},
    gabinete: {nome: 'gabinete', a: 'o', longe: ['som'], faz(p) {
      p.por(lisa(.98, 1.72, .92, .08), 0x465063).por(placa(.84, 1.58, .06, .08), PRETO, 0, 0, .45);
      p.por(placa(.7, .17, .06, .035), CLARO, 0, .62, .48).por(caixa(.56, .018, .02), PRETO, 0, .635, .512).por(caixa(.09, .03, .02), COR.verde, .25, .575, .512); // leitor de disco
      p.por(placa(.7, .17, .05, .035), CINZA, 0, .41, .48); for (const x of [-.22, -.04]) p.por(caixa(.13, .055, .02), PRETO, x, .41, .505).por(caixa(.1, .02, .02), COR.azul, x, .42, .512); p.por(rosca(.032, .012, undefined, 6, 14), COR.verde, .14, .41, .507).por(rosca(.032, .012, undefined, 6, 14), COR.rosa, .25, .41, .507); // USB, fone e microfone
      p.usa(LUZ).por(leve ? roda(.193, 26) : rosca(.165, .028), 0x4dff9a, 0, .12, .49).usa().por(botao(.13, .06), CLARO, 0, .12, .49, G).usa(LUZ).por(rosca(.05, .013, Math.PI * 1.5, 6, 18), 0x0c9a4c, 0, .115, .525, 0, 0, Math.PI * .75).por(caixa(.018, .06, .012), 0x0c9a4c, 0, .165, .525); // ligar
      for (const l of [-1, 1]) p.usa(LUZ).por(lisa(.05, .62, .03, .02), 0x3ec8ff, l * .345, -.42, .485).usa(); for (let i = 0; i < 6; i++) p.por(lisa(.5, .05, .05, .02, 1), CINZA, 0, -.16 - i * .105, .475);
      for (const l of [-1, 1]) { p.por(placa(.7, 1.2, .03, .06), 0x16325c, l * .488, .08, 0, 0, G); for (const y of [.38, -.2]) { p.usa(LUZ).por(rosca(.2, .024, undefined, 6, 26), y > 0 ? 0xff7ac8 : 0x5ee0ff, l * .51, y, 0, 0, G).usa(); const n = leve ? 3 : 5; for (let i = 0; i < n; i++) p.por(caixa(.012, .16, .07), CLARO, l * .507, y + Math.cos(i * DOIS / n) * .1, Math.sin(i * DOIS / n) * .1, i * DOIS / n); } for (const z of [-.32, .32]) p.por(lisa(.12, .08, .14, .03), PRETO, l * .36, -.89, z); } // janela de vidro com ventoinhas
    }},
    impressora: {nome: 'impressora', a: 'a', faz(p) {
      const folha = new Pecas(1.1).usa(PLASTICO).por(caixa(1.06, .72, .012), 0xffffff).usa(), foto = new Pecas(1.1).usa(PLASTICO).por(caixa(1.04, .62, .012), 0xffffff).usa();
      if (leve) folha.por(caixa(.7, .05, .02), COR.azul, -.1, .2).por(caixa(.7, .05, .02), COR.azul, -.1, .06).por(caixa(.5, .05, .02), COR.azul, -.2, -.08);
      else { folha.por(caixa(.56, .08, .012), COR.azul, -.16, .24, .008); for (let i = 0; i < 3; i++) folha.por(caixa(i === 2 ? .5 : .8, .035, .012), 0x9aa6b5, i === 2 ? -.19 : -.04, .1 - i * .09, .008); foto.usa(LUZ).por(caixa(.88, .46, .01), CEU, 0, -.03, .008).por(roda(.08, 20), 0xffe45c, .27, .08, .016).por(roda(1, 24, Math.PI), 0x37c978, -.14, -.26, .016, 0, 0, 0, [.3, .26, 1]).por(roda(1, 24, Math.PI), 0x16a35d, .16, -.26, .02, 0, 0, 0, [.26, .18, 1]).usa(); }
      p.junto(folha, 0, .62, -.24, -.2).por(lisa(1.22, .24, .1, .04), CINZA, 0, .32, -.36, -.2);
      p.usa(PLASTICO).por(lisa(1.8, .62, .94, .12), 0xffffff, 0, -.13).usa().por(lisa(1.8, .17, .96, .08), ESCURO, 0, .24).por(lisa(1.2, .05, .5, .02), CINZA, 0, .335, .1);
      p.por(lisa(1.26, .2, .12, .05), PRETO, 0, -.22, .43).junto(foto, 0, -.45, .66, -.72).por(lisa(1.8, .07, .9, .03), CINZA, 0, -.43, .02);
      p.usa(LUZ).por(placa(.34, .16, .03, .03), 0x5ee0ff, .6, .03, .475).usa().por(botao(.05, .05), COR.verde, .34, .03, .475, G).por(botao(.05, .05), COR.verm, .2, .03, .475, G);
      [0x18b4e8, 0xe83f9c, 0xffd21f, 0x20242c].forEach((c, i) => p.por(placa(.075, .11, .03, .02), c, -.74 + i * .105, .03, .475)); // as quatro tintas
    }},
    som: {nome: 'caixa de som', a: 'a', longe: ['gabinete'], faz(p) {
      p.por(lisa(1.14, 1.76, .8, .08), 0xb8692e).por(placa(.98, 1.6, .05, .09), PRETO, 0, 0, .39);
      const falante = (y, r, cone) => { p.por(giro([[r * 1.12, 0], [r * 1.1, .04], [r * .95, .045], [r * .9, .0]], leve ? 24 : 36), CLARO, 0, y, .405, G).usa(TECIDO).por(rosca(r * .78, r * .13), ESCURO, 0, y, .415).usa().por(giro([[r * .2, .02], [r * .72, .05]], leve ? 20 : 32), cone, 0, y, .4, G).por(bola(r * .3, leve ? 8 : 16), CLARO, 0, y, .4, 0, 0, 0, [1, 1, .6]); for (let i = 0; i < (leve ? 0 : 6); i++) { const a = i * Math.PI / 3 + .5; p.por(cil(.018, .018, .02, 8), CINZA, Math.cos(a) * r * 1.03, y + Math.sin(a) * r * 1.03, .452, G); } };
      falante(-.28, .37, COR.amar); falante(.47, .22, COR.amar);
      p.por(lisa(.42, .07, .03, .015), CINZA, -.16, -.745, .41).usa(LUZ).por(roda(.03, 12), 0x5ee0ff, .34, -.745, .42).usa(); for (const l of [-1, 1]) for (const z of [-.26, .26]) p.por(cil(.07, .055, .09, 12), PRETO, l * .4, -.9, z);
    }},
    fone: {nome: 'fone de ouvido', a: 'o', faz(p) {
      p.por(rosca(.74, .065, Math.PI), ESCURO, 0, .08, 0, 0, 0, 0, [1, 1, 2.3]).usa(TECIDO).por(rosca(.65, .06, Math.PI * .62), COR.verm, 0, .08, 0, 0, 0, Math.PI * .19, [1, 1, 1.9]); for (const l of [-1, 1]) p.por(bola(.06, 10), COR.verm, l * .65 * Math.cos(Math.PI * .19), .08 + .65 * Math.sin(Math.PI * .19), 0, 0, 0, 0, [1, 1, 1.9]); p.usa();
      const c = new Pecas(1.1).por(giro([[.001, .17], [.2, .165], [.32, .12], [.385, .03], [.385, -.05], [.33, -.09], [.001, -.09]], leve ? 14 : 34), COR.verm).por(giro([[.001, .185], [.17, .18], [.185, .15]], leve ? 14 : 28), CLARO).usa(LUZ).por(rosca(.225, .018, undefined, 6, 30), 0x5ee0ff, 0, .165, 0, G).usa(TECIDO).por(rosca(.25, .115), PRETO, 0, -.15, 0, G);
      for (const l of [-1, 1]) { p.por(lisa(.06, .42, .12, .025), CLARO, l * .745, .02).junto(c, l * .72, -.32, .02, 0, 1, -l * G, -l * .62); }
    }},
    microfone: {nome: 'microfone', a: 'o', faz(p) {
      const m = new Pecas(1.1).usa(TECIDO).por(bola(.39, leve ? 12 : 24), 0xc9d2da, 0, .56).usa(METAL), linhas = leve ? 2 : 6;
      for (let i = 0; i < linhas; i++) m.por(rosca(.395, .013, undefined, 4, 30), CINZA, 0, .56, 0, 0, i * Math.PI / linhas); for (const k of leve ? [0] : [-.24, -.12, 0, .12, .24]) m.por(rosca(Math.sqrt(.156 - k * k), .013, undefined, 4, 30), CINZA, 0, .56 + k, 0, G);
      m.usa().por(cil(.4, .4, .07, leve ? 16 : 32), CLARO, 0, .5).por(cil(.37, .31, .16, leve ? 16 : 32), COR.verm, 0, .27).por(giro([[.3, .19], [.285, .05], [.215, -.62], [.2, -.86], [.17, -.9], [.001, -.9]], leve ? 16 : 32), ESCURO).por(cil(.223, .22, .07, leve ? 16 : 30), CLARO, 0, -.64).usa(LUZ).por(cil(.216, .215, .035, leve ? 16 : 30), 0x5ee0ff, 0, -.73).usa().por(cil(.09, .09, .1, 14), CLARO, 0, -.93);
      m.por(placa(.13, .3, .06, .05), CLARO, 0, -.12, .255, .09).usa(LUZ).por(placa(.08, .12, .05, .03), 0x4dff9a, 0, -.06, .275, .09);
      p.junto(m, .06, .04, 0, 0, .98, .6);
    }},
    webcam: {nome: 'webcam', a: 'a', faz(p) {
      const Y = .24; p.por(lisa(1.62, .84, .56, .27, 3), 0x465063, 0, Y).por(placa(1.46, .7, .05, .32), PRETO, 0, Y, .27);
      p.por(giro([[.36, 0], [.37, .07], [.33, .1], [.28, .06], [.27, 0]], leve ? 20 : 40), CLARO, 0, Y, .29, G).por(giro([[.28, .06], [.17, -.01], [.001, -.01]], leve ? 18 : 32), PRETO, 0, Y, .29, G).por(rosca(.2, .016, undefined, 6, 30), CINZA, 0, Y, .315).por(bola(.155, leve ? 10 : 18), 0x1653d8, 0, Y, .28, 0, 0, 0, [1, 1, .55]).usa(LUZ).por(roda(.04, 14), 0xffffff, .06, Y + .065, .372).por(roda(.018, 10), 0xbfe4ff, -.055, Y - .05, .37);
      p.por(roda(.035, 14), 0x4dff9a, .54, Y, .3).usa(); if (!leve) for (let i = 0; i < 5; i++) p.por(cil(.016, .016, .02, 8), CINZA, -.54 + (i % 2) * .06, Y - .12 + i * .06, .295, G); // luz e microfone
      p.por(cil(.09, .09, .36, 16), CLARO, 0, -.22, 0, 0, 0, G).por(lisa(.2, .34, .16, .05), ESCURO, 0, -.38).por(lisa(1, .13, .6, .06), 0x465063, 0, -.6, .02).por(lisa(.8, .03, .44, .01), CINZA, 0, -.53, .02);
    }},
    pendrive: {nome: 'pendrive', a: 'o', faz(p) {
      const m = new Pecas(1.1).por(lisa(.76, 1.06, .34, .13), COR.roxo, 0, -.3).por(lisa(.62, .1, .3, .04), 0x4a30bd, 0, .25).por(lisa(.52, .56, .22, .025), CLARO, 0, .54).por(caixa(.42, .02, .13), PRETO, 0, .822).por(caixa(.4, .024, .05), COR.azul, 0, .822, -.03);
      for (const l of [-1, 1]) m.por(caixa(.12, .13, .02), PRETO, l * .125, .62, .105); m.por(placa(.54, .5, .03, .06), COR.branco, 0, -.24, .17);
      if (!leve) m.por(caixa(.4, .1, .012), COR.laranja, 0, -.09, .19).por(caixa(.4, .035, .012), 0x9aa6b5, 0, -.24, .19).por(caixa(.26, .035, .012), 0x9aa6b5, -.07, -.33, .19);
      m.usa(LUZ).por(lisa(.16, .045, .03, .02), 0x4dff9a, 0, -.63, .17).usa().por(rosca(.1, .032), CLARO, 0, -.88).por(fio([[0, -.92], [-.5, -1.3], [-.62, -.55], [-.44, -.3]], .032, 20), COR.verm);
      p.junto(m, .02, .1, 0, 0, .98, -.3);
    }},
    notebook: {nome: 'notebook', a: 'o', longe: ['monitor', 'teclado'], faz(p) {
      const t = new Pecas(1.1).por(placa(1.72, 1.16, .07, .08), CLARO).por(placa(1.64, 1.08, .02, .06), PRETO, 0, 0, .032), b = new Pecas(1.1).por(lisa(1.8, .09, 1.06, .04), CLARO).por(caixa(1.56, .012, .56), PRETO, 0, .044, -.16).por(caixa(.5, .012, .26), 0xb4bec8, 0, .044, .33);
      tela(t, 1.5, .92, 0, .01, .04); t.usa(LUZ).por(roda(.014, 10), 0x4dff9a, 0, .505, .045);
      for (let l = 0; l < 4; l++) for (let c = 0; c < 10; c++) if (l < 3 || c < 2 || c > 7) b.usa(PLASTICO).por(caixa(.13, .03, .11), l === 0 && c === 0 ? COR.verm : l === 2 && c === 9 ? COR.verde : 0xffffff, -.675 + c * .15, .062, -.363 + l * .135); b.por(caixa(.88, .03, .11), 0xffffff, 0, .062, .042);
      p.junto(t, 0, .36, -.2, -.12, .94).junto(b, 0, -.42, .29, .55, .94).por(cil(.045, .045, 1.3, 12), CINZA, 0, -.18, -.13, 0, 0, G);
    }},
    processador: {nome: 'processador', a: 'o', faz(p) {
      p.por(placa(1.32, 1.32, .1, .07), COR.verde).por(placa(1.2, 1.2, .02, .05), 0x0b7a43, 0, 0, .05).usa(METAL);
      for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const k = -.525 + i * .15; p.por(caixa(.075, .24, .05), OURO, k, s * .74, 0).por(caixa(.24, .075, .05), OURO, s * .74, k, 0); if (!leve) p.por(caixa(.03, .16, .012), OURO, k * .84, s * .51, .064).por(caixa(.16, .03, .012), OURO, s * .51, k * .84, .064); }
      p.usa().por(roda(.09, 3), OURO, -.52, -.52, .066, 0, 0, -.52).por(lisa(.88, .88, .12, .05), CLARO, 0, 0, .09); if (leve) return;
      p.por(lisa(.74, .74, .05, .02), 0xf1f5f8, 0, 0, .15); const e = [.1, .024, 8, 22], z = .176; // CPU, em letras gravadas
      p.por(new T.TorusGeometry(e[0], e[1], e[2], e[3], Math.PI * 1.4), PRETO, -.21, .06, z, 0, 0, Math.PI * .3, [1, 1.15, .5]).por(caixa(.045, .24, .024), PRETO, -.05, .06, z).por(new T.TorusGeometry(.058, e[1], e[2], e[3], Math.PI), PRETO, .0, .115, z, 0, 0, -G, [1, 1.3, .5]).por(caixa(.045, .15, .024), PRETO, .155, .1, z).por(caixa(.045, .15, .024), PRETO, .305, .1, z).por(new T.TorusGeometry(.075, e[1], e[2], e[3], Math.PI), PRETO, .23, .03, z, 0, 0, Math.PI, [1, 1.1, .5]);
      p.por(caixa(.5, .025, .012), CINZA, .02, -.16, z).por(caixa(.34, .025, .012), CINZA, -.06, -.23, z); for (const [x, y] of [[.52, .52], [.52, -.52], [-.52, .52]]) p.por(lisa(.13, .075, .06, .015, 1), 0xb98a5a, x, y, .08);
    }}
  };
  const moldes = {}, dados = {};
  for (const id in L) dados[id] = {...L[id], faz(simples) { leve = !!simples; const p = new Pecas(1.1); L[id].faz(p); leve = false; return p.usa(); }};
  return {
    lista: Object.keys(L), dados,
    combina: (a, b) => a !== b && !(L[a].longe || []).includes(b) && !(L[b].longe || []).includes(a),
    peca: id => (moldes[id] ||= dados[id].faz().malha(Mundo.vitrine)).clone()
  };
})();
