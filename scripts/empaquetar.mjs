// Genera dist/laboratorio-faraday.html: un solo archivo que funciona con doble clic (sin servidor).
// Sin dependencias: resuelve los import/export de js/ y mete también el CSS.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const orden = [];
const visitados = new Set();
const nombres = new Map();

const NO_SOPORTADO = [/^\s*import\s+[\w*]/m, /^\s*export\s+default/m, /^\s*export\s*\{/m, /\bimport\s*\(/, /import\.meta/];

function visitar(ruta) {
  if (visitados.has(ruta)) return;
  visitados.add(ruta);
  const fuente = readFileSync(ruta, 'utf8');
  for (const patron of NO_SOPORTADO) {
    if (patron.test(fuente)) throw new Error(`${ruta}: sintaxis que el empaquetador no soporta (${patron}). Usa solo import { a } from './x.js' y export class/const/function.`);
  }
  for (const [, , destino] of fuente.matchAll(/import\s*\{([^}]*)\}\s*from\s*'([^']+)';/g)) visitar(resolve(dirname(ruta), destino));
  for (const [, nombre] of fuente.matchAll(/^(?:export\s+)?(?:class|const|function)\s+([A-Za-z_$][\w$]*)/gm)) {
    if (nombres.has(nombre)) throw new Error(`Nombre repetido entre módulos: ${nombre} (${nombres.get(nombre)} y ${ruta})`);
    nombres.set(nombre, ruta);
  }
  orden.push(fuente.replace(/import\s*\{[^}]*\}\s*from\s*'[^']+';\s*/g, '').replace(/^export\s+/gm, ''));
}

visitar(join(raiz, 'js/main.js'));
const css = readFileSync(join(raiz, 'css/laboratorio.css'), 'utf8');
const js = `(() => {\n'use strict';\n${orden.join('\n')}\n})();`;
const html = readFileSync(join(raiz, 'index.html'), 'utf8')
  .replace('<link rel="stylesheet" href="css/laboratorio.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="js/main.js"></script>', '')
  .replace('</body>', () => `<script>\n${js}\n</script>\n</body>`);
const destino = join(raiz, 'dist/laboratorio-faraday.html');
if (process.argv.includes('--comprobar')) {
  const actual = existsSync(destino) ? readFileSync(destino, 'utf8') : '';
  if (actual !== html) {
    console.error('dist/laboratorio-faraday.html está desactualizado: ejecuta npm run empaquetar');
    process.exit(1);
  }
  console.log('dist/laboratorio-faraday.html está al día');
} else {
  mkdirSync(join(raiz, 'dist'), { recursive: true });
  writeFileSync(destino, html);
  console.log(`dist/laboratorio-faraday.html generado (${(html.length / 1024).toFixed(0)} KB, ${visitados.size} módulos)`);
}
