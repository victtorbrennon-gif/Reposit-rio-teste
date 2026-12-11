// Um "React" mínimo, só o que os arquivos de glass/vendor usam, para rodar o vidro
// no app (que é JS puro) sem mudar uma linha da biblioteca.
//
// Como funciona: o componente (GlassLayer, GlassLens) é chamado como função. Os hooks
// guardam o estado numa lista, na ordem em que são chamados, igual ao React. Na primeira
// vez, o que ele devolve (o <canvas> e o <style>) vira DOM de verdade e entra como
// primeiro filho do elemento. Depois, update(props) chama a função de novo, sem recriar
// o DOM, e roda só os efeitos cujas dependências mudaram.

const ELEMENT = Symbol.for('glass-shim.element');
export const Fragment = Symbol.for('glass-shim.fragment');

let current = null; // instância sendo desenhada agora

function slot(make) {
  if (!current) throw new Error('hook fora de um componente');
  const inst = current;
  const i = inst.i++;
  if (!(i in inst.hooks)) inst.hooks[i] = make(inst);
  return inst.hooks[i];
}
const sameDeps = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

export function useRef(initial) {
  return slot(() => ({ current: initial }));
}
function effectHook(queue) {
  return (fn, deps) => {
    const inst = current;
    const h = slot(() => ({ deps: undefined, cleanup: undefined, first: true }));
    if (h.first || !deps || !sameDeps(h.deps, deps)) inst[queue].push({ h, fn, deps });
    h.first = false;
  };
}
export const useEffect = effectHook('effects');
export const useLayoutEffect = effectHook('layoutEffects');
export function useState(initial) {
  const inst = current;
  const h = slot(() => ({ v: typeof initial === 'function' ? initial() : initial }));
  const set = (next) => {
    const v = typeof next === 'function' ? next(h.v) : next;
    if (Object.is(v, h.v)) return;
    h.v = v;
    inst.schedule();
  };
  return [h.v, set];
}
export function useMemo(fn, deps) {
  const h = slot(() => ({ deps: undefined, v: undefined, first: true }));
  if (h.first || !sameDeps(h.deps, deps)) { h.v = fn(); h.deps = deps; h.first = false; }
  return h.v;
}
export const useCallback = (fn, deps) => useMemo(() => fn, deps);
export function useSyncExternalStore(subscribe, getSnapshot) {
  const inst = current;
  const h = slot(() => ({ unsubscribe: null }));
  if (!h.unsubscribe) {
    h.unsubscribe = subscribe(() => inst.schedule());
    inst.cleanups.push(() => h.unsubscribe());
  }
  return getSnapshot();
}

export function createElement(type, props, ...children) {
  const p = { ...(props || {}) };
  if (children.length) p.children = children.length === 1 ? children[0] : children;
  return { $$typeof: ELEMENT, type, props: p };
}
export const jsx = (type, props) => ({ $$typeof: ELEMENT, type, props: props || {} });
export const jsxs = jsx;
export const jsxDEV = jsx;
export const isValidElement = (x) => !!x && x.$$typeof === ELEMENT;

// <style href precedence> do React 19 vai para o <head>, uma vez só por href.
function hoistStyle(props) {
  const id = props.href || 'glass-style';
  if (document.head.querySelector(`style[data-glass-style="${id}"]`)) return;
  const st = document.createElement('style');
  st.dataset.glassStyle = id;
  st.textContent = [].concat(props.children ?? []).join('');
  document.head.append(st);
}

function toDom(node) {
  if (node == null || node === false || node === true) return [];
  if (Array.isArray(node)) return node.flatMap(toDom);
  if (typeof node === 'string' || typeof node === 'number') return [document.createTextNode(String(node))];
  if (!isValidElement(node)) return [];
  const { type, props } = node;
  if (type === Fragment) return toDom(props.children);
  if (typeof type === 'function') {
    // Só componentes sem hooks chegam aqui (GlassStyles).
    const saved = current; current = null;
    try { return toDom(type(props)); } finally { current = saved; }
  }
  if (type === 'style' && props.precedence) { hoistStyle(props); return []; }
  const el = document.createElement(type);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'children' || k === 'key' || v == null || v === false) continue;
    if (k === 'ref') { if (typeof v === 'function') v(el); else v.current = el; continue; }
    if (k === 'style') { for (const [sk, sv] of Object.entries(v)) el.style[sk] = typeof sv === 'number' && sv !== 0 && sk !== 'zIndex' && sk !== 'opacity' ? `${sv}px` : String(sv); continue; }
    if (k === 'className') { el.className = v; continue; }
    el.setAttribute(k, v === true ? 'true' : String(v));
  }
  el.append(...toDom(props.children));
  return [el];
}

/**
 * Monta um componente da biblioteca dentro de `host` (o canvas entra como primeiro filho).
 * Devolve { update(props), destroy() }.
 */
export function mount(Component, host, props = {}) {
  const inst = {
    hooks: [], i: 0, effects: [], layoutEffects: [], cleanups: [], nodes: [], props, dead: false, queued: false,
    schedule() {
      if (inst.queued || inst.dead) return;
      inst.queued = true;
      queueMicrotask(() => { inst.queued = false; render(); });
    },
  };
  const run = (list) => {
    for (const { h, fn, deps } of list) {
      if (typeof h.cleanup === 'function') h.cleanup();
      h.cleanup = fn();
      h.deps = deps;
    }
  };
  function render() {
    if (inst.dead) return;
    inst.i = 0; inst.effects = []; inst.layoutEffects = [];
    current = inst;
    let tree;
    try { tree = Component(inst.props); } finally { current = null; }
    if (!inst.nodes.length) {
      inst.nodes = toDom(tree);
      host.prepend(...inst.nodes);
    }
    run(inst.layoutEffects);
    run(inst.effects);
  }
  render();
  return {
    /** O <canvas> do vidro; se sumir de dentro do host (a lista foi redesenhada), monte de novo. */
    get canvas() { return inst.nodes.find((n) => n.nodeName === 'CANVAS') || null; },
    update(next) { inst.props = { ...inst.props, ...next }; render(); },
    destroy() {
      if (inst.dead) return;
      inst.dead = true;
      for (const h of inst.hooks) if (h && typeof h.cleanup === 'function') h.cleanup();
      for (const c of inst.cleanups) c();
      for (const n of inst.nodes) n.remove();
    },
  };
}

export default { createElement, Fragment, isValidElement, useRef, useEffect, useLayoutEffect, useState, useMemo, useCallback, useSyncExternalStore };
