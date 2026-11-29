import type { SaveDatabaseAdapter } from './save-storage.js';

const DB_NAME = 'qinghe-clinic-save-db';
const DB_VERSION = 1;
const STORE_NAME = 'records';
const IO_TIMEOUT_MS = 4000;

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

export function createIndexedDBAdapter(): SaveDatabaseAdapter {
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
