// Gera glass.js (o vidro de verdade, em WebGL2) a partir de glass/.
// Uso: npm install && npm run build:glass
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const shim = path.join(root, 'glass', 'react-shim.js');
const out = path.join(root, 'glass.js');
await build({
  entryPoints: [path.join(root, 'glass', 'entry.js')],
  outfile: out,
  bundle: true,
  format: 'iife',
  target: ['es2020', 'safari16'],
  minify: true,
  legalComments: 'inline',
  jsx: 'automatic',
  alias: { react: shim, 'react/jsx-runtime': shim, 'react/jsx-dev-runtime': shim },
  banner: { js: '/* glass.js: Liquid Glass UI (MIT, github.com/bilalgursen/liquid-glass), arquivos em glass/vendor. Gerado por tools/build-glass.mjs: não edite à mão. */' },
});
const code = fs.readFileSync(out, 'utf8');
if (/<\/script/i.test(code)) throw new Error('glass.js contém </script>');
console.log(`glass.js: ${(code.length / 1024).toFixed(0)} KB`);
