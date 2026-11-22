import { DIGEST_RECHECK_CASE } from './clinical.js';
export const LISTEN_TAGS = ['自述重点', '想再问清', '暂不确定'];
export const emptyListen = () => ({ clip: 'quote', position: 0, range: [0, 1], pending: '', marks: [], silent: true });
export const clipKey = (caseId, clip) => (caseId.startsWith('routine-') ? 'routine' : caseId) + '-' + clip;
// Versioned voices keep historical timestamp marks tied to their original recording.
export const currentClipKey = (caseId, clip) => clipKey(caseId, clip) === 'xiaoman-quote' ? 'xiaoman-quote-qwen-v2' : clipKey(caseId, clip);
export const listeningAssetId = (state, caseId) => state.assetId ?? state.marks.find(m => m.id === state.editingId && m.clip === state.clip)?.assetId ?? currentClipKey(caseId, state.clip);
const matchesClip = (id, caseId, clip) => id === clipKey(caseId, clip) || id === currentClipKey(caseId, clip) || (clipKey(caseId, clip) === 'xiaoman-quote' && id === 'xiaoman-quote-qwen-v1');
export function normalizedRange(start, end) { const a = Math.max(0, Math.min(.98, Number.isFinite(start) ? start : 0)), b = Math.max(a + .02, Math.min(1, Number.isFinite(end) ? end : 1)); return [a, b]; }
export function saveListenMark(state, c, quote, duration) {
    if (!LISTEN_TAGS.includes(state.pending) || !Number.isFinite(duration) || duration <= 0)
        throw Error('先选好片段与标记描述。');
    const [a, b] = normalizedRange(...state.range), assetId = listeningAssetId(state, c.id), start = Math.round(a * duration * 100) / 100, end = Math.round(b * duration * 100) / 100;
    const id = state.editingId ?? (assetId + ':' + start + ':' + end + ':' + state.pending);
    const mark = { id, clip: state.clip, assetId, start, end, tag: state.pending, quote, source: 'narration' };
    return { ...state, assetId, pending: '', editingId: undefined, marks: [...state.marks.filter(m => m.id !== id), mark].slice(-24) };
}
export function validListen(v, caseId) {
    const s = v;
    return !!s && ['quote', 'concern'].includes(s.clip) && (s.assetId === undefined || (typeof s.assetId === 'string' && (!caseId || matchesClip(s.assetId, caseId, s.clip)))) && Number.isFinite(s.position) && s.position >= 0 && s.position <= 1 && Array.isArray(s.range) && s.range.length === 2 && s.range.every(n => Number.isFinite(n) && n >= 0 && n <= 1) && s.range[0] < s.range[1] && ['', ...LISTEN_TAGS].includes(s.pending) && typeof s.silent === 'boolean' && Array.isArray(s.marks) && s.marks.length <= 24 && s.marks.every(m => m && typeof m.id === 'string' && typeof m.assetId === 'string' && ['quote', 'concern'].includes(m.clip) && LISTEN_TAGS.includes(m.tag) && typeof m.quote === 'string' && m.source === 'narration' && (!caseId || matchesClip(m.assetId, caseId, m.clip)) && Number.isFinite(m.start) && Number.isFinite(m.end) && m.start >= 0 && m.end > m.start);
}
export function validInquiry(v) { const s = v; return !!s && typeof s.current === 'string' && Array.isArray(s.turns) && s.turns.length <= 10 && s.turns.every(t => t && typeof t.id === 'string' && typeof t.question === 'string' && typeof t.answer === 'string' && ['question', 'concern'].includes(t.kind)); }
export function nextQuestions(c, asked) { return c.questions.filter(q => !asked.includes(q.id)); }
export function inquiryProgress(c, clues, optionalId) {
    const questions = c.questions.filter(q => q.clue.kind === '问询').map(q => ({
        ...q,
        recorded: clues.some(clue => clue.kind === '问询' && clue.id === q.clue.id && clue.title === q.clue.title),
        optional: q.id === optionalId,
    }));
    const total = new Set(questions.map(q => q.clue.id)).size;
    const collected = new Set(questions.filter(q => q.recorded).map(q => q.clue.id)).size;
    const remaining = questions.filter(q => !q.recorded);
    return { questions, total, collected, requiredRemaining: remaining.filter(q => !q.optional).length, optionalRemaining: remaining.filter(q => q.optional).length };
}
const inquiryDetours = {
    course: { questions: ['能只说说现在有多不舒服吗？', '先把今天最难受的一刻说说？'], hint: '可以把不适出现的时间和前后的变化一起问清。' },
    digest: { questions: ['平时最喜欢吃哪道菜？', '只说说今天这一顿吃了什么吧？'], hint: '可以把不适和进食前后、二便或口渴的变化联系起来问。' },
    general: { questions: ['你平时习惯穿得厚一些吗？', '只说说现在这一刻累不累？'], hint: '可以问近来有没有冷热、出汗或体力上的变化。' },
    associated: { questions: ['先只说最明显的那一处吧？', '你自己猜这次是什么原因？'], hint: '可以给患者机会说其他不适，再问问已经做过哪些处理。' },
};
const windInquiryDetours = {
    course: { questions: ['先说说现在头痛有多厉害？', '就说说今天早晨最难受的时候？'], hint: '把头痛和发热从哪一天开始、当时还有什么感觉问清。' },
    digest: { questions: ['你平时习惯喝热水还是凉水？', '今天最想吃什么？'], hint: '问这几天是否口渴，以及进食和二便有没有变化。' },
    general: { questions: ['这会儿额头还烫吗？', '你平时是不是也怕吹风？'], hint: '对照这次的汗出和遇风时的感受。' },
    associated: { questions: ['是不是昨天吹风太久了？', '之前头痛时一般会休息多久？'], hint: '先核对这次有没有咽痛、喘促，再问已经做过的处理。' },
};
export function inquiryOptions(caseId, question) {
    const group = caseId === DIGEST_RECHECK_CASE && question.id === 'digest'
        ? { questions: ['只说说今天饭后怎么样？', '能不能凭印象概括一下这几天？'], hint: '可以翻开逐日饭后记录，对照每一回胀起和缓解的时点。' }
        : (caseId === 'clinic-wind' ? windInquiryDetours : inquiryDetours)[question.id];
    const source = { id: question.id, text: question.question, hint: undefined };
    if (!group)
        return [source];
    const options = group.questions.map((text, i) => ({ id: 'detour-' + question.id + '-' + i, text, hint: group.hint }));
    options.splice((caseId.length + question.id.length + question.id.charCodeAt(0)) % (options.length + 1), 0, source);
    return options;
}
