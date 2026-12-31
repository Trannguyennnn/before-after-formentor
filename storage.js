(() => {
  'use strict';
  const { url = '', publishableKey = '' } = globalThis.storeConfig || {};
  const shared = Boolean(url && publishableKey);
  if (Boolean(url) !== Boolean(publishableKey)) throw new Error('Incomplete storeConfig');

  function check(key) {
    if (typeof key !== 'string' || !/^[0-9a-f]{32}$/.test(key)) throw new TypeError('Invalid key');
  }

  let dbPromise;
  function open() {
    return dbPromise ??= new Promise((resolve, reject) => {
      const request = indexedDB.open('before-after-formentor', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('docs');
        request.result.createObjectStore('revs');
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    }).catch(error => {
      dbPromise = undefined;
      throw error;
    });
  }

  async function local(key, op, rev, data) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const write = op === 'save';
      const name = op === 'load' ? 'docs' : 'revs';
      const tx = db.transaction(write ? ['docs', 'revs'] : name, write ? 'readwrite' : 'readonly');
      const request = tx.objectStore(name).get(key);
      let result;
      tx.onabort = () => reject(tx.error || new Error('Storage transaction aborted'));
      tx.oncomplete = () => resolve(result);
      request.onsuccess = () => {
        result = request.result ?? (op === 'load' ? null : 0);
        if (!write) return;
        if (result !== rev) {
          result = 0;
          return;
        }
        result = rev + 1;
        tx.objectStore('docs').put({ rev: result, data }, key);
        tx.objectStore('revs').put(result, key);
      };
    });
  }

  async function remote(key, op, rev, data) {
    const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/ba_${op}`, {
      method: 'POST',
      headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_key: key, p_rev: rev, p_data: data }),
    });
    if (!response.ok) throw new Error(`Storage ${op}: HTTP ${response.status}`);
    return response.json();
  }

  const run = shared ? remote : local;
  globalThis.store = {
    shared,
    async load(key) {
      check(key);
      return run(key, 'load');
    },
    async revision(key) {
      check(key);
      return run(key, 'revision');
    },
    async save(key, rev, data) {
      check(key);
      if (!Number.isSafeInteger(rev) || rev < 0 || rev >= Number.MAX_SAFE_INTEGER) {
        throw new TypeError('Invalid revision');
      }
      const next = await run(key, 'save', rev, JSON.parse(JSON.stringify(data)));
      if (!next) throw Object.assign(new Error('Revision conflict'), { code: 'conflict' });
      return next;
    },
  };
})();
