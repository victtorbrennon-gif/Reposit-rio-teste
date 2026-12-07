'use strict';
// Roda plan.js num contexto isolado (sem navegador) e devolve as constantes e funções pedidas.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'plan.js'), 'utf8');

function loadPlan(names) {
  let n = 0;
  const ctx = { uid: () => 'id' + (n++) };
  vm.createContext(ctx);
  vm.runInContext(`${SRC};this.__out={${names.join(',')}};`, ctx);
  return ctx.__out;
}

module.exports = { loadPlan };
