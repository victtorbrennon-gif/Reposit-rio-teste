// db falso para os testes: mesma forma do db dos artifacts (doc/collection, snapshots com exists, data() e metadata.fromCache).
// Funciona no Node (require) e no navegador (window.criarDbFalso). Com `guardar`, persiste num objeto de armazenamento (sessionStorage no e2e).
(function () {
  function criarDbFalso({ atrasoMs = 0, atrasoEscrita = null, vazioDoCache = false, guardar = null } = {}) {
    let dados = {};
    if (guardar) { try { dados = JSON.parse(guardar.getItem('db-falso') || '{}'); } catch (e) { dados = {}; } }
    const persistir = () => { if (guardar) guardar.setItem('db-falso', JSON.stringify(dados)); };
    let escritas = 0;
    const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
    const copia = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
    const congelar = (v) => { if (v && typeof v === 'object') { Object.values(v).forEach(congelar); Object.freeze(v); } return v; };
    const snap = (path) => {
      const existe = Object.prototype.hasOwnProperty.call(dados, path);
      const val = copia(dados[path]);
      return { id: path.split('/').pop(), exists: existe, data: () => (existe ? congelar(copia(val)) : undefined), metadata: { fromCache: !existe && vazioDoCache } };
    };
    const escrever = async (fn) => { escritas += 1; const n = escritas; await esperar(atrasoEscrita ? atrasoEscrita(n) : atrasoMs); fn(); persistir(); };
    const doc = (path) => ({
      path,
      get: async () => { await esperar(atrasoMs); return snap(path); },
      set: (v) => escrever(() => { dados[path] = copia(v); }),
      update: (v) => escrever(() => { dados[path] = { ...(dados[path] || {}), ...copia(v) }; }),
      delete: () => escrever(() => { delete dados[path]; })
    });
    function consulta(path, filtros = [], ordem = null, limite = null) {
      return {
        doc: (id) => doc(`${path}/${id}`),
        where: (campo, op, v) => consulta(path, [...filtros, [campo, v]], ordem, limite),
        orderBy: (campo, dir = 'asc') => consulta(path, filtros, [campo, dir], limite),
        limit: (n) => consulta(path, filtros, ordem, n),
        get: async () => {
          await esperar(atrasoMs);
          const prof = path.split('/').length + 1;
          let paths = Object.keys(dados).filter((p) => p.startsWith(path + '/') && p.split('/').length === prof);
          paths = paths.filter((p) => filtros.every(([c, v]) => dados[p][c] === v));
          if (ordem) {
            const [c, dir] = ordem;
            paths.sort((a, b) => { const x = dados[a][c]; const y = dados[b][c]; const r = x < y ? -1 : x > y ? 1 : 0; return dir === 'desc' ? -r : r; });
          }
          if (limite != null) paths = paths.slice(0, limite);
          return { docs: paths.map(snap), metadata: { fromCache: false } };
        }
      };
    }
    return { doc, collection: (path) => consulta(path), dump: () => copia(dados) };
  }
  if (typeof module === 'object' && module.exports) module.exports = { criarDbFalso }; else window.criarDbFalso = criarDbFalso;
})();
