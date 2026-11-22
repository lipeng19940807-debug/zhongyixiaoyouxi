import { effectiveClues, differentialOptions } from './diagnostic-play.js';
import { AXES, clinicalCase, mealComparison, patternById } from './clinical.js';
import { patientObservationKey } from './observation.js';
import { planComparisons, planEvidence, planQuestions } from './three-patient-plan.js';
import { scoredInquiryOf, scoredInquiryOutcome, scoredInquiryRounds } from './qinghe-inquiry.js';
import { unifiedClinicalSeed } from './unified-clinical-cases.js';
import { growthReady } from './model.js';
// Assistance uses only authentic facts collected during this visit. It never
// adds records or changes the player's saved choices.
export function clinicalGuidance(caseId, clues, run, requirement) {
    const c = clinicalCase(caseId);
    if (!c)
        return;
    const required = requirement ?? c.requiredFacts;
    const recorded = new Set(effectiveClues(caseId, clues, run).filter(f => c.facts.some(source => source.id === f.id && source.title === f.title)).map(f => f.id));
    const missingFacts = (ids) => ids.filter(id => !recorded.has(id));
    const basis = (ids) => c.facts.filter(f => ids.includes(f.id) && recorded.has(f.id));
    const axes = Object.fromEntries(AXES.map(a => {
        const available = requirement ? c.axisBasis[a.id].filter(id => requirement.includes(id) || recorded.has(id)) : c.axisBasis[a.id];
        const missing = missingFacts(available), ready = missing.length === 0 && available.length > 0;
        return [a.id, { ready, missing, basis: basis(available), choices: ready ? c.eight[a.id] : [] }];
    }));
    const missing = missingFacts(required), ready = missing.length === 0;
    const comparison = differentialOptions(caseId, clues, run, required);
    return { comparison, axes, ready, missing, patterns: ready ? c.patterns : [], methods: ready ? c.methods : [], explanation: ready ? c.differential : '', basis: basis(required) };
}
export function guidanceFactLabel(caseId, id) {
    const c = clinicalCase(caseId);
    const authoredTitle = unifiedClinicalSeed(caseId) && scoredInquiryRounds(caseId)?.find(round => round.factId === id)?.title;
    if (authoredTitle)
        return authoredTitle;
    if (id === mealComparison(caseId)?.evidenceId)
        return c.info.initial ? '饭后胀闷的追问' : '三天饭后记录';
    return { course: '起病与病程', digest: '饮食、二便与口渴', general: '寒热、出汗与体力', associated: '兼症与既往处理', observe: '人物观察', tongue: '舌象记录', pulse: '切脉资料' }[id] ?? c.facts.find(f => f.id === id)?.kind ?? '本次线索';
}
export function guidanceFactRoute(id, visitId) {
    if (id === 'observe' || id === 'tongue')
        return {
            route: 'observe',
            extra: { activeObservation: patientObservationKey(visitId, id === 'tongue' ? 'tongue' : 'face'), returnTo: 'diagnose' },
        };
    return { route: id === 'pulse' ? 'pulseReady' : 'visit' };
}
const accompanyingFacts = new Set(['general', 'associated', 'digest', 'meal-baseline', 'daily']);
/** A learned comparison groups this visit's collected questions without changing the evidence. */
export function clinicalCourseComparison(game) {
    const draft = game.draft;
    if (game.route !== 'diagnose' || game.practice !== 'none' || !draft ||
        !game.allocations.includes('diagnosis') || !growthReady(game, 'diagnosis'))
        return;
    const clinical = clinicalCase(draft.caseId);
    if (!clinical)
        return;
    const collected = effectiveClues(draft.caseId, draft.clues, draft.diagnosticRun);
    const inquiry = scoredInquiryOf(draft);
    const rounds = inquiry ? scoredInquiryRounds(draft.caseId) : undefined;
    const scoredIds = new Set(rounds?.map(round => round.factId));
    const questions = clinical.revisit ? clinical.info.questions : planQuestions(draft.caseId);
    const candidates = questions.filter(question => !scoredIds.has(question.id))
        .map(question => ({ id: question.id, clue: question.clue, partial: false }));
    inquiry?.answers.forEach((key, index) => {
        const round = rounds?.[index];
        const outcome = scoredInquiryOutcome(draft.caseId, index, key);
        if (round && outcome?.clue)
            candidates.push({ id: round.factId, clue: outcome.clue, partial: outcome.points === 5 });
    });
    const authenticated = candidates.filter(({ clue }) => collected.some(record => record.id === clue.id && record.kind === clue.kind && record.title === clue.title));
    return {
        course: authenticated.find(fact => fact.id === 'course'),
        accompanying: authenticated.filter(fact => accompanyingFacts.has(fact.id)),
    };
}
export function diagnosisChoiceEvidence(game, guide) {
    const draft = game.draft, c = clinicalCase(draft.caseId);
    const partial = draft.clues.filter(clue => /^(qinghe|scored)-ask-partial-/.test(clue.id));
    if (!draft.casePlan) {
        const rounds = scoredInquiryOf(draft) ? scoredInquiryRounds(c.id) : undefined;
        return {
            basis: [...new Set([...guide.basis, ...partial].map(f => f.title))],
            gaps: guide.missing.map(id => ({ ids: [id], label: rounds?.find(round => round.factId === id)?.title ?? guidanceFactLabel(c.id, id) })),
        };
    }
    if (c.revisit) {
        const reviewed = draft.casePlan.reviewed ?? [];
        return {
            basis: planComparisons(game, draft).filter((_, index) => reviewed.includes(index)).map(item => item.after),
            gaps: reviewed.length === 2 ? [] : [{ ids: ['revisit'], label: '本次变化记录' }],
        };
    }
    const { known, groups, gaps } = planEvidence(draft);
    const priority = groups.flatMap(group => known.filter(fact => group.ids.includes(fact.id)).slice(0, 1));
    return {
        basis: [...new Set([...priority, ...known, ...partial].map(f => f.title))],
        gaps,
    };
}
export function diagnosisChoiceFeedback(caseId, decision, evidence) {
    const c = clinicalCase(caseId);
    const status = (selected, accepted) => !selected ? 'unselected' : evidence.gaps.length ? 'waiting' : accepted.includes(selected) ? 'correct' : 'review';
    const selectedPattern = patternById(decision.pattern);
    const methodConflicts = !!(selectedPattern && decision.method && selectedPattern.method !== decision.method);
    const pattern = status(decision.pattern, c.patterns), method = status(decision.method, c.methods);
    return { pattern, method: method === 'correct' && methodConflicts ? 'review' : method, methodConflicts };
}
// Answer correctness is distinct from evidence readiness. Keep the legacy
// status for recommendation/scoring consumers; judgment is presentation only.
// Neither field fills in facts or changes selections and first-answer scores.
export function diagnosisFeedback(caseId, decision, clues, run, required) {
    const c = clinicalCase(caseId), guide = clinicalGuidance(caseId, clues, run, required);
    if (!c || !guide)
        return;
    const status = (selected, ready, accepted) => !selected ? 'unselected' : !ready ? 'waiting' : accepted.includes(selected) ? 'correct' : 'review';
    const axes = Object.fromEntries(AXES.map(a => {
        const selected = decision?.eight[a.id], axis = guide.axes[a.id];
        return [a.id, {
                status: selected === '待辨' && !axis.ready ? 'deferred' : status(selected, axis.ready, c.eight[a.id]),
                judgment: !selected ? 'unselected' : selected === '待辨' ? 'deferred' : c.eight[a.id].includes(selected) ? 'correct' : 'review',
                basis: axis.basis.map(f => f.title),
            }];
    }));
    return { axes, pattern: guide.ready ? status(decision?.pattern, true, c.patterns) : !decision?.pattern ? 'unselected' : guide.comparison?.patterns.includes(decision.pattern) ? 'candidate' : guide.comparison?.patterns.length ? 'review' : 'waiting', method: guide.ready ? status(decision?.method, true, c.methods) : !decision?.method ? 'unselected' : guide.comparison?.methods.includes(decision.method) ? 'candidate' : guide.comparison?.methods.length ? 'review' : 'waiting', explanation: guide.explanation };
}
