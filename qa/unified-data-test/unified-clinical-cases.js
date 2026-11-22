import caseData from './unified-clinical-cases.json' with { type: 'json' };
export const UNIFIED_CLINICAL_SEEDS = caseData;
const byId = new Map(UNIFIED_CLINICAL_SEEDS.map(seed => [seed.id, seed]));
export const unifiedClinicalSeed = (caseId) => byId.get(caseId);
export const CLINICAL_INQUIRY_FACTS = ['course', 'general', 'associated'];
const WRONG_QUESTIONS = [
    '先把起病情况归为休息少，可以吗？',
    '这种不适每次都完全一样，其他细节就不用问了吧？',
    '先把别的感受都当成和这次无关，可以吗？',
];
const WRONG_ANSWERS = [
    '我说不好是什么造成的，还是想说说我不舒服时的情况。',
    '我没仔细比过，您可以问问哪会儿比较明显。',
    '我也不知道有没有关系，您想核对什么可以再问。',
];
export function unifiedInquiryRounds(caseId) {
    const seed = unifiedClinicalSeed(caseId);
    if (!seed)
        return;
    return seed.questions.map(([title, question, , partialQuestion, partialAnswer], index) => {
        // Rotate the high-scoring position between visits and between rounds.
        const complete = (seed.day + index) % 3;
        const options = ['A', 'B', 'C'].map((key, position) => {
            if (position === complete)
                return { key, question, points: 10, feedback: '已记下这方面的完整情况。' };
            if (position === (complete + 1) % 3) {
                return { key, question: partialQuestion, answer: partialAnswer, points: 5, feedback: '记下了一部分情况，还可以问得更具体。' };
            }
            return { key, question: WRONG_QUESTIONS[index], answer: WRONG_ANSWERS[index], points: 0, feedback: '这句先替患者作了判断，没问到新的情况。' };
        });
        return { factId: CLINICAL_INQUIRY_FACTS[index], title, options };
    });
}
