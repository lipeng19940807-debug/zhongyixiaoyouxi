import { clinicalCase } from './clinical.js';
import { clinicalTongue, patientAsset, STUDY_FACE, STUDY_TONGUE, PARTS, FEATURES, normalizedBox, saveObservation } from './observation.js';
const box = (x, y, w, h) => ({ x, y, w, h });
const COAT = [box(.30, .16, .40, .36)], BODY = [box(.26, .56, .46, .32)], FLUID = [box(.30, .42, .40, .43)];
const FACE = box(.32, .18, .42, .30), EYES = box(.39, .24, .29, .09), LIPS = box(.43, .33, .22, .09);
const choice = (value, alternatives) => [...new Set([value, ...alternatives].filter(f => f !== '暂不确定'))].slice(0, 3).concat('暂不确定');
const target = (part, label, regions, accepted, alternatives) => ({ id: part, part, label, regions, accepted, choices: choice(accepted[0], alternatives) });
/** Authored against existing case text and this exact artwork version. No image classifier. */
export function observationTargets(caseId, asset) {
    if (asset.source === 'study') {
        if (![STUDY_FACE.id, STUDY_TONGUE.id].includes(asset.id))
            return;
        const parts = [...new Set(asset.regions.filter(r => r.features.length).map(r => r.part))];
        const targets = parts.map(part => { const regions = asset.regions.filter(r => r.part === part); return target(part, PARTS[part], regions.map(r => r.box), [...new Set(regions.flatMap(r => r.features))], FEATURES[part].filter(f => !regions.some(r => r.features.includes(f)))); });
        const legacyVersion = 'study-check-20261102-v1:' + asset.id;
        return targets.length ? { version: asset.id === STUDY_FACE.id ? 'study-check-20261119-v2:' + asset.id : legacyVersion, ...(asset.id === STUDY_FACE.id ? { legacyVersions: [legacyVersion], geometry: 'study-face-coverage-v1' } : {}), assetId: asset.id, factId: asset.view === 'tongue' ? 'tongue' : 'observe', factText: '形态研习示例', targets } : undefined;
    }
    const c = clinicalCase(caseId);
    if (!c || asset.source !== 'patient')
        return;
    const current = asset.view === 'tongue' ? clinicalTongue(caseId) : patientAsset(c.info.portrait);
    if (!current || current.id !== asset.id || !asset.verifiedArt)
        return; // Historical images remain ungraded.
    const factId = asset.view === 'tongue' ? 'tongue' : 'observe', text = c.facts.find(f => f.id === factId)?.title;
    if (!text)
        return;
    const targets = [];
    const bounds = (part, fallback) => { const found = asset.regions.filter(r => r.part === part).map(r => r.box); return found.length ? found : fallback; };
    if (asset.view === 'tongue') {
        // Only characteristics explicitly present in the existing case record.
        if (text.includes('苔薄白'))
            targets.push(target('coat', '舌苔', bounds('coat', COAT), ['苔薄白', '苔较薄'], ['苔厚腻', '苔少']));
        else if (text.includes('厚腻'))
            targets.push(target('coat', '舌苔', bounds('coat', COAT), ['苔厚腻', '苔较厚', '苔白腻'], ['苔薄白', '苔少']));
        else if (text.includes('苔白腻'))
            targets.push(target('coat', '舌苔', bounds('coat', COAT), ['苔白腻'], ['苔薄白', '苔少']));
        else if (text.includes('苔薄黄'))
            targets.push(target('coat', '舌苔', bounds('coat', COAT), ['苔薄黄'], ['苔薄白', '苔黄']));
        else if (text.includes('苔黄'))
            targets.push(target('coat', '舌苔', bounds('coat', COAT), ['苔黄'], ['苔薄白', '苔少']));
        else if (text.includes('苔少'))
            targets.push(target('coat', '舌苔', bounds('coat', COAT), ['苔少'], ['苔薄白', '苔厚腻']));
        else if (text.includes('苔白'))
            targets.push(target('coat', '舌苔', bounds('coat', COAT), ['苔白'], ['苔黄', '苔少']));
        if (text.includes('舌淡红'))
            targets.push(target('body', '舌质', bounds('body', BODY), ['舌色淡红'], ['舌色偏淡', '舌色偏红']));
        else if (text.includes('舌淡'))
            targets.push(target('body', '舌质', bounds('body', BODY), ['舌色偏淡'], ['舌色淡红', '舌色偏红']));
        else if (text.includes('舌红'))
            targets.push(target('body', '舌质', bounds('body', BODY), ['舌色偏红'], ['舌色偏淡', '舌色淡红']));
        else if (text.includes('舌暗'))
            targets.push(target('body', '舌质', bounds('body', BODY), ['舌色偏暗'], ['舌色淡红', '舌色偏淡']));
        if (text.includes('少津'))
            targets.push(target('fluid', '津液', bounds('fluid', FLUID), ['津液较少'], ['舌面润泽', '暂不确定']));
        else if (text.includes('津液润'))
            targets.push(target('fluid', '津液', bounds('fluid', FLUID), ['舌面润泽'], ['津液较少', '暂不确定']));
    }
    else {
        const complexion = ['未见明显面赤', '面色少华', '面色红赤', '面色苍白'].find(word => text.includes(word)) ?? (text.includes('面色、唇色偏淡') ? '面色偏淡' : undefined);
        if (complexion)
            targets.push(target('complexion', '面色', bounds('complexion', [FACE]), [complexion], ['面色红赤', '面色自然', '面色少华'].filter(word => word !== complexion)));
        if (text.includes('唇色偏淡') || text.includes('唇甲色淡'))
            targets.push(target('lips', '唇部', bounds('lips', [LIPS]), ['唇色偏淡'], ['唇色偏红', '唇色自然']));
        else if (text.includes('口唇紫暗'))
            targets.push(target('lips', '唇部', bounds('lips', [LIPS]), ['口唇紫暗'], ['唇色偏淡', '唇色自然']));
        const spirit = ['神疲', '神情烦闷', '倦怠', '精神稍倦', '精神可', '意识清楚'].find(word => text.includes(word));
        if (spirit)
            targets.push(target('spirit', '神情', bounds('spirit', [EYES]), [spirit, ...(text.includes('神情自然') ? ['神情自然'] : [])], ['神疲', '神情自然', '精神可'].filter(word => word !== spirit)));
    }
    if (!targets.length)
        return;
    return { version: 'observe-20261102-v1:' + c.id + ':' + c.revision + ':' + asset.id, assetId: asset.id, factId, factText: text, targets };
}
function positionCheck(t, b, geometry) {
    const x = b.x + b.w / 2, y = b.y + b.h / 2;
    const centered = t.regions.some(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (!geometry)
        return { ok: b.w * b.h <= .22 && centered, issue: b.w * b.h > .22 ? 'large' : 'offset' };
    const minW = Math.min(.06, Math.min(...t.regions.map(r => r.w)) * .45);
    const minH = Math.min(.045, Math.min(...t.regions.map(r => r.h)) * .45);
    if (b.w < minW || b.h < minH)
        return { ok: false, issue: 'narrow' };
    const left = Math.min(...t.regions.map(r => r.x)), top = Math.min(...t.regions.map(r => r.y));
    const right = Math.max(...t.regions.map(r => r.x + r.w)), bottom = Math.max(...t.regions.map(r => r.y + r.h));
    if (b.w * b.h > Math.min(.22, 4 * (right - left) * (bottom - top)))
        return { ok: false, issue: 'large' };
    if (centered)
        return { ok: true };
    // Measure the visible ellipse, not its rectangular corner space. The two
    // authored under-eye regions may share a circle whose center is between them.
    const covered = t.regions.some(r => {
        if (b.x + b.w <= r.x || b.x >= r.x + r.w || b.y + b.h <= r.y || b.y >= r.y + r.h)
            return false;
        let hits = 0;
        const n = 20;
        for (let row = 0; row < n; row++)
            for (let col = 0; col < n; col++) {
                const dx = (r.x + r.w * (col + .5) / n - x) / (b.w / 2), dy = (r.y + r.h * (row + .5) / n - y) / (b.h / 2);
                if (dx * dx + dy * dy <= 1)
                    hits++;
            }
        return hits / (n * n) >= .35;
    });
    return covered ? { ok: true } : { ok: false, issue: 'offset' };
}
export function targetPosition(t, b, geometry) { return positionCheck(t, b, geometry).ok; }
const legacyPosition = (mark, list) => !!mark.targetVersion && !!list.legacyVersions?.includes(mark.targetVersion);
export const compatibleObservationVersion = (mark, list) => mark.targetVersion === list.version || !!mark.targetVersion && !!list.legacyVersions?.includes(mark.targetVersion);
export function observationPositionIssue(mark, list) {
    if (!list?.geometry || legacyPosition(mark, list))
        return;
    const distance = (t) => Math.min(...t.regions.map(r => Math.hypot((mark.box.x + mark.box.w / 2 - r.x - r.w / 2) / r.w, (mark.box.y + mark.box.h / 2 - r.y - r.h / 2) / r.h)));
    const target = list.targets.find(t => t.part === mark.part) ?? [...list.targets].sort((a, b) => distance(a) - distance(b))[0];
    return target ? positionCheck(target, mark.box, list.geometry).issue : undefined;
}
export function targetAtBox(list, b, preferred, legacy = false) {
    if (!list)
        return;
    const within = list.targets.filter(t => targetPosition(t, b, legacy ? undefined : list.geometry));
    return within.find(t => t.part === preferred) ?? within.sort((left, right) => {
        const distance = (t) => Math.min(...t.regions.map(r => Math.hypot((b.x + b.w / 2 - r.x - r.w / 2) / r.w, (b.y + b.h / 2 - r.y - r.h / 2) / r.h)));
        return distance(left) - distance(right);
    })[0];
}
export function evaluateObservation(mark, list) {
    const target = list?.targets.find(t => t.part === mark.part), position = !!target && targetPosition(target, mark.box, list && !legacyPosition(mark, list) ? list.geometry : undefined), description = !!target?.accepted.includes(mark.feature);
    const result = !list ? 'ungraded' : mark.feature === '暂不确定' ? 'uncertain' : !position ? 'position' : !description ? 'description' : 'matched';
    return { result, target, position, description, expected: target?.accepted[0] ?? '' };
}
/** A correctly located but incorrectly described target keeps its first committed answer. */
export function lockedObservationDescriptions(s, list) {
    if (!list)
        return [];
    return s.marks.filter(mark => mark.assetId === list.assetId && compatibleObservationVersion(mark, list) && mark.targetId && evaluateObservation(mark, list).result === 'description');
}
export function preserveLockedDescriptions(before, after, list) {
    if (!list)
        return after;
    const locked = lockedObservationDescriptions(before, list);
    for (const mark of locked) {
        const kept = after.marks.find(item => item.id === mark.id);
        if (!kept || JSON.stringify(kept) !== JSON.stringify(mark))
            throw new Error('这处描述已记录，不能重新修改。');
        if (after.pending && (after.pending.id === mark.id || after.pending.part === mark.part))
            throw new Error('这处描述已记录，请继续观察其他部位。');
        if (after.marks.some(item => item.id !== mark.id && compatibleObservationVersion(item, list) && item.targetId === mark.targetId))
            throw new Error('这处描述已记录，不能重新修改。');
    }
    return after;
}
/** Explicit new confirmation. Existing marks without targetVersion never gain a green check. */
export function confirmObservation(s, asset, list, lockErrors = false) {
    const p = s.pending;
    if (!p)
        throw Error('先圈出一处，再选择描述。');
    if (automaticConfirmedPending(s, list))
        throw Error('这处已有确认记录，请取消本次编辑后继续观察其他部位。');
    if (lockErrors && lockedObservationDescriptions(s, list).some(mark => mark.id === p.id || mark.part === p.part))
        throw new Error('这处描述已记录，请继续观察其他部位。');
    if (list && list.assetId !== asset.id)
        throw Error('核对清单与原图不一致，请返回本次观察。');
    const evaluation = evaluateObservation({ ...p, targetVersion: list?.version }, list);
    // Extend the original validator's feature catalogue, while retaining old free-note behavior.
    const protectedMarks = list && !evaluation.position ? s.marks.filter(m => m.id !== p.id && confirmedObservation(s, list, m.part)?.id === m.id) : [];
    const saved = saveObservation(protectedMarks.length ? { ...s, marks: s.marks.filter(m => !protectedMarks.includes(m)) } : s, asset);
    if (protectedMarks.length) {
        saved.marks = [...protectedMarks, ...saved.marks];
        saved.history = [...s.history, structuredClone(s.marks)].slice(-20);
    }
    const mark = saved.marks.find(m => m.id === p.id) ?? saved.marks.at(-1);
    if (!list)
        return { ...saved, lastCheckedId: mark.id };
    const next = { ...mark, box: normalizedBox(mark.box), targetVersion: list.version, targetId: evaluation.target?.id, status: evaluation.result === 'matched' ? 'matched' : evaluation.result === 'uncertain' ? 'uncertain' : 'review' };
    return { ...saved, lastCheckedId: next.id, marks: saved.marks.filter(m => m.id === mark.id || !next.targetId || !compatibleObservationVersion(m, list) || m.targetId !== next.targetId || !evaluation.position && m.id !== next.id && confirmedObservation(s, list, m.part)?.id === m.id).map(m => m.id === mark.id ? next : m) };
}
/** Only an explicitly confirmed record on this exact observation list is reusable. */
export function confirmedObservation(s, list, part) {
    if (!list)
        return;
    return s.marks.find(mark => mark.part === part && mark.assetId === list.assetId && compatibleObservationVersion(mark, list) && mark.status === 'matched' &&
        mark.targetId === list.targets.find(target => target.part === part)?.id && evaluateObservation(mark, list).result === 'matched');
}
/** Distinguish the former gesture's fresh pending from an explicit edit of the original mark. */
export function automaticConfirmedPending(s, list) {
    const pending = s.pending;
    if (!pending || pending.status !== 'uncertain')
        return;
    const mark = confirmedObservation(s, list, pending.part);
    if (!mark || pending.id !== mark.id || pending.assetId !== mark.assetId || pending.source !== mark.source || pending.targetVersion !== undefined || pending.targetId !== undefined ||
        pending.createdAt <= mark.createdAt || targetAtBox(list, pending.box, pending.part)?.id !== mark.targetId)
        return;
    return mark;
}
/** Recover only an empty former automatic draft; preserve every selected description for the player. */
export function repairConfirmedPending(s, list) {
    const mark = automaticConfirmedPending(s, list);
    if (!mark || s.pending.feature !== '')
        return s;
    return { ...s, pending: undefined, lastCheckedId: mark.id };
}
/** Starting an ordinary circle never edits an already confirmed semantic target. */
export function draftObservation(s, asset, list, box, preferred, redrawId) {
    const b = normalizedBox(box), target = targetAtBox(list, b, preferred);
    const region = asset.regions.find(region => { const x = b.x + b.w / 2, y = b.y + b.h / 2; return x >= region.box.x && x <= region.box.x + region.box.w && y >= region.box.y && y <= region.box.y + region.box.h; });
    const part = preferred ?? target?.part ?? region?.part ?? 'other';
    const confirmed = target?.part === part ? confirmedObservation(s, list, part) : undefined;
    if (confirmed)
        return { session: s, confirmed };
    const existing = list ? s.marks.find(mark => mark.targetId === part && compatibleObservationVersion(mark, list) && mark.status !== 'matched') : undefined;
    const pending = { id: redrawId ?? existing?.id ?? crypto.randomUUID(), assetId: asset.id, source: asset.source, box: b, part, feature: '', status: 'uncertain', createdAt: Date.now() };
    return { session: { ...s, lastCheckedId: undefined, pending } };
}
export function observationProgress(s, list) {
    const pending = automaticConfirmedPending(s, list) ? undefined : s.pending;
    const visible = s.marks.filter(m => m.id !== pending?.id);
    if (pending)
        visible.push(pending);
    const selected = new Set(), confirmed = new Map();
    for (const mark of visible) {
        if (list && mark.assetId !== list.assetId)
            continue;
        const t = targetAtBox(list, mark.box, mark.part, !!list && legacyPosition(mark, list));
        if (t && t.part === mark.part)
            selected.add(t.id);
        // Pending edits revoke confirmation until explicitly reconfirmed.
        if (mark === pending || !list || !compatibleObservationVersion(mark, list) || mark.status !== 'matched')
            continue;
        const e = evaluateObservation(mark, list);
        if (e.result === 'matched' && e.target && mark.targetId === e.target.id)
            confirmed.set(e.target.id, mark);
    }
    return { total: list?.targets.length ?? null, selected: selected.size, confirmed: confirmed.size, confirmedTargets: confirmed, complete: !!list && list.targets.length > 0 && confirmed.size === list.targets.length };
}
export function observationChoices(part, list, fallback) { return list?.targets.find(t => t.part === part)?.choices ?? [...fallback.filter(f => f !== '暂不确定'), '暂不确定']; }
export function observationResultTitle(result) { return result === 'matched' ? '这处观察确认了' : result === 'description' ? '位置对了，描述再看看' : result === 'position' ? '位置还需调整' : result === 'uncertain' ? '已保留，尚未确认' : '观察已保存 · 暂未评判'; }
export const observationPartName = (part) => PARTS[part];
