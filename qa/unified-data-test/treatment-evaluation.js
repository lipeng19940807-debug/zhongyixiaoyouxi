import { effectiveClues, diagnosticEvidence, differentialOptions } from './diagnostic-play.js';
import { AXES, assessClinical, clinicalCase, clinicalNeedleRule, patternById } from './clinical.js';
import { FORMULAS, HERB_IDS } from './content.js';
import { planTargets, planQuestions } from './three-patient-plan.js';
import { requiredInquiryFacts, scoredInquiryOf, scoredInquiryRounds, scoredInquiryOutcome } from './qinghe-inquiry.js';
const CANDIDATES = {
    'clinic-qinghe': ['B', 'yigong', 'C', 'yiwei', 'bazhen'], 'clinic-wind': ['guizhi', 'guizhi-gegen', 'B', 'baohe', 'yiwei'],
    'clinic-blood': ['C', 'bazhen', 'B', 'yiwei', 'guizhi'], 'clinic-food': ['baohe', 'B', 'yigong', 'yiwei', 'guizhi'],
    'clinic-qizhi': ['yigong', 'B', 'C', 'bazhen', 'yiwei'], 'clinic-qiblood': ['bazhen', 'B', 'C', 'yigong', 'yiwei'],
    'clinic-yin': ['yiwei', 'B', 'yigong', 'C', 'baohe'], 'clinic-stiff': ['guizhi-gegen', 'guizhi', 'B', 'baohe', 'yiwei']
};
export function recordedFacts(id, clues, run) { const c = clinicalCase(id); return c ? [...new Map([...c.facts, ...planQuestions(id).map(q => q.clue)].filter(f => effectiveClues(id, clues, run).some(x => x.id === f.id && x.title === f.title)).map(f => [f.id, f])).values()] : []; }
export function formulaCandidates(id) {
    const c = clinicalCase(id), root = c?.revisit?.rootCaseId ?? id;
    const legacy = CANDIDATES[root];
    if (legacy || !c)
        return (legacy ?? ['A', 'B', 'C', 'guizhi', 'yiwei']).flatMap(id => FORMULAS.filter(f => f.id === id));
    const authored = [...new Set(c.rules.map(rule => rule.formula))];
    if (!authored.length)
        return [];
    const alternatives = FORMULAS.filter(f => !authored.includes(f.id));
    const offset = Array.from(id).reduce((total, char) => total + char.charCodeAt(0), 0) % Math.max(1, alternatives.length);
    const choose = new Set([...authored, ...[...alternatives.slice(offset), ...alternatives.slice(0, offset)].slice(0, Math.max(0, 5 - authored.length))]);
    return FORMULAS.filter(f => choose.has(f.id));
}
export function recommendedFormulas(id, clues, run, required) { const c = clinicalCase(id), facts = recordedFacts(id, clues, run); return c && (required ?? c.requiredFacts).every(id => facts.some(f => f.id === id)) ? [...new Set(c.rules.map(r => r.formula))].slice(0, 2) : []; }
// Selection assistance is read-only. Correct submitted diagnosis can reveal
// its authored formula direction, while missing facts remain missing and do
// not satisfy the strict recommendation, assessment, or score gates above.
export function treatmentFormulaGuidance(draft) {
    const c = clinicalCase(draft.caseId), decision = draft.clinical;
    const pattern = patternById(decision?.pattern ?? '');
    const empty = { status: 'none', formulas: [], missing: [], basis: [], pattern: '', method: '' };
    if (!c || !decision || !pattern || draft.route === 'observe' || draft.route === 'needle' || c.revisit?.outcome === 'improved'
        || !c.patterns.includes(decision.pattern) || !c.methods.includes(decision.method) || pattern.method !== decision.method
        || decision.pattern === 'recovery' || decision.pattern === 'uncertain')
        return empty;
    const facts = recordedFacts(c.id, draft.clues, draft.diagnosticRun);
    const required = requiredInquiryFacts(c.id, !!scoredInquiryOf(draft));
    const missing = required.filter(id => !facts.some(f => f.id === id));
    const available = new Set(formulaCandidates(c.id).map(f => f.id));
    const formulas = [...new Set(c.rules.map(r => r.formula))].filter(id => available.has(id)).slice(0, 2);
    if (!formulas.length)
        return empty;
    return { status: missing.length ? 'conditional' : 'recommended', formulas, missing, basis: facts.filter(f => required.includes(f.id)), pattern: pattern.name, method: decision.method };
}
export function tentativeFormulas(id, clues, run, required) { const options = differentialOptions(id, clues, run, required); return options && !options.clear ? options.formulas : []; }
export function ruleFor(id, formula, recipe) {
    const rules = clinicalCase(id)?.rules.filter(r => r.formula === formula) ?? [];
    const score = (r) => r.required.filter(h => recipe[h] > 0).length + r.required.filter(h => { const range = r.ranges[h] ?? r.optional?.[h]?.range; return range && recipe[h] >= range[0] && recipe[h] <= range[1]; }).length;
    return rules.sort((a, b) => score(b) - score(a))[0];
}
export const HERB_PROPERTIES = { chenpi: { text: '苦、辛，温 · 理气健脾', source: 'https://sys01.lib.hkbu.edu.hk/cmed/mmid/detail.php?pid=B00162' } };
export function treatmentEvaluation(d, herb) {
    const required = requiredInquiryFacts(d.caseId, !!d.scoredInquiry);
    const c = clinicalCase(d.caseId), facts = recordedFacts(d.caseId, d.clues, d.diagnosticRun), support = facts.map(f => f.id), ready = !!c && required.every(id => support.includes(id)), rule = ruleFor(d.caseId, d.formula, d.recipe), f = FORMULAS.find(f => f.id === d.formula);
    const range = rule?.ranges[herb] ?? rule?.optional?.[herb]?.range, grams = d.recipe[herb], doseState = !range ? 'unknown' : grams < range[0] ? 'low' : grams > range[1] ? 'high' : 'fit';
    const structure = !!rule && rule.required.every(h => d.recipe[h] > 0) && HERB_IDS.every(h => !d.recipe[h] || !!rule.ranges[h] || !!rule.optional?.[h]);
    const report = assessClinical(d.caseId, d.clinical, effectiveClues(d.caseId, d.clues, d.diagnosticRun), support, d.route, d.formula, d.recipe, undefined, required);
    const additions = rule ? Object.entries(rule.optional ?? {}).filter(([, v]) => support.includes(v.fact)).map(([id, v]) => ({ id: id, reason: v.reason, range: v.range })) : [];
    const base = f ? Object.keys(f.recipe) : [];
    const baseFit = !!rule && base.every(h => { const r = rule.ranges[h] ?? rule.optional?.[h]?.range; return !!r && d.recipe[h] >= r[0] && d.recipe[h] <= r[1]; });
    const goals = [{ name: c && c.id.startsWith('story-') ? c.methods[0] : c?.revisit?.outcome === 'improved' ? '核对变化' : c?.info.formula === 'guizhi' || c?.info.formula === 'guizhi-gegen' ? '解肌调营卫' : c?.info.formula === 'C' ? '补血调血' : c?.info.formula === 'baohe' ? '消食和胃' : c?.info.formula === 'yiwei' ? '养阴益胃' : c?.info.formula === 'bazhen' ? '益气补血' : '益气健脾', ok: ready && baseFit }];
    if (!additions.length && c?.revisit?.rootCaseId === 'clinic-qizhi' || !additions.length && c?.id === 'clinic-qizhi') {
        const r = rule?.ranges.chenpi;
        goals.push({ name: '行气加味', ok: ready && !!r && d.recipe.chenpi >= r[0] && d.recipe.chenpi <= r[1] });
    }
    if (additions.length)
        goals.push({ name: additions[0].id === 'chenpi' ? '行气加味' : '兼证加味', ok: ready && additions.every(a => d.recipe[a.id] >= a.range[0] && d.recipe[a.id] <= a.range[1]) });
    return { ready, rule, range, grams, doseState, structure, additions, report, goals, matched: ready && !!report?.matched, properties: HERB_PROPERTIES[herb] };
}
function legacyScoreDiagnosis(v, lockedDiagnosis = false) {
    const c = clinicalCase(v.caseId);
    if (!c || !v.clinicalReport)
        return;
    const required = requiredInquiryFacts(c.id, !!v.scoredInquiry);
    const facts = recordedFacts(c.id, v.clues, v.diagnosticRun), ids = facts.map(f => f.id), complete = required.every(id => ids.includes(id)), r = v.clinicalReport;
    const quality = diagnosticEvidence(c.id, v.clues, v.diagnosticRun, required);
    const evidence = v.diagnosticRun && quality ? 20 * quality.scoreRatio : 20 * required.filter(id => ids.includes(id)).length / Math.max(1, required.length);
    const first = v.diagnosticRun?.decisions;
    const axes = AXES.reduce((n, a) => n + (c.eight[a.id].includes(v.clinical?.eight[a.id] ?? '') ? 7.5 * (first?.eight[a.id] && !c.eight[a.id].includes(first.eight[a.id]) ? .5 : 1) : 0), 0);
    const pattern = (r.pattern ? 10 * (first?.pattern && !c.patterns.includes(first.pattern) ? .5 : 1) : 0) + (r.method ? 10 * (first?.method && !c.methods.includes(first.method) ? .5 : 1) : 0);
    let formula = 0, reason = '本例尚未编写此治疗路线评分';
    if (c.revisit?.outcome === 'improved' && v.route === 'observe') {
        formula = r.matched ? 30 : 0;
        reason = '本次无明确用药指征，按变化与观察安排核对';
    }
    else if (v.route === 'needle' && r.needle) {
        formula = 30;
        reason = '三穴与本例研习参考一致，点击时机另列。';
    }
    else if (v.route === 'formula') {
        const rule = ruleFor(c.id, v.formula, v.recipe);
        if (rule) {
            const extra = HERB_IDS.some(h => v.recipe[h] > 0 && (!rule.ranges[h] && !rule.optional?.[h] || !!rule.optional?.[h] && !ids.includes(rule.optional[h].fact)));
            const n = Math.max(1, rule.required.length), doseHerbs = [...new Set([...rule.required, ...HERB_IDS.filter(h => v.recipe[h] > 0 && (!!rule.ranges[h] || !!rule.optional?.[h]))])];
            formula = 10 + (extra ? 0 : 10 * rule.required.filter(h => v.recipe[h] > 0 && (!rule.optional?.[h] || ids.includes(rule.optional[h].fact))).length / n) + 10 * doseHerbs.filter(h => { const range = rule.ranges[h] ?? rule.optional?.[h]?.range; return !!range && v.recipe[h] >= range[0] && v.recipe[h] <= range[1]; }).length / Math.max(1, doseHerbs.length);
            reason = r.dose ? '配伍与克数均在本例研习范围' : r.doseIssues.join('；');
        }
        else
            reason = '所选方不在本例已核对方案内';
    }
    const items = [{ id: 'facts', title: '四诊依据', score: evidence, max: 20, reason: v.diagnosticRun && quality ? '按首次独立核对与当前有效记录计分；' + (quality.unresolved.join('、') || '本次必要资料已齐') : complete ? '已采集本例必要事实' : '仍缺本次原始资料' }, { id: 'eight', title: '八纲辨证', score: axes, max: 30, reason: (first ? '首次判断与当前判断共同计分；' : '') + (r.eight.filter(a => !a.correct).map(a => a.choice + '需再核对').join('；') || '当前各维度与本例接受判断一致') }, { id: 'pattern', title: '证候治法', score: pattern, max: 20, reason: (lockedDiagnosis ? '按已提交的选择计分。' : first ? '首次判断保留，改正可恢复部分分数；' : '') + (r.pattern && r.method ? '当前证候与治法一致' : '证候或治法尚待核对') }, { id: 'formula', title: r.needle ? '针灸选穴' : '方药加减', score: formula, max: 30, reason }];
    const rounded = items.map(i => ({ ...i, score: Math.floor(i.score * 10 + 1e-8) / 10 }));
    return { version: v.diagnosticRun ? 2 : 1, caseRevision: c.revision, items: rounded, total: (complete || !!v.diagnosticRun) && (!!v.diagnosticRun || v.route === 'formula' || !!r.needle || c.revisit?.outcome === 'improved' && v.route === 'observe') ? (v.diagnosticRun ? Math.floor(rounded.reduce((n, i) => n + i.score, 0) + 1e-8) : Math.round(items.reduce((n, i) => n + i.score, 0))) : null, matched: r.matched };
}
/** Evaluate the saved prescription itself, independently of the player's diagnostic record. */
export function prescriptionFit(v) {
    const rule = ruleFor(v.caseId, v.formula, v.recipe);
    if (!rule)
        return { direction: 0, structure: 0, dose: 0, requiredPresent: false, doseRatio: 0, extra: false };
    const c = clinicalCase(v.caseId);
    const authored = new Set([...(c?.facts ?? []), ...planQuestions(v.caseId).map(question => question.clue)].map(fact => fact.id));
    const extra = HERB_IDS.some(h => v.recipe[h] > 0 && (!rule.ranges[h] && !rule.optional?.[h] || !!rule.optional?.[h] && !authored.has(rule.optional[h].fact)));
    const present = rule.required.filter(h => v.recipe[h] > 0).length;
    const doseHerbs = [...new Set([...rule.required, ...HERB_IDS.filter(h => v.recipe[h] > 0 && (!!rule.ranges[h] || !!rule.optional?.[h]))])];
    const doseRatio = doseHerbs.filter(h => { const range = rule.ranges[h] ?? rule.optional?.[h]?.range; return !!range && v.recipe[h] >= range[0] && v.recipe[h] <= range[1]; }).length / Math.max(1, doseHerbs.length);
    return { direction: 10, structure: extra ? 0 : 10 * present / Math.max(1, rule.required.length), dose: 10 * doseRatio, requiredPresent: present === rule.required.length, doseRatio, extra };
}
/** Evidence-based selection score remains separate from the prescription's authored effect. */
export function formulaScoreParts(v) {
    const fit = prescriptionFit(v), rule = ruleFor(v.caseId, v.formula, v.recipe);
    if (!rule)
        return fit;
    const ids = recordedFacts(v.caseId, v.clues, v.diagnosticRun).map(f => f.id);
    const unsupported = HERB_IDS.some(h => v.recipe[h] > 0 && !!rule.optional?.[h] && !ids.includes(rule.optional[h].fact));
    return unsupported ? { ...fit, structure: 0, extra: true } : fit;
}
const scorePoints = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
/** Version 3 is sealed for new settlements. Historical records use their stored score. */
export function scoreDiagnosis(v, lockedDiagnosis = false) {
    if (!lockedDiagnosis)
        return legacyScoreDiagnosis(v);
    const c = clinicalCase(v.caseId), r = v.clinicalReport;
    if (!c || !r)
        return;
    const inquiry = scoredInquiryOf(v), required = requiredInquiryFacts(c.id, !!inquiry);
    const facts = recordedFacts(c.id, v.clues, v.diagnosticRun), quality = diagnosticEvidence(c.id, v.clues, v.diagnosticRun, required);
    let captured = (quality?.scoreRatio ?? 0) * (quality?.total ?? 0);
    for (const id of required)
        if (quality?.missing.includes(id) && facts.some(f => f.id === id))
            captured += 1;
    // A controlled partial answer earns half of that inquiry item, but never a complete clue.
    for (const [index, round] of (scoredInquiryRounds(c.id) ?? []).entries()) {
        if (!inquiry || !required.includes(round.factId) || facts.some(f => f.id === round.factId))
            continue;
        const option = inquiry.answers[index], answer = option && scoredInquiryOutcome(c.id, index, option);
        if (answer?.points === 5 && answer.clue && v.clues.some(f => f.id === answer.clue.id && f.title === answer.clue.title))
            captured += .5;
    }
    const evidence = 20 * captured / Math.max(1, quality?.total ?? required.length);
    const missingRequired = required.filter(id => !facts.some(f => f.id === id));
    const missingNames = missingRequired.map(id => ({ course: '起病经过', digest: '饮食二便', general: '寒热体力', associated: '伴随表现', daily: '近期变化', observe: '人物望诊', tongue: '舌象', pulse: '切脉' }[id] ?? id));
    const first = v.diagnosticRun?.decisions;
    const eight = AXES.reduce((sum, axis) => sum + (c.eight[axis.id].includes(v.clinical?.eight[axis.id] ?? '') ? 7.5 * (first?.eight[axis.id] && !c.eight[axis.id].includes(first.eight[axis.id]) ? .5 : 1) : 0), 0);
    const pattern = (r.pattern ? 10 : 0) + (r.method ? 10 : 0);
    let disposition = 0, title = '方药加减', reason = '尚未选择本次处置';
    if (v.route === 'formula') {
        const parts = formulaScoreParts(v);
        disposition = parts.direction + parts.structure + parts.dose;
        reason = `方剂 ${scorePoints(parts.direction)}/10 · 配伍 ${scorePoints(parts.structure)}/10 · 剂量 ${scorePoints(parts.dose)}/10`;
    }
    else if (v.route === 'needle') {
        title = '针灸处置';
        const expected = clinicalNeedleRule(c.id)?.points;
        const picked = r.needle?.points;
        const matches = expected && picked ? expected.filter(id => picked.some(point => point.id === id)).length : 0;
        disposition = expected?.length ? 30 * matches / expected.length : 0;
        reason = expected?.length && picked ? `选穴对应 ${matches}/${expected.length} · ${scorePoints(disposition)}/30；点击时机另列` : '尚未保存可核对的选穴记录';
    }
    else if (v.route === 'observe') {
        title = '观察安排';
        const archived = !!v.followupRecord?.observationClosed;
        const target = planTargets(c.id).find(t => t.id === v.casePlan?.target);
        disposition = archived ? 30 : target ? 15 + (facts.length ? 15 : 0) : facts.length ? 15 : 0;
        reason = archived ? '已核对变化并归档，观察处置30/30' : target ? `观察目标已记录${facts.length ? '，有本次线索支持' : '，依据仍待补充'}` : '已暂缓用药，具体观察目标待补充';
    }
    const wrong = r.eight.filter(axis => !axis.correct && axis.choice !== '待辨');
    const submitted = AXES.filter(axis => !!v.clinical?.eight[axis.id]);
    const pending = submitted.filter(axis => v.clinical?.eight[axis.id] === '待辨');
    const axisReason = `已提交 ${submitted.length}/4 组` + (pending.length ? `，${pending.length}组待辨` : '') + (wrong.length ? '；' + wrong.map(axis => ({ location: '表里', temperature: '寒热', strength: '虚实', yinYang: '阴阳' }[axis.axis]) + '判断有偏差').join('、') : submitted.length === 4 && !pending.length ? '，与本例对应' : '');
    const items = [
        { id: 'facts', title: '四诊依据', score: evidence, max: 20, reason: missingNames.length ? '按实际采集计分；待补 ' + missingNames.join('、') : evidence < 20 ? '记录已齐，首次采样或辨认扣分' : '必要记录已齐，独立采集完整' },
        { id: 'eight', title: '八纲辨证', score: eight, max: 30, reason: !v.clinical || !Object.values(v.clinical.eight).some(Boolean) ? '本次未判断八纲' : axisReason },
        { id: 'pattern', title: '证候治法', score: pattern, max: 20, reason: !v.clinical?.pattern && !v.clinical?.method ? '本次未判断证候与治法' : `证候 ${r.pattern ? 10 : 0}/10 · 治法 ${r.method ? 10 : 0}/10` },
        { id: 'formula', title, score: disposition, max: 30, reason },
    ].map(item => ({ ...item, score: scorePoints(item.score) }));
    const matched = v.route === 'formula' ? required.every(id => facts.some(f => f.id === id)) && r.evidence && r.pattern && r.method && AXES.every(axis => c.eight[axis.id].includes(v.clinical?.eight[axis.id] ?? '')) && r.formula === true && r.dose === true : r.matched;
    return { version: 3, caseRevision: c.revision, items, total: scorePoints(items.reduce((sum, item) => sum + item.score, 0)), matched };
}
