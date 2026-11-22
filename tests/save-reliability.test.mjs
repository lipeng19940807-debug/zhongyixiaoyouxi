import test from 'node:test';
import assert from 'node:assert/strict';
import {
 BACKUP_KEY,
 SAVE_KEY,
 archiveLocalSave,
 createGame,
 formatSaveError,
 isStorageBackendError,
 isStorageQuotaError,
 restoreSave,
 saveGame,
} from '../qa/test-build/model.js';
import {
 archiveSaveInDatabase,
 pickPreferredSave,
 readSaveFromDatabase,
 writeSaveToDatabase,
} from '../qa/test-build/save-storage.js';

function createMemoryStorage(maxBytes = Infinity) {
 const map = new Map();
 const totalBytes = () => {
  let n = 0;
  for (const [k, v] of map.entries()) n += k.length + v.length;
  return n;
 };
 return {
  get length() { return map.size; },
  key(i) { return Array.from(map.keys())[i] ?? null; },
  getItem(k) { return map.has(k) ? map.get(k) : null; },
  removeItem(k) { map.delete(k); },
  setItem(k, v) {
   const prev = map.get(k);
   const nextTotal = totalBytes() - (prev ? k.length + prev.length : 0) + k.length + v.length;
   if (nextTotal > maxBytes) {
    const err = new Error('The quota has been exceeded.');
    err.name = 'QuotaExceededError';
    throw err;
   }
   map.set(k, String(v));
  },
  _map: map,
 };
}

function createMemoryDbAdapter({ failWrite = false, silentDrop = false } = {}) {
 const store = new Map();
 return {
  async get(key) {
   return store.has(key) ? store.get(key) : null;
  },
  async readMany(keys) {
   const out = {};
   for (const k of keys) out[k] = store.has(k) ? store.get(k) : null;
   return out;
  },
  async writeTransaction({ puts, pruneArchivePrefix, keepArchives }) {
   if (failWrite) throw new Error('IndexedDB transaction aborted');
   if (!silentDrop) {
    for (const [k, v] of Object.entries(puts)) store.set(k, v);
    if (pruneArchivePrefix && typeof keepArchives === 'number') {
     const keys = Array.from(store.keys()).filter(k => k.startsWith(pruneArchivePrefix)).sort();
     while (keys.length > keepArchives) store.delete(keys.shift());
    }
   }
  },
  _store: store,
 };
}

test('identifies Safari/WebView quota & access errors and formats readable Chinese guidance', () => {
 const safariQuota = new Error('The quota has been exceeded.');
 assert.equal(isStorageQuotaError(safariQuota), true);
 assert.equal(isStorageBackendError(safariQuota), true);
 assert.match(formatSaveError(safariQuota), /网页存储配额不足或写入受限/);

 const legacyCode = { code: 22, message: '' };
 assert.equal(isStorageQuotaError(legacyCode), true);

 const securityErr = Object.assign(new Error('Access denied'), { name: 'SecurityError' });
 assert.equal(isStorageBackendError(securityErr), true);
 assert.match(formatSaveError(securityErr), /限制了本地存储写入/);
});

test('prunes old archives on quota pressure without deleting the verified main save', () => {
 const g1 = createGame();
 const raw1 = JSON.stringify({ ...g1, revision: 1 });
 const sizePerCopy = SAVE_KEY.length + raw1.length + 200;
 // Enough space for main + backup, not enough for main + backup + 2 archives.
 const storage = createMemoryStorage(sizePerCopy * 3 + 500);
 storage.setItem(SAVE_KEY, raw1);
 storage.setItem(`${SAVE_KEY}-archive-1000`, raw1);
 storage.setItem(`${SAVE_KEY}-archive-2000`, raw1);

 const g2 = { ...g1, cash: 220, revision: 1 };
 saveGame(storage, g2, raw1);

 const saved = restoreSave(storage.getItem(SAVE_KEY));
 assert.equal(saved?.cash, 220);
 assert.equal(saved?.revision, 2);
 assert.equal(restoreSave(storage.getItem(BACKUP_KEY))?.cash, g1.cash);
 assert.equal(storage.getItem(`${SAVE_KEY}-archive-1000`), null);
});

test('silent localStorage write drop is detected as storage backend error', () => {
 const silentStorage = {
  getItem: () => null,
  setItem: () => { /* silently ignored by host */ },
 };
 let caught = null;
 try {
  saveGame(silentStorage, createGame(), null);
 } catch (err) {
  caught = err;
 }
 assert.ok(caught);
 assert.equal(isStorageBackendError(caught), true);
});

test('falls back to IndexedDB with read-back verification, backup preservation, and reopen recovery', async () => {
 const db = createMemoryDbAdapter();
 const g1 = createGame();
 const localRaw = JSON.stringify({ ...g1, revision: 3, cash: 180 });
 const g2 = { ...g1, revision: 3, cash: 260 };

 const commit2 = await writeSaveToDatabase(g2, { fallbackPreviousRaw: localRaw, adapter: db });
 assert.equal(commit2.saved.cash, 260);
 assert.equal(commit2.saved.revision, 4);
 assert.equal(commit2.backupRaw, localRaw);

 const reopened = await readSaveFromDatabase(db);
 assert.equal(reopened.game?.cash, 260);
 assert.equal(reopened.backup?.cash, 180);

 // Live route='pulse' must stay 'pulse' on active commit, while cold reopen pauses safely.
 const pulseCommit = await writeSaveToDatabase(
  { ...commit2.saved, route: 'pulse' },
  { expectedRaw: commit2.serialized, adapter: db },
 );
 assert.equal(pulseCommit.saved.route, 'pulse');
 const pulseReopened = await readSaveFromDatabase(db);
 assert.equal(pulseReopened.game?.route, 'pause');

 const preferred = pickPreferredSave(localRaw, pulseReopened.raw);
 assert.equal(preferred.source, 'idb');
 assert.equal(preferred.game?.cash, 260);

 // Multi-tab conflict detection in DB
 await assert.rejects(
  () => writeSaveToDatabase({ ...g2, cash: 300 }, { expectedRaw: localRaw, adapter: db }),
  /另一页面已更新医馆/,
 );

 // Silent drop in DB must fail read-back verification
 const silentDb = createMemoryDbAdapter({ silentDrop: true });
 await assert.rejects(
  () => writeSaveToDatabase(g2, { adapter: silentDb }),
  /未能读回核实/,
 );

 // Archive in DB keeps bounded count
 await archiveSaveInDatabase(localRaw, db);
 await archiveSaveInDatabase(commit2.serialized, db);
 await archiveSaveInDatabase(localRaw, db);
 const archiveKeys = Array.from(db._store.keys()).filter(k => k.startsWith(`${SAVE_KEY}-archive-`));
 assert.ok(archiveKeys.length <= 2);
});

test('archiveLocalSave bounds archive count', () => {
 const storage = createMemoryStorage();
 const raw = JSON.stringify(createGame());
 storage.setItem(`${SAVE_KEY}-archive-1`, raw);
 storage.setItem(`${SAVE_KEY}-archive-2`, raw);
 storage.setItem(`${SAVE_KEY}-archive-3`, raw);
 archiveLocalSave(storage, raw);
 const archiveKeys = Array.from(storage._map.keys()).filter(k => k.startsWith(`${SAVE_KEY}-archive-`));
 assert.ok(archiveKeys.length <= 2);
});
