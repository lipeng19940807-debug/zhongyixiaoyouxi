import { clinicalPortrait } from './clinical-art.js';
import { FORMULAS } from './content.js';
import { CLINICAL_INQUIRY_FACTS, UNIFIED_CLINICAL_SEEDS, unifiedClinicalSeed } from './unified-clinical-cases.js';
export const AXES = [
    { id: 'location', name: '表里', choices: ['表', '里', '半表半里', '表里同病', '本次病位不显', '待辨'], help: '看起病、恶风寒、病程及脏腑表现，不能只按疼痛所在处判断。' },
    { id: 'temperature', name: '寒热', choices: ['寒', '热', '寒热不显', '寒热错杂', '待辨'], help: '合看寒热感、口渴、二便、舌苔等；发热不直接等于热证。' },
    { id: 'strength', name: '虚实', choices: ['虚', '实', '虚实夹杂', '本次虚实不显', '待辨'], help: '合看病程、精神体力、按之喜恶及脉的有力无力。' },
    { id: 'yinYang', name: '阴阳', choices: ['阴证', '阳证', '阴虚', '阳虚', '错杂', '本次阴阳偏颇不显', '待辨'], help: '阴阳为总纲，须联系整组证候；表虚与里虚的含义有别。' }
];
const hk = (id, name, scope) => ({ id, title: '香港浸会大学 · ' + name + '方剂资料', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=' + id, scope, checkedOn: '2026-11-01', status: '已核对公开资料' });
export const MEDICAL_SOURCES = [
    { id: 'diagnostics', title: '广西中医药大学《中医诊断学》教学大纲', url: 'https://www.gxtcmu.edu.cn/jcyxy/jysjs/zyzdxjys/jxyhygl4/kcy4/content_27506', scope: '四诊合参、八纲相对性与相兼、气血脏腑辨证框架；不作为具体患者疗效证据。', checkedOn: '2026-11-01', status: '已核对公开资料' },
    hk('F00067', '四君子汤', '脾胃气虚方证、组成；附方异功散用于兼气滞。'), hk('F00073', '四物汤', '营血虚滞方证、组成与鉴别；不据此等同所有经期不适。'),
    hk('F00002', '桂枝汤', '外感风寒表虚；有汗恶风与浮缓脉；附方桂枝加葛根汤。'), hk('F00176', '保和丸', '食滞胃脘方证、药味结构；原为丸剂，游戏调剂使用明确标注的研习配比。'),
    hk('F00143', '益胃汤', '胃阴损伤的方证及组成。'), hk('F00076', '八珍汤', '气血两虚方证、组成。'),
    { id: 'ye-stomach', title: '云南中医药大学教学案例库 · 胃阴伤', url: 'https://mlzy.ynucm.edu.cn/article/98009180903837186', scope: '《临证指南医案》脾胃案的养胃阴思路；角色与对白为教学创作，不照搬真实疗效。', checkedOn: '2026-11-01', status: '已核对公开资料' },
    { id: 'guizhi-classic', title: '香港中文大学中医学院 ·《伤寒论注》桂枝汤证', url: 'https://www.scm.cuhk.edu.hk/zh-tw/elearning-platform/chinese-medicine-texts-collection-2/chinese-medicine-texts-collection-5/chinese-medicine-texts-collection-5/', scope: '经典桂枝汤证及有汗、无汗的方证鉴别。', checkedOn: '2026-11-01', status: '已核对公开资料' },
    { id: 'needle-fd-consensus', title: '功能性消化不良中西医结合诊疗专家共识（2025年）', url: 'https://csg.cma.org.cn/csg/a/qj8a6l', scope: '核对餐后不适相关资料列举的常用穴位。游戏只取三个示例。', checkedOn: '2026-11-10', status: '已核对公开资料' },
    { id: 'needle-pds-trial', title: '餐后不适综合征针灸随机对照试验 · 原文', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11580632/', scope: '核对试验采用的穴名。游戏病例、选穴规则和点击模拟为教学创作。', checkedOn: '2026-11-10', status: '已核对公开资料' }
];
export const sourceById = (id) => MEDICAL_SOURCES.find(s => s.id === id);
export const PATTERNS = [
    { id: 'spleen-qi', name: '脾胃气虚', method: '益气健脾', description: '运化不足与气虚表现相互支持。' },
    { id: 'blood', name: '营血亏虚', method: '补血调血', description: '淡色、眩晕等结合舌脉辨认。' },
    { id: 'wind-cold-def', name: '外感风寒 · 营卫不和', method: '解肌发表，调和营卫', description: '重点比较有汗恶风与浮缓脉。' },
    { id: 'food', name: '食滞胃脘', method: '消食和胃', description: '饮食诱因、嗳腐与厚腻苔等合参。' },
    { id: 'qi-stagnation', name: '脾胃气虚兼气滞', method: '益气健脾，行气和胃', description: '气虚基础上，另有气机不畅依据。' },
    { id: 'qi-blood', name: '气血两虚', method: '益气补血', description: '须同时有气虚与血虚的线索。' },
    { id: 'stomach-yin', name: '胃阴不足', method: '养阴益胃', description: '胃脘不适结合津少与舌脉辨别。' },
    { id: 'cold-stiff', name: '营卫不和兼项背强', method: '解肌发表，升津舒筋', description: '外证基础上明确项背拘急。' },
    { id: 'recovery', name: '当前未见明确病证', method: '核对变化，随访观察', description: '复诊资料支持当前目标改善，不为凑标签硬贴证候。' },
    { id: 'uncertain', name: '资料不足，暂不定证', method: '补充询查，暂缓用药', description: '保留未知，先补问或核查。' }
];
const expandedPatterns = UNIFIED_CLINICAL_SEEDS.map(seed => ({
    id: seed.id + '-pattern', name: seed.pattern, method: seed.method,
    description: '结合本例问诊、望诊和切脉记录判断。',
}));
const allPatterns = [...PATTERNS, ...expandedPatterns];
export const patternById = (id) => allPatterns.find(p => p.id === id);
const differentiationGroups = [
    ['肺气虚寒，卫表不固', '外感风寒 · 营卫不和', '风热犯目', '痰湿蕴肺'],
    ['血虚风燥', '血虚痹阻', '营血亏虚', '气血不足，络脉瘀阻'],
    ['心脾两虚', '心气不足', '气血两虚', '脾胃气虚'],
    ['气滞血瘀', '筋伤络阻', '风寒湿痹', '寒湿痹阻', '血虚痹阻', '气血不足，络脉瘀阻'],
    ['肝阳上亢', '肝肾阴虚', '肝肾不足', '肝肾阴虚，目失濡养', '营血亏虚'],
    ['肾气不固', '脾虚湿盛，水湿下注', '气血两虚', '心气不足'],
    ['胃热上蒸', '胃寒气逆', '胃阴不足', '食滞胃脘'],
    ['肺阴不足', '气阴两虚', '痰湿蕴肺', '气血两虚'],
];
export function clinicalPatterns(caseId) {
    const seed = unifiedClinicalSeed(caseId);
    if (!seed)
        return PATTERNS;
    const correct = patternById(caseId + '-pattern');
    const alternatives = (differentiationGroups.find(group => group.includes(seed.pattern)) ?? [])
        .filter(name => name !== seed.pattern)
        .map(name => allPatterns.find(pattern => pattern.name === name))
        .slice(0, 3);
    alternatives.splice(seed.day % (alternatives.length + 1), 0, correct);
    return [...alternatives, patternById('uncertain')];
}
export const QINGHE_NEEDLE = {
    id: 'qinghe-needle-v1', caseId: 'clinic-qinghe', pattern: 'spleen-qi', method: '益气健脾',
    evidenceId: 'digest', points: ['ST36', 'CV12', 'PC6'], sources: ['needle-fd-consensus', 'needle-pds-trial'],
    options: [{ id: 'PC6', name: '内关' }, { id: 'GB20', name: '风池' }, { id: 'CV12', name: '中脘' }, { id: 'LI4', name: '合谷' }, { id: 'ST36', name: '足三里' }],
};
const needleAlternatives = [
    { id: 'li4', name: '合谷' }, { id: 'pc6', name: '内关' }, { id: 'st36', name: '足三里' },
    { id: 'sp6', name: '三阴交' }, { id: 'cv12', name: '中脘' }, { id: 'gb34', name: '阳陵泉' },
    { id: 'li11', name: '曲池' }, { id: 'ki3', name: '太溪' },
];
const expandedNeedleRules = UNIFIED_CLINICAL_SEEDS.filter(seed => seed.needle.length).map(seed => {
    const options = seed.needle.map(([id, name]) => ({ id, name }));
    const points = options.map(option => option.id);
    options.splice(1, 0, ...needleAlternatives.filter(point => !points.includes(point.id)).slice(0, 2));
    return { id: seed.id + '-needle-v1', caseId: seed.id, pattern: seed.id + '-pattern', method: seed.method,
        evidenceId: 'course', points, sources: [], options };
});
const needleRules = [QINGHE_NEEDLE, ...expandedNeedleRules];
export const clinicalNeedleRule = (caseId) => needleRules.find(rule => rule.caseId === caseId);
export function clinicalNeedleBasis(caseId, clues) {
    const rule = clinicalNeedleRule(caseId), source = clinicalCase(caseId)?.facts.find(f => f.id === rule?.evidenceId);
    return clues.find(clue => source && clue.id === source.id && clue.kind === source.kind && clue.title === source.title);
}
export function clinicalNeedleSelectionMatches(targets, caseId = QINGHE_NEEDLE.caseId) {
    const rule = clinicalNeedleRule(caseId);
    return !!rule && targets.length === rule.points.length && rule.points.every(id => targets.includes(id));
}
const rule = (formula, label, ranges, note) => ({ formula, label, required: Object.keys(ranges), ranges, note });
const qiRule = rule('B', '四君子汤', { renshen: [6, 12], baizhu: [6, 15], fuling: [6, 15], zhigancao: [3, 6] }, '本例支持益气健脾；区间是游戏研习容许范围，不是现实处方规则。');
const bloodRule = rule('C', '四物汤', { danggui: [6, 12], chuanxiong: [3, 9], baishao: [6, 15], shudihuang: [9, 15] }, '本例无阴虚发热或急性大量失血资料；不能见面色淡就直接开方。');
const guizhiRule = rule('guizhi', '桂枝汤', { guizhi: [6, 12], baishao: [6, 12], zhigancao: [3, 6], shengjiang: [6, 12], dazao: [3, 9] }, '须有汗恶风等外证支持；无汗紧脉不能套用。大枣按游戏饮片重量记录，不把枚数静默换算为克。');
const foodRule = rule('baohe', '保和丸方药研习', { shanzha: [9, 18], shenqu: [3, 9], fabanxia: [6, 12], fuling: [6, 12], chenpi: [3, 6], lianqiao: [3, 6], laifuzi: [3, 9] }, '本例为食积方证教学。原方为丸剂，本关称量为游戏研习一组，不等同真实汤剂疗程。');
const yiRule = rule('yiwei', '益胃汤', { beishashen: [6, 12], maidong: [9, 18], shengdihuang: [9, 18], yuzhu: [3, 9], bingtang: [1, 6] }, '关注津液与舌脉，不将舌红一概判断为实热。');
const bazhenRule = rule('bazhen', '八珍汤', { renshen: [6, 12], baizhu: [6, 15], fuling: [6, 15], zhigancao: [3, 6], danggui: [6, 12], chuanxiong: [3, 9], baishao: [6, 15], shudihuang: [9, 15], shengjiang: [3, 9], dazao: [3, 9] }, '气血两组证据都需要；不是体力差就把所有补药加入。');
export const DIGEST_RECHECK_CASE = 'follow-clinic-qizhi-1-recheck';
const MEAL_QUESTION = '饭后什么时候开始胀？打嗝前后有什么变化？';
const MEAL_DIARY = '复诊前我连记了三天。头一天午饭后胀，打了嗝就松一点；第二天晚饭后也一样；第三天打嗝前一直胀，打完又轻了些。这几天饭量和体力还是老样子。';
export function mealComparison(caseId) {
    if (caseId === 'clinic-qinghe')
        return {
            heading: '饭后变化 · 可选追问',
            prompt: '沈青禾说吃一点就不想吃了。还可以问问饭后什么时候胀，嗳气前后有什么变化。',
            evidenceId: 'digest',
            preferred: 'spleen-qi',
            takeaway: '这次问到了胃口小、便稀和饭后胀。记录里还没有胀闷随嗳气缓解的线索，先保留单纯气虚的方向。',
        };
    if (caseId === 'clinic-qizhi' || caseId === DIGEST_RECHECK_CASE)
        return {
            heading: caseId === DIGEST_RECHECK_CASE ? '复诊对照 · 三天饭后记录' : '饭后变化 · 可选追问',
            prompt: '饭后什么时候胀？可以补问嗳气前后的变化，再核对本次判断。',
            evidenceId: 'digest',
            preferred: 'qi-stagnation',
            takeaway: caseId === DIGEST_RECHECK_CASE
                ? '三天的记录反复出现同一个细节：嗳气后胀闷减轻，胃口和体力却没明显变化。上次的判断能解释乏力，还需要解释胀闷。'
                : '这次问到了胀闷在嗳气后稍缓。把这个细节和原有的乏力、便稀放在一起，值得再考虑兼气滞的方向。',
        };
}
function defaultQuestionTitles(caseId) {
    return ['从什么时候开始，怎样出现的？', mealComparison(caseId) ? MEAL_QUESTION : '吃饭、二便和口渴怎么样？', '怕冷发热、出汗和体力怎么样？', '还有哪些不适，之前是否处理过？'];
}
function makeCase(s) {
    const questionTitles = s.questionTitles ?? defaultQuestionTitles(s.id);
    const ids = ['course', 'digest', 'general', 'associated'];
    const qs = s.answers.map((answer, i) => ({ id: ids[i], question: questionTitles[i], answer, clue: { id: ids[i], kind: '问询', title: answer, detail: '本次问询 · 教学角色自述。依据：' + s.sources.map(id => sourceById(id).title).join('、') } }));
    const observation = { id: 'observe', kind: '观察', title: s.observe, detail: '按本例体征绘制的望诊示意；仍须结合四诊合参。' };
    const tongue = { id: 'tongue', kind: '观察', title: s.tongue, detail: '本次舌象文字记录；未提供对应图像时不以通用教学图替代本例。' };
    const listening = { id: 'listen', kind: '交谈', title: s.listen, detail: '教学病例的文字记录；合成语音不用于判断声学体征。' };
    const pulse = { id: 'pulse', kind: '切脉', title: s.pulse, detail: '固定病例脉象资料；节奏操作仅决定采集完成，不随机改变脉象。' };
    const pattern = patternById(s.pattern);
    return { id: s.id, revision: '20261101-v1', stage: s.stage, difficulty: s.stage === 3 ? 4 : s.stage, kind: s.kind ?? '教材方证创作', sources: ['diagnostics', ...s.sources], authorship: '虚构角色与对白，按已列方证资料编写；尚未经执业中医逐案审稿。', facts: [...qs.map(q => q.clue), observation, tongue, listening, pulse], requiredFacts: ['course', 'digest', 'general', 'associated', 'observe', 'tongue', 'pulse'], eight: s.eight, axisBasis: s.basis, patterns: [s.pattern], methods: [pattern.method], rules: s.rules, missing: [], differential: s.differential, followup: s.followup,
        info: { id: s.id, name: s.name, portrait: clinicalPortrait(s.id) ?? s.portrait, initial: true, subtitle: s.quote, quote: s.quote, story: s.story, questions: qs, observation, listening, pulse, judgments: PATTERNS.map(p => p.name), correct: PATTERNS.findIndex(p => p.id === s.pattern), reason: s.differential, formula: s.formula, targets: [], followup: s.followup } };
}
const internal = { location: ['里'], temperature: ['寒热不显'], strength: ['虚'], yinYang: ['阴证'] };
const qiBasis = { location: ['course', 'digest'], temperature: ['general', 'tongue'], strength: ['general', 'pulse'], yinYang: ['course', 'general', 'pulse'] };
const modernGirl = 'light3d/patient-xiaoman.webp', woman = 'light3d/patient-yuning.webp';
export const CLINICAL_CASES = [
    makeCase({ id: 'clinic-qinghe', name: '沈青禾', stage: 1, portrait: modernGirl, quote: '这一个月总觉得没力气，吃一点就不想吃了。', story: '花店学徒收起围裙，想把近一个月的疲惫说清楚。', answers: ['一个月来慢慢出现，休息后稍轻，不是昨晚突然发生。', '胃口小，饭后发胀；大便偏稀，不想喝很多水。', '四肢乏力，说话不愿大声；没有发热，也没有明显怕冷。', '没有明显腹部剧痛、呕血或黑便，没自行服药。'], observe: '面色少华，神疲。', tongue: '舌淡，苔薄白。', listen: '教学记录：语声低弱。', pulse: '脉虚弱。', pattern: 'spleen-qi', formula: 'B', eight: internal, basis: qiBasis, rules: [qiRule], sources: ['F00067'], differential: '本例纳少、便溏与乏力、虚弱脉相互支持脾胃气虚；单凭饭后胀不能认定食积。寒热证据不突出，可保留待辨。', followup: '约定记录胃口、便次与活动耐受，下次用新资料核对；本次匹配不代表现实疗效保证。' }),
    makeCase({ id: 'clinic-wind', name: '顾小川', stage: 1, portrait: 'light3d/patient-xiaochuan-v1.webp', quote: '昨天起头疼，身上发热，有点汗，吹风尤其不舒服。', story: '书店店员一边掩上门，一边把从昨天开始的变化说清楚。', questionTitles: ['头痛和发热是什么时候开始的？当时还有什么感觉？', '这两天渴不渴？吃饭、大小便和平时一样吗？', '有出汗吗？吹到风或者出汗后，感觉怎样？', '有咽痛或喘促吗？之前自己做过什么处理？'], answers: ['昨天开始头痛、发热，同时怕风，起病较急。', '口不渴，吃饭尚可，二便未见明显改变。', '有汗，风吹时明显不舒服，没有大汗后虚脱。', '没有明显咽痛或喘促，没有自行发汗或服泻药。'], observe: '精神可，未见明显面赤。', tongue: '舌淡红，苔薄白。', listen: '交谈清楚，未记录到明显气促。', pulse: '脉浮缓。', pattern: 'wind-cold-def', formula: 'guizhi', eight: { location: ['表'], temperature: ['寒'], strength: ['虚', '虚实夹杂'], yinYang: ['阳证'] }, basis: { location: ['course', 'general', 'pulse'], temperature: ['course', 'digest', 'tongue'], strength: ['general', 'pulse'], yinYang: ['course', 'pulse'] }, rules: [guizhiRule], sources: ['F00002', 'guizhi-classic'], differential: '有汗恶风、浮缓脉支持营卫不和。这里“表虚”不同于脏腑气血亏虚；虽发热，仍须与口渴咽痛等风热依据比较。', followup: '留意寒热、汗出和精神变化；持续加重或出现喘促需及时进一步评估。' }),
    makeCase({ id: 'clinic-blood', name: '许知夏', stage: 1, portrait: 'light3d/patient-zhixia-v1.webp', quote: '近两个月容易头晕，脸色也不好，月经量比以前少。', story: '插画师带来自己的日期记录，想知道不能只用“累了”解释的部分。', answers: ['两个月逐渐出现，并非突然晕倒。', '食欲基本如常，大便成形，没有明显口渴。', '不发热、不恶风，也没有明显畏寒；偶有心悸。', '月经量少色淡，没有持续大量出血；没有自行用药。'], observe: '面色、唇色偏淡。', tongue: '舌淡，苔薄白。', listen: '对答清楚，没有明显声重或喘促记录。', pulse: '脉细。', pattern: 'blood', formula: 'C', eight: internal, basis: { ...qiBasis, strength: ['associated', 'observe', 'pulse'] }, rules: [bloodRule], sources: ['F00073'], differential: '淡色、脉细及月经变化支持营血亏虚方向；本例没有足够脾胃气虚或阴虚发热依据。仍需结合必要检查追查原因。', followup: '复看眩晕、心悸与经量记录，并建议核查是否存在贫血等原因。' }),
    makeCase({ id: 'clinic-food', name: '罗大成', stage: 2, portrait: 'light3d/patient-dacheng-v1.webp', quote: '昨晚聚餐后肚子就胀着，打嗝还有一股酸腐味。', story: '面馆老板把一顿庆功宴的经过从头讲起。', answers: ['昨晚吃得太多以后发作，平时胃口和体力都好。', '脘腹胀满，不想吃饭，嗳气酸腐；今天大便不爽。', '没有明显发热或怕冷，精神体力尚可。', '按着更觉胀满，无持续剧痛、呕血、黑便，也没自行用药。'], observe: '神情烦闷，未见明显虚弱表现。', tongue: '舌苔厚腻。', listen: '教学记录：有嗳气；酸腐口气为病例文字资料。', pulse: '脉滑有力。', pattern: 'food', formula: 'baohe', eight: { location: ['里'], temperature: ['寒热不显', '待辨'], strength: ['实'], yinYang: ['阳证'] }, basis: { location: ['course', 'digest'], temperature: ['general'], strength: ['course', 'associated', 'pulse'], yinYang: ['general', 'pulse'] }, rules: [foodRule], sources: ['F00176'], differential: '骤起于过食、嗳腐与厚腻苔、滑而有力脉支持食滞；与久病乏力、便溏的脾胃气虚不同。', followup: '核对胀满、食欲和排便是否变化，若持续加重或出现剧痛则进一步评估。' }),
    makeCase({ id: 'clinic-qizhi', name: '唐晚晴', stage: 2, portrait: 'light3d/patient-wanqing-v1.webp', quote: '最近总没胃口、没力气，胸口和肚子还闷闷胀胀的。', story: '裁缝铺忙季过后，她发现休息也没有完全带走不适。', answers: ['近两个月逐渐出现，原先就胃口差、容易疲乏。', '吃得少，大便偏稀；饭后脘腹胀闷，嗳气后稍舒，口不渴。', '没有发热恶风，四肢乏力，没有明显畏寒。', '腹胀较前突出，没有呕血黑便或剧痛，没有明显黄痰与恶心。'], observe: '面色少华，倦怠。', tongue: '舌淡，苔白。', listen: '教学记录：语声低弱，间有嗳气。', pulse: '脉虚弱。', pattern: 'qi-stagnation', formula: 'yigong', eight: { ...internal, strength: ['虚实夹杂'] }, basis: { ...qiBasis, strength: ['digest', 'general', 'pulse'] }, rules: [{ ...rule('yigong', '异功散', { renshen: [6, 12], baizhu: [6, 15], fuling: [6, 15], zhigancao: [3, 6], chenpi: [3, 6], shengjiang: [3, 9], dazao: [3, 9] }, '气虚为本、气滞为标。'), note: '本例的嗳气与胀闷提供行气依据。' }, { ...qiRule, optional: { chenpi: { range: [3, 6], fact: 'digest', reason: '已问得胀闷、嗳气后稍舒，行气和胃。' } }, required: [...qiRule.required, 'chenpi'], note: '接受四君子汤据气滞线索加陈皮；缺少行气部分不判完整匹配。' }], sources: ['F00067'], differential: '本例既有气虚依据，又有胀闷嗳气的气滞表现；接受异功散或四君子汤有依据加陈皮。并非所有腹胀都需要加药。', followup: '对照体力、食欲、大便及胀闷的变化，分清本虚与标滞。' }),
    makeCase({ id: 'clinic-qiblood', name: '程书宁', stage: 2, portrait: 'light3d/patient-shuning-v1.webp', quote: '这阵子又乏力又头晕，饭也吃得比以前少。', story: '她把两组看似分散的变化写在同一页纸上。', answers: ['三个月逐渐出现，休息能略缓，但一直没恢复。', '食欲减少，大便偏稀，口不渴。', '四肢乏力、气短懒言，无明显发热恶风。', '偶有心悸、头晕；无急性大量出血、晕厥，未自行进补。'], observe: '面色少华、唇甲色淡。', tongue: '舌淡，苔薄白。', listen: '教学记录：气短懒言。', pulse: '脉细弱。', pattern: 'qi-blood', formula: 'bazhen', eight: internal, basis: { ...qiBasis, strength: ['digest', 'general', 'associated', 'observe', 'pulse'] }, rules: [bazhenRule], sources: ['F00076'], differential: '乏力、纳少与唇甲淡、心悸头晕同时存在，须把气虚、血虚两组证据合看。仅补一端不算本关完整方案。', followup: '记录胃口、活动耐受与头晕，并进一步核查病因；变化须在复诊重新采集。' }),
    makeCase({ id: 'clinic-yin', name: '叶晚舟', stage: 3, portrait: 'light3d/patient-wanzhou-v1.webp', quote: '胃里隐隐不舒服，嘴里干，觉得饿却又不想吃。', story: '这一关借叶氏脾胃医案的辨别思路设置：同样不想吃，要重新核对津液与舌脉。', answers: ['迁延一个多月，胃脘隐隐不舒，没有外感起病过程。', '饥而不欲食，口咽干燥，大便偏干；少量饮水，未见反复大量呕吐。', '无恶风寒，下午偶觉手足心热，体力较前差。', '无嗳腐食臭、剧痛或呕血黑便；此前没有连续用药记录。'], observe: '精神稍倦。', tongue: '舌红少津，苔少。', listen: '交谈清楚；合成配音不用于推断声学体征。', pulse: '脉细数。', pattern: 'stomach-yin', formula: 'yiwei', eight: { location: ['里'], temperature: ['热'], strength: ['虚'], yinYang: ['阴虚'] }, basis: { location: ['course', 'digest'], temperature: ['digest', 'general', 'tongue', 'pulse'], strength: ['tongue', 'pulse'], yinYang: ['digest', 'tongue', 'pulse'] }, rules: [yiRule], sources: ['F00143', 'ye-stomach'], kind: '典型医案教学改编', differential: '本关按资料中的养胃阴思路创作，非原案照搬。胃纳差与口干、红舌少津、细数脉合看，不能沿用脾气虚补气方案。', followup: '复看口干、食欲、便质与舌津，核对持续胃脘不适的原因。' }),
    makeCase({ id: 'clinic-stiff', name: '陆景行', stage: 3, portrait: 'light3d/patient-jingxing-v1.webp', quote: '昨天起发热怕风，脖子后面也拘得难受，还有点汗。', story: '这一关在经典外证上加入项背拘急，比较主方与有依据的加味。', answers: ['昨日起病，头痛、发热、恶风，同时项背强而不舒。', '口不明显渴，食欲与二便无明显变化。', '有汗，风吹后不适明显；无大量出汗后晕厥。', '项背拘急但并非剧烈头痛伴意识异常，无反复呕吐；尚未自行用药。'], observe: '意识清楚，对答正常。', tongue: '舌淡红，苔薄白。', listen: '交谈清楚，无明显气促记录。', pulse: '脉浮缓。', pattern: 'cold-stiff', formula: 'guizhi-gegen', eight: { location: ['表'], temperature: ['寒'], strength: ['虚', '虚实夹杂'], yinYang: ['阳证'] }, basis: { location: ['course', 'general', 'pulse'], temperature: ['course', 'digest', 'tongue'], strength: ['general', 'pulse'], yinYang: ['course', 'pulse'] }, rules: [rule('guizhi-gegen', '桂枝加葛根汤', { guizhi: [6, 12], baishao: [6, 12], zhigancao: [3, 6], shengjiang: [6, 12], dazao: [3, 9], gegen: [9, 15] }, '桂枝汤证兼项背强不舒。'), { ...guizhiRule, required: [...guizhiRule.required, 'gegen'], optional: { gegen: { range: [9, 15], fact: 'course', reason: '本次明确项背拘急，不能无依据加味。' } } }], sources: ['F00002'], differential: '接受桂枝加葛根汤，也接受桂枝汤按项背拘急依据加葛根。不能因操作命中而跳过外证鉴别。', followup: '核对寒热汗出与项背活动；若出现剧烈头痛、意识变化等，需及时进一步评估。' })
];
function expandedClinicalCase(seed) {
    const questions = seed.questions.map(([, question, answer], index) => {
        const id = CLINICAL_INQUIRY_FACTS[index];
        return { id, question, answer, clue: { id, kind: '问询', title: answer, detail: '本次问询 · 虚构教学角色自述。' } };
    });
    const observation = { id: 'observe', kind: '观察', title: seed.observation, detail: '本例人物望诊资料；需结合舌象、脉象与主诉。' };
    const tongue = { id: 'tongue', kind: '观察', title: seed.tongue, detail: '本例舌象记录；图片未就绪时可核对病例文字。' };
    const listening = { id: 'listen', kind: '交谈', title: '本例未另设闻诊体征。', detail: '患者的合成对白不计作闻诊体征。' };
    const pulse = { id: 'pulse', kind: '切脉', title: seed.pulse, detail: '虚构病例的预设脉象；采样影响清晰度。' };
    const formula = FORMULAS.find(f => f.id === seed.formula);
    const ranges = Object.fromEntries(Object.entries(formula?.recipe ?? {}).map(([herb, grams]) => [herb, [Math.max(1, grams - 2), grams + 2]]));
    const patterns = clinicalPatterns(seed.id), pattern = patternById(seed.id + '-pattern');
    const differential = seed.differential;
    const followup = '对照本次记录的主诉和日常影响，留意后续变化。';
    return {
        id: seed.id, revision: '20261121-unified-v1', stage: seed.day <= 8 ? 1 : seed.day <= 14 ? 2 : 3, difficulty: seed.day <= 8 ? 1 : seed.day <= 14 ? 2 : 3,
        kind: '教材方证创作', sources: ['diagnostics'], authorship: '本案为虚构游戏教学脚本，证候和处置尚未经执业中医逐案审稿。',
        facts: [...questions.map(item => item.clue), observation, tongue, listening, pulse],
        requiredFacts: [...CLINICAL_INQUIRY_FACTS, 'observe', 'tongue', 'pulse'],
        eight: { location: [seed.eight[0]], temperature: [seed.eight[1]], strength: [seed.eight[2]], yinYang: [seed.eight[3]] },
        axisBasis: { location: ['course', 'associated'], temperature: ['general', 'tongue'], strength: ['associated', 'observe', 'pulse'], yinYang: ['course', 'general', 'tongue', 'pulse'] },
        patterns: [pattern.id], methods: [pattern.method],
        rules: formula ? [rule(formula.id, formula.name, ranges, '按游戏方谱和配伍核对，称量范围用于本关游戏研习。')] : [],
        missing: [], differential, followup,
        info: {
            id: seed.id, name: seed.name, portrait: clinicalPortrait(seed.id) ?? seed.portrait, initial: true,
            subtitle: seed.quote, quote: seed.quote, story: '患者坐下，向你说起这次的不舒服。',
            questions, observation, listening, pulse, judgments: patterns.map(p => p.name),
            correct: patterns.findIndex(p => p.id === pattern.id), reason: differential, formula: formula?.id ?? '', targets: [], followup,
        },
    };
}
const unifiedCases = new Map(UNIFIED_CLINICAL_SEEDS.map(seed => [seed.id, expandedClinicalCase(seed)]));
export const FOLLOWUP_GOALS = {
    'clinic-qinghe': ['食欲', '吃一点便不想吃', '活动耐受', '日常活动容易乏力'],
    'clinic-wind': ['头痛与发热', '昨天起头痛发热', '恶风汗出', '有汗，吹风明显不适'],
    'clinic-blood': ['眩晕', '近两个月容易头晕', '日常感受', '偶有心悸，唇色偏淡'],
    'clinic-food': ['脘腹胀满', '聚餐后胀满不欲食', '嗳气', '有酸腐嗳气'],
    'clinic-qizhi': ['胃口与体力', '纳少、疲乏', '胀闷', '脘腹胀闷，嗳气后稍舒'],
    'clinic-qiblood': ['日常活动', '气短乏力', '眩晕心悸', '时有眩晕心悸'],
    'clinic-yin': ['口干与胃纳', '口干，饥而不欲食', '大便', '偏干'],
    'clinic-stiff': ['外感不适', '头痛发热恶风', '项背活动', '项背拘急不舒']
};
export const IMPROVED_GOALS = {
    'clinic-qinghe': ['饭量回到平时，吃饭后没有明显不适', '日常活动已能完成，没有原先的乏力感'],
    'clinic-wind': ['这两天未再头痛发热', '风吹不再明显不适，汗出如常'],
    'clinic-blood': ['这几天没有再出现眩晕', '日常生活无明显心悸；经量变化仍待下一周期核对'],
    'clinic-food': ['胀满已消，食欲恢复', '没有再出现酸腐嗳气'],
    'clinic-qizhi': ['胃口与日常体力已恢复', '这几天未再明显胀闷嗳气'],
    'clinic-qiblood': ['日常活动已恢复，未觉气短乏力', '这几天没有再出现眩晕心悸'],
    'clinic-yin': ['口干减轻，能正常吃饭，胃里没有明显不适', '大便成形，不再明显干结'],
    'clinic-stiff': ['这两天未再头痛发热恶风', '项背活动恢复，没有原先拘急']
};
export function clinicalCase(id) {
    const base = unifiedCases.get(id) ?? CLINICAL_CASES.find(c => c.id === id);
    if (base)
        return base;
    const recheck = id === DIGEST_RECHECK_CASE;
    const match = /^follow-(clinic-[a-z]+)-([1-3])-(improved|unchanged|recheck)$/.exec(id);
    if (!match || match[3] === 'recheck' && !recheck)
        return;
    const original = CLINICAL_CASES.find(c => c.id === match[1]);
    if (!original)
        return;
    const root = original.id, round = Number(match[2]), improved = match[3] === 'improved', goals = FOLLOWUP_GOALS[root], after = IMPROVED_GOALS[root];
    const c = structuredClone(original);
    c.id = id;
    c.revision = '20261102-follow-v2';
    c.revisit = { rootCaseId: root, round, outcome: improved ? 'improved' : 'unchanged', comparisons: [{ label: goals[0], before: goals[1], after: improved ? after[0] : '与上次相比没有明显变化' }, { label: goals[2], before: goals[3], after: improved ? after[1] : '这项表现仍在，尚未改善' }] };
    c.kind = '教材方证创作';
    c.authorship = '原创复诊剧情；依据玩家上次已记录方案选择预先编写的变化分支，不是现实疗效预测。';
    const quote = improved ? '这几天舒服多了，我把每天的变化都记下来了。' : '这几天还没觉得好转，想和您再把经过核对一下。';
    const answers = improved ? [
        '按约定带来了这些日子的记录，有变化和没变化的日子都留着。', after[0] + '；' + after[1] + '。',
        '现在日常活动、精神体力大致如常，没有新的发热、畏寒或异常出汗。',
        root === 'clinic-blood' ? '心悸和眩晕近几日未再出现；经量还没到下一周期，不能提前说已恢复。' : '没有新的明显不适，也没有擅自追加药物。'
    ] : original.info.questions.map(q => q.answer);
    const questionTitles = defaultQuestionTitles(root);
    const qs = original.info.questions.map((q, i) => ({ ...q, question: questionTitles[i], answer: answers[i], clue: { ...q.clue, title: answers[i], detail: '第' + round + '次独立复诊自述 · 原创教学剧情，不复制上次病案。' } }));
    const observation = { ...original.info.observation, title: improved ? '本次神情自然，精神可；其他未载体征不补写。' : original.info.observation.title, detail: '本次复诊所见记录，与原病案独立。' };
    const tongue = { ...original.facts.find(f => f.id === 'tongue'), title: improved ? '舌淡红，苔薄白，津液润。' : original.facts.find(f => f.id === 'tongue').title, detail: '本次复诊舌象教学记录。' };
    const listening = { ...original.info.listening, title: improved ? '本次交谈自然，能清楚说明记录。' : original.info.listening.title, detail: '本次复诊文字记录；配音不作体征。' };
    const pulse = { ...original.info.pulse, title: improved ? '脉象平和。' : original.info.pulse.title, detail: '本次独立复诊脉象教学资料。' };
    c.facts = [...qs.map(q => q.clue), observation, tongue, listening, pulse];
    if (improved) {
        c.eight = { location: ['本次病位不显', '待辨'], temperature: ['寒热不显'], strength: ['本次虚实不显', '待辨'], yinYang: ['本次阴阳偏颇不显', '待辨'] };
        c.axisBasis = { location: ['course', 'digest', 'general'], temperature: ['general', 'tongue'], strength: ['general', 'pulse'], yinYang: ['general', 'pulse'] };
        c.patterns = ['recovery'];
        c.methods = ['核对变化，随访观察'];
        c.rules = [];
        c.requiredFacts = ['course', 'digest', 'general', 'associated'];
    }
    c.differential = improved ? '本次目标的好转由新自述与记录支持；当前没有明确治疗指征时，不因凑八纲或开药而制造新证候。其他未到观察时点的目标仍待核对。' : '本次未见明显变化，需重新核对原始证据、执行情况与必要检查。未改善不扣医德，不能只复制旧结论。';
    c.info = { ...original.info, portrait: clinicalPortrait(root, improved) ?? original.info.portrait, id, initial: false, parent: root, fee: 20, subtitle: '第' + round + '次复诊 · 对照上次记录', quote, story: '患者带来新的日期记录，本次记录与上次病案相互链接。', questions: qs, observation, listening, pulse, judgments: PATTERNS.map(p => p.name), correct: PATTERNS.findIndex(p => p.id === (improved ? 'recovery' : original.patterns[0])), reason: c.differential, formula: improved ? '' : original.info.formula, followup: improved ? '继续留意原先约定的目标；出现新的不适再来核对。' : original.followup };
    if (recheck) {
        c.revision = '20261104-meal-recheck-v1';
        c.differential = '纳少和乏力仍在，连续三次饭后胀闷在嗳气后减轻。新增的病程记录支持重新比较单纯气虚与兼气滞，并调整本次判断。';
        c.revisit.comparisons = [
            { label: '胃口与体力', before: '没胃口、容易疲乏', after: '饭量与体力没有明显变化' },
            { label: '饭后胀闷', before: '初诊时还没有逐日的饭后记录', after: '带来了三天的记录，可以对照胀起和缓解的时点' },
        ];
        const questions = [
            ['course', '这几天是怎么记的？', '从上次回去后，我开始记哪顿饭后会胀，也记什么时候能松一点。'],
            ['digest', '一起看三天的饭后记录', MEAL_DIARY],
            ['general', '这几天胃口、体力有变化吗？', '还是吃一点就饱，做活儿一会儿就乏，和上次差不多。'],
            ['associated', '有没有新的不适？', '没有新出现的明显不适，主要还是饭后胀和没力气。'],
        ].map(([id, question, answer]) => ({
            id, question, answer, clue: { id, kind: '问询', title: answer, detail: id === 'digest' ? '唐晚晴初诊后新记的三日饭后记录。' : '唐晚晴本次复诊自述。' },
        }));
        c.facts = [...questions.map(q => q.clue), observation, tongue, listening, pulse];
        c.info = { ...c.info, questions, quote: '胃口还是那样。我记了三天，才发现每次胀起来都有个差不多的经过。', reason: c.differential };
    }
    return c;
}
export const completeDecision = (d) => !!d && AXES.every(a => a.choices.includes(d.eight[a.id] ?? '')) && !!patternById(d.pattern) && allPatterns.some(p => p.method === d.method);
export const validDecision = (v) => { const d = v; return !!d && (d.view === undefined || (!!d.view && ['eight', 'pattern', 'basis'].includes(d.view.step) && AXES.some(a => a.id === d.view?.axis))) && !!d.eight && typeof d.eight === 'object' && Object.entries(d.eight).every(([key, value]) => AXES.some(a => a.id === key && a.choices.includes(value))) && typeof d.pattern === 'string' && (d.pattern === '' || !!patternById(d.pattern)) && typeof d.method === 'string' && (d.method === '' || allPatterns.some(p => p.method === d.method)); };
export function supportsFollowupObservation(c, choice, report, clues) {
    return c.revisit?.outcome === 'improved' && choice === 'improved' && c.rules.length === 0
        && report?.caseRevision === c.revision && report.matched && report.evidence && report.pattern && report.method
        && report.missing.length === 0 && report.eight.every(axis => axis.correct)
        && c.requiredFacts.every(id => c.facts.some(f => f.id === id && clues.some(clue => clue.id === id && clue.title === f.title)));
}
export function assessClinical(id, decision, clues, support, route, formula, recipe, needle, requiredFacts) {
    const c = clinicalCase(id);
    if (!c)
        return;
    const recorded = new Set(clues.filter(clue => c.facts.some(f => f.id === clue.id && f.title === clue.title)).map(clue => clue.id));
    const missing = (requiredFacts ?? c.requiredFacts).filter(k => !recorded.has(k));
    const eight = AXES.map(a => ({ axis: a.id, choice: decision?.eight[a.id] ?? '未选择', accepted: c.eight[a.id], correct: c.eight[a.id].includes(decision?.eight[a.id] ?? ''), basis: c.axisBasis[a.id].filter(k => recorded.has(k)).map(k => c.facts.find(f => f.id === k).title) }));
    const evidence = eight.every(a => c.axisBasis[a.axis].some(k => support.includes(k) && recorded.has(k)));
    const pattern = c.patterns.includes(decision?.pattern ?? ''), method = c.methods.includes(decision?.method ?? '');
    const rules = c.rules.filter(r => r.formula === formula), formulaOK = route === 'formula' ? rules.length > 0 : null;
    let doseOK = false, issues = [], match;
    for (const r of rules) {
        const errors = [];
        for (const herb of r.required) {
            const range = r.ranges[herb] ?? r.optional?.[herb]?.range;
            if (!range || !(recipe[herb] >= range[0] && recipe[herb] <= range[1]))
                errors.push(herb + '：不在本关研习范围或尚未加入');
        }
        for (const [herb, grams] of Object.entries(recipe)) {
            if (herb === 'needle' || grams === 0)
                continue;
            if (!Number.isSafeInteger(grams) || grams < 0) {
                errors.push(herb + '：须为非负整数克');
                continue;
            }
            const allowed = r.ranges[herb] ?? r.optional?.[herb]?.range;
            if (!allowed)
                errors.push(herb + '：本例未给出加味依据');
            else if (grams < allowed[0] || grams > allowed[1])
                errors.push(herb + '：克数需重新核对');
            const optional = r.optional?.[herb];
            if (optional && !recorded.has(optional.fact))
                errors.push(herb + '：加味线索尚未问得');
        }
        if (!errors.length) {
            doseOK = true;
            match = r.label;
            issues = [];
            break;
        }
        if (!issues.length || errors.length < issues.length)
            issues = errors;
    }
    if (route === 'formula' && !rules.length)
        issues = ['所选方不在本例已核对的可接受方案中。'];
    const needleRule = route === 'needle' && needle ? clinicalNeedleRule(id) : undefined;
    const treatmentOK = needleRule ? needle.ruleId === needleRule.id && clinicalNeedleSelectionMatches(needle.points.map(p => p.id), id) && !!clinicalNeedleBasis(id, clues) : c.revisit?.outcome === 'improved' ? route === 'observe' : formulaOK === true && doseOK;
    const matched = !missing.length && eight.every(a => a.correct) && pattern && method && evidence && treatmentOK;
    const summary = needleRule ? (matched ? '本例选穴与已记录的判断依据相符。后续变化等待复诊记录。' : '本例已保留选穴及点击记录，其他诊察与判断可在病案逐项核对。') : matched ? (c.revisit?.outcome === 'improved' ? '本次记录支持原先目标好转，继续随访观察。' : '证据、辨证与本例方药方案相互吻合。') : route === 'observe' ? '已保留暂缓治疗与继续核查安排，不记为方证已匹配。' : '本次仍有待核对之处，可在病案中逐项复盘。';
    return { caseRevision: c.revision, sources: [...c.sources, ...(needleRule?.sources ?? [])], eight, pattern, method, evidence, missing, formula: formulaOK, dose: route === 'formula' ? doseOK : null, doseIssues: issues, matchedRule: match, ...(needleRule && { needle }), matched, summary };
}
export function validClinicalNeedleReport(value) {
    const r = value;
    const rule = r && needleRules.find(item => item.id === r.ruleId);
    if (!rule || typeof r.basis !== 'string' || !r.basis.trim() || !Array.isArray(r.points) || r.points.length !== rule.points.length)
        return false;
    if (!r.points.every(p => p && rule.options.some(option => option.id === p.id && option.name === p.name)))
        return false;
    const selected = r.points.map(p => p.id);
    return rule.id === QINGHE_NEEDLE.id ? clinicalNeedleSelectionMatches(selected) : new Set(selected).size === selected.length;
}
export function validClinicalReport(value) {
    const r = value, strings = (a) => Array.isArray(a) && a.every(x => typeof x === 'string');
    return !!r && typeof r.caseRevision === 'string' && strings(r.sources) && Array.isArray(r.eight) && (r.casePlan === true ? r.eight.length <= 4 : r.eight.length === 4) && new Set(r.eight.map(a => a.axis)).size === r.eight.length && r.eight.every(a => AXES.some(axis => axis.id === a.axis && axis.choices.includes(a.choice)) && strings(a.accepted) && typeof a.correct === 'boolean' && strings(a.basis)) && ['pattern', 'method', 'evidence', 'matched'].every(k => typeof r[k] === 'boolean') && strings(r.missing) && [true, false, null].includes(r.formula) && [true, false, null].includes(r.dose) && strings(r.doseIssues) && (r.matchedRule === undefined || typeof r.matchedRule === 'string') && (r.needle === undefined || r.formula === null && r.dose === null && validClinicalNeedleReport(r.needle)) && typeof r.summary === 'string';
}
