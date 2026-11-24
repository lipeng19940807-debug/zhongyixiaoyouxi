import { restoreSave, type Game } from './model.js';

/**
 * TapTap cloud save integration (manual, verifiable, conflict-aware).
 *
 * Contract highlights:
 * - Local play stays primary: cloud problems never block local saves.
 * - Nothing is uploaded automatically. An empty/new local clinic can never
 *   replace an existing cloud archive.
 * - Different local/cloud progress branches require an explicit player choice
 *   after a preview (game day, cash, case count, source).
 * - A cloud write reports success only after the archive is downloaded again
 *   and its payload matches the uploaded bytes.
 * - Account identity is bound locally; switching accounts stops cloud
 *   operations until the player explicitly rebinds.
 *
 * The TapTap API surface (base library 2.0.0) is wrapped behind CloudSaveHost so
 * the same logic is exercised with a mock host in tests.
 *
 * References:
 * - https://developer.taptap.cn/minigameapidoc/dev/tutorial/open-capabilities/cloud-save-tutorial/
 * - https://developer.taptap.cn/minigameapidoc/dev/api/open-api/cloudsave/CloudSaveManager/
 */

export const CLOUD_SAVE_FORMAT = 1;
export const CLOUD_ARCHIVE_PREFIX = 'qinghe_clinic_';
export const CLOUD_ACCOUNT_BINDING_KEY = 'qinghe-clinic-cloud-account-v1';
export const CLOUD_LAST_UPLOAD_KEY = 'qinghe-clinic-cloud-last-upload-v1';
export const CLOUD_KEEP_ARCHIVES = 5;
export const CLOUD_MAX_ARCHIVE_BYTES = 10 * 1024 * 1024;
export const CLOUD_MIN_UPLOAD_INTERVAL_MS = 61_000;

export type CloudErrorCode =
 | 'unsupported'
 | 'identity-mismatch'
 | 'empty-local'
 | 'conflict'
 | 'rate-limit'
 | 'too-large'
 | 'write-failed'
 | 'verify-failed'
 | 'read-failed'
 | 'invalid-archive'
 | 'same-progress';

export class CloudSaveError extends Error {
 readonly code: CloudErrorCode;
 readonly details: Record<string, unknown>;
 constructor(code: CloudErrorCode, message: string, details: Record<string, unknown> = {}) {
  super(message);
  this.name = 'CloudSaveError';
  this.code = code;
  this.details = details;
 }
}

export type CloudStorageLike = {
 getItem(key: string): string | null;
 setItem(key: string, value: string): void;
};

export type CloudArchiveMeta = {
 uuid: string;
 fileId: string;
 name: string;
 summary: string;
 extra: string;
 playtime?: number;
 saveSize?: number;
 coverSize?: number;
 createdTime?: number;
 modifiedTime?: number;
};

export type CloudUploadInput = {
 name: string;
 summary: string;
 extra: string;
 playtime: number;
 raw: string;
};

export type CloudSaveHost = {
 /** Stable TapTap account identity when the host exposes one; null otherwise. */
 identity(): Promise<string | null>;
 listArchives(): Promise<CloudArchiveMeta[]>;
 uploadArchive(input: CloudUploadInput): Promise<{ uuid: string; fileId: string }>;
 downloadArchive(archive: { uuid: string; fileId: string }): Promise<string>;
 deleteArchive?(uuid: string): Promise<void>;
};

export type CloudSaveDeps = {
 host: CloudSaveHost;
 storage: CloudStorageLike;
 now?: () => number;
};

export type CloudSaveEnvelope = {
 app: 'qinghe-clinic';
 format: 1;
 savedAt: number;
 identity: string | null;
 day: number;
 cash: number;
 caseCount: number;
 revision: number;
 clinicId: string | null;
 payloadHash: string;
 payloadBytes: number;
 payload: string;
};

export type SavePreview = {
 source: 'local' | 'cloud';
 day: number;
 cash: number;
 caseCount: number;
 savedAt: number | null;
 revision: number;
};

export type CloudArchiveInfo = {
 meta: CloudArchiveMeta;
 preview: SavePreview;
 fingerprint: string;
 savedAt: number;
 payloadBytes: number;
};

export type CloudUploadResult = {
 archive: CloudArchiveInfo;
 verified: true;
 pruned: number;
};

export type CloudRestoreResult = {
 game: Game;
 raw: string;
 preview: SavePreview;
 sameAsLocal: boolean;
};

export type CloudCapability = { supported: boolean; reason: string };

/** FNV-1a 32-bit fingerprint. Used for change detection, not for security. */
export function hashText(text: string): string {
 let hash = 0x811c9dc5;
 for (let index = 0; index < text.length; index += 1) {
  hash ^= text.charCodeAt(index);
  hash = Math.imul(hash, 0x01000193) >>> 0;
 }
 return hash.toString(16).padStart(8, '0') + '-' + text.length.toString(16);
}

export function byteLength(text: string): number {
 return new TextEncoder().encode(text).byteLength;
}

function nowOf(deps: CloudSaveDeps): number {
 return (deps.now ?? Date.now)();
}

export function detectCloudSaveCapability(hostWindow: unknown): CloudCapability {
 const tap = (hostWindow as { tap?: Record<string, unknown> } | null)?.tap;
 if (!tap) return { supported: false, reason: 'not-tap-host' };
 if (typeof tap.getCloudSaveManager !== 'function') return { supported: false, reason: 'no-cloud-save-api' };
 if (typeof tap.getFileSystemManager !== 'function') return { supported: false, reason: 'no-file-system' };
 const env = tap.env as { USER_DATA_PATH?: unknown } | undefined;
 if (!env || typeof env.USER_DATA_PATH !== 'string' || !env.USER_DATA_PATH) return { supported: false, reason: 'no-user-data-path' };
 return { supported: true, reason: 'ok' };
}

export function describeCloudCapability(capability: CloudCapability): string {
 if (capability.supported) return '当前 TapTap 小游戏宿主支持云存档。';
 switch (capability.reason) {
  case 'not-tap-host': return '当前不是 TapTap 小游戏宿主（普通浏览器或 H5 自测地址）。本地存档照常可用。';
  case 'no-cloud-save-api': return '当前 TapTap 宿主基础库没有云存档接口（需基础库 2.0.0 及以上）。本地存档照常可用。';
  case 'no-file-system': return '当前 TapTap 宿主没有提供文件系统能力，无法准备云存档文件。本地存档照常可用。';
  default: return '当前 TapTap 宿主未提供云存档所需的用户目录。本地存档照常可用。';
 }
}

export function readCloudAccountBinding(storage: CloudStorageLike): string | null {
 try { return storage.getItem(CLOUD_ACCOUNT_BINDING_KEY); } catch { return null; }
}

function writeCloudAccountBinding(storage: CloudStorageLike, identity: string): void {
 storage.setItem(CLOUD_ACCOUNT_BINDING_KEY, identity);
 if (storage.getItem(CLOUD_ACCOUNT_BINDING_KEY) !== identity) throw new CloudSaveError('write-failed', '账号绑定未能核实，请稍后再试。');
}

/** Explicit player action: bind cloud operations to the account currently logged in. */
export function rebindCloudAccount(storage: CloudStorageLike, identity: string | null): void {
 if (!identity) return;
 writeCloudAccountBinding(storage, identity);
 try { storage.setItem(CLOUD_LAST_UPLOAD_KEY, ''); } catch { /* throttle is only a courtesy guard */ }
}

function assertCloudIdentity(storage: CloudStorageLike, identity: string | null, rebind: boolean): void {
 if (!identity) return;
 const bound = readCloudAccountBinding(storage);
 if (bound === null || rebind) {
  writeCloudAccountBinding(storage, identity);
  return;
 }
 if (bound !== identity) {
  throw new CloudSaveError('identity-mismatch', '检测到当前 TapTap 账号与上次绑定的账号不同，已暂停云端读写。请确认使用哪个账号的存档后再操作。', { boundIdentity: hashText(bound), currentIdentity: hashText(identity) });
 }
}

export function buildCloudEnvelope(raw: string, game: Game, identity: string | null, savedAt: number): CloudSaveEnvelope {
 if (!restoreSave(raw)) throw new CloudSaveError('empty-local', '本地存档还没有通过校验，暂不上传。');
 return {
  app: 'qinghe-clinic',
  format: CLOUD_SAVE_FORMAT,
  savedAt,
  identity: identity ? hashText(identity) : null,
  day: game.day,
  cash: game.cash,
  caseCount: game.visits.length,
  revision: game.revision,
  clinicId: game.comicClinicId ?? null,
  payloadHash: hashText(raw),
  payloadBytes: byteLength(raw),
  payload: raw,
 };
}

export function serializeCloudEnvelope(envelope: CloudSaveEnvelope): string {
 return JSON.stringify(envelope);
}

export function parseCloudEnvelope(serialized: string): { envelope: CloudSaveEnvelope; game: Game } {
 let value: unknown;
 try { value = JSON.parse(serialized); } catch { throw new CloudSaveError('invalid-archive', '云端文件不是有效的存档格式。'); }
 const envelope = value as Partial<CloudSaveEnvelope> | null;
 if (!envelope || envelope.app !== 'qinghe-clinic' || envelope.format !== CLOUD_SAVE_FORMAT || typeof envelope.payload !== 'string') {
  throw new CloudSaveError('invalid-archive', '云端文件不是《中医练习生》的云存档。');
 }
 if (envelope.payloadHash !== hashText(envelope.payload)) throw new CloudSaveError('invalid-archive', '云端存档校验不一致，已拒绝恢复。');
 const game = restoreSave(envelope.payload);
 if (!game) throw new CloudSaveError('invalid-archive', '云端存档内容未能通过游戏校验，已拒绝恢复。');
 return { envelope: envelope as CloudSaveEnvelope, game };
}

function sameProgressState(left: Game, right: Game): boolean {
 return left.day === right.day
  && left.period === right.period
  && left.cash === right.cash
  && left.xp === right.xp
  && left.visits.length === right.visits.length
  && left.ledger.length === right.ledger.length
  && left.transactions.length === right.transactions.length;
}

export function previewFromGame(game: Game, source: 'local' | 'cloud', savedAt: number | null = null): SavePreview {
 return { source, day: game.day, cash: game.cash, caseCount: game.visits.length, savedAt, revision: game.revision };
}

export function previewText(preview: SavePreview): string {
 return `第${preview.day}日 · ${preview.cash}文 · ${preview.caseCount}份病案 · 来源：${preview.source === 'cloud' ? '云端' : '本地'}`;
}

type ArchiveExtra = {
 app?: unknown;
 format?: unknown;
 savedAt?: unknown;
 day?: unknown;
 cash?: unknown;
 caseCount?: unknown;
 revision?: unknown;
 payloadHash?: unknown;
 payloadBytes?: unknown;
 identity?: unknown;
};

function parseArchiveExtra(meta: CloudArchiveMeta, currentIdentity: string | null): CloudArchiveInfo | null {
 let extra: ArchiveExtra;
 try { extra = JSON.parse(meta.extra) as ArchiveExtra; } catch { return null; }
 if (!extra || extra.app !== 'qinghe-clinic' || extra.format !== CLOUD_SAVE_FORMAT) return null;
 if (currentIdentity && typeof extra.identity === 'string' && extra.identity !== hashText(currentIdentity)) return null;
 const preview: SavePreview = {
  source: 'cloud',
  day: Number.isFinite(extra.day) ? Number(extra.day) : 0,
  cash: Number.isFinite(extra.cash) ? Number(extra.cash) : 0,
  caseCount: Number.isFinite(extra.caseCount) ? Number(extra.caseCount) : 0,
  savedAt: Number.isFinite(extra.savedAt) ? Number(extra.savedAt) : null,
  revision: Number.isFinite(extra.revision) ? Number(extra.revision) : 0,
 };
 return {
  meta,
  preview,
  fingerprint: typeof extra.payloadHash === 'string' ? extra.payloadHash : '',
  savedAt: preview.savedAt ?? 0,
  payloadBytes: Number.isFinite(extra.payloadBytes) ? Number(extra.payloadBytes) : 0,
 };
}

function mapHostError(error: unknown): CloudSaveError {
 if (error instanceof CloudSaveError) return error;
 const errno = (error as { errno?: unknown } | null)?.errno;
 if (errno === 400001) return new CloudSaveError('rate-limit', '云存档上传过于频繁：TapTap 限制每分钟最多上传一次，请稍后再试。');
 const message = error instanceof Error && error.message ? error.message : '云存档操作失败，本地进度已保留。';
 return new CloudSaveError('write-failed', message);
}

async function listCloudArchivesWithIdentity(deps: CloudSaveDeps, identity: string | null, rebind: boolean): Promise<CloudArchiveInfo[]> {
 assertCloudIdentity(deps.storage, identity, rebind);
 let metas: CloudArchiveMeta[];
 try { metas = await deps.host.listArchives(); }
 catch (error) { throw mapHostError(error); }
 return metas
  .map(meta => parseArchiveExtra(meta, identity))
  .filter((info): info is CloudArchiveInfo => info !== null)
  .sort((left, right) => right.savedAt - left.savedAt);
}

/** Read cloud metadata only; never writes local or cloud state. */
export async function listCloudArchives(deps: CloudSaveDeps, options: { rebindAccount?: boolean } = {}): Promise<CloudArchiveInfo[]> {
 const identity = await deps.host.identity();
 return listCloudArchivesWithIdentity(deps, identity, options.rebindAccount === true);
}

function readLastUpload(storage: CloudStorageLike): { at: number; identity: string | null } | null {
 try {
  const raw = storage.getItem(CLOUD_LAST_UPLOAD_KEY);
  if (!raw) return null;
  const value = JSON.parse(raw) as { at?: unknown; identity?: unknown };
  if (!Number.isFinite(value.at)) return null;
  return { at: Number(value.at), identity: typeof value.identity === 'string' ? value.identity : null };
 } catch { return null; }
}

function persistLastUpload(storage: CloudStorageLike, at: number, identity: string | null): void {
 try {
  storage.setItem(CLOUD_LAST_UPLOAD_KEY, JSON.stringify({ at, identity: identity ? hashText(identity) : null }));
 } catch { /* a throttling failure must not invalidate a verified upload */ }
}

export type CloudUploadOptions = {
 /** Exact bytes currently considered the local main save. Null means "no local progress". */
 raw: string | null;
 game: Game;
 /** Explicit player confirmation after a different-branch preview. */
 confirmDifferentBranch?: boolean;
 rebindAccount?: boolean;
};

/**
 * Manual cloud backup of the current local progress. Never runs automatically,
 * never uploads when the local save is empty, and only reports success after a
 * read-back verification.
 */
export async function uploadCloudSave(deps: CloudSaveDeps, options: CloudUploadOptions): Promise<CloudUploadResult> {
 const raw = options.raw;
 if (!raw) throw new CloudSaveError('empty-local', '本地还没有已保存的进度，不能覆盖已有云存档。请先完成一次本地保存。');
 const game = restoreSave(raw);
 if (!game) throw new CloudSaveError('empty-local', '本地存档尚未通过校验，暂不上传。');
 const identity = await deps.host.identity();
 assertCloudIdentity(deps.storage, identity, options.rebindAccount === true);
 const now = nowOf(deps);
 const envelope = buildCloudEnvelope(raw, game, identity, now);
 const serialized = serializeCloudEnvelope(envelope);
 if (byteLength(serialized) > CLOUD_MAX_ARCHIVE_BYTES) {
  throw new CloudSaveError('too-large', '云端单档上限为 10MB，本次存档过大，请先导出本地文件保管。');
 }
 const existing = await listCloudArchivesWithIdentity(deps, identity, false);
 const latest = existing[0] ?? null;
 if (latest && latest.fingerprint && latest.fingerprint !== envelope.payloadHash && !options.confirmDifferentBranch) {
  throw new CloudSaveError('conflict', '云端已有另一份不同进度的存档。请先核对云端与本地进度，再决定是否上传为新快照。', {
   cloud: latest.preview,
   local: previewFromGame(game, 'local', now),
  });
 }
 const previousUpload = readLastUpload(deps.storage);
 if (previousUpload && now - previousUpload.at >= 0 && now - previousUpload.at < CLOUD_MIN_UPLOAD_INTERVAL_MS) {
  if (!previousUpload.identity || !identity || previousUpload.identity === hashText(identity)) {
   throw new CloudSaveError('rate-limit', '云存档每分钟只能上传一次，已保留本地进度，请稍后再试。', { retryAfterMs: CLOUD_MIN_UPLOAD_INTERVAL_MS - (now - previousUpload.at) });
  }
 }
 const name = CLOUD_ARCHIVE_PREFIX + Math.floor(now / 1000);
 const summary = `第${game.day}日 · ${game.cash}文 · ${game.visits.length}份病案`;
 let created: { uuid: string; fileId: string };
 try {
  created = await deps.host.uploadArchive({ name, summary, extra: JSON.stringify({
   app: 'qinghe-clinic',
   format: CLOUD_SAVE_FORMAT,
   savedAt: now,
   day: game.day,
   cash: game.cash,
   caseCount: game.visits.length,
   revision: game.revision,
   payloadHash: envelope.payloadHash,
   payloadBytes: envelope.payloadBytes,
   identity: envelope.identity,
  }), playtime: 0, raw: serialized });
 } catch (error) {
  throw mapHostError(error);
 }
 // Success is only reported after downloading the archive again and matching bytes.
 let downloaded: string;
 try { downloaded = await deps.host.downloadArchive(created); }
 catch { throw new CloudSaveError('verify-failed', '云端存档写入后未能读回核实，本次不标记同步成功；本地进度已保留。'); }
 let verifiedEnvelope: CloudSaveEnvelope;
 try { verifiedEnvelope = parseCloudEnvelope(downloaded).envelope; }
 catch { throw new CloudSaveError('verify-failed', '云端读回的文件校验未通过，本次不标记同步成功；本地进度已保留。'); }
 if (verifiedEnvelope.payload !== raw || verifiedEnvelope.payloadHash !== envelope.payloadHash) {
  throw new CloudSaveError('verify-failed', '云端读回的进度与本次上传不一致，本次不标记同步成功；本地进度已保留。');
 }
 persistLastUpload(deps.storage, now, identity);
 const archive: CloudArchiveInfo = {
  meta: { uuid: created.uuid, fileId: created.fileId, name, summary, extra: JSON.stringify({ app: 'qinghe-clinic', format: CLOUD_SAVE_FORMAT, savedAt: now, day: game.day, cash: game.cash, caseCount: game.visits.length, revision: game.revision, payloadHash: envelope.payloadHash, payloadBytes: envelope.payloadBytes, identity: envelope.identity }), saveSize: byteLength(serialized) },
  preview: previewFromGame(game, 'cloud', now),
  fingerprint: envelope.payloadHash,
  savedAt: now,
  payloadBytes: envelope.payloadBytes,
 };
 const pruned = await pruneCloudArchives(deps, identity, [created.uuid]);
 return { archive, verified: true, pruned };
}

/**
 * Keep the newest CLOUD_KEEP_ARCHIVES cloud snapshots after a verified upload.
 * Deletion only happens after the new archive is confirmed readable; failures
 * are ignored because old archives are a safety net, not a space emergency.
 */
async function pruneCloudArchives(deps: CloudSaveDeps, identity: string | null, keepUuids: string[]): Promise<number> {
 if (!deps.host.deleteArchive) return 0;
 let all: CloudArchiveInfo[];
 try { all = await listCloudArchivesWithIdentity(deps, identity, false); } catch { return 0; }
 const sorted = [...all].sort((left, right) => right.savedAt - left.savedAt);
 const keep = new Set(keepUuids);
 let pruned = 0;
 for (const info of sorted) {
  if (keep.has(info.meta.uuid)) continue;
  if (keep.size >= CLOUD_KEEP_ARCHIVES) {
   try { await deps.host.deleteArchive(info.meta.uuid); pruned += 1; }
   catch { /* keep the old archive if deletion fails */ }
   continue;
  }
  keep.add(info.meta.uuid);
 }
 return pruned;
}

/**
 * Download and validate a cloud archive for an explicit restore flow. This is
 * read-only: the caller archives the current local save first and applies the
 * returned payload with its normal save transaction.
 */
export async function loadCloudSaveForRestore(
 deps: CloudSaveDeps,
 archive: CloudArchiveInfo,
 options: { localRaw?: string | null; rebindAccount?: boolean } = {},
): Promise<CloudRestoreResult> {
 const identity = await deps.host.identity();
 assertCloudIdentity(deps.storage, identity, options.rebindAccount === true);
 let downloaded: string;
 try { downloaded = await deps.host.downloadArchive({ uuid: archive.meta.uuid, fileId: archive.meta.fileId }); }
 catch (error) {
  if (error instanceof CloudSaveError) throw error;
  throw new CloudSaveError('read-failed', '云端存档下载失败，本地进度没有改变，可以重试。');
 }
 const { envelope, game } = parseCloudEnvelope(downloaded);
 const localRaw = options.localRaw ?? null;
 const localGame = localRaw ? restoreSave(localRaw) : null;
 const sameAsLocal = localRaw !== null && (hashText(localRaw) === envelope.payloadHash || (!!localGame && sameProgressState(localGame, game)));
 return {
  game,
  raw: envelope.payload,
  preview: previewFromGame(game, 'cloud', envelope.savedAt),
  sameAsLocal,
 };
}

export function describeCloudError(error: unknown): string {
 if (error instanceof CloudSaveError) return error.message;
 if (error instanceof Error && error.message) return error.message;
 return '云存档操作失败，本地进度已保留。';
}

type TapLike = {
 getCloudSaveManager?: () => unknown;
 getFileSystemManager?: () => unknown;
 env?: { USER_DATA_PATH?: string };
 getUserInfo?: (options: Record<string, unknown>) => void;
};

type TapManager = Record<string, (options: Record<string, unknown>) => void>;

function callTap<T>(manager: TapManager, method: string, params: Record<string, unknown>): Promise<T> {
 return new Promise<T>((resolve, reject) => {
  const callback = manager[method];
  if (typeof callback !== 'function') { reject(new Error('该 TapTap 宿主不支持 ' + method)); return; }
  const timer = setTimeout(() => reject(new Error('云存档操作超时，请检查网络后重试。')), 20_000);
  const finish = (fn: () => void) => { clearTimeout(timer); fn(); };
  try {
   callback.call(manager, {
    ...params,
    success: (result: T) => finish(() => resolve(result)),
    fail: (error: { errMsg?: string; errno?: number } | undefined) => finish(() => reject(Object.assign(new Error(error?.errMsg ?? 'TapTap 云存档调用失败'), { errno: error?.errno }))),
   });
  } catch (error) {
   finish(() => reject(error));
  }
 });
}

type FileSystemManager = Record<string, (options: Record<string, unknown>) => void>;

function writeTapFile(fs: FileSystemManager, filePath: string, data: string): Promise<void> {
 return new Promise<void>((resolve, reject) => {
  try {
   fs.writeFile({
    filePath,
    data,
    encoding: 'utf8',
    success: () => resolve(),
    fail: (error: { errMsg?: string } | undefined) => reject(new Error(error?.errMsg ?? '写入云存档临时文件失败')),
   });
  } catch (error) { reject(error); }
 });
}

function readTapFile(fs: FileSystemManager, filePath: string): Promise<string> {
 return new Promise<string>((resolve, reject) => {
  try {
   fs.readFile({
    filePath,
    encoding: 'utf8',
    success: (result: { data?: unknown }) => resolve(typeof result?.data === 'string' ? result.data : String(result?.data ?? '')),
    fail: (error: { errMsg?: string } | undefined) => reject(new Error(error?.errMsg ?? '读取云存档临时文件失败')),
   });
  } catch (error) { reject(error); }
 });
}

function sanitizePathSegment(value: string): string {
 return value.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 60);
}

/**
 * Wrap the host-provided TapTap globals. Returns null when the capability is
 * missing so callers can keep the local-only experience.
 */
export function createTapCloudSaveHost(hostWindow: unknown): CloudSaveHost | null {
 const capability = detectCloudSaveCapability(hostWindow);
 if (!capability.supported) return null;
 const tap = (hostWindow as { tap: TapLike }).tap;
 const manager = tap.getCloudSaveManager?.() as TapManager | undefined;
 const fs = tap.getFileSystemManager?.() as FileSystemManager | undefined;
 const basePath = String(tap.env?.USER_DATA_PATH ?? '').replace(/\/+$/, '');
 if (!manager || !fs || !basePath) return null;
 let identityPromise: Promise<string | null> | null = null;
 const identity = () => {
  identityPromise ??= new Promise<string | null>(resolve => {
   if (typeof tap.getUserInfo !== 'function') { resolve(null); return; }
   try {
    tap.getUserInfo({
     withCredentials: false,
     success: (result: { userInfo?: Record<string, unknown> }) => {
      const info = result?.userInfo ?? {};
      const candidate = info.openId ?? info.openid ?? info.unionId ?? info.unionid ?? info.userId ?? info.userID;
      resolve(typeof candidate === 'string' && candidate ? candidate : null);
     },
     fail: () => resolve(null),
    });
   } catch { resolve(null); }
  });
  return identityPromise;
 };
 let sequence = 0;
 const uniquePath = (prefix: string) => `${basePath}/${prefix}_${Date.now()}_${(sequence += 1)}.json`;
 return {
  identity,
  async listArchives() {
   const result = await callTap<{ saves?: CloudArchiveMeta[] }>(manager, 'getArchiveList', {});
   return Array.isArray(result?.saves) ? result.saves : [];
  },
  async uploadArchive(input) {
   const filePath = uniquePath('qinghe_cloud');
   await writeTapFile(fs, filePath, input.raw);
   const result = await callTap<{ uuid?: string; fileId?: string }>(manager, 'createArchive', {
    archiveMetaData: {
     name: sanitizePathSegment(input.name),
     summary: input.summary.slice(0, 480),
     extra: input.extra.slice(0, 980),
     playtime: Math.max(0, Math.floor(input.playtime)),
    },
    archiveFilePath: filePath,
   });
   if (!result?.uuid || !result?.fileId) throw new Error('云存档创建结果缺少 uuid/fileId');
   return { uuid: result.uuid, fileId: result.fileId };
  },
  async downloadArchive(archive) {
   const targetFilePath = uniquePath('qinghe_cloud_read');
   const result = await callTap<{ filePath?: string }>(manager, 'getArchiveData', {
    archiveUUID: archive.uuid,
    archiveFileId: archive.fileId,
    targetFilePath,
   });
   return readTapFile(fs, result?.filePath ?? targetFilePath);
  },
  async deleteArchive(uuid) {
   await callTap(manager, 'deleteArchive', { archiveUUID: uuid });
  },
 };
}

export function getTapCloudSaveHost(): CloudSaveHost | null {
 if (typeof window === 'undefined') return null;
 return createTapCloudSaveHost(window);
}
