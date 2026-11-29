import { BACKUP_KEY, SAVE_KEY } from '../game/model';
import type { SaveDatabaseAdapter } from '../game/save-storage';

type WindowRect = { left: number; top: number; right: number; bottom: number; width: number; height: number };
export type HostWindow = {
 errMsg: string;
 windowWidth: number;
 windowHeight: number;
 safeArea?: WindowRect;
 menuButtons?: { capsule?: WindowRect | null; back?: WindowRect | null; me?: WindowRect | null; share?: WindowRect | null };
};
type LaunchOptions = { miniToolEnv?: { buildVersion?: unknown } };
type StorageResult = { errMsg: string };
type MiniTool = {
 getLaunchOptions?: () => Promise<LaunchOptions>;
 getWindowInfo?: () => Promise<HostWindow>;
 getStorage?: (input: { key: string }) => Promise<StorageResult & { data: unknown }>;
 setStorage?: (input: { key: string; data: string }) => Promise<StorageResult>;
 getStorageInfo?: () => Promise<StorageResult & { keys: string[] }>;
 removeStorage?: (input: { key: string }) => Promise<StorageResult>;
};
type Host = { miniTool?: MiniTool; launchOptions?: LaunchOptions };
const host = () => (window as Window & { xhs?: Host }).xhs;
const PREF_KEY = 'qinghe-clinic-device-preferences-v1';
const SINGLE_RECORD_LIMIT = 1_000_000;
let version: number | null = null;

function readVersion(options: LaunchOptions | undefined): number | null {
 const raw = options?.miniToolEnv?.buildVersion;
 if ((typeof raw !== 'string' && typeof raw !== 'number') || !/^[1-9]\d{6,}$/.test(String(raw))) return null;
 const value = Number(raw);
 return Number.isSafeInteger(value) ? Math.floor(value / 1000) : null;
}

async function getClientVersion(): Promise<number | null> {
 const xhs = host();
 const injected = readVersion(xhs?.launchOptions);
 if (injected !== null) return injected;
 return readVersion(await xhs?.miniTool?.getLaunchOptions?.());
}

async function readRecord(key: string): Promise<string | null> {
 const api = host()?.miniTool;
 if (version === null || version < 9460 || !api?.getStorage) throw new Error('小红书存档服务暂时无法读取。');
 const result = await api.getStorage({ key });
 if (result?.errMsg !== 'getStorage:ok') throw new Error('小红书存档读取未获确认。');
 if (result.data === null || result.data === '') return null;
 if (typeof result.data !== 'string') throw new Error('小红书存档格式无法读取。');
 return result.data;
}

async function writeRecord(key: string, data: string): Promise<void> {
 const api = host()?.miniTool;
 if (version === null || version < 9460 || !api?.setStorage) throw new Error('小红书存档服务暂时无法写入。');
 if (new TextEncoder().encode(data).byteLength > SINGLE_RECORD_LIMIT) {
  throw new Error('这份记录已超过小红书单条存档容量。请先保管页面上的存档文本。');
 }
 try {
  const result = await api.setStorage({ key, data });
  if (result?.errMsg !== 'setStorage:ok') throw new Error('写入结果待核实');
 } catch {
  // A bridge error can arrive after a successful write. Verify the target before allowing a retry.
 }
 if (await readRecord(key) !== data) throw new Error('小红书存档未能读回核实。请保留当前页面后重试。');
}

let writes = Promise.resolve();
export const xhsSaveAdapter: SaveDatabaseAdapter = {
 get: readRecord,
 async readMany(keys) {
  const records: Record<string, string | null> = {};
  await Promise.all(keys.map(async key => { records[key] = await readRecord(key); }));
  return records;
 },
 writeTransaction({ puts, pruneArchivePrefix, keepArchives, check }) {
  const run = writes.then(async () => {
   if (check && await readRecord(check.key) !== check.raw) {
    throw new Error('另一页面已更新医馆。请先保管当前操作，再重新打开游戏。');
   }
   // Protect the last valid checkpoint before replacing the active record.
   for (const key of Object.keys(puts)) {
    if (key !== SAVE_KEY) await writeRecord(key, puts[key]);
   }
   if (SAVE_KEY in puts) {
    if (check && await readRecord(check.key) !== check.raw) throw new Error('另一页面已更新医馆，请重新打开游戏。');
    await writeRecord(SAVE_KEY, puts[SAVE_KEY]);
   }
   const api = host()?.miniTool;
   if (!pruneArchivePrefix || keepArchives === undefined || !api?.getStorageInfo || !api.removeStorage ||
       !Object.keys(puts).some(key => key.startsWith(pruneArchivePrefix))) return;
   try {
    const result = await api.getStorageInfo();
    if (result?.errMsg !== 'getStorageInfo:ok' || !Array.isArray(result.keys)) return;
    const archives = result.keys.filter(key => key.startsWith(pruneArchivePrefix)).sort();
    for (const key of archives.slice(0, Math.max(0, archives.length - keepArchives))) await api.removeStorage({ key });
   } catch { /* Archive cleanup is optional after the verified commit. */ }
  });
  writes = run.catch(() => {});
  return run;
 },
};

export async function initializeStorage() {
 version = await getClientVersion();
 if (version === null) throw new Error('请在小红书 App 内打开，或用创作平台的真机预览扫码体验。');
 if (version < 9460) throw new Error('请将小红书更新到 9.46.0 或以上版本，再打开医馆。');
 if (!host()?.miniTool?.getStorage || !host()?.miniTool?.setStorage) throw new Error('当前小工具的本地缓存暂不可用，请稍后重试。');
 const [save, backup, prefRaw] = await Promise.all([readRecord(SAVE_KEY), readRecord(BACKUP_KEY), readRecord(PREF_KEY).catch(() => undefined)]);
 const preferences = new Map<string, string>();
 if (prefRaw) {
  try {
   const parsed = JSON.parse(prefRaw);
   for (const [key, value] of Object.entries(parsed)) if (typeof value === 'string') preferences.set(key, value);
  } catch { /* Invalid display preferences use defaults until changed. */ }
 }
 let preferenceWrites = Promise.resolve();
 function storePreferences() {
  if (prefRaw === undefined) throw new Error('小红书设备偏好读取暂不可用。');
  const data = JSON.stringify(Object.fromEntries(preferences));
  preferenceWrites = preferenceWrites.catch(() => {}).then(() => writeRecord(PREF_KEY, data));
  void preferenceWrites.catch(() => {});
 }
 return {
  flush: () => preferenceWrites,
  get length() { return preferences.size; },
  key(index: number) { return Array.from(preferences.keys())[index] ?? null; },
  getItem(key: string) {
   if (key === SAVE_KEY) return save;
   if (key === BACKUP_KEY) return backup;
   return preferences.get(key) ?? null;
  },
  setItem(key: string, value: string) {
   if (key === SAVE_KEY || key === BACKUP_KEY) throw new Error('小红书医馆进度需要异步确认。');
   if (preferences.get(key) === value) return;
   if (key.startsWith('tcm-doctor-comic-reading-v1')) throw new Error('阅读进度需要异步确认。');
   const previous = preferences.get(key);
   preferences.set(key, value);
   try { storePreferences(); } catch (error) {
    if (previous === undefined) preferences.delete(key);
    else preferences.set(key, previous);
    throw error;
   }
  },
  removeItem(key: string) {
   const previous = preferences.get(key);
   if (previous === undefined) return;
   preferences.delete(key);
   try { storePreferences(); } catch (error) { preferences.set(key, previous); throw error; }
  },
 };
}

export async function readHostWindow(): Promise<HostWindow | null> {
 const api = host()?.miniTool;
 if (version === null || version < 9490 || !api?.getWindowInfo) return null;
 try {
  const info = await api.getWindowInfo();
  return info?.errMsg === 'getWindowInfo:ok' ? info : null;
 } catch { return null; }
}
