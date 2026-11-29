/* MBM Reading Intelligence — data layer.
 *
 * Content (collections, library, media, optional newsletters) is read from docs/data/*.json,
 * or from window.MBM_EMBEDDED_DATA when the single-file build inlines it.
 * Personal progress (status, favorite, rating, notes, updated) is saved in this browser's
 * localStorage under KEY and never leaves the device unless the user downloads a backup.
 *
 * app.js talks to a small document-store interface (kept from the earlier Claude-hosted
 * version so the UI code did not have to change):
 *   db.collection(name).onSnapshot(next, error)   -> next({docs:[{id, data()}], metadata})
 *   db.doc('library/<id>').update(fields)          -> saves progress fields only
 */
(function () {
  'use strict';
  const KEY = 'mbm.reading.progress.v1';
  const FIELDS = ['status', 'favorite', 'rating', 'notes', 'updated'];
  const FILES = ['collections', 'library', 'media', 'newsletters'];

  let DATA = null;
  let progress = {};
  let storageOk = true;
  const subs = {};

  try { progress = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { storageOk = false; progress = {}; }

  async function loadData() {
    if (window.MBM_EMBEDDED_DATA) return window.MBM_EMBEDDED_DATA;
    const out = {};
    await Promise.all(FILES.map(async (name) => {
      try {
        const res = await fetch('data/' + name + '.json', { cache: 'no-cache' });
        out[name] = res.ok ? await res.json() : {};
      } catch { out[name] = {}; }
    }));
    if (!Object.keys(out.library || {}).length) throw new Error('Library data could not be loaded.');
    return out;
  }

  function docsOf(c) {
    const src = (DATA && DATA[c]) || {};
    return Object.keys(src).sort().map((id) => {
      const d = Object.assign({}, src[id], c === 'library' ? (progress[id] || {}) : {});
      return { id, exists: true, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } };
    });
  }
  function snap(c) {
    const docs = docsOf(c);
    return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => [] };
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(progress)); storageOk = true; } catch { storageOk = false; } }
  function notify(c) { (subs[c] || []).forEach((n) => n(snap(c))); }

  const db = {
    collection: (c) => ({
      onSnapshot: (next) => { (subs[c] = subs[c] || []).push(next); setTimeout(() => next(snap(c)), 0); return () => {}; },
    }),
    doc: (path) => {
      const [c, id] = path.split('/');
      return {
        update: async (data) => {
          if (c !== 'library' || !(DATA.library || {})[id]) throw { code: 'invalid_argument', message: 'Unknown article.' };
          const cur = progress[id] || {};
          FIELDS.forEach((f) => { if (f in data) cur[f] = data[f]; });
          progress[id] = cur;
          persist();
          if (!storageOk) throw { code: 'unavailable_storage', message: 'this browser is not allowing local storage.' };
          notify('library');
        },
      };
    },
  };

  let readyPromise = null;
  window.mbmStore = {
    ready() {
      if (!readyPromise) readyPromise = loadData().then((d) => { DATA = d; return db; });
      return readyPromise;
    },
  };

  window.mbmBackup = {
    export() {
      return JSON.stringify({ app: 'MBM Reading Intelligence', version: 1, exported: new Date().toISOString(), progress }, null, 1);
    },
    import(text) {
      const o = JSON.parse(text);
      if (!o || typeof o.progress !== 'object') throw new Error('Not an MBM backup file.');
      const lib = (DATA && DATA.library) || {};
      const clean = {};
      Object.entries(o.progress).forEach(([id, v]) => {
        if (!lib[id] || !v || typeof v !== 'object') return;
        const c = {};
        if (['To Read', 'Reading', 'Finished'].includes(v.status)) c.status = v.status;
        if (typeof v.favorite === 'boolean') c.favorite = v.favorite;
        if (Number.isInteger(v.rating) && v.rating >= 0 && v.rating <= 5) c.rating = v.rating;
        if (typeof v.notes === 'string') c.notes = v.notes.slice(0, 10000);
        if (typeof v.updated === 'string') c.updated = v.updated;
        clean[id] = c;
      });
      progress = clean;
      persist();
      notify('library');
      return Object.keys(clean).length;
    },
    storageOk: () => storageOk,
  };
})();
