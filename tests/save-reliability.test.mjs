import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
 BACKUP_KEY,
 LEGACY_BACKUP_KEY,
 LEGACY_SAVE_KEY,
 SAVE_KEY,
 archiveLocalSave,
 createGame,
 formatSaveError,
 isStorageBackendError,
 isStorageQuotaError,
 migrateLocalSaveKeys,
 readLocalBackupRaw,
 readLocalSaveRaw,
 restoreSave,
 saveGame,
} from '../qa/test-build/model.js';
import {
 archiveSaveInDatabase,
 migrateSaveDatabaseKeys,
 pickPreferredSave,
 readSaveFromDatabase,
 writeSaveToDatabase,
} from '../qa/test-build/save-storage.js';
import {
 LEGACY_COMIC_PROGRESS_KEY,
 COMIC_PROGRESS_KEY,
 emptyProgress,
 loadComicShelfFromDatabase,
 migrateComicProgressStorage,
 saveComicProgress,
 saveComicProgressToDatabase,
} from '../qa/test-build/comic-progress.js';
import {
 LEGACY_PULSE_GUIDE_KEY,
 PULSE_GUIDE_KEY,
 migrateLocalMarkers,
 migratePulseGuides,
 readArrivalCueRaw,
} from '../qa/test-build/local-markers.js';
import {
 LEGACY_SAFETY_PREF_KEY,
 SAFETY_PREF_KEY,
 migrateSafetyPreference,
 readSafetyPreferenceRaw,
} from '../src/h5/safe-area-policy.ts';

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

test('comic progress persists and merges in IndexedDB when localStorage is unavailable', async () => {
 const db = createMemoryDbAdapter();
 const scope = { clinicId: 'clinic-1' };
 const p1 = { ...emptyProgress(), page: 4, visited: [0, 1, 2, 3, 4] };
 const ok1 = await saveComicProgressToDatabase('sun_simiao-comic12-v1', p1, scope, db);
 assert.equal(ok1, true);

 const p2 = { ...emptyProgress(), page: 11, visited: [5, 6, 7, 8, 9, 10, 11] };
 const ok2 = await saveComicProgressToDatabase('sun_simiao-comic12-v1', p2, scope, db);
 assert.equal(ok2, true);

 const shelf = await loadComicShelfFromDatabase(scope, db);
 assert.equal(shelf?.stories['sun_simiao-comic12-v1']?.page, 11);
 assert.equal(shelf?.stories['sun_simiao-comic12-v1']?.visited.length, 12);

 const silentDb = createMemoryDbAdapter({ silentDrop: true });
 const okSilent = await saveComicProgressToDatabase('sun_simiao-comic12-v1', p1, scope, silentDb);
 assert.equal(okSilent, false);
});

// ---------------------------------------------------------------------------
// 2026-11-23 存档标识正式化：临时 QA 键 → 永久键的一次性只读迁移
// ---------------------------------------------------------------------------

test('5 个存档标识不再绑定发行版本，旧 QA 前缀只作为迁移来源保留', () => {
 for (const permanent of [SAVE_KEY, BACKUP_KEY, 'tcm-doctor-comic-reading-v1', 'qinghe-clinic-display-v1', 'qinghe-clinic-arrival-cue-v1', 'tcm-pulse-guide-v1-']) {
  assert.equal(permanent.includes('qa-unified-test71'), false);
  assert.equal(/test\.\d+/.test(permanent), false);
 }
 assert.equal(LEGACY_SAVE_KEY, 'qa-unified-test71-20261121:' + SAVE_KEY);
 assert.equal(LEGACY_BACKUP_KEY, 'qa-unified-test71-20261121:' + BACKUP_KEY);
 assert.equal(LEGACY_COMIC_PROGRESS_KEY, 'qa-unified-test71-20261121:' + COMIC_PROGRESS_KEY);
});

test('localStorage 旧 QA 主档与备份仅在永久键为空时复制，正式档不被覆盖，旧字节原样保留', () => {
 const g = createGame();
 const legacyRaw = JSON.stringify({ ...g, revision: 7, cash: 233, day: 9 });
 const storage = createMemoryStorage();
 storage.setItem(LEGACY_SAVE_KEY, legacyRaw);
 storage.setItem(LEGACY_BACKUP_KEY, legacyRaw);

 const report = migrateLocalSaveKeys(storage);
 assert.deepEqual(report.migrated.sort(), [BACKUP_KEY, SAVE_KEY].sort());
 assert.equal(storage.getItem(SAVE_KEY), legacyRaw);
 assert.equal(storage.getItem(BACKUP_KEY), legacyRaw);
 assert.equal(storage.getItem(LEGACY_SAVE_KEY), legacyRaw, '旧键必须保持原始字节');
 assert.equal(storage.getItem(LEGACY_BACKUP_KEY), legacyRaw);
 assert.equal(readLocalSaveRaw(storage), legacyRaw);
 assert.equal(readLocalBackupRaw(storage), legacyRaw);
 assert.equal(restoreSave(readLocalSaveRaw(storage)).day, 9);
 assert.equal(restoreSave(readLocalSaveRaw(storage)).cash, 233);

 // A real permanent save wins; migration must not replace it.
 const permanentRaw = JSON.stringify({ ...g, revision: 12, cash: 111, day: 4 });
 const second = createMemoryStorage();
 second.setItem(SAVE_KEY, permanentRaw);
 second.setItem(LEGACY_SAVE_KEY, legacyRaw);
 migrateLocalSaveKeys(second);
 assert.equal(second.getItem(SAVE_KEY), permanentRaw);
 assert.equal(second.getItem(LEGACY_SAVE_KEY), legacyRaw);
});

test('迁移副本被宿主静默丢弃时不报成功，读取仍回退旧键且旧档不被删除', () => {
 const raw = JSON.stringify({ ...createGame(), revision: 2, day: 6 });
 const storage = createMemoryStorage();
 storage.setItem(LEGACY_SAVE_KEY, raw);
 const silentSet = storage.setItem;
 storage.setItem = () => { /* host silently ignores writes */ };

 const report = migrateLocalSaveKeys(storage);
 assert.deepEqual(report.migrated, []);
 assert.deepEqual(report.failed, [SAVE_KEY]);
 assert.equal(storage.getItem(SAVE_KEY), null);
 assert.equal(storage.getItem(LEGACY_SAVE_KEY), raw);
 assert.equal(readLocalSaveRaw(storage), raw, '迁移失败时必须仍能读到旧档');
 storage.setItem = silentSet;
});

test('迁移后保存只写永久键，旧 QA 键保持只读不被更新', () => {
 const before = createGame();
 const legacyRaw = JSON.stringify({ ...before, revision: 3, cash: 200 });
 const storage = createMemoryStorage();
 storage.setItem(LEGACY_SAVE_KEY, legacyRaw);
 const storageLike = { getItem: key => storage.getItem(key), setItem: (key, value) => storage.setItem(key, value) };
 const next = { ...restoreSave(legacyRaw), cash: 260 };
 saveGame(storageLike, next, legacyRaw);
 const saved = restoreSave(storage.getItem(SAVE_KEY));
 assert.equal(saved.cash, 260);
 assert.equal(saved.revision, 4);
 assert.equal(storage.getItem(LEGACY_SAVE_KEY), legacyRaw);
 assert.equal(restoreSave(storage.getItem(BACKUP_KEY)).cash, 200);
});

test('IndexedDB 旧 QA 主档只读迁移，已有正式档或损坏旧档均不覆盖/不删除', async () => {
 const g = createGame();
 const legacyRaw = JSON.stringify({ ...g, revision: 5, cash: 180, day: 3 });
 const db = createMemoryDbAdapter();
 db._store.set(LEGACY_SAVE_KEY, legacyRaw);
 db._store.set(LEGACY_BACKUP_KEY, legacyRaw);

 const report = await migrateSaveDatabaseKeys(db);
 assert.deepEqual(report.migrated.sort(), [BACKUP_KEY, SAVE_KEY].sort());
 assert.equal(db._store.get(SAVE_KEY), legacyRaw);
 assert.equal(db._store.get(BACKUP_KEY), legacyRaw);
 assert.equal(db._store.get(LEGACY_SAVE_KEY), legacyRaw);
 const snapshot = await readSaveFromDatabase(db);
 assert.equal(snapshot.game.day, 3);
 assert.equal(snapshot.game.cash, 180);
 assert.equal(snapshot.source, 'permanent');

 const permanentRaw = JSON.stringify({ ...g, revision: 9, cash: 250, day: 8 });
 const db2 = createMemoryDbAdapter();
 db2._store.set(SAVE_KEY, permanentRaw);
 db2._store.set(LEGACY_SAVE_KEY, legacyRaw);
 await migrateSaveDatabaseKeys(db2);
 assert.equal(db2._store.get(SAVE_KEY), permanentRaw);

 const db3 = createMemoryDbAdapter();
 db3._store.set(LEGACY_SAVE_KEY, '{broken');
 await migrateSaveDatabaseKeys(db3);
 assert.equal(db3._store.get(SAVE_KEY), undefined);
 assert.equal(db3._store.get(LEGACY_SAVE_KEY), '{broken');
});

test('IndexedDB 只有旧档时读取回退旧档，写入时保留为备份并提交永久主档', async () => {
 const g = createGame();
 const legacyRaw = JSON.stringify({ ...g, revision: 2, cash: 190 });
 // A read-only backend (migration writes rejected) must still expose the temporary save.
 const readOnlyDb = createMemoryDbAdapter({ failWrite: true });
 readOnlyDb._store.set(LEGACY_SAVE_KEY, legacyRaw);
 const fallback = await readSaveFromDatabase(readOnlyDb);
 assert.equal(fallback.source, 'legacy');
 assert.equal(fallback.game.cash, 190);
 assert.equal(readOnlyDb._store.get(LEGACY_SAVE_KEY), legacyRaw);

 const db = createMemoryDbAdapter();
 db._store.set(LEGACY_SAVE_KEY, legacyRaw);
 const snapshot = await readSaveFromDatabase(db);
 assert.equal(snapshot.game.cash, 190);
 const commit = await writeSaveToDatabase({ ...snapshot.game, cash: 240 }, { fallbackPreviousRaw: legacyRaw, adapter: db });
 assert.equal(commit.saved.cash, 240);
 assert.equal(db._store.get(BACKUP_KEY), legacyRaw, '旧主档应保留为正式备份');
 assert.equal(db._store.get(LEGACY_SAVE_KEY), legacyRaw);
 assert.equal(restoreSave(db._store.get(SAVE_KEY)).cash, 240);
});

test('漫画进度临时键（无作用域/按医馆/旧 owner）复制到永久键，坏记录不复制', () => {
 const storage = createMemoryStorage();
 const shelf = { version: 1, stories: { li: { page: 3, visited: [0, 1, 2, 3], choices: {}, collected: false, seconds: 40 } } };
 storage.setItem(LEGACY_COMIC_PROGRESS_KEY, JSON.stringify(shelf));
 storage.setItem(LEGACY_COMIC_PROGRESS_KEY + ':clinic:clinic-a', JSON.stringify(shelf));
 storage.setItem(LEGACY_COMIC_PROGRESS_KEY + ':legacy-owner-v1', 'clinic-a');
 storage.setItem(LEGACY_COMIC_PROGRESS_KEY + ':clinic:clinic-bad', '{broken');

 const report = migrateComicProgressStorage(storage);
 assert.ok(report.migrated.includes(COMIC_PROGRESS_KEY));
 assert.ok(report.migrated.includes(COMIC_PROGRESS_KEY + ':clinic:clinic-a'));
 assert.ok(report.migrated.includes(COMIC_PROGRESS_KEY + ':legacy-owner-v1'));
 assert.equal(storage.getItem(COMIC_PROGRESS_KEY + ':clinic:clinic-a'), JSON.stringify(shelf));
 assert.equal(storage.getItem(LEGACY_COMIC_PROGRESS_KEY + ':clinic:clinic-a'), JSON.stringify(shelf));
 assert.equal(storage.getItem(LEGACY_COMIC_PROGRESS_KEY + ':legacy-owner-v1'), 'clinic-a');
 assert.equal(storage.getItem(COMIC_PROGRESS_KEY + ':clinic:clinic-bad'), null, '坏记录不复制');

 // Saving after migration writes the permanent scoped key only.
 const ok = saveComicProgress('li', emptyProgress(), storage, { clinicId: 'clinic-a' });
 assert.equal(ok, true);
 assert.equal(storage.getItem(LEGACY_COMIC_PROGRESS_KEY + ':clinic:clinic-a'), JSON.stringify(shelf));
});

test('漫画进度 IndexedDB 旧键在首次读取时迁移，退出重进仍可读', async () => {
 const db = createMemoryDbAdapter();
 const scope = { clinicId: 'clinic-9' };
 const shelf = { version: 1, stories: { story: { page: 6, visited: [0, 1, 2, 3, 4, 5, 6], choices: {}, collected: true, seconds: 90 } } };
 const legacyKey = LEGACY_COMIC_PROGRESS_KEY + ':clinic:clinic-9';
 db._store.set(legacyKey, JSON.stringify(shelf));
 const loaded = await loadComicShelfFromDatabase(scope, db);
 assert.equal(loaded.stories.story.page, 6);
 assert.equal(db._store.get(COMIC_PROGRESS_KEY + ':clinic:clinic-9'), JSON.stringify(shelf));
 assert.equal(db._store.get(legacyKey), JSON.stringify(shelf));
});

test('显示偏好 / 到达提示 / 切脉教学键迁移到永久键并保留旧原始字节', () => {
 const storage = createMemoryStorage();
 storage.setItem(LEGACY_SAFETY_PREF_KEY, JSON.stringify({ mode: 'notch', platform: 'on' }));
 storage.setItem('qa-unified-test71-20261121:qinghe-clinic-arrival-cue-v1', JSON.stringify({ day: 3, ids: ['a'] }));
 storage.setItem(LEGACY_PULSE_GUIDE_KEY + 'tap', '1');
 storage.setItem(LEGACY_PULSE_GUIDE_KEY + 'gestures', '1');

 const markers = migrateLocalMarkers(storage);
 assert.ok(markers.migrated.includes('qinghe-clinic-arrival-cue-v1'));
 assert.equal(migrateSafetyPreference(storage), 'migrated');
 assert.deepEqual(migratePulseGuides(storage), { migrated: [], failed: [], skipped: [PULSE_GUIDE_KEY + 'tap', PULSE_GUIDE_KEY + 'gestures'] });
 assert.equal(storage.getItem(SAFETY_PREF_KEY), JSON.stringify({ mode: 'notch', platform: 'on' }));
 assert.equal(storage.getItem(LEGACY_SAFETY_PREF_KEY), JSON.stringify({ mode: 'notch', platform: 'on' }));
 assert.equal(readArrivalCueRaw(storage), JSON.stringify({ day: 3, ids: ['a'] }));
 assert.equal(storage.getItem('qa-unified-test71-20261121:qinghe-clinic-arrival-cue-v1'), JSON.stringify({ day: 3, ids: ['a'] }));
 assert.equal(storage.getItem(PULSE_GUIDE_KEY + 'tap'), '1');
 assert.equal(storage.getItem(PULSE_GUIDE_KEY + 'gestures'), '1');
 assert.equal(storage.getItem(LEGACY_PULSE_GUIDE_KEY + 'tap'), '1');
 assert.equal(readSafetyPreferenceRaw(storage), JSON.stringify({ mode: 'notch', platform: 'on' }));
});

test('源码 5 处存档键不再硬编码临时 QA 前缀，且正式键固定在各自模块', () => {
 const sources = {
  'src/game/model.ts': ["SAVE_KEY='qinghe-clinic-v1'"],
  'src/game/comic-progress.ts': ["COMIC_PROGRESS_KEY='tcm-doctor-comic-reading-v1'"],
  'src/h5/safe-area-policy.ts': ["SAFETY_PREF_KEY='qinghe-clinic-display-v1'"],
  'src/game/local-markers.ts': ["ARRIVAL_CUE_KEY = 'qinghe-clinic-arrival-cue-v1'", "PULSE_GUIDE_KEY = 'tcm-pulse-guide-v1-'"],
  'src/game/arrival-cue.ts': ['ARRIVAL_CUE_KEY'],
  'src/game/PulseGame.tsx': ['PULSE_GUIDE_KEY'],
 };
 for (const [file, needles] of Object.entries(sources)) {
  const source = readFileSync(file, 'utf8');
  for (const needle of needles) assert.ok(source.includes(needle), file + ' 缺少 ' + needle);
  // The display preference keeps its documented legacy constant beside the permanent key.
  if (file !== 'src/h5/safe-area-policy.ts') assert.equal(source.includes('qa-unified-test71-20261121'), false, file + ' 不应再硬编码临时前缀');
 }
 const shared = readFileSync('src/game/save-keys.ts', 'utf8');
 assert.ok(shared.includes("LEGACY_KEY_PREFIX = 'qa-unified-test71-20261121:'"), '旧前缀只能集中定义在迁移模块');
});
