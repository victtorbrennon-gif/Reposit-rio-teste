// Ponto de entrada do glass.js: expõe window.LiquidGlass para o app.
// Os arquivos de glass/vendor são da biblioteca Liquid Glass UI, sem nenhuma mudança.
import { getGlassEngine } from './vendor/engine.ts';
import { GlassLayer } from './vendor/glass-layer.tsx';
import { GlassLens } from './vendor/glass-lens.tsx';
import { mount } from './react-shim.js';

window.LiquidGlass = {
  /** true se o aparelho tem WebGL2 (sem ele o app fica com o visual em CSS). */
  supported: () => !!getGlassEngine(),
  /** Vidro que entorta o que está atrás de `host` (props de GlassLayer). */
  layer: (host, props) => mount(GlassLayer, host, props),
  /** Lente que desliza entre as opções de `root` (props de GlassLens: { value }). */
  lens: (root, props) => mount(GlassLens, root, props),
};
