// Ponto de entrada do glass.js: expõe window.LiquidGlass para o app.
// Os arquivos de glass/vendor são da biblioteca Liquid Glass UI, sem nenhuma mudança.
import { getGlassEngine } from './vendor/engine.ts';
import { GlassLayer } from './vendor/glass-layer.tsx';
import { GlassLens } from './vendor/glass-lens.tsx';
import { mount } from './react-shim.js';

// Os valores do GlassCard da biblioteca (glass-card.tsx, CARD_OPTICS, TINT, DARK e BLUR),
// passados como props ao GlassLayer: a borda puxa o fundo para o centro, o rosto fica fosco.
const CARD_OPTICS = {
  bendMode: 'radial', borderColor: '#000000', borderAlpha: 0, borderWidth: 0.95,
  outlineColor: '#000000', outlineAlpha: 0, outlineWidth: 0.1, frostMix: 1, frostEdge: 1,
  saturation: 1.5, refraction: 1, bendDepth: 0.7, bendCurve: 12, dispersion: 0, magnify: 0,
  light: 0, cursorLight: false, shadow: 0,
};
const CARD = { tint: 0.85, blur: 3, dark: { tintColor: '#282828', tint: 0.62, borderColor: '#ffffff', borderAlpha: 0.45, outlineColor: '#000000', outlineAlpha: 0.17 } };

window.LiquidGlass = {
  /** Cartão de vidro (o GlassCard da biblioteca) em `host`. `tintColor` pinta o vidro na cor do tema. */
  card: (host, { tintColor, tint, darkTint } = {}) => mount(GlassLayer, host, {
    material: 'clear', tint: tint ?? CARD.tint, blur: CARD.blur, swell: false, except: '[data-glass-host] > canvas',
    optics: { ...CARD_OPTICS, ...(tintColor ? { tintColor } : {}), dark: { ...CARD.dark, ...(tintColor ? { tintColor } : {}), ...(darkTint != null ? { tint: darkTint } : {}) } },
  }),
  /** true se o aparelho tem WebGL2 (sem ele o app fica com o visual em CSS). */
  supported: () => !!getGlassEngine(),
  /** Vidro que entorta o que está atrás de `host` (props de GlassLayer). */
  layer: (host, props) => mount(GlassLayer, host, props),
  /** Lente que desliza entre as opções de `root` (props de GlassLens: { value }). */
  lens: (root, props) => mount(GlassLens, root, props),
};
