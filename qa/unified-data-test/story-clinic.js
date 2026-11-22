import contrastData from './story-source-contrast.json' with { type: 'json' };
import storyData from './story-clinic-data.json' with { type: 'json' };
import { storyExamFor, storyExamChoice } from './story-exam-pilot.js';
export const STORY_CASES = storyData;
export const storyUsesVoice = (id) => id === 'story-shen-yanlan' || id === 'story-ji-hongsheng';
const contrasts = contrastData;
export const storyReauthored = (id) => Object.hasOwn(contrasts, id);
export const storyUsesSources = (id) => !!(Object.hasOwn(contrasts, id) && contrasts[id].sourceCards?.length);
export const storyEvidenceDirect = (id) => id === 'story-jiang-fu' || id === 'story-liang-tang' || ['story-tian-maizhi', 'story-bai-weiyang', 'story-wen-ling', 'story-shen-yanzhi', 'story-tang-zhenzhou', 'story-su-yunzhi', 'story-shao-pingzhou', 'story-ding-guanhai'].includes(id);
export const storyNoPulseRequired = (id) => storyUsesVoice(id) || storyReauthored(id) || ['story-zhou-lan', 'story-lin-xiaokui', 'story-liu-shuyu'].includes(id);
const byId = new Map(STORY_CASES.map(c => {
    if (storyReauthored(c.id))
        return [c.id, { ...c, ...contrasts[c.id] }];
    const pilot = storyExamFor(c.id);
    if (c.id === 'story-zhou-lan' && pilot)
        return [c.id, { ...c, opening: pilot.opening, title: '鼻子又痒起来了',
                premise: '社区园圃管护员这几天有几阵喷嚏和鼻痒。按不同场景问清当时与此刻的感觉，看诊桌边的虚构近景，区分本人感受和眼前所见。',
                questions: [...c.questions.slice(0, 3),
                    { prompt: '现在鼻子是什么感觉？', answer: '刚坐下来还擤了一次。现在有点痒，但没有早上绑花架时那一阵厉害。', note: '此刻鼻痒、刚用过纸巾是本人说的；与早晨那段不能混记。' }],
                feedback: '你区分了她早晨最难受的那一阵、雨天和现在。眼前只看见纸巾贴近鼻前，不把它写成已经查明原因。'
            }];
    if (c.id === 'story-lin-xiaokui' && pilot)
        return [c.id, { ...c, opening: pilot.opening, title: '那处不肯消下去的痒',
                premise: '面包房学徒右手食指关节反复干痒；从出现部位、什么时候更明显到日常变化逐项问清，再打开同行虚构手部资料。游戏不凭画面或单一经历推定病因。',
                questions: [...c.questions.slice(0, 2),
                    { prompt: '现在想让我看哪一处？', answer: '右手食指这个关节最明显。两只手都觉得干，但一直痒的是这里。', note: '现在指给你看的是右手食指关节；双手干与这一处痒分开记录。' },
                    { prompt: '歇下来时这处怎么样？', answer: '周日歇着也痒，只是没忙班时那么难受。洗盘后会更明显，不能说休息时就没有。', note: '有忙班、休息两种情况，均由本人描述，不等于已确定原因。' }],
                feedback: '你请小葵指出真正困扰她的部位，记下了忙班与休息时的不同，也把图上所见和她的感觉分开。'
            }];
    if (c.id === "story-liu-shuyu")
        return [c.id, { ...c, ...{ "opening": "上午贴书架标签时，两只眼睛发涩。抬头合眼歇一会儿松快些，低头接着贴，又干起来了。", "title": "抬头歇一会再看", "premise": "先把两眼的感受、停手与恢复近看三段分开。不能拿填写时刻或画面判定原因。", "evidencePrompt": "哪两段最能说明她什么时候轻一点、什么时候又觉得涩？", "feedback": "你分清了停下稍缓、恢复近看又涩这两段。她的感觉来自本人所述，没有把普通画面写成检查结果。", "questions": [{ "prompt": "当时正在做什么、是什么时候开始涩的？", "answer": "上午在书架边贴小标签，贴到第三排，两眼就涩起来了。", "note": "她记得是在上午近看标签时。" }, { "prompt": "停下抬头歇一下，再低头贴下一列，眼睛各有什么感觉？", "answer": "闭眼歇了一会，轻一点。低头再贴下一列，盯着小字又涩起来。", "note": "停下近看稍缓，继续近看又涩，是本人描述。" }, { "prompt": "现在是双眼还是单侧涩？看近处和抬头一样吗？", "answer": "还是两只眼睛都有点涩。盯桌上的小字更明显，我没带别的检查结果。", "note": "眼涩无法从普通画像判断，也没有本案舌脉资料。" }], "evidence": [{ "label": "只看闭眼的插图，就判定眼涩的轻重", "source": 2, "feedback": "画面不能说明她的感觉。" }, { "label": "停下近看、抬头闭眼歇一会后轻一点", "source": 1, "feedback": "按本人说的来记。" }, { "label": "重新低头看小字时又发涩", "source": 1, "feedback": "这是恢复近看时的自述。" }] } }];
    if (c.id === "story-shen-yanlan")
        return [c.id, { ...c, ...{ "opening": "排练唱到第二首后半段，嗓子越来越费劲，长一点的句子就得停一下。歇过以后，说短话还行。", "title": "短一句说得完", "premise": "问清发声的先后、长段和短句。两段声音为本机合成剧情，有完整字幕，不是患者录音；不以音量判断不适。", "evidencePrompt": "选择她亲口说的差别，不把合成演绎当成判断轻重的资料。", "feedback": "你记下了短句能完成、长一点需要停一下，也分清她说的费劲与听到的虚构停顿，不据此推断声带状况。", "questions": [{ "prompt": "开口就这样，还是唱了一会才觉得费劲？", "answer": "第二首后半段越来越费劲。我说了句要歇一会，第三首没唱。", "note": "排练开始还好，第二首后半段才明显。" }, { "prompt": "暂停后说一句短话会不会也中途停？长一点的又怎么样？", "answer": "短话能说完。后来试着接一句长的，说到中间还是想停一停。", "note": "短句能完成，较长一句中途会停。" }, { "prompt": "歇过再开口，短句和连续说话的感受分别怎样？", "answer": "短句还好。一直往下说还是费劲，我不敢说已经完全好了。", "note": "患者自述短句尚可，长句费劲；原因及其他检查未知。" }], "evidence": [{ "label": "按哪段声音更响来评定不适", "source": 2, "feedback": "两个合成片段的音量不能用于判断。" }, { "label": "短句说得完，长一点说到中间会停", "source": 1, "feedback": "这是她本人描述的两种情况。" }, { "label": "能说短句就表示完全好了", "source": 2, "feedback": "她仍觉得长些的话费劲。" }] } }];
    if (c.id === "story-ji-hongsheng")
        return [c.id, { ...c, ...{ "opening": "这几晚咳的时候，夜里总觉得睡不踏实。我自己只记得夜里醒了一次；再早那声，同屋说隔着帘听到的。", "title": "醒来之前那一声", "premise": "纪鸿生想弄清咳嗽影响夜里睡觉的经过。问本人醒来后记得的情况，再对照同屋看见与只听见的两段；不靠原画像、合成声音或同屋猜测判断原因。", "evidencePrompt": "哪条可以确定是纪师傅本人经历的一段？", "feedback": "你保留了纪师傅确实记得咳醒的那一段，同时把更早隔帘声和不清楚的时间留作未知。", "questions": [{ "prompt": "最清楚的是哪次醒来？当时怎么不舒服，你还记得什么？", "answer": "有一晚后半夜咳醒了。我坐起来看钟，已经过了十二点。再早的事我睡着，不知道。", "note": "本人明确后半夜有一次咳醒；更早的情况不知道。" }, { "prompt": "同屋说的两段，哪一次亲眼看见，哪一次只是隔帘听见？", "answer": "他看见我那次坐起来。更早隔着帘听见一阵声，他没看见是谁。", "note": "分清能确认本人醒来的目击，和来源不明的较早声音。" }, { "prompt": "这几夜每回一样吗，还是有些晚上记不清？", "answer": "确实影响睡觉，可我不敢说每晚都醒过同样多次。只知道看钟那次醒得清楚。", "note": "不把不知道写成没有，也不把一晚当成每晚。" }, { "prompt": "坐起来以后一直咳，还是后来能继续睡？哪一部分你记不清？", "answer": "坐了一阵，后来还能躺下。隔了多久才重新睡着，我没再看钟。", "note": "醒后曾坐了一阵；何时重新入睡不明确。" }], "evidence": [{ "label": "隔着帘听见的早一阵一定是纪师傅", "source": 1, "feedback": "没有看到人，不写成已知。" }, { "label": "同样的情况每晚都发生", "source": 2, "feedback": "本人并未确认每晚的频率。" }, { "label": "纪师傅记得咳醒、坐起，同屋当时看见他", "source": 1, "feedback": "两个声音说的是同一次能互相支持的醒来。" }] } }];
    return [c.id, pilot ? { ...c, opening: pilot.opening } : c];
}));
export const storyCase = (id) => byId.get(id);
export function recordedStoryCase(current, clues) {
    const old = STORY_CASES.find(c => c.id === current.id);
    if (!old || !storyNoPulseRequired(current.id))
        return current;
    const oldChanged = clues.some(f => {
        const index = Number(/^story-note-(\d+)$/.exec(f.id)?.[1]);
        const now = current.questions[index], before = old.questions[index];
        return !!now && !!before && now.note !== before.note && f.detail === before.note;
    });
    return oldChanged ? old : current;
}
function storyClue(c, i) {
    const q = c.questions[i];
    return { id: 'story-note-' + i, kind: '问询', title: q.answer, detail: q.note };
}
export const storyClues = (c, s) => [
    { id: 'chief', kind: '自述', title: c.urgent ? c.urgentQuote ?? c.opening : c.opening, detail: '虚构来访情境。' },
    ...s.read.map(i => s.partial?.includes(i) ? { id: 'story-note-' + i, kind: '问询', title: storyExamChoice(c.id, i, s.answerChoices?.[i] ?? i % 3)?.answer ?? '仍待补问', detail: '本轮只取得部分信息。' } : storyClue(c, i)),
    ...(s.sourceReview ? [{ id: 'story-source-review', kind: '交谈', title: '已读两段病人提供的口述', detail: '这是文字来源对照；本次人物局部、舌、脉资料未采集。' }] : []),
    ...(s.audioReview ? [{ id: 'story-audio-review', kind: '交谈', title: s.audioReview === 'played' ? '已试听两段合成演绎' : '已对照两个合成片段的字幕', detail: c.id === 'story-ji-hongsheng' ? '对照本人回忆与同屋见闻。声音为虚构演绎，不是当时录音。' : '对照短句与较长的声音片段。声源是虚构演绎，不参与医学判断。' }] : []),
    ...(s.observation ? [{ id: 'story-observation', kind: '观察', title: s.observation === 'marked' ? (storyNoPulseRequired(c.id) ? '已记下局部资料所见' : '已留人物插画圈选') : (storyNoPulseRequired(c.id) ? '未确认局部资料' : '人物体征未采集'), detail: '观察仅记录画面；没有舌象，也不把画面推作临床证据。' }] : []),
    ...(s.pulseSegments !== undefined && ['evidence', 'plan'].includes(s.stage ?? '') ? [{ id: 'story-pulse', kind: '切脉', title: '模拟采样 ' + s.pulseSegments + '/9 段 · 无脉象结论', detail: '计数仅反馈游戏操作。没有可核对的病例脉象，不计入判断依据。' }] : []),
];
const noTechnique = (label) => ({ id: 'unavailable', kind: '观察', title: label, detail: '本关不采集这项资料，不参与判断。' });
export function storyInfo(c) {
    // The shared queue and history only need identity; this route never enters the clinical techniques.
    const empty = noTechnique('本案无对应诊察记录'), opening = storyExamFor(c.id)?.opening ?? c.opening;
    return { id: c.id, name: c.name, portrait: c.portrait, initial: true, subtitle: c.urgent ? '当前变化需要立即分流' : opening, quote: c.urgent ? c.urgentQuote ?? opening : opening, story: c.premise,
        questions: c.questions.map((q, i) => ({ id: 'story-note-' + i, question: q.prompt, answer: q.answer, clue: storyClue(c, i) })),
        observation: empty, listening: empty, pulse: empty, judgments: [], correct: 0, reason: '本案只核对史料、沟通与交接。',
        formula: '', targets: [], followup: '当诊即时反馈，无自动复诊。' };
}
export const newStoryProgress = () => ({ version: 1, read: [], picked: [], evidence: null, decision: null, help: false, handoff: null, receipt: false, stage: 'ask', round: 0, answerChoices: {} });
const index = (i, max) => typeof i === 'number' && Number.isSafeInteger(i) && i >= 0 && i < max;
const distinct = (a, max, count = max) => Array.isArray(a) && a.length <= count && new Set(a).size === a.length && a.every(i => index(i, max));
const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
export function storyEvidenceReady(c, s) {
    if (s.read.length !== c.questions.length)
        return false;
    if (!c.evidence?.length)
        return true;
    if (s.evidence === null)
        return false;
    return Array.isArray(c.evidenceAccepted) ? same(s.evidence, c.evidenceAccepted) : s.evidence.length === 1 && s.evidence[0] === c.evidenceAccepted;
}
export function storyComplete(c, s) { return c.urgent ? s.help && s.handoff !== null && s.receipt : storyEvidenceReady(c, s) && s.decision === c.accepted && (!s.stage || s.confirmed === true); }
export function continueStoryProgress(c, s) {
    if (s.stage)
        return s;
    const first = c.questions.findIndex((_, i) => !s.read.includes(i));
    return { ...s, stage: 'ask', round: first === -1 ? c.questions.length - 1 : first, answerChoices: {} };
}
export function storyTask(c, p) {
    const s = continueStoryProgress(c, p);
    if (c.urgent || s.stage === 'ask')
        return { step: 0, route: 'visit', label: c.urgent ? '继续分流交接' : '继续问诊', detail: '保留已记录的回答。' };
    if (s.stage === 'observe')
        return { step: 0, route: 'observe', label: storyUsesVoice(c.id) || storyUsesSources(c.id) ? '对照两段资料' : '观察患者', detail: storyUsesSources(c.id) ? '展开两段本人提供的口述，或如实保留资料缺口。' : storyUsesVoice(c.id) ? '听两段声音，或读字幕。' : '圈记画面，不把插画当体征。' };
    if (s.stage === 'pulse')
        return { step: 0, route: 'pulseReady', label: '继续切脉采样', detail: '在实际切脉练习中采样，不推断未提供的病例脉象。' };
    if (s.stage === 'pulseResult')
        return { step: 0, route: 'pulseResult', label: '记录诊脉', detail: '保存采样表现和病例资料缺口。' };
    if (s.stage === 'evidence')
        return { step: 1, route: 'diagnose', label: '核对判断依据', detail: '回看已记录的问答与资料。' };
    return { step: 2, route: 'adjust', label: '核对记录并结案', detail: '核对后明确归档，不会自动结案。' };
}
export function validStoryProgress(c, value, archive = false) {
    const p = value;
    const pilot = storyExamFor(c.id);
    if (!p || p.version !== 1 || !distinct(p.read, c.questions.length) || !distinct(p.picked, c.evidence?.length ?? 0, 2) ||
        p.evidence !== null && !distinct(p.evidence, c.evidence?.length ?? 0, 2) ||
        p.decision !== null && !index(p.decision, c.options.length) || typeof p.help !== 'boolean' ||
        p.handoff !== null && !index(p.handoff, c.handoff?.length ?? 0) || typeof p.receipt !== 'boolean')
        return false;
    if ((p.observation !== undefined || p.pulseSegments !== undefined || p.partial !== undefined || ['observe', 'pulse', 'pulseResult'].includes(p.stage ?? '')) && !pilot)
        return false;
    if (p.sourceReview !== undefined && (p.sourceReview !== true || !storyUsesSources(c.id) || p.read.length !== c.questions.length))
        return false;
    if (p.audioReview !== undefined && (!storyUsesVoice(c.id) || !['captions', 'played'].includes(p.audioReview) || p.read.length !== c.questions.length))
        return false;
    if (p.observation !== undefined && !['marked', 'unknown'].includes(p.observation))
        return false;
    if (p.pulseSegments !== undefined && (!index(p.pulseSegments, 10) || !p.observation))
        return false;
    if (p.partial !== undefined && (!distinct(p.partial, c.questions.length) || p.partial.some(i => !p.read.includes(i) || p.answerChoices?.[i] === i % 3) || p.stage !== 'ask'))
        return false;
    if (p.stage !== undefined) {
        if (!['ask', 'observe', 'pulse', 'pulseResult', 'evidence', 'plan'].includes(p.stage) || !index(p.round, c.questions.length) || !p.answerChoices || typeof p.answerChoices !== 'object' || Array.isArray(p.answerChoices) ||
            Object.entries(p.answerChoices).some(([k, v]) => !/^\d+$/.test(k) || !index(Number(k), c.questions.length) || !index(v, 3) || !p.read.includes(Number(k))) ||
            p.confirmed !== undefined && (p.confirmed !== true || p.stage !== 'plan' || !storyEvidenceReady(c, p) || p.decision !== c.accepted))
            return false;
        if (c.urgent ? p.stage !== 'ask' : p.stage !== 'ask' && p.read.length !== c.questions.length || p.stage === 'plan' && !storyEvidenceReady(c, p))
            return false;
    }
    else if (p.round !== undefined || p.answerChoices !== undefined || p.confirmed !== undefined)
        return false;
    if ((p.stage === 'pulse' || p.stage === 'pulseResult') && !p.observation || p.stage === 'pulseResult' && p.pulseSegments === undefined || p.stage === 'pulse' && p.pulseSegments !== undefined)
        return false;
    if (c.urgent) {
        if (p.picked.length || p.evidence !== null || p.decision !== null || !p.help && (p.read.length > 0 || p.handoff !== null || p.receipt) || p.receipt && p.handoff === null)
            return false;
    }
    else {
        if (p.help || p.handoff !== null || p.receipt || p.read.length < c.questions.length && (p.picked.length > 0 || p.evidence !== null || p.decision !== null))
            return false;
        if (c.evidenceMode === 'pair') {
            if (p.evidence !== null && (p.evidence.length !== 2 || !same(p.evidence, p.picked)))
                return false;
        }
        else if (p.picked.length > 0 || p.evidence !== null && p.evidence.length !== 1)
            return false;
        if (p.decision !== null && !storyEvidenceReady(c, p))
            return false;
    }
    return !archive || storyComplete(c, p);
}
export function stepStory(c, old, a) {
    if (storyComplete(c, old))
        return old;
    const s = continueStoryProgress(c, old), pilot = storyExamFor(c.id);
    if (a.type === 'reviewStorySources')
        return storyUsesSources(c.id) && s.stage === 'observe' ? { ...s, sourceReview: true, stage: 'evidence' } : old;
    if (a.type === 'reviewStoryAudio')
        return storyUsesVoice(c.id) && s.stage === 'observe' && ['captions', 'played'].includes(a.mode) ? { ...s, audioReview: a.mode, stage: 'evidence' } : old;
    if (a.type === 'observeStory')
        return pilot && s.stage === 'observe' ? { ...s, observation: a.marked ? 'marked' : 'unknown', stage: storyNoPulseRequired(c.id) ? 'evidence' : 'pulse' } : old;
    if (a.type === 'finishStoryPulse')
        return pilot && s.stage === 'pulse' && index(a.hits, 10) ? { ...s, pulseSegments: a.hits, stage: 'pulseResult' } : old;
    if (a.type === 'recordStoryPulse')
        return pilot && (s.stage === 'pulseResult' || storyNoPulseRequired(c.id) && s.stage === 'pulse') ? { ...s, stage: 'evidence' } : old;
    if (a.type === 'retryStoryPulse')
        return pilot && s.stage === 'pulseResult' ? { ...s, pulseSegments: undefined, stage: 'pulse' } : old;
    if (a.type === 'clarify') {
        if (!pilot || s.stage !== 'ask' || !s.partial?.includes(s.round ?? 0))
            return old;
        const partial = s.partial.filter(i => i !== s.round);
        return { ...s, partial: partial.length ? partial : undefined, answerChoices: { ...s.answerChoices, [s.round ?? 0]: (s.round ?? 0) % 3 } };
    }
    if (a.type === 'answer') {
        if (c.urgent || s.stage !== 'ask' || a.index !== s.round || !index(a.choice, 3))
            return old;
        return { ...s, read: s.read.includes(a.index) ? s.read : [...s.read, a.index], answerChoices: { ...s.answerChoices, [a.index]: a.choice }, ...(pilot ? (a.choice !== a.index % 3 ? { partial: [...new Set([...(s.partial ?? []), a.index])] } : { partial: s.partial?.filter(i => i !== a.index) }) : {}) };
    }
    if (a.type === 'next') {
        if (c.urgent)
            return old;
        if (s.stage === 'ask' && s.round !== undefined && s.read.includes(s.round) && !s.partial?.includes(s.round)) {
            const next = c.questions.findIndex((_, i) => i > s.round && !s.read.includes(i)), any = c.questions.findIndex((_, i) => !s.read.includes(i));
            if (next >= 0 || any >= 0)
                return { ...s, round: next >= 0 ? next : any };
            return { ...s, stage: pilot && !storyEvidenceDirect(c.id) && !s.observation && !s.sourceReview ? 'observe' : 'evidence' };
        }
        if (s.stage === 'evidence' && storyEvidenceReady(c, s))
            return { ...s, stage: 'plan' };
        return old;
    }
    if (a.type === 'back') {
        if (c.urgent)
            return old;
        if (s.stage === 'plan')
            return { ...s, stage: 'evidence' };
        if (s.stage === 'evidence')
            return { ...s, stage: 'ask', round: c.questions.length - 1 };
        return old;
    }
    if (a.type === 'archive') {
        // Canonical completed shape keeps compatibility with old archives; this is a record confirmation, not an extra quiz answer.
        return !c.urgent && (s.stage === 'evidence' || s.stage === 'plan') && storyEvidenceReady(c, s) ? { ...s, stage: 'plan', decision: c.accepted, confirmed: true } : old;
    }
    if (a.type === 'submit')
        return !c.urgent && s.stage === 'plan' && storyEvidenceReady(c, s) && s.decision === c.accepted ? { ...s, confirmed: true } : old;
    switch (a.type) {
        case 'read': return c.urgent && s.help && index(a.index, c.questions.length) && !s.read.includes(a.index) ? { ...s, read: [...s.read, a.index] } : s;
        case 'evidence': {
            if (c.urgent || s.stage !== 'evidence' || s.read.length !== c.questions.length || !index(a.index, c.evidence?.length ?? 0))
                return s;
            if (c.evidenceMode === 'pair') {
                const picked = s.picked.includes(a.index) ? s.picked.filter(i => i !== a.index) : s.picked.length < 2 ? [...s.picked, a.index] : s.picked;
                return picked === s.picked ? s : { ...s, picked, evidence: null, decision: null };
            }
            return { ...s, evidence: [a.index], decision: null };
        }
        case 'verify': return !c.urgent && s.stage === 'evidence' && c.evidenceMode === 'pair' && s.picked.length === 2 ? { ...s, evidence: [...s.picked], decision: null } : s;
        case 'decision': return !c.urgent && s.stage === 'plan' && storyEvidenceReady(c, s) && index(a.index, c.options.length) ? { ...s, decision: a.index } : s;
        case 'help': return c.urgent && !s.help ? { ...s, help: true } : s;
        case 'handoff': return c.urgent && s.help && index(a.index, c.handoff?.length ?? 0) ? { ...s, handoff: a.index } : s;
        case 'receipt': return c.urgent && s.help && s.handoff !== null ? { ...s, receipt: true } : s;
    }
}
