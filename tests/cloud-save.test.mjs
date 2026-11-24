import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, emptyStock, restoreSave, saveGame, SAVE_KEY } from '../qa/test-build/model.js';
import {
 CLOUD_LAST_UPLOAD_KEY,
 CLOUD_MIN_UPLOAD_INTERVAL_MS,
 CloudSaveError,
 buildCloudEnvelope,
 createTapCloudSaveHost,
 describeCloudCapability,
 detectCloudSaveCapability,
 hashText,
 listCloudArchives,
 loadCloudSaveForRestore,
 previewFromGame,
 previewText,
 readCloudAccountBinding,
 rebindCloudAccount,
 uploadCloudSave,
} from '../qa/test-build/cloud-save.js';

function createMemoryStorage() {
 const map = new Map();
 return {
  getItem: key => (map.has(key) ? map.get(key) : null),
  setItem: (key, value) => map.set(key, String(value)),
  removeItem: key => map.delete(key),
  _map: map,
 };
}

function makeVisit(id) {
 return { id, caseId: 'clinic-qinghe', day: 1, clues: [], guess: 0, correct: true, route: 'observe', formula: '', recipe: emptyStock(), targets: [], shots: [], income: 0, cost: 0, xp: 0, note: '' };
}

function gameWith({ day = 4, cash = 180, visits = 2, revision = 5 } = {}) {
 const game = createGame();
 game.day = day;
 game.cash = cash;
 game.revision = revision;
 game.visits = Array.from({ length: visits }, (_, index) => makeVisit('visit-' + index));
 return game;
}

function createMockHost({ identity = 'tap-user-a', now = () => Date.now() } = {}) {
 const archives = new Map();
 const state = { failUpload: false, failList: false, corruptDownload: false, uploads: 0 };
 const clock = now;
 let seq = 0;
 return {
  state,
  archives,
  now,
  async identity() { return identity; },
  setIdentity(value) { identity = value; },
  async listArchives() {
   if (state.failList) throw new Error('mock list failed');
   return [...archives.values()].map(entry => ({ ...entry.meta }));
  },
  async uploadArchive(input) {
   if (state.failUpload) throw new Error('mock upload failed');
   state.uploads += 1;
   const uuid = 'uuid-' + (++seq);
   const fileId = 'file-' + seq;
   const meta = {
    uuid,
    fileId,
    name: input.name,
    summary: input.summary,
    extra: input.extra,
    playtime: input.playtime,
    saveSize: input.raw.length,
    createdTime: Math.floor(now() / 1000),
    modifiedTime: Math.floor(now() / 1000),
   };
   archives.set(uuid, { meta, raw: input.raw });
   return { uuid, fileId };
  },
  async downloadArchive({ uuid }) {
   const entry = archives.get(uuid);
   if (!entry) throw new Error('mock archive missing');
   return state.corruptDownload ? entry.raw.slice(0, Math.max(10, entry.raw.length - 3)) : entry.raw;
  },
  async deleteArchive(uuid) { archives.delete(uuid); },
 };
}

function depsOf(host, storage) {
 return { host, storage, now: host.now };
}

function rawOf(game) {
 return JSON.stringify(game);
}

test('云存档能力检测：无 TapTap 宿主时保留本地玩法，不抛错', () => {
 const capability = detectCloudSaveCapability({});
 assert.equal(capability.supported, false);
 assert.equal(capability.reason, 'not-tap-host');
 assert.match(describeCloudCapability(capability), /本地存档照常可用/);
 assert.equal(createTapCloudSaveHost({}), null);

 const partial = detectCloudSaveCapability({ tap: { getCloudSaveManager: () => ({}) } });
 assert.equal(partial.supported, false);
 assert.equal(partial.reason, 'no-file-system');
});

test('上传后必须下载读回核实才报成功，预览含游戏日期、铜钱、病案数与来源', async () => {
 const host = createMockHost();
 const storage = createMemoryStorage();
 const game = gameWith({ day: 7, cash: 321, visits: 3 });
 const result = await uploadCloudSave(depsOf(host, storage), { raw: rawOf(game), game });
 assert.equal(result.verified, true);
 assert.equal(result.archive.preview.day, 7);
 assert.equal(result.archive.preview.cash, 321);
 assert.equal(result.archive.preview.caseCount, 3);
 assert.equal(result.archive.preview.source, 'cloud');
 assert.match(previewText(result.archive.preview), /第7日 · 321文 · 3份病案 · 来源：云端/);
 assert.equal(host.archives.size, 1);
 assert.equal(dataEnvelopeIsValid(result.archive.meta.extra), true);
 assert.equal(readCloudAccountBinding(storage), 'tap-user-a', '首次云端操作需要绑定当前账号');
});

function dataEnvelopeIsValid(extra) {
 try {
  const value = JSON.parse(extra);
  return value.app === 'qinghe-clinic' && value.format === 1 && typeof value.payloadHash === 'string';
 } catch { return false; }
}

test('空本地或无效本地不覆盖已有云档', async () => {
 const host = createMockHost();
 const storage = createMemoryStorage();
 const game = gameWith({ day: 2, cash: 144, visits: 0 });
 await uploadCloudSave(depsOf(host, storage), { raw: rawOf(game), game });
 const before = host.archives.size;
 await assert.rejects(() => uploadCloudSave(depsOf(host, storage), { raw: null, game }), error => error instanceof CloudSaveError && error.code === 'empty-local');
 await assert.rejects(() => uploadCloudSave(depsOf(host, storage), { raw: '{broken', game }), error => error instanceof CloudSaveError && error.code === 'empty-local');
 assert.equal(host.archives.size, before, '空本地不得写入云端');
});

test('云端写入成功但读回不一致时不标记同步成功，本地进度不受影响', async () => {
 const host = createMockHost();
 host.state.corruptDownload = true;
 const storage = createMemoryStorage();
 const raw = rawOf(gameWith({ day: 5, cash: 210 }));
 await assert.rejects(
  () => uploadCloudSave(depsOf(host, storage), { raw, game: restoreSave(raw) }),
  error => error instanceof CloudSaveError && error.code === 'verify-failed',
 );
 assert.equal(storage.getItem(CLOUD_LAST_UPLOAD_KEY), null, '未核实前不得记录上传成功时间');
});

test('云端失败保留本地进度，恢复后可重试成功', async () => {
 const host = createMockHost();
 host.state.failUpload = true;
 const storage = createMemoryStorage();
 const raw = rawOf(gameWith({ day: 6, cash: 200 }));
 await assert.rejects(
  () => uploadCloudSave(depsOf(host, storage), { raw, game: restoreSave(raw) }),
  error => error instanceof CloudSaveError && error.code === 'write-failed',
 );
 assert.equal(raw, JSON.stringify(restoreSave(raw)), '本地字节未被修改');
 host.state.failUpload = false;
 const result = await uploadCloudSave(depsOf(host, storage), { raw, game: restoreSave(raw) });
 assert.equal(result.verified, true);
});

test('本地与云端不同分支时先给双端预览并要求显式选择，保留本地不改云端，确认上传新增快照', async () => {
 let clock = 500_000;
 const host = createMockHost({ now: () => clock });
 const storage = createMemoryStorage();
 const cloudGame = gameWith({ day: 9, cash: 400, visits: 4, revision: 9 });
 await uploadCloudSave(depsOf(host, storage), { raw: rawOf(cloudGame), game: cloudGame });
 const cloudArchiveRaw = host.archives.size;

 const localGame = gameWith({ day: 3, cash: 120, visits: 1, revision: 2 });
 await assert.rejects(
  () => uploadCloudSave(depsOf(host, storage), { raw: rawOf(localGame), game: localGame }),
  error => {
   assert.equal(error instanceof CloudSaveError, true);
   assert.equal(error.code, 'conflict');
   assert.equal(error.details.cloud.day, 9);
   assert.equal(error.details.cloud.cash, 400);
   assert.equal(error.details.cloud.caseCount, 4);
   assert.equal(error.details.cloud.source, 'cloud');
   assert.equal(error.details.local.day, 3);
   assert.equal(error.details.local.cash, 120);
   assert.equal(error.details.local.source, 'local');
   return true;
  },
 );
 assert.equal(host.archives.size, cloudArchiveRaw, '取消时必须保留云端分支，不上传也不覆盖');

 clock += CLOUD_MIN_UPLOAD_INTERVAL_MS;
 const confirmed = await uploadCloudSave(depsOf(host, storage), { raw: rawOf(localGame), game: localGame, confirmDifferentBranch: true });
 assert.equal(confirmed.verified, true);
 assert.equal(host.archives.size, 2, '确认上传后新增云端快照，旧档保留');
 assert.equal([...host.archives.values()].some(entry => entry.meta.extra.includes(hashText(rawOf(cloudGame)))), true);
});

test('云端恢复先下载校验，恢复后可写回本地并退出重进恢复', async () => {
 const host = createMockHost();
 const storage = createMemoryStorage();
 const cloudGame = gameWith({ day: 12, cash: 500, visits: 5, revision: 20 });
 await uploadCloudSave(depsOf(host, storage), { raw: rawOf(cloudGame), game: cloudGame });
 const [archive] = await listCloudArchives(depsOf(host, storage));
 const localGame = gameWith({ day: 4, cash: 160, visits: 1, revision: 3 });
 const localRaw = rawOf(localGame);

 const loaded = await loadCloudSaveForRestore(depsOf(host, storage), archive, { localRaw });
 assert.equal(loaded.sameAsLocal, false);
 assert.equal(loaded.game.day, 12);
 assert.equal(loaded.game.cash, 500);
 assert.equal(loaded.preview.source, 'cloud');

 // The caller archives the local save first, then applies the cloud payload as a normal commit.
 const localStore = createMemoryStorage();
 localStore.setItem(SAVE_KEY, localRaw);
 saveGame(localStore, loaded.game, localRaw);
 const reopened = restoreSave(localStore.getItem(SAVE_KEY));
 assert.equal(reopened.day, 12);
 assert.equal(reopened.cash, 500);
 assert.equal(reopened.visits.length, 5);

 const sameAgain = await loadCloudSaveForRestore(depsOf(host, storage), archive, { localRaw: localStore.getItem(SAVE_KEY) });
 assert.equal(sameAgain.sameAsLocal, true, '同一进度不应提示重复恢复');
});

test('切换 TapTap 账号后暂停云端读写，显式重新绑定后恢复（不删除任何存档）', async () => {
 const host = createMockHost();
 const storage = createMemoryStorage();
 const game = gameWith({ day: 8, cash: 260 });
 await uploadCloudSave(depsOf(host, storage), { raw: rawOf(game), game });
 assert.equal(readCloudAccountBinding(storage), 'tap-user-a');
 const archiveCount = host.archives.size;

 host.setIdentity('tap-user-b');
 await assert.rejects(
  () => listCloudArchives(depsOf(host, storage)),
  error => error instanceof CloudSaveError && error.code === 'identity-mismatch',
 );
 assert.equal(host.archives.size, archiveCount);

 rebindCloudAccount(storage, 'tap-user-b');
 assert.equal(readCloudAccountBinding(storage), 'tap-user-b');
 const visible = await listCloudArchives(depsOf(host, storage));
 assert.deepEqual(visible, [], '其他账号的云端存档不可见，也不会被读取或覆盖');
 assert.equal(host.archives.size, archiveCount);
});

test('上传限频：61 秒内第二次上传被拒绝且不写云端，时间推进后允许', async () => {
 let clock = 1_000_000;
 const host = createMockHost({ now: () => clock });
 const storage = createMemoryStorage();
 const game = gameWith({ day: 2, cash: 150 });
 await uploadCloudSave(depsOf(host, storage), { raw: rawOf(game), game: game });
 assert.equal(host.state.uploads, 1);
 clock += 10_000;
 await assert.rejects(
  () => uploadCloudSave(depsOf(host, storage), { raw: rawOf(game), game: game }),
  error => error instanceof CloudSaveError && error.code === 'rate-limit',
 );
 assert.equal(host.state.uploads, 1, '限频期间不得调用云端上传');
 clock += CLOUD_MIN_UPLOAD_INTERVAL_MS;
 const changed = gameWith({ day: 3, cash: 170 });
 const later = await uploadCloudSave(depsOf(host, storage), { raw: rawOf(changed), game: changed, confirmDifferentBranch: true });
 assert.equal(later.verified, true);
 assert.equal(host.state.uploads, 2);
});

test('超过 10MB 的存档拒绝上传，本地原档与云端均不变', async () => {
 const host = createMockHost();
 const storage = createMemoryStorage();
 const big = createGame();
 big.ledger = Array.from({ length: 700 }, (_, index) => ({ id: 'ledger-' + index, title: 'x'.repeat(16000), amount: 0, day: 1, kind: '采购' }));
 const raw = JSON.stringify(big);
 assert.ok(raw.length > 10 * 1024 * 1024);
 const before = host.archives.size;
 await assert.rejects(
  () => uploadCloudSave(depsOf(host, storage), { raw, game: big }),
  error => error instanceof CloudSaveError && error.code === 'too-large',
 );
 assert.equal(host.archives.size, before);
 assert.equal(raw, JSON.stringify(big));
});

test('云端文件损坏或校验和篡改时拒绝恢复，本地进度不变', async () => {
 const host = createMockHost();
 const storage = createMemoryStorage();
 const game = gameWith({ day: 5, cash: 230 });
 await uploadCloudSave(depsOf(host, storage), { raw: rawOf(game), game });
 const [archive] = await listCloudArchives(depsOf(host, storage));
 const entry = host.archives.get(archive.meta.uuid);
 const envelope = JSON.parse(entry.raw);
 envelope.payload = JSON.stringify({ ...game, cash: 999999 });
 entry.raw = JSON.stringify(envelope);
 const localRaw = rawOf(gameWith({ day: 1, cash: 144, visits: 0 }));
 await assert.rejects(
  () => loadCloudSaveForRestore(depsOf(host, storage), archive, { localRaw }),
  error => error instanceof CloudSaveError && error.code === 'invalid-archive',
 );
 assert.equal(localRaw, rawOf(gameWith({ day: 1, cash: 144, visits: 0 })));
});

test('云端快照保留有界：成功新增后才淘汰过量旧快照', async () => {
 let clock = 2_000_000;
 const host = createMockHost({ now: () => clock });
 const storage = createMemoryStorage();
 for (let index = 0; index < 7; index += 1) {
  const game = gameWith({ day: 2 + index, cash: 150 + index * 10, revision: index + 1 });
  await uploadCloudSave(depsOf(host, storage), { raw: rawOf(game), game, confirmDifferentBranch: true });
  clock += CLOUD_MIN_UPLOAD_INTERVAL_MS;
 }
 assert.ok(host.archives.size <= 5, '云端快照数量必须有界，当前 ' + host.archives.size);
 const list = await listCloudArchives(depsOf(host, storage));
 assert.equal(list.length, host.archives.size);
});

test('TapTap 宿主适配层按官方契约写入临时文件、createArchive 并读回', async () => {
 const files = new Map();
 const archives = new Map();
 let seq = 0;
 const fs = {
  writeFile({ filePath, data, success }) { files.set(filePath, data); success?.({}); },
  readFile({ filePath, success, fail }) {
   if (!files.has(filePath)) { fail?.({ errMsg: 'missing file' }); return; }
   success?.({ data: files.get(filePath) });
  },
 };
 const manager = {
  getArchiveList({ success }) { success?.({ saves: [...archives.values()].map(entry => entry.meta) }); },
  createArchive(options) {
   const uuid = 'tap-uuid-' + (++seq);
   const fileId = 'tap-file-' + seq;
   const meta = { uuid, fileId, ...options.archiveMetaData, saveSize: (files.get(options.archiveFilePath) ?? '').length, createdTime: 1, modifiedTime: 1 };
   archives.set(uuid, { meta, filePath: options.archiveFilePath });
   options.success?.({ uuid, fileId });
  },
  getArchiveData({ archiveUUID, targetFilePath, success, fail }) {
   const entry = archives.get(archiveUUID);
   if (!entry) { fail?.({ errMsg: 'archive missing', errno: 400002 }); return; }
   files.set(targetFilePath, files.get(entry.filePath));
   success?.({ filePath: targetFilePath });
  },
  deleteArchive({ archiveUUID, success }) { archives.delete(archiveUUID); success?.({ uuid: archiveUUID }); },
 };
 const tap = {
  env: { USER_DATA_PATH: 'tapfile://usr' },
  getCloudSaveManager: () => manager,
  getFileSystemManager: () => fs,
  getUserInfo: ({ success }) => success?.({ userInfo: { nickName: '测试玩家' } }),
 };
 const host = createTapCloudSaveHost({ tap });
 assert.ok(host);
 assert.equal(await host.identity(), null, '未提供 openId 时不伪造账号标识');
 const storage = createMemoryStorage();
 const game = gameWith({ day: 4, cash: 190 });
 const raw = rawOf(game);
 const result = await uploadCloudSave(depsOf(host, storage), { raw, game });
 assert.equal(result.verified, true);
 const meta = archives.get(result.archive.meta.uuid).meta;
 assert.match(meta.name, /^[A-Za-z0-9_.-]+$/, '云存档名只能是 ASCII 且无空格');
 assert.ok(meta.name.length <= 60);
 assert.ok(meta.summary.length <= 500);
 assert.ok(meta.extra.length <= 1000);
 const listed = await host.listArchives();
 assert.equal(listed.length, 1);
 const downloaded = await host.downloadArchive(listed[0]);
 assert.equal(JSON.parse(downloaded).payload, raw);
});

test('旧版云端存档缺失 extra 摘要时不会出现在可恢复列表，但不会被删除', async () => {
 const host = createMockHost();
 const storage = createMemoryStorage();
 const game = gameWith({ day: 2, cash: 150 });
 await uploadCloudSave(depsOf(host, storage), { raw: rawOf(game), game });
 const entry = [...host.archives.values()][0];
 entry.meta.extra = JSON.stringify({ app: 'other-game' });
 const list = await listCloudArchives(depsOf(host, storage));
 assert.deepEqual(list, []);
 assert.equal(host.archives.size, 1);
});

test('预览摘要来源明确且恢复前不会自动写入本地', async () => {
 const game = gameWith({ day: 6, cash: 200, visits: 2 });
 const preview = previewFromGame(game, 'local');
 assert.equal(preview.source, 'local');
 assert.match(previewText(preview), /来源：本地/);
 const envelope = buildCloudEnvelope(rawOf(game), game, 'user-a', 1234);
 assert.equal(envelope.format, 1);
 assert.equal(envelope.payload, rawOf(game));
 assert.equal(envelope.payloadHash, hashText(rawOf(game)));
});
