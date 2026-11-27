const DB = (() => {
  let db = null;

  const abrir = () => new Promise((res, rej) => {
    if (db) return res(db);
    const r = indexedDB.open('diario-estudos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('dias', { keyPath: 'date' });
    r.onsuccess = () => { db = r.result; res(db); };
    r.onerror = () => rej(r.error);
  });

  const tx = (modo, fn) => abrir().then((d) => new Promise((res, rej) => {
    const t = d.transaction('dias', modo);
    const req = fn(t.objectStore('dias'));
    t.oncomplete = () => res(req && req.result);
    t.onerror = () => rej(t.error);
  }));

  return {
    todos: () => tx('readonly', (s) => s.getAll()),
    salvar: (e) => tx('readwrite', (s) => s.put(e)),
    limpar: () => tx('readwrite', (s) => s.clear())
  };
})();
