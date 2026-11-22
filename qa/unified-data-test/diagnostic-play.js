import { pulseSamplingResult } from './pulse.js';
import { clinicalCase, CLINICAL_CASES, clinicalPatterns, patternById, mealComparison } from './clinical.js';
import { clinicalTongue, patientAsset } from './observation.js';
import { observationTargets, observationProgress, evaluateObservation } from './observation-targets.js';
import { unifiedClinicalSeed } from './unified-clinical-cases.js';
export const newDiagnosticRun = () => ({ version: 1, observations: {} });
/** First independently checked attempt is retained even after correction. */
export function captureObservation(run, asset, list, session, closing = false, reference = false) {
    const next = structuredClone(run ?? newDiagnosticRun());
    if (!list || asset.source !== 'patient')
        return next;
    const old = next.observations[asset.view], same = old?.assetId === asset.id && old.targetVersion === list.version;
    const first = { ...(same ? old.first : {}) }, last = session.marks.find(m => m.id === session.lastCheckedId), checked = last && list.targets.find(t => t.part === last.part);
    if (checked && !(checked.id in first))
        first[checked.id] = evaluateObservation(last, list).result === 'matched';
    if (closing)
        for (const target of list.targets)
            if (!(target.id in first))
                first[target.id] = false;
    const progress = observationProgress(session, list), current = Object.fromEntries(list.targets.map(t => [t.id, progress.confirmedTargets.has(t.id)]));
    next.observations[asset.view] = { assetId: asset.id, targetVersion: list.version, targets: list.targets.map(t => t.id), first, current, closed: closing || !!(same && old.closed), reference: reference || !!(same && old.reference) };
    return next;
}
export function capturePulse(run, sample) {
    const next = structuredClone(run ?? newDiagnosticRun());
    next.pulse = { first: next.pulse?.first ?? structuredClone(sample), latest: structuredClone(sample), attempts: Math.min(9999, (next.pulse?.attempts ?? 0) + 1) };
    return next;
}
export function captureDecision(run, decision) {
    const next = structuredClone(run ?? newDiagnosticRun());
    next.decisions ??= { eight: {} };
    for (const [id, value] of Object.entries(decision.eight))
        if (value && !next.decisions.eight[id])
            next.decisions.eight[id] = value;
    if (decision.pattern && !next.decisions.pattern)
        next.decisions.pattern = decision.pattern;
    if (decision.method && !next.decisions.method)
        next.decisions.method = decision.method;
    return next;
}
export function effectiveClues(caseId, clues, run) {
    return clues.filter(f => { if (!run)
        return true; const view = f.id === 'observe' ? 'face' : f.id === 'tongue' ? 'tongue' : undefined, ob = view && run.observations[view]; if (ob)
        return !!ob.reference || ob.targets.length > 0 && ob.targets.every(id => ob.current[id]); if (f.id === 'pulse' && run.pulse)
        return pulseSamplingResult(run.pulse.latest.hits, run.pulse.latest.total).usable; return true; });
}
export function diagnosticEvidence(caseId, clues, run, requirement) {
    const c = clinicalCase(caseId);
    if (!c)
        return;
    const required = requirement ?? c.requiredFacts;
    const genuine = new Set(effectiveClues(caseId, clues, run).filter(f => c.facts.some(s => s.id === f.id && s.title === f.title)).map(f => f.id));
    let total = 0, current = 0, first = 0;
    const unresolved = [];
    for (const id of required) {
        const view = id === 'observe' ? 'face' : id === 'tongue' ? 'tongue' : undefined;
        if (view) {
            const a = view === 'face' ? patientAsset(c.info.portrait) : clinicalTongue(c.id), list = a && observationTargets(caseId, a), ob = run?.observations[view], targets = list?.targets.map(t => t.id) ?? [id];
            total += targets.length;
            if (ob) {
                current += ob.reference ? targets.length : targets.filter(t => ob.current[t]).length;
                first += targets.filter(t => ob.first[t] && ob.current[t]).length;
                for (const t of targets)
                    if (!ob.current[t] && !ob.reference)
                        unresolved.push((view === 'face' ? '人物' : '舌象') + ' · ' + (list?.targets.find(x => x.id === t)?.label ?? t));
            }
            else if (genuine.has(id)) {
                current += targets.length;
                first += targets.length;
            }
            else
                unresolved.push(view === 'face' ? '人物观察' : '舌象');
        }
        else {
            total++;
            if (id === 'pulse' && run?.pulse) {
                current += genuine.has(id) ? 1 : run.pulse.latest.hits / run.pulse.latest.total;
                first += Math.min(run.pulse.first.hits / run.pulse.first.total, run.pulse.latest.hits / run.pulse.latest.total);
                if (!genuine.has(id))
                    unresolved.push('切脉' + pulseSamplingResult(run.pulse.latest.hits, run.pulse.latest.total).score + '分，未达80分，脉象线索不可用');
            }
            else if (genuine.has(id)) {
                current++;
                first++;
            }
            else
                unresolved.push(c.facts.find(f => f.id === id)?.kind ?? id);
        }
    }
    return { total, current, first, ratio: total ? current / total : 0, scoreRatio: total ? first / total : 0, unresolved, missing: required.filter(id => !genuine.has(id)), trusted: genuine, clear: required.every(id => genuine.has(id)) };
}
// Curated comparisons among the existing authored teaching cases; never a ranked hidden answer.
const POOLS = {
    'clinic-qinghe': ['spleen-qi', 'qi-stagnation', 'qi-blood'], 'clinic-wind': ['wind-cold-def', 'cold-stiff'],
    'clinic-blood': ['blood', 'qi-blood'], 'clinic-food': ['food', 'qi-stagnation', 'spleen-qi'],
    'clinic-qizhi': ['spleen-qi', 'qi-stagnation'], 'clinic-qiblood': ['spleen-qi', 'blood', 'qi-blood'],
    'clinic-yin': ['spleen-qi', 'stomach-yin'], 'clinic-stiff': ['wind-cold-def', 'cold-stiff']
};
export function differentialOptions(caseId, clues, run, required) {
    const c = clinicalCase(caseId), quality = diagnosticEvidence(caseId, clues, run, required);
    if (!c || !quality)
        return;
    const root = c.revisit?.rootCaseId ?? c.id, partial = quality.trusted.size >= 2;
    const meal = mealComparison(caseId);
    const contrasted = !!meal && quality.trusted.has(meal.evidenceId);
    const patterns = quality.clear ? c.patterns : !partial ? [] : meal
        ? contrasted ? [meal.preferred] : ['spleen-qi', 'qi-stagnation']
        : c.revisit?.outcome === 'improved' ? ['recovery', ...(POOLS[root] ?? []).slice(0, 1)]
            : unifiedClinicalSeed(caseId) ? clinicalPatterns(caseId).filter(pattern => pattern.id !== 'uncertain').map(pattern => pattern.id)
                : POOLS[root] ?? [];
    // Alphabetical ID order prevents card position from encoding the accepted answer.
    const candidates = [...patterns].sort(), methods = [...new Set(candidates.map(id => patternById(id)?.method).filter((s) => !!s))];
    const formulas = quality.clear ? [...new Set(c.rules.map(r => r.formula))].slice(0, 2) : [...new Set(candidates.flatMap(p => CLINICAL_CASES.filter(x => x.patterns.includes(p)).flatMap(x => x.rules.map(r => r.formula))))].slice(0, 3).sort();
    return { quality, patterns: candidates, methods, formulas, clear: quality.clear, meal: meal ? { ...meal, recorded: contrasted } : undefined };
}
export function validDiagnosticRun(value) {
    const r = value, obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), count = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
    if (!r || r.version !== 1 || !obj(r.observations) || !Object.keys(r.observations).every(v => v === 'face' || v === 'tongue'))
        return false;
    for (const ob of Object.values(r.observations)) {
        if (!ob || typeof ob.assetId !== 'string' || typeof ob.targetVersion !== 'string' || !Array.isArray(ob.targets) || !ob.targets.length || ob.targets.length > 10 || new Set(ob.targets).size !== ob.targets.length || !ob.targets.every(t => typeof t === 'string' && t.length < 60) || !obj(ob.first) || !obj(ob.current) || typeof ob.closed !== 'boolean' || (ob.reference !== undefined && typeof ob.reference !== 'boolean'))
            return false;
        for (const map of [ob.first, ob.current])
            if (!Object.entries(map).every(([key, value]) => ob.targets.includes(key) && typeof value === 'boolean'))
                return false;
    }
    if (r.decisions) {
        const d = r.decisions;
        if (!obj(d.eight) || !Object.entries(d.eight).every(([id, v]) => ['location', 'temperature', 'strength', 'yinYang'].includes(id) && typeof v === 'string' && v.length < 80) || [d.pattern, d.method].some(v => v !== undefined && (typeof v !== 'string' || v.length > 100)))
            return false;
    }
    if (r.pulse) {
        const p = r.pulse;
        if (!count(p.attempts, 9999) || p.attempts < 1)
            return false;
        for (const s of [p.first, p.latest])
            if (!s || s.total !== 9 || !count(s.hits, 9) || typeof s.layer !== 'string' || (s.ids !== undefined && (!Array.isArray(s.ids) || s.ids.length !== s.hits || new Set(s.ids).size !== s.ids.length || !s.ids.every(id => count(id, 8)))))
                return false;
    }
    return true;
}
