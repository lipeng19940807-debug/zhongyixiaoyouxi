import { clinicalCase } from './clinical.js';
import { planQuestions } from './three-patient-plan.js';
import { PATIENT_INQUIRY_ROUNDS } from './patient-inquiry-content.js';
import { unifiedInquiryRounds } from './unified-clinical-cases.js';
export const QINGHE_CASE = 'clinic-qinghe';
export const QINGHE_INQUIRY_ROUNDS = [
    {
        factId: 'digest',
        title: '饭量和二便',
        options: [
            { key: 'A', question: '最近一顿能吃多少？饭后和大便有什么变化？', points: 10, feedback: '记下了饭量、饭后腹胀和大便变化。' },
            { key: 'B', question: '这阵子大便和平常一样吗？', points: 5, answer: '比平时稀一些。', feedback: '记下了大便比平时稀，还不清楚饭量和饭后变化。' },
            { key: 'C', question: '是不是嫌菜不合口味，换样菜就能吃？', points: 0, answer: '我也说不清口味，就是吃一点就不想吃了。', feedback: '患者没有把吃不下归因于口味，这句没问出新情况。' },
        ],
    },
    {
        factId: 'course',
        title: '起病与变化',
        options: [
            { key: 'A', question: '歇一会儿会好一点吗？', points: 5, answer: '歇一会儿会稍微好一点。', feedback: '知道了休息后会轻一点，还不清楚是何时、怎样开始的。' },
            { key: 'B', question: '是不是今天出门走累了，才觉得没力气？', points: 0, answer: '不只是今天，我说的是这一阵子。', feedback: '患者说这已经持续了一阵子，今天走累了这个猜测没有问出新情况。' },
            { key: 'C', question: '这份乏力是慢慢出现的，还是突然的？休息后有什么变化？', points: 10, feedback: '问清了起病时间、出现经过和休息后的变化。' },
        ],
    },
    {
        factId: 'general',
        title: '体力和寒热',
        options: [
            { key: 'A', question: '是哪里关节疼，疼得不想活动吗？', points: 0, answer: '我来是想说这阵子没力气，关节疼倒没留意。', feedback: '患者想说的是乏力，问关节疼没得到相关线索。' },
            { key: 'B', question: '体力、说话和平时比怎么样？有没有发热或明显怕冷？', points: 10, feedback: '问清了体力、说话的变化，也核对了寒热情况。' },
            { key: 'C', question: '这阵子说话和平时比怎么样？', points: 5, answer: '没什么劲儿，不太愿意大声说话。', feedback: '记下了说话没劲，还不清楚体力变化和寒热情况。' },
        ],
    },
];
const caseRounds = PATIENT_INQUIRY_ROUNDS;
export function scoredInquiryRounds(caseId) {
    if (caseId === QINGHE_CASE)
        return QINGHE_INQUIRY_ROUNDS;
    return Object.hasOwn(caseRounds, caseId) ? caseRounds[caseId] : unifiedInquiryRounds(caseId);
}
export function requiredInquiryFacts(caseId, scored) {
    const c = clinicalCase(caseId);
    const rounds = scored ? scoredInquiryRounds(caseId) : undefined;
    return rounds && c ? [...rounds.map(round => round.factId), ...c.requiredFacts.filter(id => ['observe', 'tongue', 'pulse'].includes(id))] : c?.requiredFacts ?? [];
}
export const scoredInquiryOf = (record) => record.scoredInquiry ?? record.qingheInquiry;
export const inquiryTurnId = (caseId, index) => (caseId === QINGHE_CASE ? 'qinghe-inquiry-' : 'scored-inquiry-') + index;
export function scoredInquiryOutcome(caseId, index, key) {
    const round = scoredInquiryRounds(caseId)?.[index];
    const option = round?.options.find(item => item.key === key);
    if (!round || !option)
        return;
    const original = planQuestions(caseId).find(q => q.id === round.factId);
    if (!original)
        return;
    const answer = option.points === 10 ? original.answer : option.answer;
    const prefix = caseId === QINGHE_CASE ? 'qinghe-ask-partial-' : 'scored-ask-partial-';
    const clue = option.points === 10 ? original.clue : option.points === 5 ? {
        id: prefix + round.factId, kind: '问询', title: answer,
        detail: '本次问询只问出部分情况，暂未取得这一项的完整线索。',
    } : undefined;
    return { question: option.question, key, answer, clue, points: option.points, feedback: option.feedback };
}
export const scoredInquiryMaxScore = QINGHE_INQUIRY_ROUNDS.length * 10;
export function scoredInquiryScore(caseId, inquiry) {
    return inquiry.answers.reduce((sum, key, index) => sum + (scoredInquiryOutcome(caseId, index, key)?.points ?? 0), 0);
}
export const qingheInquiryScore = (inquiry) => scoredInquiryScore(QINGHE_CASE, inquiry);
export function scoredInquiryComplete(inquiry) {
    return inquiry.answers.length === QINGHE_INQUIRY_ROUNDS.length;
}
export function validScoredInquiry(value, caseId, complete = false) {
    const inquiry = value;
    return !!scoredInquiryRounds(caseId) && inquiry?.version === 1 && Array.isArray(inquiry.answers)
        && inquiry.answers.length <= QINGHE_INQUIRY_ROUNDS.length
        && Array.from(inquiry.answers).every(key => key === 'A' || key === 'B' || key === 'C')
        && (inquiry.awaitingNext === undefined || inquiry.awaitingNext === true && inquiry.answers.length > 0)
        && (!complete || scoredInquiryComplete(inquiry));
}
