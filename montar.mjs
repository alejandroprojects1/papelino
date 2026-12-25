// Junta tudo em um arquivo só: node montar.mjs  ->  index.html
import {readFileSync as le, writeFileSync as grava, readdirSync as lista} from 'node:fs';
const aqui = new URL('.', import.meta.url), src = n => new URL('src/' + n, aqui);
let h = le(src('index.html'), 'utf8');
h = h.replace('/*FONTE*/', () => le(src('lib/gabarito.woff2')).toString('base64'))
  .replace('/*ESTILO*/', () => le(src('estilo.css'), 'utf8'))
  .replace(/<script src="(.+?)"><\/script>/g, (_, n) => '<script>\n' + le(src(n), 'utf8').replace(/<\/script/g, '<\\/script') + '\n</script>');
h = h.replace('/*VOZES*/{}', () => JSON.stringify(Object.fromEntries(lista(src('voz')).filter(n => n.endsWith('.mp3')).map(n => [n.slice(0, -4), le(src('voz/' + n)).toString('base64')]))));
grava(new URL('index.html', aqui), h);
console.log('index.html', Math.round(h.length / 1024) + ' KB');
