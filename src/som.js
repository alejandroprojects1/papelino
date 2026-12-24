// Todo som nasce aqui, no navegador. Nenhum arquivo de áudio.
const Som = (() => {
  let ctx, saida, vento, ligado = true, passo = 0, prox = 0;
  try { ligado = localStorage.getItem('papelino.som') !== 'nao'; } catch {}
  function acorda() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        saida = ctx.createGain(); saida.gain.value = ligado ? 1 : 0;
        saida.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
        const f = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        f.buffer = b; f.loop = true;
        const q = ctx.createBiquadFilter(); q.type = 'bandpass'; q.Q.value = .7; q.frequency.value = 500;
        const g = ctx.createGain(); g.gain.value = 0;
        f.connect(q).connect(g).connect(saida); f.start(); vento = {q, g};
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch { ctx = null; }
  }
  const pronto = () => ctx && ctx.state === 'running';
  function nota(hz, quando = 0, vol = .16, dura = .4, tipo = 'sine') {
    if (!pronto()) return;
    const t = ctx.currentTime + quando;
    for (const [m, v, k] of [[1, 1, 1], [3.93, .22, .3]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = tipo; o.frequency.value = hz * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .005); g.gain.exponentialRampToValueAtTime(1e-4, t + dura * k);
      o.connect(g).connect(saida); o.start(t); o.stop(t + dura * k + .03);
    }
  }
  function chiado(quando, vol, hz, dura) {
    if (!pronto()) return;
    const n = ctx.sampleRate * dura | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; q.type = 'bandpass'; q.frequency.value = hz; g.gain.value = vol;
    s.connect(q).connect(g).connect(saida); s.start(ctx.currentTime + quando);
  }
  const escala = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880];
  const baixo = [130.8, 174.6, 110, 196], melodia = [0, 2, 4, 2, 5, 4, 2, 3, 0, 2, 5, 4, 3, 2, 1, 2];
  return {
    acorda, get ligado() { return ligado; },
    troca() { ligado = !ligado; try { localStorage.setItem('papelino.som', ligado ? 'sim' : 'nao'); } catch {} acorda(); if (!ligado) this.cala(); if (ctx) saida.gain.value = ligado ? 1 : 0; return ligado; },
    arco(serie) { const i = Math.min(serie, 7); nota(escala[i], 0, .2, .5); nota(escala[i + 2], .08, .18, .6); },
    mosca() { nota(1046.5, .17, .14, .6); },
    amassa() { for (let i = 0; i < 7; i++) chiado(i * .035 + Math.random() * .02, .55, 1800 + Math.random() * 3000, .05); nota(196, 0, .14, .25); nota(155.6, .12, .14, .35); },
    // Lê o pedido em voz alta com a voz do próprio aparelho, se houver uma em português.
    fala(t) {
      try {
        speechSynthesis.cancel(); if (!ligado) return;
        const v = speechSynthesis.getVoices().filter(v => v.localService && /^pt/i.test(v.lang)), voz = v.find(v => /br/i.test(v.lang)) || v[0]; if (!voz) return;
        const f = new SpeechSynthesisUtterance(t); f.voice = voz; f.lang = voz.lang; speechSynthesis.speak(f);
      } catch {}
    },
    cala() { try { speechSynthesis.cancel(); } catch {} },
    clique() { nota(523.3, 0, .1, .15); },
    fim(n) { [0, 2, 3, 5].slice(0, n + 1).forEach((k, i) => nota(escala[k] * (i === 3 ? 2 : 1), i * .14, .2, .8)); },
    voo(forca) { if (vento) { vento.g.gain.setTargetAtTime(forca * .16, ctx.currentTime, .12); vento.q.frequency.setTargetAtTime(380 + forca * 700, ctx.currentTime, .12); } },
    musica() {
      if (!pronto()) return;
      if (prox < ctx.currentTime) prox = ctx.currentTime + .05;
      while (prox < ctx.currentTime + .15) {
        const q = prox - ctx.currentTime;
        if (passo % 8 === 0) nota(baixo[(passo >> 3) % 4], q, .07, .9, 'triangle');
        if (passo % 2 === 0 || passo % 7 === 3) nota(escala[melodia[passo % 16]], q, .035, .3);
        passo++; prox += .2;
      }
    }
  };
})();
