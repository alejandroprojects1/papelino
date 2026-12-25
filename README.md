# Papelino

Um avião de papel voa pela mesa da escola. Cada arco tem um hardware dentro. A tela pede um, e a criança passa no arco dele.

- **Jogar:** abra `index.html` no navegador. É um arquivo só e funciona sem internet.
- **Mudar:** edite os arquivos de `src/` e rode `node montar.mjs`.
- **Tempo da rodada:** `DURA`, no começo de `src/jogo.js` (90 segundos).
- **O que aparece no voo:** `RITMOS`, logo abaixo. Em `plano`, cada letra diz o que vem antes de um par de arcos.
- **Vento:** só ventoinhas no chão, em poucas partes (letra `s` do `plano`), e nunca ao lado de um tubo.
- **Manche mais forte ou mais calmo:** `forca`, em `RITMOS`.
- **Decolagem e pouso:** `ESPERA`, `CORRIDA`, `DESCE` e `FREIA`, também em `src/jogo.js`, em segundos.
- **Tubos:** o desenho fica em `src/desafios.js` (`RAIO` é a largura); `leva` e `tampas`, em `RITMOS`, mudam a dificuldade. **Distância até o primeiro arco:** `ANTES`, em `src/jogo.js`.
- **Arcos espalhados:** `JEITOS`, em `src/jogo.js`, diz a distância entre os dois arcos de cada par (para os lados, na altura e um na frente do outro). `fila`, em `RITMOS`, estica ou encurta esta última.
- **Telas:** a inicial tem só o Jogar e a engrenagem. Avião, velocidade, som, tela cheia e manche ficam em Configurações.
- **Arcos que se mexem:** `balanca`, em `RITMOS`. **Hora do dia:** `HORAS`, em `src/cenario.js`.
- **Aviões:** simples, turbinado e borboleta, em `src/mundo.js` (`folhas`, `aviaoGeo` e `aviao`). Todos voam igual.
- **Cenário:** `src/cenario.js`. As listas `CHAO` e `CEU` dizem o que fica onde. O céu tem só nuvens, para o jogo aparecer bem. `vagas` espalha árvores e flores.
- **Peças de hardware:** `src/hardware.js`. Cada uma tem duas versões: a completa, nos arcos, e a leve, no cenário (`leve`). O tamanho dentro do arco é `PECA`, em `src/mundo.js`.
- **Som:** `src/som.js`. Só efeitos, sem música, e nascem por código, sem arquivos de áudio.
- **Voz:** só diz qual hardware pegar ("Passe no mouse"). São frases curtas em `src/voz/`, uma por peça, com o mesmo nome usado em `src/hardware.js`. Peça sem arquivo fica sem voz. Foram geradas com o modelo livre Kokoro-82M (voz `pf_dora`, velocidade 0,92).
- **Manche:** `src/manche.js`. Lê eixos, botões ou "hat" e guarda o que foi ensinado no navegador.

Peças de terceiros, em `src/lib/`: three.js (licença MIT) e letra Gabarito (licença OFL). A voz foi gerada com o Kokoro-82M (licença Apache 2.0).
