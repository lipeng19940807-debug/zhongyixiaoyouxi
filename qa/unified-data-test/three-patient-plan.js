import { clinicalCase } from './clinical.js';
import { effectiveClues } from './diagnostic-play.js';
const plans = {
    'clinic-qinghe': {
        heading: '把两条线索对起来',
        prompt: '先问饭量和大便，再找一条能印证的记录。',
        featured: ['meal-baseline', 'course'],
        groups: [{ ids: ['meal-baseline', 'digest'], label: '胃口与便次' }, { ids: ['general', 'course', 'pulse'], label: '病程、体力或可靠脉象' }],
        targets: [{ id: 'meal', label: '饭量与饭后变化', reply: '我记下每顿吃了多少，吃完是舒服些还是还会胀。' }, { id: 'energy', label: '做活时的体力', reply: '我会记一记，原来做不动的活儿能不能接着做。' }],
        diary: ['这几天我把饭量和饭后的感受逐顿记下了。', '我另记了做活儿多久会累，好和上次对照。'],
    },
    'clinic-wind': {
        heading: '发热之后，先问哪一句？',
        prompt: '可以先问起病，也可以先追问出汗时吹到风的感受。',
        featured: ['general', 'course'],
        groups: [{ ids: ['course'], label: '头痛发热从何时开始' }, { ids: ['general'], label: '汗出时遇风的感受' }],
        targets: [{ id: 'wind', label: '头痛发热与汗出遇风', reply: '我把哪会儿发热、出汗，什么时候吹风难受分开记。' }],
        diary: ['我把这几天头痛、发热的时点单独记了一栏。', '另一栏记出汗和吹风的感受，和退没退热分开。'],
    },
    'clinic-blood': {
        heading: '近况和周期分开记',
        prompt: '先看近期头晕心悸，再决定是否要核对另一个时间尺度的记录。',
        featured: ['daily', 'associated'],
        groups: [{ ids: ['daily'], label: '近期头晕与心悸' }, { ids: ['associated'], label: '上一次经量与色泽' }, { ids: ['observe', 'pulse'], label: '唇色或可靠脉象' }],
        targets: [{ id: 'daily', label: '近期头晕与心悸', reply: '我记一下头晕和心悸是哪天出现的。经量等有新记录再来核对。' }, { id: 'cause', label: '优先核查原因', reply: '如果有相关的检查记录，我会带来。经量等下一周期再核对。' }],
        diary: ['这几天有没有头晕、心悸，我都另外记着。', '还没到下一周期，手头没有新的经量记录。'],
    },
};
export function threePlan(caseId) {
    const root = clinicalCase(caseId)?.revisit?.rootCaseId ?? caseId;
    return Object.prototype.hasOwnProperty.call(plans, root) ? plans[root] : undefined;
}
const windFollowupTargets = [
    { id: 'fever', label: '继续核对头痛与发热', reply: '下一次我会把仍有头痛或发热的时点带来。' },
    { id: 'weather', label: '继续核对汗出与遇风', reply: '我把什么时候出汗、什么时候还是怕风另记了一栏。' },
];
export function planTargets(caseId) {
    const list = threePlan(caseId)?.targets ?? [];
    return clinicalCase(caseId)?.revisit?.rootCaseId === 'clinic-wind' ? [...list, ...windFollowupTargets] : list;
}
export function validCasePlan(value, caseId) {
    const plan = value, config = threePlan(caseId), follow = clinicalCase(caseId)?.revisit;
    return !!plan && plan.version === 1 && !!config && (plan.target === undefined || planTargets(caseId).some(x => x.id === plan.target))
        && (plan.reviewed === undefined || !!follow && Array.isArray(plan.reviewed) && plan.reviewed.length <= 2 && new Set(plan.reviewed).size === plan.reviewed.length && plan.reviewed.every(n => n === 0 || n === 1))
        && (plan.action === undefined || ['observe', 'adjust', 'archive'].includes(plan.action) && (plan.action !== 'archive' || follow?.outcome === 'improved'))
        && (plan.partial === undefined || plan.partial === true && follow?.rootCaseId === 'clinic-blood' && plan.action === 'archive');
}
const question = (id, question, answer) => ({
    id, question, answer, clue: { id, kind: '问询', title: answer, detail: '本次问询 · 游戏病例自述。' },
});
const mealBaseline = question('meal-baseline', '最近饭量和大便有什么变化？', '最近吃一点就觉得饱，大便也比平时稀。');
const recentBlood = question('daily', '最近哪几天容易头晕，还有心悸吗？', '近来还是容易头晕，偶尔心里跳得快，和两个月前刚开始时差不多。');
export function planQuestions(caseId) {
    const c = clinicalCase(caseId);
    if (!c || c.revisit)
        return [];
    const custom = caseId === 'clinic-qinghe' ? mealBaseline : caseId === 'clinic-blood' ? recentBlood : undefined;
    return custom ? [custom, ...c.info.questions] : c.info.questions;
}
export function planEvidence(draft) {
    const c = clinicalCase(draft.caseId);
    const known = effectiveClues(draft.caseId, draft.clues, draft.diagnosticRun).filter(clue => [...c.facts, ...planQuestions(draft.caseId).map(q => q.clue)].some(f => f.id === clue.id && f.kind === clue.kind && f.title === clue.title));
    const groups = threePlan(draft.caseId).groups;
    const gaps = groups.filter(g => !g.ids.some(id => known.some(k => k.id === id)));
    return {
        known,
        groups,
        gaps,
        missing: gaps.map(g => g.label),
    };
}
export function planTarget(record) {
    const config = threePlan(record.caseId);
    return planTargets(record.caseId).find(t => t.id === record.casePlan?.target) ?? config?.targets[0];
}
export function planComparisons(g, draft) {
    const c = clinicalCase(draft.caseId), follow = c?.revisit;
    if (!follow)
        return [];
    const previousId = 'previousVisitId' in draft ? draft.previousVisitId : 'followupRecord' in draft ? draft.followupRecord?.previousVisitId : undefined;
    const previous = g.visits.find(v => v.id === previousId);
    const old = previous?.followupRecord?.comparisons;
    const priorTarget = previous && planTarget(previous)?.id;
    const base = follow.comparisons.map((item, index) => {
        let before = old?.find(x => x.label === item.label)?.after ?? item.before;
        let after = item.after;
        if (follow.outcome === 'unchanged') {
            after = index === 0 ? '这几天' + item.label + '和上次相比没有明显变化。' : '在我记下的几个日子里，这项感受仍在，没法确认好转。';
            if (follow.rootCaseId === 'clinic-wind')
                after = index === 0 ? '这两天头痛和发热少些，但还想继续记。' : '出汗时吹风还是不舒服，这一组还没好转。';
        }
        if (follow.rootCaseId === 'clinic-blood' && index === 1) {
            // A second followup stores this row under the renamed label; read it before falling back.
            before = old?.find(x => x.label === item.label)?.after ?? old?.find(x => x.label === '心悸与周期记录')?.after ?? '上次已记录经量偏少；当时偶有心悸。';
            after = follow.outcome === 'improved' ? '心悸近几日未再出现。经量还没到下一周期，继续待核对。' : '偶尔仍觉心悸。经量还没到下一周期，继续待核对。';
            if (priorTarget === 'cause')
                after += ' 本次没有新的检查记录，原因仍需核对。';
            return { ...item, label: '心悸与周期记录', before, after };
        }
        return { ...item, before, after };
    });
    return priorTarget === 'energy' || priorTarget === 'weather' ? [base[1], base[0]] : base;
}
export function planFeedback(visit) {
    const target = planTarget(visit);
    if (visit.casePlan?.action === 'archive') {
        return { title: '本次观察已归档', detail: visit.casePlan.partial ? '近期头晕、心悸已核对。经量留在病案，待下一周期。' : '已和上次计划对照，记录了两项新变化。', reply: '这次带来的变化已经对上了。' };
    }
    if (visit.route === 'observe') {
        return { title: '已记录观察计划', detail: target?.label ?? '', reply: target?.reply ?? '' };
    }
    const report = visit.clinicalReport;
    if (report?.matched)
        return { title: '本次判断有依据', detail: (target?.label ?? '本次变化') + ' · 待复诊核对', reply: target?.reply ?? '' };
    const missing = report?.missing ?? [];
    return { title: missing.length ? '还有依据待核对' : '判断和方案仍待核对', detail: missing.length ? missing.join('、') : '可在复盘中对照这次的选择。', reply: target?.reply ?? '' };
}
export function applyPlanEvidence(report, draft, archived) {
    const c = clinicalCase(draft.caseId);
    const missing = c.revisit ? (draft.casePlan?.reviewed?.length === 2 ? [] : ['本次变化记录']) : planEvidence(draft).missing;
    const matched = archived || draft.route === 'formula' && !missing.length && report.pattern && report.method && report.formula === true && report.dose === true;
    return { ...report, casePlan: true, missing, evidence: !missing.length, matched,
        eight: report.eight.filter(item => item.choice !== '未选择'),
        summary: archived ? '已把本次记录与原计划核对，观察病案已归档。' : matched ? '各项关键记录和本例处置吻合，变化待复诊核对。' : draft.route === 'observe' ? '观察目标已录入病案。' : '证据、判断或处置仍有待核对。' };
}
