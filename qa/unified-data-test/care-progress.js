import { clinicalCase, DIGEST_RECHECK_CASE, FOLLOWUP_GOALS, IMPROVED_GOALS, supportsFollowupObservation } from './clinical.js';
import { effectiveClues } from './diagnostic-play.js';
import { learningChange } from './learning.js';
export const RECOVERY_ROOTS = ['clinic-qinghe', 'clinic-wind', 'clinic-food', 'clinic-qizhi', 'clinic-stiff'];
export function verifiedRecovery(v) { return !!v.followupRecord?.verified && v.followupRecord.expected === 'improved' && (!v.settlementReport && !v.casePlan || RECOVERY_ROOTS.includes(v.followupRecord.rootCaseId)); }
export function observationArchived(v) {
    const record = v.followupRecord;
    if (v.route !== 'observe' || !record?.verified || record.expected !== 'improved' || record.chosen !== 'improved')
        return false;
    if (record.observationClosed)
        return true;
    // Read archived evidence from an older visit without reassessing or modifying its record.
    const c = clinicalCase(v.caseId), follow = c?.revisit;
    if (!c || !follow || follow.rootCaseId !== record.rootCaseId || follow.round !== record.round)
        return false;
    if (!follow.comparisons.every(item => record.comparisons?.some(old => old.label === item.label && old.after === item.after)))
        return false;
    const clues = effectiveClues(v.caseId, v.clues, v.diagnosticRun).filter(clue => record.basis.includes(clue.title));
    return supportsFollowupObservation(c, record.chosen, v.clinicalReport, clues);
}
export const newCareTimeline = () => ({ version: 1, courses: [], appointments: [], messages: [] });
export function buildCourse(v, createdDay = v.day) {
    if (v.followupRecord?.observationClosed || v.clinicalReport?.needle)
        return;
    const c = clinicalCase(v.caseId), root = c?.revisit?.rootCaseId ?? c?.id;
    if (!c || !root || !v.clinicalReport || v.clinicalReport.caseRevision !== c.revision || c.revisit?.outcome === 'improved' && RECOVERY_ROOTS.includes(root))
        return;
    const before = FOLLOWUP_GOALS[root], after = IMPROVED_GOALS[root];
    if (!before || !after)
        return;
    const matched = v.clinicalReport.matched, early = v.simulation?.version === 2 && v.simulation.kind === 'formula' ? v.simulation.outcome === 'recovered' : matched && RECOVERY_ROOTS.includes(root);
    const outcome = v.simulation?.kind === 'formula' ? v.simulation.outcome : early ? 'recovered' : matched || v.clinicalReport.formula && v.clinicalReport.pattern ? 'partial' : 'uncertain';
    return { version: 1, id: 'course:' + v.id, visitId: v.id, root, createdDay, reviewDay: createdDay + (early ? 10 : 14), outcome, goals: [{ label: before[0], before: before[1], after: after[0] }, { label: before[2], before: before[3], after: after[1] }], forecast: before.filter((_, i) => i % 2 === 0).map(label => label + ' · ' + (v.simulation?.kind === 'formula' ? `游戏推演改善 ${v.simulation.improvement}%` : matched ? '有望改善' : outcome === 'partial' ? '仍待核对' : '趋势待定')), processed: false };
}
export function appointmentChoicesReply(days) { return days === 14 ? '我隔两周休息，14天后来方便。' : '这个时间我可以安排，先把日子记下来。'; }
export function followupBookingBlock(g, v) {
    if (g.singleVisitResults)
        return '本次看诊直接反馈，无需预约复诊。';
    if (v.directResult)
        return '本次已直接结案。';
    if (g.directResults && !g.careTimeline?.appointments.some(a => a.visitId === v.id && ['scheduled', 'due'].includes(a.status)))
        return '只保留此前已经确认的复诊预约。';
    const c = clinicalCase(v.caseId), root = c?.revisit?.rootCaseId ?? c?.id;
    if (!root)
        return '本例尚无可用的复诊资料。';
    if (observationArchived(v))
        return '本次观察已归档，无需再次约诊。';
    if (g.careTimeline?.messages.some(m => m.root === root && m.kind === 'recovered') || g.visits.some(x => x.followupRecord?.rootCaseId === root && verifiedRecovery(x)))
        return '本次恢复已核对，不需要重复约诊。';
    if (g.draft?.previousVisitId === v.id || Object.values(g.parkedDrafts ?? {}).some(d => d.previousVisitId === v.id))
        return '这次复诊已开始，请先完成当前记录。';
    const latest = g.visits.filter(x => x.caseId === root || x.followupRecord?.rootCaseId === root).at(-1);
    if (latest?.id !== v.id)
        return '请从患者最近一次病案约诊。';
    if ((v.followupRecord?.round ?? 0) >= 3)
        return '本例后续资料需进一步核查，先保留现有记录。';
}
export function setAppointmentDraft(g, visitId, days) {
    if (!Number.isSafeInteger(days) || days < 7 || days > 30)
        throw Error('复诊请约在7～30个游戏日内。');
    const visit = g.visits.find(v => v.id === visitId);
    if (!visit)
        throw Error('请先完成本次接诊。');
    const block = followupBookingBlock(g, visit);
    if (block)
        throw Error(block);
    const n = structuredClone(g);
    n.careTimeline ??= newCareTimeline();
    n.careTimeline.appointmentDraft = { visitId, days };
    return n;
}
export function scheduleFollowup(g, visitId, days) {
    if (!Number.isSafeInteger(days) || days < 7 || days > 30)
        throw Error('复诊请约在7～30个游戏日内。');
    const v = g.visits.find(v => v.id === visitId);
    if (!v)
        throw Error('本例尚无可用的复诊资料。');
    const block = followupBookingBlock(g, v);
    if (block)
        throw Error(block);
    const root = clinicalCase(v.caseId)?.revisit?.rootCaseId ?? v.caseId, round = (v.followupRecord?.round ?? 0) + 1;
    const n = structuredClone(g);
    n.careTimeline ??= newCareTimeline();
    const t = n.careTimeline, id = 'appointment:' + visitId, existing = t.appointments.find(a => a.id === id);
    if (existing && existing.days === days && existing.status === 'scheduled')
        return g;
    const improved = (!v.clinicalReport?.needle && v.clinicalReport?.matched) || v.followupRecord?.expected === 'improved' && (!v.casePlan || v.followupRecord.verified);
    const recheck = root === 'clinic-qizhi' && round === 1 && !improved;
    const caseId = existing?.caseId ?? (recheck ? DIGEST_RECHECK_CASE : 'follow-' + root + '-' + round + '-' + (improved ? 'improved' : 'unchanged'));
    const a = { id, visitId, root, createdDay: g.day, days, dueDay: g.day + days, round, caseId, status: 'scheduled', reply: appointmentChoicesReply(days) };
    if (existing) {
        a.changes = [...(existing.changes ?? []).slice(-29), { changedDay: g.day, days: existing.days, dueDay: existing.dueDay }];
        Object.assign(existing, a);
    }
    else
        t.appointments.push(a);
    // Legacy completed records get a new, explicitly requested future plan, never a retrospective result.
    if (!t.courses.some(p => p.visitId === visitId)) {
        const p = buildCourse(v, g.day);
        if (p)
            t.courses.push(p);
    }
    t.appointmentDraft = undefined;
    return n;
}
export function processCareEvents(g, day) {
    if (g.singleVisitResults)
        return;
    const t = g.careTimeline;
    if (!t)
        return;
    for (const p of t.courses.filter(p => !p.processed && p.reviewDay <= day).sort((a, b) => a.reviewDay - b.reviewDay)) {
        p.processed = true;
        const id = 'message:' + p.id;
        if (t.messages.some(m => m.id === id))
            continue;
        const c = clinicalCase(p.root);
        if (!c)
            continue;
        const later = g.visits.some(v => v.followupRecord?.rootCaseId === p.root && v.id !== p.visitId && v.day >= p.createdDay);
        const active = g.draft?.previousVisitId === p.visitId || Object.values(g.parkedDrafts ?? {}).some(d => d.previousVisitId === p.visitId);
        // Never cancel a newer or already-admitted visit using an older plan.
        if (later)
            continue;
        const recovered = p.outcome === 'recovered' && !active, kind = recovered ? 'recovered' : p.outcome === 'recovered' ? 'partial' : p.outcome;
        const a = t.appointments.find(a => a.visitId === p.visitId && ['scheduled', 'due'].includes(a.status));
        if (recovered && a)
            a.status = 'cancelled-recovered';
        const oldVirtue = g.learning?.virtue ?? 0;
        if (recovered)
            learningChange(g, { id: 'recovery:' + p.root, currency: 'virtue', amount: 3, title: '恢复回访 · ' + c.info.name, source: 'followup', ref: id });
        const message = { id, visitId: p.visitId, root: p.root, day: p.reviewDay, name: c.info.name, portrait: c.info.portrait, kind, text: recovered ? '小大夫，' + p.goals.map(x => x.after).join('；') + '。给你报个平安，这次不用再跑一趟啦。' : kind === 'partial' ? '这段时间的变化我记下来了，还想按约定和您再核对一下。' : '还没能确认好转，想和您再把这段时间的变化核对清楚。', goals: p.goals.map(x => ({ label: x.label, after: recovered ? x.after : '仍需新的记录核对' })), cancelledAppointment: recovered ? a?.id : undefined, virtue: (g.learning?.virtue ?? 0) - oldVirtue, read: false };
        t.messages.unshift(message);
    }
    for (const a of t.appointments)
        if (a.status === 'scheduled' && a.dueDay <= day)
            a.status = 'due';
}
export function careAdvanceTarget(g) { return Math.min(g.day + 1, g.careTimeline?.pendingAdvance?.targetDay ?? g.day + 1); }
export function advanceCareSegment(g, targetDay) {
    const t = g.careTimeline;
    if (!t) {
        g.day = targetDay;
        return;
    }
    const events = g.singleVisitResults ? [] : [...t.courses.filter(p => !p.processed && p.reviewDay > g.day && p.reviewDay <= targetDay).map(p => p.reviewDay), ...t.appointments.filter(a => a.status === 'scheduled' && a.dueDay > g.day && a.dueDay <= targetDay).map(a => a.dueDay)];
    const next = events.length ? Math.min(...events) : targetDay;
    g.day = next;
    processCareEvents(g, next);
    t.pendingAdvance = next < targetDay ? { targetDay, period: g.period } : undefined;
}
export function openPatientMessage(g, id) { const t = g.careTimeline, m = id ? t?.messages.find(m => m.id === id) : t?.messages.find(m => !m.read) ?? t?.messages[0]; if (!m)
    throw Error('还没有患者来信。'); const n = structuredClone(g); n.careTimeline.selectedMessage = m.id; n.careTimeline.messages.find(x => x.id === m.id).read = true; n.route = 'patientMail'; n.revision++; return n; }
const integer = (x) => Number.isSafeInteger(x) && x >= 0;
export function validCareTimeline(t, g) {
    const x = t;
    if (!x || x.version !== 1 || !Array.isArray(x.appointments) || !Array.isArray(x.messages) || !Array.isArray(x.courses))
        return false;
    const source = (id) => typeof id === 'string' && g.visits.some(v => v.id === id);
    const rootOf = (id) => { const v = g.visits.find(v => v.id === id), c = v && clinicalCase(v.caseId); return c?.revisit?.rootCaseId ?? c?.id; };
    if (!x.appointments.every(a => {
        if (!a || typeof a.caseId !== 'string')
            return false;
        const follow = clinicalCase(a.caseId)?.revisit;
        return !!follow && a.id === 'appointment:' + a.visitId && source(a.visitId) && a.root === rootOf(a.visitId)
            && follow.rootCaseId === a.root && follow.round === a.round
            && integer(a.createdDay) && Number.isSafeInteger(a.days) && a.days >= 7 && a.days <= 30 && a.dueDay === a.createdDay + a.days
            && ['scheduled', 'due', 'checked-in', 'completed', 'cancelled-recovered'].includes(a.status) && typeof a.reply === 'string'
            && (a.changes === undefined || Array.isArray(a.changes) && a.changes.every(c => integer(c.changedDay) && Number.isSafeInteger(c.days) && c.days >= 7 && c.days <= 30 && integer(c.dueDay)));
    }))
        return false;
    if (!x.courses.every(p => p && p.version === 1 && p.id === 'course:' + p.visitId && source(p.visitId) && p.root === rootOf(p.visitId) && integer(p.createdDay) && integer(p.reviewDay) && p.reviewDay >= p.createdDay && ['recovered', 'partial', 'uncertain'].includes(p.outcome) && typeof p.processed === 'boolean' && Array.isArray(p.goals) && p.goals.length === 2 && p.goals.every(v => typeof v.label === 'string' && typeof v.before === 'string' && typeof v.after === 'string') && Array.isArray(p.forecast) && p.forecast.every(v => typeof v === 'string')))
        return false;
    if (!x.messages.every(m => m && m.id === 'message:course:' + m.visitId && source(m.visitId) && m.root === rootOf(m.visitId) && x.courses.some(p => p.visitId === m.visitId && p.processed && p.reviewDay === m.day) && integer(m.day) && typeof m.name === 'string' && typeof m.portrait === 'string' && ['recovered', 'partial', 'uncertain'].includes(m.kind) && typeof m.text === 'string' && typeof m.read === 'boolean' && integer(m.virtue) && m.virtue <= 3 && Array.isArray(m.goals) && m.goals.length === 2 && m.goals.every(v => typeof v.label === 'string' && typeof v.after === 'string') && (m.cancelledAppointment === undefined || x.appointments.some(a => a.id === m.cancelledAppointment && a.visitId === m.visitId && a.status === 'cancelled-recovered'))))
        return false;
    if ([x.courses, x.messages, x.appointments].some(list => new Set(list.map(v => v.id)).size !== list.length))
        return false;
    return (x.selectedMessage === undefined || x.messages.some(m => m.id === x.selectedMessage)) && (x.appointmentDraft === undefined || source(x.appointmentDraft.visitId) && integer(x.appointmentDraft.days) && x.appointmentDraft.days >= 7 && x.appointmentDraft.days <= 30) && (x.pendingAdvance === undefined || integer(x.pendingAdvance.targetDay) && x.pendingAdvance.targetDay > g.day && x.pendingAdvance.period === g.period);
}
/** Presentation-only view of the sealed plan. Never builds a missing historical course,
 * advances the calendar, processes an event, or reassesses a historical score. */
export function coursePreview(g, v) {
    const course = g.careTimeline?.courses.find(p => p.visitId === v.id);
    const message = g.careTimeline?.messages.find(m => m.visitId === v.id);
    const report = v.clinicalReport;
    const observation = observationArchived(v);
    const state = report?.needle ? 'needle' : observation ? 'observation' : v.route === 'observe' ? 'observe' : course?.outcome ?? 'missing';
    const days = course ? course.reviewDay - course.createdDay : null;
    const title = state === 'needle' ? '等待复诊记录' : state === 'observation' ? '本次变化已核对，继续观察' : state === 'observe' ? '暂缓用药，变化仍待观察' : state === 'recovered' ? '预计本例目标可达成' : state === 'partial' ? '有改善方向，尚不能判定恢复' : state === 'uncertain' ? '当前方案尚不能判断好转' : '本例尚无封存推演';
    const explanation = v.simulation?.reason ?? (state === 'needle' ? '已收好本例选穴依据和模拟点击记录。下次再核对胃口、饭后感受和活动耐受的变化。' : state === 'observation' ? '本次观察记录已归档。尚未到核对时点的目标，继续保留不确定性。' : state === 'observe' ? '本次没有开具方药，不能把后续变化归因于药物。' : state === 'recovered' ? '封存判断与本例方药规则匹配，进入预写的目标达成分支。这里只是游戏推演，不代表已经恢复。' : state === 'partial' ? (report?.matched ? '本例方案匹配，但已编写病程只支持继续核对，不承诺全部恢复。' : '方剂或证候有部分对应，但依据、治法或克数仍有待核对，不承诺恢复。') : state === 'uncertain' ? '本次方案与资料尚未形成完整对应，已编写病程不能确认好转。' : '旧案或本例没有保存病程模型，不补写恢复时间或结果。');
    const links = report ? [
        { label: '本次依据', ok: v.simulation?.kind === 'formula' ? v.simulation.missing.length === 0 : report.evidence && !report.missing.length, text: v.simulation?.version === 2 && v.simulation.kind === 'formula' ? (v.simulation.missing.length ? '四诊资料仍有缺项，已在综合评分中体现' : '本次已采集资料保留在病案') : v.simulation?.kind === 'formula' ? v.simulation.reason : report.missing.length ? '仍缺：' + (report.casePlan ? report.missing : report.missing.map(id => ({ pulse: '切脉记录', observe: '人物望诊', tongue: '舌象记录', digest: '饭后追问' }[id] ?? '问诊资料'))).join('、') : report.evidence ? '必要依据已记录' : '依据仍待核对' },
        ...(!report.casePlan || report.eight.length ? [{ label: '八纲判断', ok: report.eight.every(axis => axis.correct), text: report.eight.every(axis => axis.correct) ? '已填写的维度与本例对应' : '仍有维度与本例资料不符' }] : []),
        ...(!report.casePlan || v.route === 'formula' ? [{ label: '证候与治法', ok: report.pattern && report.method, text: report.pattern && report.method ? '与本例资料对应' : '证候或治法尚未对应' }] : []),
        report.needle ? { label: '针灸选穴', ok: true, text: '三穴与本例研习参考一致，点击时机另记' } : { label: v.route === 'formula' ? '方剂与克数' : '本次处置', ok: v.simulation?.version === 2 && v.simulation.kind === 'formula' ? v.simulation.grade === 100 : v.route === 'formula' ? report.formula === true && report.dose === true : report.matched, text: v.simulation?.version === 2 && v.simulation.kind === 'formula' ? v.simulation.reason : v.route === 'formula' ? (report.formula === true ? (report.dose === true ? '方剂与克数均在本例研习范围' : '方剂方向对应，配伍或克数仍待核对') : '方剂不在本例已核对方案内') : v.route === 'observe' ? '未开具方药，按观察记录核对' : '本例按已封存处置记录保留' }
    ] : [];
    return { state, title, explanation, days, createdDay: course?.createdDay, reviewDay: course?.reviewDay,
        goals: observation ? (v.followupRecord?.comparisons ?? []).map(x => ({ label: x.label, before: x.before, after: x.after, confirmed: true })) : course?.goals.map(x => ({ label: x.label, before: x.before, after: state === 'recovered' ? x.after : '目标：' + x.after + '（尚待核对）', confirmed: false })) ?? [],
        links, basis: report ? [...new Set(report.eight.flatMap(axis => axis.basis))] : [], doseIssues: report?.doseIssues.slice() ?? [],
        message: message ? { day: message.day, kind: message.kind, text: message.text } : undefined };
}
