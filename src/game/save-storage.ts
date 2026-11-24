import { BACKUP_KEY, LEGACY_BACKUP_KEY, LEGACY_SAVE_KEY, SAVE_KEY, restoreSave, validateSave, type Game } from './model.js';

const DB_NAME = 'qinghe-clinic-save-db';
const DB_VERSION = 1;
const STORE_NAME = 'records';
const MAX_DB_ARCHIVES = 2;
const IO_TIMEOUT_MS = 4000;

export interface SaveDatabaseSnapshot {
 raw: string | null;
 backupRaw: string | null;
 game: Game | null;
 backup: Game | null;
 /** Which backend record supplied `raw`; 'legacy' means the temporary read-only original. */
 source?: 'permanent' | 'legacy' | 'none';
}

export interface SaveDatabaseCommitResult {
 serialized: string;
 saved: Game;
 backupRaw: string | null;
}

export interface SaveDatabaseAdapter {
 get(key: string): Promise<string | null>;
 readMany(keys: string[]): Promise<Record<string, string | null>>;
 writeTransaction(ops: {
  puts: Record<string, string>;
  pruneArchivePrefix?: string;
  keepArchives?: number;
 }): Promise<void>;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
 return new Promise<T>((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(label)), ms);
  promise.then(
   value => { clearTimeout(timer); resolve(value); },
   error => { clearTimeout(timer); reject(error); },
  );
 });
}

function openIndexedDB(): Promise<IDBDatabase> {
 return withTimeout(new Promise<IDBDatabase>((resolve, reject) => {
  if (typeof indexedDB === 'undefined' || !indexedDB) {
   reject(new Error('当前环境不支持独立存档数据库。'));
   return;
  }
  let request: IDBOpenDBRequest;
  try {
   request = indexedDB.open(DB_NAME, DB_VERSION);
  } catch (err) {
   reject(err);
   return;
  }
  request.onupgradeneeded = () => {
   const db = request.result;
   if (!db.objectStoreNames.contains(STORE_NAME)) {
    db.createObjectStore(STORE_NAME);
   }
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error ?? new Error('无法打开独立存档数据库。'));
  request.onblocked = () => reject(new Error('独立存档数据库暂时被占用。'));
 }), IO_TIMEOUT_MS, '打开独立存档数据库超时。');
}

function createIndexedDBAdapter(): SaveDatabaseAdapter {
 return {
  async get(key: string): Promise<string | null> {
   const db = await openIndexedDB();
   try {
    return await withTimeout(new Promise<string | null>((resolve, reject) => {
     const tx = db.transaction(STORE_NAME, 'readonly');
     const req = tx.objectStore(STORE_NAME).get(key);
     req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
     req.onerror = () => reject(req.error ?? new Error('读取独立存档失败。'));
     tx.onabort = () => reject(tx.error ?? new Error('读取独立存档事务中止。'));
    }), IO_TIMEOUT_MS, '读取独立存档超时。');
   } finally {
    db.close();
   }
  },
  async readMany(keys: string[]): Promise<Record<string, string | null>> {
   const db = await openIndexedDB();
   try {
    return await withTimeout(new Promise<Record<string, string | null>>((resolve, reject) => {
     const tx = db.transaction(STORE_NAME, 'readonly');
     const store = tx.objectStore(STORE_NAME);
     const out: Record<string, string | null> = {};
     for (const key of keys) {
      const req = store.get(key);
      req.onsuccess = () => { out[key] = typeof req.result === 'string' ? req.result : null; };
     }
     tx.oncomplete = () => resolve(out);
     tx.onerror = () => reject(tx.error ?? new Error('读取独立存档失败。'));
     tx.onabort = () => reject(tx.error ?? new Error('读取独立存档事务中止。'));
    }), IO_TIMEOUT_MS, '读取独立存档超时。');
   } finally {
    db.close();
   }
  },
  async writeTransaction({ puts, pruneArchivePrefix, keepArchives }): Promise<void> {
   const db = await openIndexedDB();
   try {
    await withTimeout(new Promise<void>((resolve, reject) => {
     const tx = db.transaction(STORE_NAME, 'readwrite');
     const store = tx.objectStore(STORE_NAME);
     for (const [key, value] of Object.entries(puts)) {
      store.put(value, key);
     }
     if (pruneArchivePrefix && typeof keepArchives === 'number') {
      const keysReq = store.getAllKeys();
      keysReq.onsuccess = () => {
       const matched = keysReq.result
        .filter((k): k is string => typeof k === 'string' && k.startsWith(pruneArchivePrefix))
        .sort();
       while (matched.length > keepArchives) {
        const oldest = matched.shift();
        if (oldest) store.delete(oldest);
       }
      };
     }
     tx.oncomplete = () => resolve();
     tx.onerror = () => reject(tx.error ?? new Error('写入独立存档失败。'));
     tx.onabort = () => reject(tx.error ?? new Error('写入独立存档事务中止。'));
    }), IO_TIMEOUT_MS, '写入独立存档超时。');
   } finally {
    db.close();
   }
  },
 };
}

const defaultAdapter = createIndexedDBAdapter();

export async function readRecordFromDatabase(
 key: string,
 adapter: SaveDatabaseAdapter = defaultAdapter,
): Promise<string | null> {
 return adapter.get(key);
}

export async function writeRecordToDatabase(
 key: string,
 value: string,
 adapter: SaveDatabaseAdapter = defaultAdapter,
): Promise<boolean> {
 await adapter.writeTransaction({ puts: { [key]: value } });
 return (await adapter.get(key)) === value;
}

/** One-way, copy-only migration of the permanent save records inside IndexedDB. */
export async function migrateSaveDatabaseKeys(
 adapter: SaveDatabaseAdapter = defaultAdapter,
): Promise<{ migrated: string[]; failed: string[] }> {
 const report = { migrated: [] as string[], failed: [] as string[] };
 let values: Record<string, string | null>;
 try {
  values = await adapter.readMany([SAVE_KEY, BACKUP_KEY, LEGACY_SAVE_KEY, LEGACY_BACKUP_KEY]);
 } catch {
  report.failed.push(SAVE_KEY, BACKUP_KEY);
  return report;
 }
 const pairs: [string, string][] = [[SAVE_KEY, LEGACY_SAVE_KEY], [BACKUP_KEY, LEGACY_BACKUP_KEY]];
 for (const [permanentKey, temporaryKey] of pairs) {
  if (values[permanentKey] !== null && values[permanentKey] !== undefined) continue;
  const temporaryRaw = values[temporaryKey] ?? null;
  if (temporaryRaw === null || !restoreSave(temporaryRaw)) continue;
  try {
   await adapter.writeTransaction({ puts: { [permanentKey]: temporaryRaw } });
   if ((await adapter.get(permanentKey)) !== temporaryRaw) throw new Error('迁移副本未能读回核实。');
   report.migrated.push(permanentKey);
  } catch { report.failed.push(permanentKey); }
 }
 return report;
}

export async function readSaveFromDatabase(
 adapter: SaveDatabaseAdapter = defaultAdapter,
): Promise<SaveDatabaseSnapshot> {
 try { await migrateSaveDatabaseKeys(adapter); } catch { /* read-only fallback below */ }
 const values = await adapter.readMany([SAVE_KEY, BACKUP_KEY, LEGACY_SAVE_KEY, LEGACY_BACKUP_KEY]);
 const permanentRaw = values[SAVE_KEY] ?? null;
 const raw = permanentRaw ?? values[LEGACY_SAVE_KEY] ?? null;
 const backupRaw = values[BACKUP_KEY] ?? values[LEGACY_BACKUP_KEY] ?? null;
 return {
  raw,
  backupRaw,
  game: restoreSave(raw),
  backup: restoreSave(backupRaw),
  source: permanentRaw !== null ? 'permanent' : raw !== null ? 'legacy' : 'none',
 };
}

export async function writeSaveToDatabase(
 next: Game,
 options: {
  fallbackPreviousRaw?: string | null;
  expectedRaw?: string | null;
  adapter?: SaveDatabaseAdapter;
 } = {},
): Promise<SaveDatabaseCommitResult> {
 if (!validateSave(next)) {
  throw new Error('存档校验未通过，旧存档保留。');
 }
 const adapter = options.adapter ?? defaultAdapter;
 const existing = await adapter.readMany([SAVE_KEY, BACKUP_KEY, LEGACY_SAVE_KEY, LEGACY_BACKUP_KEY]);
 const dbPrevious = existing[SAVE_KEY] ?? existing[LEGACY_SAVE_KEY] ?? null;
 if (options.expectedRaw !== undefined && dbPrevious !== options.expectedRaw) {
  throw new Error('另一页面已更新医馆。为保留双方进度，本页暂停写入；请先导出当前操作，再重新打开游戏。');
 }
 const previousSource = dbPrevious ?? options.fallbackPreviousRaw ?? null;
 const previousValid = !!previousSource && !!restoreSave(previousSource);
 let previousRevision = 0;
 if (previousValid && previousSource) {
  try {
   const parsed = JSON.parse(previousSource);
   if (Number.isSafeInteger(parsed.revision)) previousRevision = parsed.revision;
  } catch { /* ignore */ }
 }
 const saved: Game = { ...next, revision: Math.max(next.revision, previousRevision) + 1 };
 const serialized = JSON.stringify(saved);
 const puts: Record<string, string> = { [SAVE_KEY]: serialized };
 let nextBackupRaw = existing[BACKUP_KEY] ?? existing[LEGACY_BACKUP_KEY] ?? null;
 if (previousValid && previousSource) {
  puts[BACKUP_KEY] = previousSource;
  nextBackupRaw = previousSource;
 } else if (previousSource) {
  puts[`${SAVE_KEY}-archive-${Date.now()}`] = previousSource;
 }
 await adapter.writeTransaction({
  puts,
  pruneArchivePrefix: `${SAVE_KEY}-archive-`,
  keepArchives: MAX_DB_ARCHIVES,
 });
 // Independent read-back verification after transaction completion.
 // Keep live runtime state (e.g. route='pulse') instead of returning restoreSave()'s cold-start pause transform.
 const verified = await adapter.get(SAVE_KEY);
 if (verified !== serialized || !restoreSave(verified)) {
  throw new Error('独立存档库未能读回核实，请导出当前进度后重试。');
 }
 return { serialized, saved, backupRaw: nextBackupRaw };
}

export async function archiveSaveInDatabase(
 raw: string,
 adapter: SaveDatabaseAdapter = defaultAdapter,
): Promise<string> {
 const key = `${SAVE_KEY}-archive-${Date.now()}`;
 await adapter.writeTransaction({
  puts: { [key]: raw },
  pruneArchivePrefix: `${SAVE_KEY}-archive-`,
  keepArchives: MAX_DB_ARCHIVES,
 });
 const verified = await adapter.get(key);
 if (verified !== raw) {
  throw new Error('原医馆归档未能核实。');
 }
 return key;
}

export function pickPreferredSave(
 localRaw: string | null,
 dbRaw: string | null,
): { source: 'local' | 'idb' | 'none'; raw: string | null; game: Game | null } {
 const localGame = restoreSave(localRaw);
 const dbGame = restoreSave(dbRaw);
 if (dbGame && !localGame) return { source: 'idb', raw: dbRaw, game: dbGame };
 if (localGame && !dbGame) return { source: 'local', raw: localRaw, game: localGame };
 if (dbGame && localGame) {
  if (dbGame.revision > localGame.revision) return { source: 'idb', raw: dbRaw, game: dbGame };
  return { source: 'local', raw: localRaw, game: localGame };
 }
 return { source: 'none', raw: null, game: null };
}
