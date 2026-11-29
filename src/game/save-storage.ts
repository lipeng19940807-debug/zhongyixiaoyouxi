import { BACKUP_KEY, LEGACY_BACKUP_KEY, LEGACY_SAVE_KEY, SAVE_KEY, restoreSave, validateSave, type Game } from './model.js';
import { createIndexedDBAdapter } from './browser-save-adapter.js';

const MAX_DB_ARCHIVES = 2;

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
  check?: { key: string; raw: string | null };
 }): Promise<void>;
}

let configuredAdapter: SaveDatabaseAdapter | undefined;
export function configureSaveDatabase(adapter: SaveDatabaseAdapter) {
 configuredAdapter = adapter;
}
function defaultAdapter(): SaveDatabaseAdapter {
 if (configuredAdapter) return configuredAdapter;
 return createIndexedDBAdapter();
}

export async function readRecordFromDatabase(
 key: string,
 adapter: SaveDatabaseAdapter = defaultAdapter(),
): Promise<string | null> {
 return adapter.get(key);
}

export async function writeRecordToDatabase(
 key: string,
 value: string,
 adapter: SaveDatabaseAdapter = defaultAdapter(),
): Promise<boolean> {
 await adapter.writeTransaction({ puts: { [key]: value } });
 return (await adapter.get(key)) === value;
}

/** One-way, copy-only migration of the permanent save records inside IndexedDB. */
export async function migrateSaveDatabaseKeys(
 adapter: SaveDatabaseAdapter = defaultAdapter(),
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
 adapter: SaveDatabaseAdapter = defaultAdapter(),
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
 const adapter = options.adapter ?? defaultAdapter();
 const existing = await adapter.readMany([SAVE_KEY, BACKUP_KEY, LEGACY_SAVE_KEY, LEGACY_BACKUP_KEY]);
 const dbPrevious = existing[SAVE_KEY] ?? existing[LEGACY_SAVE_KEY] ?? null;
 const previousSource = options.expectedRaw !== undefined
  ? options.expectedRaw
  : dbPrevious ?? options.fallbackPreviousRaw ?? null;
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
 let nextBackupRaw = existing[BACKUP_KEY] ?? existing[LEGACY_BACKUP_KEY] ?? null;
 if (options.expectedRaw !== undefined && dbPrevious !== options.expectedRaw) {
  // A previous write may have succeeded before the host acknowledged it.
  if (dbPrevious === serialized && restoreSave(dbPrevious)) return { serialized, saved, backupRaw: nextBackupRaw };
  throw new Error('另一页面已更新医馆。为保留双方进度，本页暂停写入；请先导出当前操作，再重新打开游戏。');
 }
 const puts: Record<string, string> = { [SAVE_KEY]: serialized };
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
  check: { key: SAVE_KEY, raw: existing[SAVE_KEY] ?? null },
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
 adapter: SaveDatabaseAdapter = defaultAdapter(),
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
