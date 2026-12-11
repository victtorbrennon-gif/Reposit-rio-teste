# Vidro de verdade (glass.js)

Os arquivos de `glass/vendor/` são da **Liquid Glass UI** (v3.2), de bilalgursen, copiados sem nenhuma mudança:
https://liquidglass.onemorethink.dev · https://github.com/bilalgursen/liquid-glass · licença MIT.

- `engine.ts`: o motor WebGL2 (um contexto para todo o vidro da página).
- `dom-snapshot.ts`: desenha a página num canvas para o vidro entortar.
- `glass-layer.tsx` (GlassLayer): vidro claro que entorta o que está atrás.
- `glass-lens.tsx` (GlassLens): a lente que desliza entre as abas.

A biblioteca é feita para React 19. Como o app é JS puro, `glass/react-shim.js` faz o papel do React (só os hooks que esses arquivos usam), e `glass/entry.js` expõe `window.LiquidGlass` para o `app.js`. Não edite os arquivos de `vendor/`: a aparência depende dos valores exatos deles. Para atualizar, copie de novo da biblioteca.

Gerar o `glass.js`: `npm install` e depois `npm run build:glass` (ou `npm run build`, que também gera o artifact).

## Licença MIT (Liquid Glass UI)

Copyright (c) bilalgursen

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
