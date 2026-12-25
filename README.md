# Papelino

Um avião de papel voa pela mesa da escola. Cada arco tem um hardware dentro. A tela pede um, e a criança passa no arco dele.

- **Jogar:** abra `index.html` no navegador. É um arquivo só e funciona sem internet.
- **Mudar:** edite os arquivos de `src/` e rode `node montar.mjs`.
- **Tempo da rodada:** `DURA`, no começo de `src/jogo.js` (90 segundos).
- **O que aparece no voo:** `RITMOS`, logo abaixo. Em `plano`, cada letra diz o que vem antes de um par de arcos.
- **Vento:** só ventoinhas no chão, em poucas partes (letra `s` do `plano`), e nunca ao lado de um tubo.
- **Pilhas e turbo:** cinco pilhas ligam o turbo. `ENCHE` e `TURBO`, em `src/jogo.js`.
- **Manche mais forte ou mais calmo:** `forca`, em `RITMOS`.
- **Decolagem e pouso:** `ESPERA`, `CORRIDA`, `DESCE` e `FREIA`, também em `src/jogo.js`, em segundos.
- **Tubos:** o desenho fica em `src/desafios.js` (`RAIO` é a largura); `leva` e `tampas`, em `RITMOS`, mudam a dificuldade. **Distância até o primeiro arco:** `ANTES`, em `src/jogo.js`.
- **Arcos que se mexem:** `balanca`, em `RITMOS`. **Hora do dia:** `HORAS`, em `src/cenario.js`.
- **Aviões:** simples e turbinado, em `src/mundo.js` (`folhas`, `aviaoGeo` e `aviao`). Os dois voam igual.
- **Cenário:** `src/cenario.js`. As listas `CHAO` e `CEU` dizem o que fica onde. `vagas` espalha árvores e flores.
- **Peças de hardware:** `src/hardware.js`.
- **Som:** `src/som.js`. Só efeitos, sem música e sem voz: tudo nasce por código, sem arquivos de áudio.
- **Manche:** `src/manche.js`. Lê eixos, botões ou "hat" e guarda o que foi ensinado no navegador.

Peças de terceiros, em `src/lib/`: three.js (licença MIT) e letra Gabarito (licença OFL).
