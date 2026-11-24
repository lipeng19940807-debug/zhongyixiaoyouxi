import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowsClockwise, CheckCircle, CloudArrowDown, CloudArrowUp, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { restoreSave, type Game } from './model';
import {
 CloudSaveError,
 describeCloudCapability,
 describeCloudError,
 detectCloudSaveCapability,
 getTapCloudSaveHost,
 listCloudArchives,
 loadCloudSaveForRestore,
 previewFromGame,
 previewText,
 readCloudAccountBinding,
 rebindCloudAccount,
 uploadCloudSave,
 type CloudArchiveInfo,
 type CloudRestoreResult,
 type CloudSaveDeps,
 type CloudSaveHost,
 type SavePreview,
} from './cloud-save';
import './cloud-save.css';

type Props = {
 game: Game;
 /** Exact local main-save bytes; null means there is no saved local progress yet. */
 currentRaw: () => string | null;
 onRestore: (game: Game) => void;
};

type Conflict = { cloud: SavePreview; local: SavePreview };
type RestorePending = { archive: CloudArchiveInfo; result: CloudRestoreResult };

export default function CloudSaveSection({ game, currentRaw, onRestore }: Props) {
 const [capability] = useState(() => detectCloudSaveCapability(typeof window === 'undefined' ? null : window));
 const hostRef = useRef<CloudSaveHost | null | undefined>(undefined);
 const [archives, setArchives] = useState<CloudArchiveInfo[] | null>(null);
 const [busy, setBusy] = useState<'' | 'list' | 'upload' | 'restore'>('');
 const [message, setMessage] = useState('');
 const [conflict, setConflict] = useState<Conflict | null>(null);
 const [restoring, setRestoring] = useState<RestorePending | null>(null);
 const [identityMask, setIdentityMask] = useState<string>('');

 const deps = useCallback((): CloudSaveDeps | null => {
  if (hostRef.current === undefined) hostRef.current = getTapCloudSaveHost();
  const host = hostRef.current;
  if (!host) return null;
  return { host, storage: localStorage, now: () => Date.now() };
 }, []);

 const refresh = useCallback(async (options: { keepMessage?: boolean } = {}) => {
  const current = deps();
  if (!current) return;
  setBusy('list');
  try {
   const list = await listCloudArchives(current);
   setArchives(list);
   const identity = await current.host.identity().catch(() => null);
   const bound = readCloudAccountBinding(current.storage);
   setIdentityMask(identity ? `已锁定当前 TapTap 账号（本地绑定指纹 ${bound?.slice(0, 10) ?? '待写入'}）` : '宿主未提供账号唯一标识；云存档按 TapTap 登录账号隔离，请勿在他人账号下上传。');
   if (!options.keepMessage) setMessage(list.length ? `云端有 ${list.length} 份存档。` : '云端还没有这份游戏的存档。');
  } catch (error) {
   setMessage(describeCloudError(error));
  } finally {
   setBusy('');
  }
 }, [deps]);

 useEffect(() => {
  if (capability.supported) void refresh();
 }, [capability.supported, refresh]);

 async function upload(confirmDifferentBranch: boolean) {
  const current = deps();
  if (!current) { setMessage('当前宿主不支持云存档，本地存档不受影响。'); return; }
  const raw = currentRaw();
  if (!raw) { setMessage('本地还没有已保存的进度，不能覆盖已有云存档。请先继续游戏让本地保存一次。'); return; }
  setBusy('upload');
  try {
   const result = await uploadCloudSave(current, { raw, game, confirmDifferentBranch, rebindAccount: false });
   setConflict(null);
   const successMessage = `已上传并读回核实：${previewText(result.archive.preview)}${result.pruned ? `（已整理 ${result.pruned} 份旧云档）` : ''}`;
   await refresh({ keepMessage: true });
   setMessage(successMessage);
  } catch (error) {
   if (error instanceof CloudSaveError && error.code === 'conflict') {
    setConflict({ cloud: error.details.cloud as SavePreview, local: error.details.local as SavePreview });
    setMessage('云端已有另一份不同进度的存档。请核对两边进度，再选择是否把本地进度上传为新快照；旧的云端快照不会删除。');
   } else {
    setMessage(describeCloudError(error));
   }
  } finally {
   setBusy('');
  }
 }

 async function prepareRestore(archive: CloudArchiveInfo) {
  const current = deps();
  if (!current) return;
  setBusy('restore');
  try {
   const result = await loadCloudSaveForRestore(current, archive, { localRaw: currentRaw() });
   if (result.sameAsLocal) {
    setRestoring(null);
    setMessage('云端这份存档与当前本地进度一致，无需恢复。');
   } else {
    setRestoring({ archive, result });
    setMessage('已从云端下载并核对存档。请比较两边进度后，明确选择恢复或保留本地。');
   }
  } catch (error) {
   setRestoring(null);
   setMessage(describeCloudError(error));
  } finally {
   setBusy('');
  }
 }

 function confirmRestore() {
  if (!restoring) return;
  onRestore(restoring.result.game);
  setRestoring(null);
  setMessage('已恢复云端进度并写回本地存档；覆盖前的本地存档已归档保留，可在“备份记录”中找回。');
 }

 function bindCurrentAccount() {
  const current = deps();
  if (!current) return;
  void current.host.identity().then(identity => {
   if (!identity) { setMessage('宿主没有提供账号唯一标识，无法完成账号绑定。'); return; }
   try {
    rebindCloudAccount(current.storage, identity);
    setMessage('已把云端存档绑定到当前 TapTap 账号。不会删除或覆盖任何云端存档。');
    void refresh();
   } catch (error) { setMessage(describeCloudError(error)); }
  }).catch(error => setMessage(describeCloudError(error)));
 }

 const localPreview = (() => {
  const raw = currentRaw();
  const restored = restoreSave(raw);
  return restored ? previewFromGame(restored, 'local') : null;
 })();
 const identityMismatch = /账号与上次绑定的账号不同/.test(message);

 return <section className="cloud-save">
  <h4><CloudArrowUp size={20}/>云端存档（手动备份）</h4>
  <p>{describeCloudCapability(capability)}</p>
  {capability.supported && <>
   <p className="cloud-save-identity"><ShieldCheck size={16}/>{identityMask || '正在确认 TapTap 账号…'}</p>
   <div className="cloud-save-actions">
    <button className="game-button secondary" type="button" disabled={busy !== ''} onClick={() => void refresh({})}><ArrowsClockwise size={18}/>刷新云端</button>
    <button className="game-button secondary" type="button" disabled={busy !== ''} onClick={() => void upload(false)}><CloudArrowUp size={18}/>上传当前进度</button>
   </div>
   {identityMismatch && <button className="text-button" type="button" onClick={bindCurrentAccount}><ShieldCheck size={16}/>确认使用当前账号并重新绑定</button>}
  </>}
  {conflict && <div className="cloud-save-branch" role="group" aria-label="云端与本地进度分支选择">
   <div className="cloud-save-branch-head"><WarningCircle size={18}/><b>发现两份不同进度</b></div>
   <div className="cloud-save-compare">
    <div><span>本地</span><strong>第{conflict.local.day}日 · {conflict.local.cash}文</strong><small>{conflict.local.caseCount}份病案 · 来源：本地</small></div>
    <div><span>云端</span><strong>第{conflict.cloud.day}日 · {conflict.cloud.cash}文</strong><small>{conflict.cloud.caseCount}份病案 · 来源：云端</small></div>
   </div>
   <p>不会自动覆盖任何一边。上传会新增一份云端快照，保留旧的云端存档；也可以取消，继续查看云端进度。</p>
   <div className="cloud-save-buttons">
    <button className="game-button secondary" type="button" disabled={busy !== ''} onClick={() => setConflict(null)}>取消</button>
    <button className="game-button primary" type="button" disabled={busy !== ''} onClick={() => void upload(true)}>仍要上传为新快照</button>
   </div>
  </div>}
  {restoring && <div className="cloud-save-branch" role="group" aria-label="恢复云端存档确认">
   <div className="cloud-save-branch-head"><CloudArrowDown size={18}/><b>恢复云端进度？</b></div>
   <div className="cloud-save-compare">
    <div><span>本地（会被归档保留）</span>{localPreview ? <><strong>第{localPreview.day}日 · {localPreview.cash}文</strong><small>{localPreview.caseCount}份病案</small></> : <small>本地还没有已保存进度</small>}</div>
    <div><span>云端（本次恢复来源）</span><strong>第{restoring.result.preview.day}日 · {restoring.result.preview.cash}文</strong><small>{restoring.result.preview.caseCount}份病案</small></div>
   </div>
   <p>恢复前会先把当前本地存档归档保留，再写回云端进度。之后可以在“备份记录”取回覆盖前版本。</p>
   <div className="cloud-save-buttons">
    <button className="game-button secondary" type="button" disabled={busy !== ''} onClick={() => { setRestoring(null); setMessage('已保留本地进度，云端存档没有改动。'); }}>保留本地</button>
    <button className="game-button primary" type="button" disabled={busy !== ''} onClick={confirmRestore}>恢复云端并保留本地副本</button>
   </div>
  </div>}
  {capability.supported && archives !== null && archives.length > 0 && <ul className="cloud-save-list">
   {archives.map(archive => <li key={archive.meta.uuid}>
    <div><strong>{previewText(archive.preview)}</strong><small>{archive.meta.summary}{archive.savedAt ? ' · ' + new Date(archive.savedAt).toLocaleString() : ''}</small></div>
    <button className="text-button" type="button" disabled={busy !== '' || !!restoring} onClick={() => void prepareRestore(archive)}>查看并恢复</button>
   </li>)}
  </ul>}
  {message && <p className="cloud-save-status" role="status">{message.startsWith('已上传并读回核实') ? <CheckCircle size={16}/> : null}{message}</p>}
 </section>;
}
