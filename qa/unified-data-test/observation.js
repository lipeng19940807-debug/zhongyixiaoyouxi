import { storyCase } from './story-clinic.js';
import { storyExamFor } from './story-exam-pilot.js';
import { facePicture, facePictureById, TONGUE_PICTURES, UNIFIED_TONGUE_PICTURES } from './clinical-art.js';
import { clinicalCase } from './clinical.js';
import { unifiedClinicalSeed } from './unified-clinical-cases.js';
export function patientObservationKey(visitId, view) {
    return (view === 'tongue' ? 'patient-tongue:' : 'patient:') + visitId;
}
export function observationRouteState(game, route, extra = {}) {
    const resuming = route === 'observe' && game.route === 'settings';
    if (game.returnTo === 'diagnose' && route !== 'settings' && !resuming)
        extra = { returnTo: 'home', ...extra };
    const draft = game.draft;
    if (route !== 'observe' || extra.activeObservation || !draft)
        return extra;
    if (draft.storyProgress && storyExamFor(draft.caseId))
        return { ...extra, activeObservation: patientObservationKey(draft.id, 'face') };
    if (resuming && game.activeObservation)
        return { ...extra, activeObservation: game.activeObservation };
    const faceDone = draft.clues.some(f => f.id === 'observe') || draft.diagnosticRun?.observations.face?.closed;
    const tongueDone = draft.clues.some(f => f.id === 'tongue') || draft.diagnosticRun?.observations.tongue?.closed;
    return { ...extra, activeObservation: patientObservationKey(draft.id, faceDone && !tongueDone ? 'tongue' : 'face') };
}
export const PARTS = { lips: '唇部', hair: '发丝', eyes: '眼下', coat: '舌苔', edge: '舌缘', crack: '舌面', body: '舌质', fluid: '津液', complexion: '面色', spirit: '神情', other: '这处细节' };
export const FEATURES = {
    lips: ['唇色偏淡', '唇色偏红', '唇色偏暗', '唇色自然', '口唇紫暗'],
    hair: ['发丝干枯少光泽', '发丝有光泽'],
    eyes: ['眼袋明显', '眼下色暗', '眼下无明显变化'],
    coat: ['苔白', '苔黄', '苔薄白', '苔厚腻', '苔较厚', '苔较薄', '苔少', '苔白腻', '苔薄黄'],
    edge: ['边缘齿痕', '边缘平滑'],
    crack: ['裂纹可见', '表面平滑'],
    body: ['舌色偏淡', '舌色淡红', '舌色偏红', '舌色偏暗'],
    fluid: ['津液较少', '舌面润泽'],
    complexion: ['面色少华', '面色偏淡', '未见明显面赤', '面色红赤', '面色自然', '面色苍白'],
    spirit: ['神疲', '神情烦闷', '倦怠', '精神稍倦', '精神可', '意识清楚', '神情自然'],
    other: ['暂不确定'],
};
const region = (part, x, y, w, h, features = []) => ({ part, box: { x, y, w, h }, features });
const LEGACY_STUDY_FACE = { id: 'study-face-v1', file: 'observe/face-study.png', view: 'face', source: 'study', label: '人物形态研习', ratio: 4 / 3, regions: [region('eyes', .325, .421, .073, .046, ['眼下色暗']), region('eyes', .452, .411, .083, .05, ['眼下色暗']), region('lips', .389, .525, .083, .055, ['唇色偏淡']), region('hair', .678, .607, .12, .208, ['发丝干枯少光泽'])] };
export const STUDY_FACE = { id: 'study-face-v2', file: 'observation-v2/study-face-v2.webp', verifiedArt: true, view: 'face', source: 'study', label: '人物形态研习', ratio: 4 / 3, regions: [region('eyes', .405, .393, .09, .055, ['眼下色暗']), region('eyes', .53, .393, .09, .055, ['眼下色暗']), region('lips', .475, .51, .09, .055, ['唇色偏淡']), region('hair', .68, .62, .12, .20, ['发丝干枯少光泽'])] };
export const STUDY_TONGUE = { id: 'study-tongue-v1', file: 'observe/tongue-study.png', view: 'tongue', source: 'study', label: '舌象形态研习', ratio: 1310 / 1200, regions: [region('coat', .32, .15, .36, .29, ['苔较厚']), region('edge', .18, .34, .05, .22, ['边缘齿痕']), region('edge', .77, .34, .05, .22, ['边缘齿痕']), region('crack', .475, .47, .045, .30, ['裂纹可见'])] };
export const XIAOMAN_TONGUE = { id: 'patient-xiaoman-tongue-v1', file: 'observe/patient-xiaoman-tongue.png', view: 'tongue', source: 'patient', label: '林小满本次舌象', ratio: 1448 / 1086, regions: [region('coat', .43, .52, .14, .15), region('edge', .40, .55, .04, .20), region('edge', .57, .55, .04, .20), region('crack', .47, .64, .06, .16)] };
export function storyPortraitAsset(caseId) {
    const c = storyCase(caseId), spec = storyExamFor(caseId);
    if (!c || !spec)
        return;
    const [x, y, w, h] = spec.region;
    return { id: 'story-observe:' + caseId + ':v1', file: c.portrait, view: 'face', source: 'patient', label: c.name + ' · 虚构插画观察，不作临床体征', ratio: 9 / 16, sceneFeature: spec.visible, regions: [region('other', x, y, w, h)] };
}
const LEGACY_HAND_ASSET = { id: 'story-observe:story-lin-xiaokui:hand-v2', file: 'story-observation/lin-xiaokui-right-hand.svg', view: 'face', source: 'patient', label: '林小葵 · 右手手背（虚构病例示意）', ratio: 450 / 600, regions: [region('other', .287, .346, .168, .123)], sceneFeature: '右手食指关节附近的皮表看起来偏干，画面上能看见浅细纹。' };
const LEGACY_NOSE_ASSET = { id: 'story-observe:story-zhou-lan:desk-v2', file: 'story-observation/zhou-lan-desk-vignette.svg', view: 'face', source: 'patient', label: '周岚 · 诊桌边的鼻前局部（虚构病例示意）', ratio: 450 / 600, regions: [region('other', .588, .423, .218, .158)], sceneFeature: '她把一张纸巾拿到鼻前。画面只记录这个动作，不代表能看到鼻痒或判断原因。' };
const HAND_SCENE_ASSET = { id: 'story-observe:story-lin-xiaokui:hand-v3', file: 'story-observation/lin-xiaokui-closeup-v3.webp', view: 'face', source: 'patient', label: '林小葵 · 右手手背（虚构病例插画）', ratio: 3 / 4, mirrorX: true, regions: [region('other', .188, .325, .092, .111)], sceneFeature: '画面中右手食指关节可辨，皮肤上有浅细纹；痒在哪里是她自己指出的。' };
const NOSE_SCENE_ASSET = { id: 'story-observe:story-zhou-lan:desk-v3', file: 'story-observation/zhou-lan-closeup-v3.webp', view: 'face', source: 'patient', label: '周岚 · 诊桌边的鼻前局部（虚构病例插画）', ratio: 3 / 4, regions: [region('other', .31, .534, .181, .141)], sceneFeature: '她把一张纸巾举到口鼻附近。画面只记录这个动作，看不见鼻痒，也不能说明原因。' };
const EYE_SCENE_ASSET = { id: 'story-observe:story-liu-shuyu:eye-v2', file: 'story-observation/liu-shuyu-eye-observation.webp', view: 'face', source: 'patient', label: '刘疏雨 · 眼部局部（虚构病例插画）', ratio: 3 / 2, regions: [region('other', .385, .341, .274, .102)], sceneFeature: '她抬起头，轻轻合上双眼，暂停了近看。' };
export const storyActiveObserveAsset = (id) => id === 'story-lin-xiaokui' ? HAND_SCENE_ASSET : id === 'story-zhou-lan' ? NOSE_SCENE_ASSET : id === 'story-liu-shuyu' ? EYE_SCENE_ASSET : storyPortraitAsset(id);
export const isStoryEyeIllustration = (id) => id === EYE_SCENE_ASSET.id;
export const isStoryNoseIllustration = (id) => id === NOSE_SCENE_ASSET.id || id === LEGACY_NOSE_ASSET.id;
export const isStoryHandIllustration = (id) => id === HAND_SCENE_ASSET.id || id === LEGACY_HAND_ASSET.id;
function legacyTongueAsset(caseId, normal) {
    const c = clinicalCase(caseId);
    if (!c)
        return;
    const root = c.revisit?.rootCaseId ?? c.id, variant = root === 'clinic-food' ? 'thick-greasy' : root === 'clinic-yin' ? 'red-scarce' : 'thin-pale';
    return { id: 'clinical-tongue-' + c.id + '-' + c.revision + (normal ? '-pink-v1' : ''), file: normal ? 'light3d/tongue-pink-thin-moist-v1.webp' : 'observe/clinical-tongue-' + variant + '-v1.png', source: 'patient', view: 'tongue', label: c.info.name + ' · 病例舌象示意', ratio: 1448 / 1086, regions: [region('coat', .36, .18, .27, .32), region('body', .38, .62, .25, .22), region('fluid', .37, .50, .26, .20), region('edge', .24, .43, .06, .25)] };
}
function newTongueAsset(caseId, variant) {
    const c = clinicalCase(caseId), spec = TONGUE_PICTURES[variant];
    if (!c || !spec)
        return;
    return { id: 'clinical-tongue-' + caseId + '-art-' + variant + '-v2', ...spec, verifiedArt: spec.reviewed, source: 'patient', view: 'tongue', label: c.info.name + ' · 本例舌象示意', regions: spec.regions.map(r => ({ ...r, features: [] })) };
}
export function clinicalTongue(caseId) {
    const c = clinicalCase(caseId);
    if (!c)
        return;
    const text = c.facts.find(f => f.id === 'tongue')?.title ?? '';
    if (unifiedClinicalSeed(caseId)) {
        const spec = UNIFIED_TONGUE_PICTURES[caseId];
        if (!spec?.id)
            return;
        return { ...spec, id: spec.id, verifiedArt: spec.reviewed, source: 'patient', view: 'tongue', label: c.info.name + ' · 本例舌象示意', regions: spec.regions.map(r => ({ ...r, features: [] })) };
    }
    const variant = text.includes('厚腻') ? 'thick-greasy' : text.includes('苔少') ? 'red-scarce-dry' : text.includes('舌淡红') ? 'pink-thin-moist' : text.includes('苔薄白') ? 'pale-thin' : 'pale-white';
    return newTongueAsset(caseId, variant);
}
/** Resolve the image actually marked, including earlier art versions. Never redraw old coordinates on new artwork. */
export function observationAssetById(caseId, id) {
    const present = storyActiveObserveAsset(caseId);
    if (present?.id === id)
        return present;
    if (caseId === 'story-lin-xiaokui' && id === LEGACY_HAND_ASSET.id)
        return LEGACY_HAND_ASSET;
    if (caseId === 'story-zhou-lan' && id === LEGACY_NOSE_ASSET.id)
        return LEGACY_NOSE_ASSET;
    const pilot = storyPortraitAsset(caseId);
    if (pilot?.id === id)
        return pilot;
    const currentCase = clinicalCase(caseId), face = facePictureById(id);
    if (face) {
        if (!currentCase || (currentCase.revisit?.rootCaseId ?? currentCase.id) !== face.root)
            return;
        return patientAsset(face.file);
    }
    const dedicated = UNIFIED_TONGUE_PICTURES[caseId];
    if (dedicated?.id === id)
        return clinicalTongue(caseId);
    const story = storyCase(caseId);
    if (story && id === 'patient-' + story.portrait + '-v1')
        return patientAsset(story.portrait);
    for (const variant of Object.keys(TONGUE_PICTURES))
        if (id === 'clinical-tongue-' + caseId + '-art-' + variant + '-v2')
            return newTongueAsset(caseId, variant);
    if (id === STUDY_FACE.id)
        return STUDY_FACE;
    if (id === LEGACY_STUDY_FACE.id)
        return LEGACY_STUDY_FACE;
    if (id === STUDY_TONGUE.id)
        return STUDY_TONGUE;
    if (id === XIAOMAN_TONGUE.id)
        return caseId === 'xiaoman' ? XIAOMAN_TONGUE : undefined;
    const prefix = 'clinical-tongue-' + caseId + '-';
    if (id.startsWith(prefix) && /^\d{8}-[a-z0-9-]+$/.test(id.slice(prefix.length))) {
        const a = legacyTongueAsset(caseId, id.endsWith('-pink-v1'));
        return a ? { ...a, id } : undefined;
    }
    if (id.startsWith('patient-') && id.endsWith('-v1')) {
        const file = id.slice(8, -3);
        if (!/^(?:patient-(?:zhou|yuning|xiaoman)\.jpg|light3d\/patient-[a-z-]+(?:-v\d+)?\.(?:png|webp))$/.test(file))
            return;
        return { ...patientAsset(file.startsWith('light3d/') ? file.replace(/\.png$/, '.webp') : file), id };
    }
}
export function patientAsset(portrait) {
    const spec = facePicture(portrait);
    if (spec)
        return { id: spec.id, file: spec.file, ratio: spec.ratio, verifiedArt: spec.reviewed, view: 'face', source: 'patient', label: '本例人物望诊示意', regions: spec.regions.map(r => ({ ...r, features: [] })) };
    if (portrait.startsWith('story-clinic/'))
        return { id: 'patient-' + portrait + '-v1', file: portrait, ratio: 9 / 16, view: 'face', source: 'patient', label: '人物立绘 · 体征待核对', regions: [] };
    if (portrait.startsWith('light3d/'))
        return { id: 'patient-' + portrait + '-v1', file: portrait, view: 'face', source: 'patient', label: '本例人物插画', ratio: 853 / 1844, regions: [region('lips', .52, .35, .07, .035), region('eyes', .45, .31, .17, .04), region('hair', .32, .23, .35, .08)] };
    const z = portrait.includes('zhou'), x = portrait.includes('xiaoman');
    return { id: 'patient-' + portrait + '-v1', file: portrait, view: 'face', source: 'patient', label: '本次人物观察', ratio: z ? 1477 / 1065 : 4 / 3, regions: z ? [region('lips', .53, .335, .075, .065), region('eyes', .53, .275, .1, .06), region('hair', .52, .13, .17, .11)] : x ? [region('lips', .565, .365, .05, .045), region('eyes', .55, .325, .1, .045), region('hair', .665, .33, .07, .17)] : [region('lips', .525, .365, .045, .04), region('eyes', .5, .31, .1, .05), region('hair', .65, .22, .07, .23)] };
}
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export function normalizedBox(b) { const w = clamp(b.w, .025, 1), h = clamp(b.h, .025, 1); return { x: clamp(b.x, 0, 1 - w), y: clamp(b.y, 0, 1 - h), w, h }; }
export function matchingRegion(asset, b) { const x = b.x + b.w / 2, y = b.y + b.h / 2; return asset.regions.find(r => x >= r.box.x && x <= r.box.x + r.box.w && y >= r.box.y && y <= r.box.y + r.box.h); }
export function storySceneFeature(asset, b, part) { return part === 'other' && asset.sceneFeature && matchingRegion(asset, b)?.part === part && b.w * b.h <= .22 ? asset.sceneFeature : undefined; }
export function markStatus(asset, b, part, feature) {
    if (feature === '暂不确定')
        return 'uncertain';
    if (asset.source === 'patient')
        return 'pending';
    const region = matchingRegion(asset, b);
    return region?.part === part && region.features.includes(feature) && b.w * b.h <= .2 ? 'matched' : 'review';
}
export function newObservation(asset) { return { assetId: asset.id, marks: [], history: [] }; }
export function saveObservation(session, asset) {
    if (!session.pending)
        throw new Error('先圈出一处细节。');
    const p = session.pending;
    if (p.assetId !== asset.id || p.source !== asset.source || session.assetId !== asset.id)
        throw new Error('图像来源已改变，请重新观察。');
    const box = normalizedBox(p.box);
    if (!Object.keys(PARTS).includes(p.part) || !([...FEATURES[p.part], '暂不确定'].includes(p.feature) || storySceneFeature(asset, box, p.part) === p.feature))
        throw new Error(asset.sceneFeature ? '这处细节没有核对清楚，请重新圈选或选择暂不确定。' : '请选择这处细节的描述。');
    const status = markStatus(asset, box, p.part, p.feature), next = { ...p, box, status };
    const duplicate = session.marks.find(m => m.id !== p.id && m.part === p.part && m.feature === p.feature);
    const marks = session.marks.filter(m => m.id !== p.id && m.id !== duplicate?.id);
    marks.push({ ...next, id: duplicate?.id ?? p.id });
    if (marks.length > 24)
        throw new Error('先整理已有标记，再添加新记录。');
    return { ...session, marks, pending: undefined, history: [...session.history, structuredClone(session.marks)].slice(-20) };
}
export function removeObservation(s, id) { return { ...s, marks: s.marks.filter(m => m.id !== id), pending: s.pending?.id === id ? undefined : s.pending, history: [...s.history, structuredClone(s.marks)].slice(-20) }; }
export function undoObservation(s) { if (s.pending)
    return { ...s, pending: undefined }; if (!s.history.length)
    return s; return { ...s, marks: s.history.at(-1), history: s.history.slice(0, -1) }; }
export const statusText = (m) => ({ uncertain: '暂不确定', pending: '待核对观察', matched: '位置与描述已对照', review: '还需对照形态' }[m.status]);
export function validMark(m) { const a = m; return !!a && typeof a.id === 'string' && typeof a.assetId === 'string' && ['patient', 'study'].includes(a.source) && a.part in PARTS && (a.targetId === undefined || typeof a.targetId === 'string') && (a.targetVersion === undefined || typeof a.targetVersion === 'string') && typeof a.feature === 'string' && ['uncertain', 'pending', 'matched', 'review'].includes(a.status) && Number.isFinite(a.createdAt) && !!a.box && ['x', 'y', 'w', 'h'].every(k => Number.isFinite(a.box[k])) && a.box.x >= 0 && a.box.y >= 0 && a.box.w > 0 && a.box.h > 0 && a.box.x + a.box.w <= 1.001 && a.box.y + a.box.h <= 1.001; }
export function validObservation(s) { const a = s; return !!a && typeof a.assetId === 'string' && (a.lastCheckedId === undefined || typeof a.lastCheckedId === 'string') && Array.isArray(a.marks) && a.marks.length <= 24 && a.marks.every(validMark) && (!a.pending || validMark(a.pending)) && Array.isArray(a.history) && a.history.length <= 20 && a.history.every(h => Array.isArray(h) && h.length <= 24 && h.every(validMark)); }
/** Keep old artwork and all edit/undo state separate from the new image coordinates. */
export function upgradeObservationArtwork(sessions, key, current) {
    const before = sessions?.[key];
    if (!before || before.assetId === current.id)
        return sessions;
    const n = { ...sessions };
    let archive = 'archive:' + key + ':' + before.assetId;
    if (n[archive] && JSON.stringify(n[archive]) !== JSON.stringify(before)) {
        let i = 1;
        while (n[archive + ':' + i])
            i++;
        archive += ':' + i;
    }
    n[archive] ??= structuredClone(before);
    n[key] = newObservation(current);
    return n;
}
export function observationArtArchives(sessions, key) { return Object.entries(sessions ?? {}).filter(([id]) => id.startsWith('archive:' + key + ':')).map(([, s]) => s); }
export function patientObservationMarks(sessions, visitId) {
    const keys = ['patient:' + visitId, 'patient-tongue:' + visitId], all = Object.entries(sessions ?? {}).filter(([id]) => keys.includes(id) || keys.some(k => id.startsWith('archive:' + k + ':')));
    return all.flatMap(([id, s]) => [...s.marks, ...(id.startsWith('archive:') && s.pending ? [{ ...s.pending, status: 'uncertain' }] : [])]).filter(m => m.source === 'patient');
}
