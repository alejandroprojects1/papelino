// Os efeitos nascem aqui, no navegador, sem arquivos. A voz é a única gravada (src/voz) e só diz qual hardware pegar.
// Os instrumentos são calculados uma vez e guardados; tocar depois custa quase nada.
const Som = (() => {
  let ctx, saida, efeitos, ar, helice, ligado = true, ultimaVirada = 0;
  const B = {}, cordas = {}, FALAS = /*VOZES*/{}, falas = {}; let vozes, falando, vez = 0;
  try { ligado = localStorage.getItem('papelino.som') !== 'nao'; } catch {}
  const acaso = () => Math.random() * 2 - 1, hz = m => 440 * 2 ** ((m - 69) / 12);

  // ---- instrumentos ----
  function grava(seg, f) { const n = ctx.sampleRate * seg | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); f(d, n, ctx.sampleRate); return b; }
  // Corda dedilhada (Karplus-Strong): um sopro de ruído que dá voltas e vai ficando macio.
  const corda = m => cordas[m] ||= grava(1.1, (d, n, sr) => {
    const p = Math.round(sr / hz(m)), v = new Float32Array(p); let a = 0;
    for (let i = 0; i < p; i++) v[i] = a = a * .45 + acaso() * .55;
    for (let i = 0; i < n; i++) { const k = i % p, x = v[k]; d[i] = x * Math.min(1, (n - i) / (sr * .15)); v[k] = (x + v[(k + 1) % p]) * .4975; }
  });
  function instrumentos() {
    B.bumbo = grava(.28, (d, n, sr) => { let f = 0; for (let i = 0; i < n; i++) { const t = i / sr; f += (48 + 90 * Math.exp(-t * 32)) / sr; d[i] = Math.sin(f * Math.PI * 2) * Math.exp(-t * 14); } });
    B.estalo = grava(.12, (d, n, sr) => { let a = 0; for (let i = 0; i < n; i++) { const t = i / sr, r = acaso(); a += (r - a) * .55; d[i] = (r - a) * Math.exp(-t * 55) + a * .7 * Math.exp(-t * 90); } });
    B.chocalho = grava(.07, (d, n, sr) => { let a = 0; for (let i = 0; i < n; i++) { const r = acaso(), t = i / sr; a += (r - a) * .7; d[i] = (r - a) * Math.min(1, t * 120) * Math.exp(-t * 60); } });
    // Papel amassando: muitos estalinhos, mais juntos no começo.
    B.papel = [0, 1, 2].map(() => grava(.75, (d, n, sr) => { for (let k = 0; k < 75; k++) { const i0 = Math.random() ** 1.8 * n * .85 | 0, l = sr * (.002 + Math.random() * .012) | 0, g = (.25 + Math.random() * .75) * (1 - i0 / n), mac = .25 + Math.random() * .7; let a = 0; for (let i = 0; i < l && i0 + i < n; i++) { a += (acaso() - a) * mac; d[i0 + i] += a * g * (1 - i / l) ** 2; } } }));
    B.sopro = grava(.6, (d, n) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / n, e = Math.sin(Math.PI * t ** .6), c = .04 + .22 * e; a += (acaso() - a) * c; b += (a - b) * c; d[i] = b * e * 2.6; } });
    B.dobra = grava(.2, (d, n) => { let a = 0; for (let i = 0; i < n; i++) { const t = i / n; a += (acaso() - a) * .3; d[i] = a * (Math.exp(-t * 26) + .55 * Math.exp(-(((t - .3) * 14) ** 2))) * 1.2; } }); // a folha batendo
    B.tecla = grava(.045, (d, n, sr) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = acaso() * Math.exp(-t * 260) * .8 + Math.sin(t * 9000) * Math.exp(-t * 170) * .35; } });
  }
  function acorda() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
        saida = G(ligado ? 1 : 0); efeitos = G(.9);
        const teto = ctx.createDynamicsCompressor(); teto.threshold.value = -12; teto.ratio.value = 8;
        // Eco curto, como em uma sala.
        const eco = ctx.createDelay(.5), volta = G(.26), claro = ctx.createBiquadFilter(), quanto = G(.2); eco.delayTime.value = .19; claro.type = 'lowpass'; claro.frequency.value = 2400;
        efeitos.connect(saida); efeitos.connect(eco); eco.connect(claro).connect(volta).connect(eco); claro.connect(quanto).connect(saida);
        saida.connect(teto).connect(ctx.destination);
        instrumentos();
        vozes = G(1); vozes.connect(saida);
        for (const k in FALAS) falas[k] = new Promise(ok => ctx.decodeAudioData(Uint8Array.from(atob(FALAS[k]), c => c.charCodeAt(0)).buffer, ok, () => ok(null)));
        const chiado = grava(2.5, (d, n) => { for (let i = 0; i < n; i++) d[i] = acaso(); });
        const vento = (tipo, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = G(0); s.buffer = chiado; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(g).connect(saida); s.start(); return {f: b, g}; };
        ar = vento('bandpass', 500, .7); helice = vento('lowpass', 260, 3);
        const bate = ctx.createOscillator(), fundo = G(0); bate.frequency.value = 21; bate.connect(fundo).connect(helice.g.gain); bate.start(); helice.fundo = fundo; // as pás cortando o ar
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch { ctx = null; }
  }
  const pronto = () => ctx && ctx.state === 'running';
  function toca(b, quando = 0, vol = .5, {vel = 1, lado = 0, bus = efeitos} = {}) {
    if (!pronto()) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = vel; g.gain.value = vol; s.connect(g);
    if (lado && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, lado)); g.connect(p).connect(bus); } else g.connect(bus);
    s.start(ctx.currentTime + Math.max(0, quando));
  }
  function bip(f, quando, dura, vol = .12, tipo = 'sine', ate = f) {
    if (!pronto()) return; vol *= 2.6;
    const t = ctx.currentTime + quando, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate !== f) o.frequency.exponentialRampToValueAtTime(ate, t + dura);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.setValueAtTime(vol, t + dura * .5); g.gain.exponentialRampToValueAtTime(1e-4, t + dura);
    o.connect(g).connect(efeitos); o.start(t); o.stop(t + dura + .02);
  }
  const nota = (m, quando, vol) => pronto() && toca(corda(m), quando, vol);

  // ---- cada hardware tem o seu som ----
  const VOZ = {
    mouse() { for (const t of [0, .07, .2, .27]) toca(B.tecla, t, .7, {vel: t % .2 < .05 ? 1.5 : 1.9}); },
    teclado() { [0, .07, .13, .22, .28, .36].forEach((t, i) => toca(B.tecla, t, .65, {vel: .8 + i * 5 % 4 * .1})); },
    monitor() { bip(500, 0, .16, .1, 'sine', 1400); bip(1400, .15, .3, .08); },
    gabinete() { bip(880, 0, .1, .07, 'square'); toca(B.sopro, .08, .35, {vel: .6}); },
    impressora() { for (let i = 0; i < 4; i++) { bip(i % 2 ? 190 : 240, i * .11, .1, .06, 'sawtooth', i % 2 ? 260 : 170); toca(B.chocalho, i * .11, .4, {vel: .6}); } },
    som() { toca(B.bumbo, 0, .9); toca(B.estalo, .15, .5); toca(B.bumbo, .3, .9); toca(B.bumbo, .4, .7); },
    fone() { [76, 79, 84].forEach((m, i) => nota(m, i * .09, .3)); },
    microfone() { toca(B.bumbo, 0, .5, {vel: 2.4}); toca(B.bumbo, .13, .5, {vel: 2.4}); bip(1900, .28, .22, .035); },
    webcam() { toca(B.tecla, 0, .9, {vel: .7}); toca(B.chocalho, .05, .8, {vel: .7}); toca(B.tecla, .12, .8, {vel: 1.1}); },
    pendrive() { bip(523, 0, .11, .11, 'triangle'); bip(784, .11, .24, .11, 'triangle'); },
    notebook() { [60, 67, 72, 76].forEach((m, i) => bip(hz(m), i * .05, .7 - i * .05, .05, 'triangle')); },
    processador() { for (let i = 0; i < 6; i++) bip([1047, 1319, 1568, 2093, 1568, 2637][i], i * .05, .05, .05, 'square'); }
  };

  // ---- voz ----
  function cala() { vez++; if (!falando) return; try { falando.stop(); } catch {} falando = null; efeitos.gain.cancelScheduledValues(0); efeitos.gain.setTargetAtTime(.9, ctx.currentTime, .08); }
  // Diz "Passe no mouse". Um pedido novo cala o anterior, e os efeitos baixam enquanto a voz fala.
  function diz(hw, espera = 0) {
    cala(); const n = vez;
    setTimeout(() => falas[hw]?.then(b => {
      if (n !== vez || !b || !ligado) return;
      const s = falando = ctx.createBufferSource(), t = ctx.currentTime; s.buffer = b; s.connect(vozes); s.start(); s.onended = () => { if (falando === s) falando = null; };
      efeitos.gain.setTargetAtTime(.4, t, .04); efeitos.gain.setTargetAtTime(.9, t + b.duration, .15);
    }), espera * 1000);
  }
  return {
    acorda, diz, cala, get ligado() { return ligado; }, get contexto() { return ctx; }, get saida() { return saida; }, VOZ,
    troca() { ligado = !ligado; try { localStorage.setItem('papelino.som', ligado ? 'sim' : 'nao'); } catch {} acorda(); if (ctx) saida.gain.setTargetAtTime(ligado ? 1 : 0, ctx.currentTime, .02); return ligado; },
    arco(serie, hw, lado = 0) { toca(B.sopro, 0, .15, {lado, vel: 1.2}); const i = Math.min(serie, 6), e = [72, 74, 76, 79, 81, 84, 86, 88]; nota(e[i], 0, .6); nota(e[i + 1], .08, .6); if (VOZ[hw]) setTimeout(VOZ[hw], 200); },
    mosca() { nota(91, .17, .4); },
    amassa(forca = 1, lado = 0) { if (!pronto()) return; toca(B.papel[Math.random() * 3 | 0], 0, .7 * forca, {lado, vel: .9 + Math.random() * .25}); toca(B.bumbo, 0, .6 * forca, {vel: 1.3}); nota(55, .1, .4); nota(51, .22, .4); },
    vira(lado) { if (!pronto() || ctx.currentTime - ultimaVirada < .32) return; ultimaVirada = ctx.currentTime; toca(B.dobra, 0, .7, {lado: lado * .5, vel: .9 + Math.random() * .3}); },
    decola() { if (pronto()) { toca(B.sopro, 0, .55, {vel: .55}); toca(B.dobra, .05, .6); } },
    pousa() { toca(B.bumbo, 0, .6, {vel: 1.5}); toca(B.dobra, .02, .8, {vel: .7}); toca(B.sopro, .05, .4, {vel: .7}); },
    // Aba escondida: o vento e o eco também param.
    dorme() { if (ctx) ctx.suspend().catch(() => {}); }, volta() { if (ctx) acorda(); },
    clique() { if (pronto()) toca(B.tecla, 0, .7); },
    fim(n) { if (!pronto()) return; [60, 64, 67, 72].slice(0, n + 1).forEach((m, i) => { nota(m, i * .15, .6); nota(m + 12, i * .15 + .02, .35); }); [60, 64, 67, 72, 76].forEach((m, i) => nota(m, .15 * (n + 1) + .1 + i * .02, .4)); toca(B.bumbo, .15 * (n + 1) + .1, .7); },
    raspa(lado) { toca(B.dobra, 0, .9, {lado, vel: .7}); toca(B.papel[1], 0, .25, {lado, vel: 1.3}); },
    voo(forca, ventilador = 0) {
      if (!ar) return; const t = ctx.currentTime;
      ar.g.gain.setTargetAtTime(forca * .13, t, .12); ar.f.frequency.setTargetAtTime(340 + forca * 800, t, .12);
      helice.g.gain.setTargetAtTime(ventilador * .3, t, .15); helice.fundo.gain.setTargetAtTime(ventilador * .16, t, .15);
    }
  };
})();
