export const CARE_ACTIONS = [
    { id: 'reason', title: '把判断依据说清楚', detail: '用本次记录解释当前理解。' },
    { id: 'concern', title: '听见患者的日常顾虑', detail: '先听患者在意什么，再商量安排。' },
    { id: 'limits', title: '如实说明还不知道的事', detail: '没有观察到的内容，留待核对。' },
    { id: 'followup', title: '一起约定下次核对什么', detail: '保留变化，也保留没有变化的日子。' }
];
export const CARE_SOURCES = [
    { title: '《大医精诚》节选 · 教育部', url: 'https://www.moe.gov.cn/jyb_xwfb/moe_2082/2025/2025_zl02/202512/t20251219_1423890.html' },
    { title: '平等待患原文引述 · 国家卫生健康委', url: 'https://www.nhc.gov.cn/wjw/ttyw/201708/599a0c27d3f3445ab1eb7566720c70f9.shtml' }
];
const CARE_PROFILES = {
    yuning: { concern: '店里今天还等着开门，我怕耽误，也怕自己没说清。', response: '我听见了，你今天还要照看小店。我们先把情况一件件说清，再一起商量你能记下的内容。', reply: '原来不用急着一句话说完。那我把前几次的日子也想一想。', followupReply: '好，我把日期和当时的感受写在一起，下次带来。' },
    xiaoman: { concern: '朋友说她也这样，我怕直接照她的办法，又不知道该怎么问。', response: '你可以慢慢讲自己的经过。你和朋友的出现时点还不同，我会按你这次的记录来理解。', reply: '那我从自己的忙碌时点说起，不拿朋友的经历当答案了。', followupReply: '我把活动前后都记下，没变化的那天也留着。' },
    zhou: { concern: '我不太会用手机记东西，写个小本子行不行？', response: '小本子就很好。我们用你顺手的方式，把哪天做了什么、前后感受怎么变写明白。', reply: '这个我能做到。写得慢一点，你也肯听，我就不着急了。', followupReply: '好，我用小本子记，不只挑有变化的日子。' },
    'yuning-follow': { concern: '有几天没什么变化，也值得拿来给你看吗？', response: '值得。没有变化也是这段日子的真实记录，我们一起看，不急着把每一天都说成好转。', reply: '那我就放心了，不用只挑好听的讲。', followupReply: '我会继续记，下一次再放在一起比较。' },
    'zhou-follow': { concern: '几天的字有点乱，你会不会看不明白？', response: '我们一起按日期理一理。哪里记不清就留着问，不需要为了凑齐记录猜一个答案。', reply: '那我也把记不清的地方圈出来，咱们慢慢核对。', followupReply: '好，哪些变了、哪些没变、哪些没记清，都留在本子上。' }
};
export const careProfile = (caseId) => CARE_PROFILES[caseId] ?? (caseId.startsWith('clinic-') ? { concern: '我担心自己说不清楚，也想知道接下来该留意什么。', response: '可以慢慢讲。我们按你的这次经过核对，把已有依据和需要继续确认的地方说明白。', reply: '这样我就知道下一步怎么配合了。', followupReply: '好，我把变化和没有变化的日子都记下来，下次一起核对。' } : CARE_PROFILES['zhou-follow']);
export const SUN_CARE_SCENE = {
    quote: '我还要赶回去照看铺子。你能不能现在就保证这次安排一定有用？',
    options: [
        { title: '先给一个肯定保证，让她安心离开', feedback: '安慰不能替代依据。可以安定地说清已有信息，也如实保留未知。' },
        { title: '先增加收费项目，再决定解释多少', feedback: '安排应当依据这次的情况；每位来访者都值得认真听取和说明。' },
        { title: '听清顾虑，说明依据与未知，再商量记录和复诊', feedback: '“我今天还不能保证结果。我们把已经知道的说清，没弄清的继续核对，也一起商量你能做到的记录方式。”' }
    ], correct: 2,
    reply: '你把话说实在了，我也愿意把自己的情况慢慢说全。'
};
export const CASES = [
    { id: 'yuning', name: '陈雨宁', portrait: 'patient-yuning.jpg', initial: true, subtitle: '经期不适，今天还要开店', quote: '又到那几天，肚子不舒服。', story: '街角小店的卷帘门还没拉开，雨宁先来敲了医馆的门。她把帆布包放在身边，想把这次的情况说清楚。', questions: [
            { id: 'when', question: '从什么时候开始？', answer: '以前到相近的日子也会这样，不只是今天。', clue: { id: 'cycle', kind: '问询', title: '过去在相近日子也出现过', detail: '来源：雨宁关于出现时点的回答。' } },
            { id: 'change', question: '这次和以前有什么不同？', answer: '今天得赶着开店，所以特别在意。我还没认真记过前后变化。', clue: { id: 'compare', kind: '问询', title: '还缺少连续的前后记录', detail: '不能把今天更着急，直接当成症状更重。' } },
            { id: 'tried', question: '之前做过哪些处理？', answer: '我会先歇一歇。每次有什么变化，我记得不太清楚。', clue: { id: 'response', kind: '问询', title: '以往处理后的变化不详', detail: '后续需要观察，而不是自行补出效果。' } }
        ], observation: { id: 'observe', kind: '观察', title: '神情有些疲惫，交谈平稳', detail: '本次人物观察；没有据此补出未观察的舌象结论。' }, listening: { id: 'listen', kind: '交谈', title: '语速平稳，提到赶着开店', detail: '来自这次对话，文字与声音信息等价。' }, pulse: { id: 'pulse', kind: '切脉', title: '本段浅层触感已记录', detail: '游戏病例的固定源片段；采样决定信息是否看清。' }, judgments: ['主要按今天偶发的变化理解', '先把反复出现的时点放进判断'], correct: 1, reason: '反复出现的时点值得比较；今天要开店是生活顾虑，不能替代病程依据。', formula: 'A', targets: ['A', 'C', 'D'], followup: '下次带一张日期与感受的记录，再核对前后变化。' },
    { id: 'xiaoman', name: '林小满', portrait: 'patient-xiaoman.jpg', initial: true, subtitle: '肚子不适，需问清出现时点', quote: '大夫，我最近肚子不舒服，想请你帮我看看。', story: '小满也说肚子不舒服，却没有照搬朋友的经历。相似的一句话，背后可能是另一段生活。', questions: [
            { id: 'when', question: '一般在什么时候出现？', answer: '最近常在忙完一整天以后，不是跟着固定日子来。', clue: { id: 'timing', kind: '问询', title: '多在忙碌之后出现', detail: '与雨宁相近日子的线索不同，不能照搬上个病案。' } },
            { id: 'change', question: '这次和以前相比呢？', answer: '以前只是偶尔。我想先把哪几天、做了什么记录下来。', clue: { id: 'compare', kind: '问询', title: '愿意补充活动与感受记录', detail: '当前频次仍需核对，不从朋友的病例推断。' } },
            { id: 'tried', question: '之前做过哪些处理？', answer: '先停下来休息过，但没有连续记下变化。', clue: { id: 'response', kind: '问询', title: '处理前后缺少连续记录', detail: '保留未解释部分。' } }
        ], observation: { id: 'observe', kind: '观察', title: '能自然交谈，神情认真', detail: '仅记本次可见表现，不沿用雨宁的观察。' }, listening: { id: 'listen', kind: '交谈', title: '着重谈到忙碌后的感受', detail: '来自这次交谈；不是气味测量。' }, pulse: { id: 'pulse', kind: '切脉', title: '本段中层触感已记录', detail: '源片段固定，操作精度不改变病例。' }, judgments: ['沿用雨宁的判断与方案', '先比较出现时点与生活背景'], correct: 1, reason: '相似主诉不能直接套用。小满的出现时点与雨宁不同，应当重新核对。', formula: 'B', targets: ['B', 'C', 'E'], followup: '下次对照活动、时点与感受，保留没有变化的日子。' },
    { id: 'zhou', name: '周叔', portrait: 'patient-zhou.jpg', initial: true, subtitle: '搬过花箱，肩背有些不舒服', quote: '花是搬上去了，肩背倒跟着闹意见。', story: '周叔替邻居搬花箱后，来医馆坐了一会儿。他愿意配合观察，也想知道以后该记下什么。', questions: [
            { id: 'when', question: '从什么时候开始不舒服？', answer: '就是搬完花箱之后，之前那几天没留意到。', clue: { id: 'trigger', kind: '问询', title: '来访前有搬花箱的经历', detail: '患者报告的发生背景，仍需结合观察。' } },
            { id: 'change', question: '哪些时候感觉不一样？', answer: '活动肩背时更容易注意到，坐着的时候不总是一样。', clue: { id: 'movement', kind: '问询', title: '活动前后的感受有差异', detail: '需要对照，不能从一次动作推断所有情况。' } },
            { id: 'tried', question: '之前处理过、记录过吗？', answer: '歇过一会儿，还没有连续几天的记录。', clue: { id: 'response', kind: '问询', title: '还没有连续的活动记录', detail: '复诊可带记录核对。' } }
        ], observation: { id: 'observe', kind: '观察', title: '能自然交谈，活动时较谨慎', detail: '观察记录与患者自述分开。' }, listening: { id: 'listen', kind: '交谈', title: '语速平稳，能说明发生经过', detail: '文字提供相同线索。' }, pulse: { id: 'pulse', kind: '切脉', title: '本段触感记录待合并', detail: '不以针灸命中率反推病情。' }, judgments: ['只根据不舒服三个字套旧方案', '结合搬动与活动前后的线索'], correct: 1, reason: '把发生背景和活动差异一起考虑，选点依据和瞄准表现再分别回顾。', formula: 'C', targets: ['A', 'C', 'D'], followup: '用小本子记几天，没变化的日子也记下来。' },
    { id: 'yuning-follow', name: '陈雨宁', portrait: 'patient-yuning.jpg', initial: false, parent: 'yuning', subtitle: '带着日期记录，再核对变化', quote: '这次我把哪天、什么感受都写下来了。', story: '雨宁带来了上次约好的记录。有的日子忙，有的日子没那么忙，她没有只挑“好一点”的时候写。', questions: [
            { id: 'when', question: '记录里有哪些新信息？', answer: '不舒服的时点记清了，有一天没什么变化也写了。', clue: { id: 'new-log', kind: '问询', title: '新增有日期的连续记录', detail: '本次复诊新证据；旧案保持不变。' } },
            { id: 'change', question: '和上次相比，哪些仍需核对？', answer: '有时候感受不同，但我还不确定和什么有关。', clue: { id: 'uncertain', kind: '问询', title: '变化与背景的关系尚不确定', detail: '不预设已经好转，也不覆盖上次记录。' } },
            { id: 'tried', question: '有哪些没有变化的日子？', answer: '有两天差不多，我也记下来了。', clue: { id: 'unchanged', kind: '问询', title: '没有变化的日子也已记录', detail: '连续比较比只挑结果更有用。' } }
        ], observation: { id: 'observe', kind: '观察', title: '带来了纸质日期记录', detail: '新的观察，不是自动沿用旧案。' }, listening: { id: 'listen', kind: '交谈', title: '能区分感受和自己的猜测', detail: '来源：本次交谈。' }, pulse: { id: 'pulse', kind: '切脉', title: '本次采样独立保存', detail: '旧采样不可直接当本次结果。' }, judgments: ['上次做过，直接复制结论', '新旧对照，保留仍未解释的部分'], correct: 1, reason: '复诊要看新证据。没有变化的记录也有价值，不必为了结算再叠加治疗。', formula: 'A', targets: ['A', 'C', 'D'], followup: '继续保留可比较的日期与感受，再约定需要核对的变化。' },
    { id: 'zhou-follow', name: '周叔', portrait: 'patient-zhou.jpg', initial: false, parent: 'zhou', subtitle: '没变化的，我也记了', quote: '小本子带来了，没变化的日子也在里面。', story: '周叔翻开小本子，记录了几天活动前后的感受。他更愿意把事情讲明白，而不是只说一句“好多了”。', questions: [
            { id: 'when', question: '这几天的记录怎么写的？', answer: '活动前后各记一次，有一天没有明显变化。', clue: { id: 'new-log', kind: '问询', title: '新增活动前后的对照', detail: '有新内容的复诊，不重复领取旧案奖励。' } },
            { id: 'change', question: '哪些变化还不确定？', answer: '有时不一样，我想再看是不是跟活动有关。', clue: { id: 'uncertain', kind: '问询', title: '活动与感受的关系仍需核对', detail: '先保留不确定，不强行写成改善。' } },
            { id: 'tried', question: '这次最想说明什么？', answer: '先把记录放一起，看看下次还要留意什么。', clue: { id: 'goal', kind: '问询', title: '希望明确下次观察的内容', detail: '沟通与复诊安排也是本次的一部分。' } }
        ], observation: { id: 'observe', kind: '观察', title: '带来了几天的小本记录', detail: '本次新观察。' }, listening: { id: 'listen', kind: '交谈', title: '愿意说明有变化和无变化的日子', detail: '来源：本次交谈。' }, pulse: { id: 'pulse', kind: '切脉', title: '新片段独立记录', detail: '不把旧结果自动当本次事实。' }, judgments: ['只保留有改善的日子', '把前后变化与无变化一起看'], correct: 1, reason: '完整记录包括没有变化的日子，复诊帮助把依据说清楚。', formula: 'C', targets: ['A', 'C', 'D'], followup: '保留这份对照，约定下一次具体核对的内容。' }
];
export function routineCase(period) {
    const base = CASES[4], variants = [['整理书架之后更容易注意到', '没有搬花箱的日子也做了记录'], ['上午和下午的感受不太一样', '有一天没有明显变化，也留在本子里'], ['这段时间改成了轻一些的活儿', '活动前后各记一次，仍有未解释的差异']];
    const v = variants[(period - 1) % variants.length];
    return { ...base, id: 'routine-' + period, fee: 40, parent: 'zhou', subtitle: '第' + period + '份新活动记录', quote: '新的几天又记好了，咱们放一起看。', story: '周叔带来新的活动记录。每次保留具体时点和未变化的日子，不直接复制旧案。', questions: base.questions.map((q, i) => ({ ...q, answer: i === 0 ? v[0] : i === 1 ? v[1] : '这份是新的日期记录，先核对这一段。', clue: { ...q.clue, title: i === 0 ? v[0] : i === 1 ? v[1] : '新增第' + period + '份有日期记录', detail: '本次复诊新证据，不覆盖旧案。' } })) };
}
export const EXPANDED_HERBS = [
    ['huangqi', '黄芪', '根'], ['fangfeng', '防风', '根'], ['xinyi', '辛夷', '花蕾'],
    ['heshouwu', '何首乌', '块根'], ['jingjie', '荆芥', '地上部分'], ['baijili', '白蒺藜', '果实'],
    ['longyanrou', '龙眼肉', '假种皮'], ['suanzaoren', '酸枣仁', '种子'], ['yuanzhi', '远志', '根'], ['muxiang', '木香', '根'],
    ['taoren', '桃仁', '种仁'], ['honghua', '红花', '花'], ['niuxi', '牛膝', '根'], ['qianghuo', '羌活', '根茎及根'],
    ['qinjiao', '秦艽', '根'], ['xiangfu', '香附', '根茎'], ['dilong', '地龙', '干燥体'], ['moyao', '没药', '树脂'],
    ['tianma', '天麻', '块茎'], ['gouteng', '钩藤', '带钩茎枝'], ['shijueming', '石决明', '贝壳'],
    ['zhizi', '栀子', '果实'], ['huangqin', '黄芩', '根'], ['duzhong', '杜仲', '树皮'], ['sangjisheng', '桑寄生', '带叶茎枝'],
    ['yejiaoteng', '夜交藤', '藤茎'], ['fushen', '茯神', '带松根的菌核'], ['yizhiren', '益智仁', '果实'],
    ['wuyao', '乌药', '块根'], ['shanyao', '山药', '根茎'], ['sangpiaoxiao', '桑螵蛸', '卵鞘'], ['cishi', '磁石', '矿石'],
    ['wuweizi', '五味子', '果实'], ['shanzhuyu', '山茱萸', '果肉'], ['zexie', '泽泻', '块茎'], ['danpi', '丹皮', '根皮'],
    ['jinyinhua', '金银花', '花蕾'], ['bohe', '薄荷', '地上部分'], ['niubangzi', '牛蒡子', '果实'], ['jiegeng', '桔梗', '根'],
    ['danzhuye', '淡竹叶', '茎叶'], ['gouqizi', '枸杞子', '果实'], ['juhua', '菊花', '头状花序'],
    ['huanglian', '黄连', '根茎'], ['shengma', '升麻', '根茎'], ['sangye', '桑叶', '叶'], ['tianhuafen', '天花粉', '根'],
];
export const HERB_IDS = [
    'baishao', 'zhigancao', 'renshen', 'baizhu', 'fuling', 'danggui', 'chuanxiong', 'shudihuang', 'chenpi', 'guizhi', 'shengjiang', 'dazao', 'shanzha', 'shenqu', 'fabanxia', 'lianqiao', 'laifuzi', 'beishashen', 'maidong', 'shengdihuang', 'yuzhu', 'bingtang', 'gegen',
    ...EXPANDED_HERBS.map(([id]) => id),
];
const exerciseDose = '本方克数与评分只用于游戏称量研习，不能用于现实调剂。';
export const FORMULAS = [
    { id: 'A', name: '芍药甘草汤', tag: '缓急方谱', desc: '白芍、炙甘草两味配伍，比较等量配比与加减。', origin: '《伤寒论》', recipe: { baishao: 15, zhigancao: 15 }, sources: [{ title: '北京市中医药管理局 · 仲景小方应用举隅（方药组成）', url: 'https://zyj.beijing.gov.cn/sy/wxxw/201912/t20191219_1323843.html' }] },
    { id: 'B', name: '四君子汤', tag: '补气方谱', desc: '人参、白术、茯苓、炙甘草，观察基础方的药味分工。', origin: '《太平惠民和剂局方》', recipe: { renshen: 9, baizhu: 9, fuling: 9, zhigancao: 6 }, sources: [{ title: '香港浸会大学 · 四君子汤方剂资料', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00067' }] },
    { id: 'C', name: '四物汤', tag: '补血方谱', desc: '当归、川芎、白芍、熟地黄，比较四味药的配伍结构。', origin: '《仙授理伤续断秘方》', recipe: { danggui: 9, chuanxiong: 6, baishao: 9, shudihuang: 12 }, sources: [{ title: '山东中医药大学 · 芍药与四物汤资料', url: 'https://syzx.sdutcm.edu.cn/info/1190/3299.htm' }, { title: '香港浸会大学 · 四物汤方剂资料', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00073' }] },
    { id: 'guizhi', name: '桂枝汤', tag: '解肌调营卫', desc: '比较有汗恶风与无汗紧脉，不能见发热就直接套方。', origin: '《伤寒论》', recipe: { guizhi: 9, baishao: 9, zhigancao: 6, shengjiang: 9, dazao: 6 }, doseNote: '游戏饮片研习配比；大枣按6g记录，未将古方枚数直接换算。', sources: [{ title: '香港浸会大学 · 桂枝汤', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00002' }] },
    { id: 'baohe', name: '保和丸 · 方药研习', tag: '消食和胃', desc: '食滞胃脘的方证与药味分工；原方为丸剂。', origin: '《丹溪心法》', recipe: { shanzha: 12, shenqu: 4, fabanxia: 6, fuling: 6, chenpi: 3, lianqiao: 3, laifuzi: 3 }, doseNote: '本关为原方药味结构的称量练习，不将原方大批丸剂重量当成一剂汤药。', sources: [{ title: '香港浸会大学 · 保和丸', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00176' }] },
    { id: 'yigong', name: '异功散', tag: '益气兼行气', desc: '四君子汤基础上配陈皮，适合比较气虚与兼气滞的证据。', origin: '《小儿药证直诀》', recipe: { renshen: 9, baizhu: 9, fuling: 9, zhigancao: 6, chenpi: 6, shengjiang: 6, dazao: 6 }, doseNote: '游戏研习饮片重量；姜枣按重量明确记录。', sources: [{ title: '香港浸会大学 · 四君子汤附方异功散', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00067' }] },
    { id: 'bazhen', name: '八珍汤', tag: '气血双补', desc: '同时核对气虚与血虚两组证据，不能只按乏力选方。', origin: '《瑞竹堂经验方》', recipe: { renshen: 9, baizhu: 9, fuling: 9, zhigancao: 6, danggui: 9, chuanxiong: 6, baishao: 9, shudihuang: 12, shengjiang: 6, dazao: 6 }, doseNote: '基础方组成与随煎姜枣分开核对；克数为游戏研习数据。', sources: [{ title: '香港浸会大学 · 八珍汤', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00076' }] },
    { id: 'yiwei', name: '益胃汤', tag: '养阴益胃', desc: '从津液、舌象和脉象区分胃阴不足与脾胃气虚。', origin: '《温病条辨》', recipe: { beishashen: 9, maidong: 15, shengdihuang: 15, yuzhu: 5, bingtang: 3 }, doseNote: '游戏以整数克研习；玉竹资料中的4.5g在本关取5g，不冒充原文精确复刻。', sources: [{ title: '香港浸会大学 · 益胃汤', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00143' }] },
    { id: 'guizhi-gegen', name: '桂枝加葛根汤', tag: '解肌舒筋', desc: '桂枝汤证兼项背强不舒，需要明确的加味依据。', origin: '《伤寒论》', recipe: { guizhi: 6, baishao: 6, zhigancao: 6, shengjiang: 9, dazao: 6, gegen: 12 }, doseNote: '游戏以饮片克数记录；大枣6g为研习配比。', sources: [{ title: '香港浸会大学 · 桂枝汤附方', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00002' }] },
    { id: 'yupingfeng-xinyi', name: '玉屏风散加辛夷', tag: '益气固表', desc: '以玉屏风散三味为基础，研习本案例有依据的辛夷加味。', origin: '《医方类聚》玉屏风散 · 游戏加味',
        recipe: { huangqi: 12, baizhu: 8, fangfeng: 5, xinyi: 4 }, doseNote: exerciseDose,
        sources: [{ title: '香港浸会大学 · 玉屏风散基础方', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00071' }] },
    { id: 'danggui-yinzi', name: '当归饮子', tag: '养血润燥', desc: '结合反复干痒和血虚线索，比较养血药与祛风药的分工。', origin: '《严氏济生方》',
        recipe: { danggui: 8, shengdihuang: 8, baishao: 8, chuanxiong: 5, heshouwu: 5, jingjie: 5, fangfeng: 5, baijili: 5, huangqi: 5, zhigancao: 4 }, doseNote: exerciseDose,
        sources: [{ title: '国家药品监督管理局 · 古代经典名方关键信息（当归饮子）', url: 'https://www.nmpa.gov.cn/directory/web/nmpa/images/1659345257853030826.pdf' }] },
    { id: 'guipi', name: '归脾汤', tag: '补益心脾', desc: '从本例的体力、饮食和睡眠证据，理解补益与安神药味的组合。', origin: '《济生方》',
        recipe: { renshen: 6, huangqi: 8, baizhu: 6, fuling: 6, danggui: 5, longyanrou: 6, suanzaoren: 7, yuanzhi: 4, muxiang: 4, zhigancao: 4, shengjiang: 4, dazao: 5 }, doseNote: exerciseDose,
        sources: [{ title: '香港浸会大学 · 归脾汤', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00075' }] },
    { id: 'shentong-zhuyu', name: '身痛逐瘀汤 · 方药研习', tag: '行气活血', desc: '通过固定疼痛、受力变化和本例脉象比较通络与单纯止痛的思路。', origin: '《医林改错》身痛逐瘀汤 · 游戏摘取药味',
        recipe: { qinjiao: 4, chuanxiong: 5, taoren: 6, honghua: 5, qianghuo: 4, danggui: 6, moyao: 4, xiangfu: 4, niuxi: 6, dilong: 5, zhigancao: 4 }, doseNote: exerciseDose,
        sources: [{ title: '北京市中医药管理局 · 古代经典名方目录第92项', url: 'https://zyj.beijing.gov.cn/sy/wxxw/201912/t20191219_1320497.html' }] },
    { id: 'tianma-gouteng', name: '天麻钩藤饮 · 方药研习', tag: '平肝潜阳', desc: '联系本案胀痛、烦躁和舌脉，了解息风与兼顾肝肾的方意。', origin: '《中医内科杂病证治新义》天麻钩藤饮 · 游戏摘取药味',
        recipe: { tianma: 7, gouteng: 8, shijueming: 9, zhizi: 5, huangqin: 5, niuxi: 6, duzhong: 6, sangjisheng: 6, yejiaoteng: 6, fushen: 6 }, doseNote: exerciseDose,
        sources: [{ title: '香港浸会大学 · 天麻钩藤饮', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00136' }] },
    { id: 'suoquan-sangpiaoxiao', name: '缩泉丸加桑螵蛸', tag: '温肾固涩', desc: '学习缩泉丸三味结构，以及本案加入桑螵蛸的依据。', origin: '《校注妇人良方》缩泉丸 · 游戏加味',
        recipe: { yizhiren: 6, wuyao: 6, shanyao: 8, sangpiaoxiao: 5 }, doseNote: exerciseDose,
        sources: [{ title: '天津中医药大学 · 缩泉丸原方三味', url: 'https://tjzhongyiyao.tjutcm.edu.cn/tjzyy/ch/reader/view_abstract.aspx?file_no=19980431&flag=1' }] },
    { id: 'erlong-zuoci', name: '耳聋左慈丸 · 游戏加减', tag: '滋肾聪耳', desc: '以地黄丸六味和磁石为比较对象，本案将五味子列作游戏加减。', origin: '《重订广温热论》耳聋左慈丸 · 游戏改编',
        recipe: { shudihuang: 8, shanyao: 7, shanzhuyu: 6, zexie: 5, danpi: 5, fuling: 6, cishi: 5, wuweizi: 4 }, doseNote: exerciseDose + '本案用五味子的设计与资料所列成药组成有别。',
        sources: [{ title: '广西中医药大学 · 耳聋左慈丸组成', url: 'https://www.gxtcmu.edu.cn/zyyxt/xwzx/zhxw/content_70018' }] },
    { id: 'yinqiao', name: '银翘散加减', tag: '疏风清热', desc: '对照支持风热的资料和局部眼部感受，练习比对不同选方方向。', origin: '《温病条辨》银翘散 · 游戏摘取药味',
        recipe: { jinyinhua: 8, lianqiao: 8, bohe: 4, jingjie: 4, niubangzi: 5, jiegeng: 5, zhigancao: 4, danzhuye: 4 }, doseNote: exerciseDose + '游戏药柜采用荆芥、淡竹叶与炙甘草口径。',
        sources: [{ title: '香港浸会大学 · 银翘散', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00008' }] },
    { id: 'erchen', name: '二陈汤 · 方药研习', tag: '燥湿化痰', desc: '结合痰色、舌苔与脉象，辨别痰湿线索与干燥线索。', origin: '《太平惠民和剂局方》二陈汤 · 游戏研习四味',
        recipe: { fabanxia: 7, chenpi: 6, fuling: 7, zhigancao: 4 }, doseNote: exerciseDose,
        sources: [{ title: '香港浸会大学 · 二陈汤', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00165' }] },
    { id: 'qiju-dihuang', name: '杞菊地黄丸 · 方药研习', tag: '滋养肝肾', desc: '对照地黄丸六味与枸杞子、菊花两味，核对与本案目干的关联。', origin: '《医级》',
        recipe: { shudihuang: 8, shanyao: 7, shanzhuyu: 6, zexie: 5, danpi: 5, fuling: 6, gouqizi: 6, juhua: 5 }, doseNote: exerciseDose,
        sources: [{ title: '南京中医药大学 · 杞菊地黄丸原方结构', url: 'https://zwy.njucm.edu.cn/2019/0430/c5052a72830/pagem.htm' }] },
    { id: 'qingwei', name: '清胃散', tag: '清胃泻火', desc: '依据本案喜冷饮、牙龈不适与舌脉核对清胃方向。', origin: '《脾胃论》',
        recipe: { huanglian: 4, shengma: 5, danpi: 6, shengdihuang: 7, danggui: 5 }, doseNote: exerciseDose,
        sources: [{ title: '香港浸会大学 · 清胃散', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00047' }] },
    { id: 'shashen-maidong', name: '沙参麦冬汤 · 方药研习', tag: '养阴润肺', desc: '从咽干、用声后变化与少津线索理解滋润类组合。', origin: '《温病条辨》沙参麦冬汤 · 游戏摘取药味',
        recipe: { beishashen: 7, maidong: 8, yuzhu: 6, sangye: 5, tianhuafen: 5, zhigancao: 4 }, doseNote: exerciseDose + '游戏药柜采用炙甘草口径。',
        sources: [{ title: '浙江中医药大学 · 沙参麦冬汤出处与原方', url: 'https://jc.zcmu.edu.cn/__local/5/57/39/D4DD1DC61A6F3CEAEA071F940A8_1503C88A_5BB5D.pdf' }] },
    { id: 'shengmai-jiawei', name: '生脉散加味', tag: '益气养阴', desc: '把本案气短乏力与咽干一起考虑，辨别单纯补气与益气养阴。', origin: '《医学启源》生脉散 · 游戏加味',
        recipe: { renshen: 6, maidong: 8, wuweizi: 5, zhigancao: 4 }, doseNote: exerciseDose,
        sources: [{ title: '香港浸会大学 · 生脉散基础方', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00070' }] },
];
// Prices and starter supplies belong to the game economy, not a real medicine shop.
export const MATERIALS = [
    { id: 'baishao', name: '白芍', desc: '中药饮片 · 芍药根', price: 2, packSize: 10, unit: 'g' },
    { id: 'zhigancao', name: '炙甘草', desc: '中药饮片 · 蜜炙甘草', price: 1, packSize: 10, unit: 'g' },
    { id: 'renshen', name: '人参', desc: '中药饮片 · 人参根', price: 6, packSize: 10, unit: 'g' },
    { id: 'baizhu', name: '白术', desc: '中药饮片 · 白术根茎', price: 2, packSize: 10, unit: 'g' },
    { id: 'fuling', name: '茯苓', desc: '中药饮片 · 茯苓块', price: 1, packSize: 10, unit: 'g' },
    { id: 'danggui', name: '当归', desc: '中药饮片 · 当归根', price: 3, packSize: 10, unit: 'g' },
    { id: 'chuanxiong', name: '川芎', desc: '中药饮片 · 川芎根茎', price: 2, packSize: 10, unit: 'g' },
    { id: 'shudihuang', name: '熟地黄', desc: '中药饮片 · 熟制地黄', price: 2, packSize: 10, unit: 'g' },
    { id: 'chenpi', name: '陈皮', desc: '中药饮片 · 陈皮', price: 1, packSize: 10, unit: 'g' },
    { id: 'guizhi', name: '桂枝', desc: '游戏药柜 · 饮片称量', price: 1, packSize: 10, unit: 'g' },
    { id: 'shengjiang', name: '生姜', desc: '游戏药柜 · 饮片称量', price: 1, packSize: 10, unit: 'g' },
    { id: 'dazao', name: '大枣', desc: '游戏药柜 · 饮片称量', price: 1, packSize: 10, unit: 'g' },
    { id: 'shanzha', name: '山楂', desc: '游戏药柜 · 饮片称量', price: 1, packSize: 10, unit: 'g' },
    { id: 'shenqu', name: '神曲', desc: '游戏药柜 · 饮片称量', price: 1, packSize: 10, unit: 'g' },
    { id: 'fabanxia', name: '法半夏', desc: '游戏药柜 · 饮片称量', price: 2, packSize: 10, unit: 'g' },
    { id: 'lianqiao', name: '连翘', desc: '游戏药柜 · 饮片称量', price: 2, packSize: 10, unit: 'g' },
    { id: 'laifuzi', name: '莱菔子', desc: '游戏药柜 · 饮片称量', price: 1, packSize: 10, unit: 'g' },
    { id: 'beishashen', name: '北沙参', desc: '游戏药柜 · 饮片称量', price: 3, packSize: 10, unit: 'g' },
    { id: 'maidong', name: '麦冬', desc: '游戏药柜 · 饮片称量', price: 3, packSize: 10, unit: 'g' },
    { id: 'shengdihuang', name: '生地黄', desc: '游戏药柜 · 饮片称量', price: 2, packSize: 10, unit: 'g' },
    { id: 'yuzhu', name: '玉竹', desc: '游戏药柜 · 饮片称量', price: 2, packSize: 10, unit: 'g' },
    { id: 'bingtang', name: '冰糖', desc: '游戏药柜 · 饮片称量', price: 1, packSize: 10, unit: 'g' },
    { id: 'gegen', name: '葛根', desc: '游戏药柜 · 饮片称量', price: 1, packSize: 10, unit: 'g' },
    ...EXPANDED_HERBS.map(([id, name, part]) => ({ id, name, desc: '游戏药柜 · ' + part, price: 2, packSize: 10, unit: 'g' })),
    { id: 'needle', name: '针灸耗材', desc: '每次临床落针使用1份', price: 2, packSize: 1, unit: '份' }
];
export const TARGETS = [{ id: 'A', x: 46, y: 26 }, { id: 'B', x: 75, y: 42 }, { id: 'C', x: 28, y: 43 }, { id: 'D', x: 46, y: 65 }, { id: 'E', x: 76, y: 78 }];
const BOOK_CATALOG = [
    { id: 'shanghan', title: '伤寒论 · 入门研读册', short: '伤寒入门', price: 80, direction: '相似主诉中的差异 · 方证比较', units: [
            { title: '相似表现，哪里不同', guide: '先找能区分两种解释的信息。病程与出现时点，比主诉的字面相似更值得比较。', question: '哪条信息值得继续追问？', options: ['出现的时点与前后变化', '只比较主诉的字面相似'], correct: 0, node: '病程对照' },
            { title: '支持，也看未解释', guide: '一条支持线索不等于全部问题都解释了。把尚未解释的部分留在案头。', question: '有支持，也有矛盾线索时怎么办？', options: ['把矛盾删掉，保持答案整齐', '保留矛盾，继续核对来源'], correct: 1, node: '支持与矛盾' },
            { title: '把候选放在一起', guide: '选方先比较目标与依据，再看材料分工；不以材料更多作为更好的理由。', question: '比较候选的重点是什么？', options: ['哪一个材料最多', '哪一项更能解释当前证据'], correct: 1, node: '候选方比较' }
        ] },
    { id: 'jiayi', title: '针灸甲乙经 · 入门研读册', short: '针灸入门', price: 100, direction: '经络图组织 · 组合与落点', units: [
            { title: '先选目标，再谈命中', guide: '经络图小游戏先说明为什么选这一组，再练习稳定的操作。', question: '命中靶心能代替选点依据吗？', options: ['不能，依据与操作分别看', '能，精准就是全部'], correct: 0, node: '基础选点组合' },
            { title: '一组里各有分工', guide: '同一组合的目标要互相呼应，复盘时分别查看。', question: '怎样回顾这一组？', options: ['只看最好的一次', '逐点看依据与落点'], correct: 1, node: '组合复盘' },
            { title: '辅助是另一种操作方式', guide: '稳定辅助让更多玩家能完成观察和练习，学习资格相同。', question: '使用稳定辅助后还需要什么？', options: ['仍需说明选点依据', '无需判断，自动完成'], correct: 0, node: '稳定观察' }
        ] },
    { id: 'yian', title: '医案 · 对照研读册', short: '医案对照', price: 120, direction: '前后变化 · 复诊记录', units: [
            { title: '旧案不能覆盖新案', guide: '过去的证据可作背景，本次还要有新的来源和时点。', question: '复诊的正确做法？', options: ['复制上次全部结论', '新建本次记录并引用旧案'], correct: 1, node: '复诊对照' },
            { title: '没变化，也要记录', guide: '只挑有改善的日子，会丢掉比较所需的信息。', question: '哪些日子值得记？', options: ['有变化和无变化都记', '只记感觉好的日子'], correct: 0, node: '连续记录' },
            { title: '把安排解释清楚', guide: '患者的时间顾虑和愿意观察的内容，也应进入沟通。', question: '解释应包含什么？', options: ['依据、顾虑、下次核对内容', '只说选好了'], correct: 0, node: '医者沟通' }
        ] },
    { id: 'bencao', title: '本草纲目 · 分类研读册', short: '本草分类', price: 220, direction: '来源记录 · 材料分工', units: [
            { title: '先看来源', guide: '游戏材料的名称、库存和来源是不同字段，要保持可追溯。', question: '看见一份材料先核对什么？', options: ['只看外形相似', '核对名称、来源和记录'], correct: 1, node: '材料来源' },
            { title: '材料不是越多越好', guide: '加减要服务于当前目标；每一格都应该有可说明的分工。', question: '加一格前先问什么？', options: ['有没有本次依据', '能不能把格子填满'], correct: 0, node: '材料分工' },
            { title: '成本要记一次', guide: '采购支出与库存消耗分开。已经付款的材料，不在接诊时再扣一次现金。', question: '材料已采购，接诊时怎么记？', options: ['再扣一次现金', '消耗库存并展示成本'], correct: 1, node: '库存与成本' }
        ] },
    { id: 'neijing', title: '黄帝内经 · 素问灵枢选读', short: '内经选读', price: 50, direction: '四诊合参 · 整体观察', sources: [{ title: '《黄帝内经》书目与结构 · 国务院新闻办公室', url: 'https://english.scio.gov.cn/m/featured/chinakeywords/2024-08/30/content_117397312.htm' }, { title: '四诊与辨证框架 · 广西中医药大学', url: 'https://www.gxtcmu.edu.cn/jcyxy/jysjs/zyzdxjys/jxyhygl4/kcy4/content_27506' }], units: [
            { title: '一条线索，不是整个人', guide: '内经重视整体联系。本节以原创来访场景练习四诊合参：神情、患者自述、舌脉与生活背景分开记录，再放在一起比较。', question: '患者说乏力，先怎么理解？', options: ['只凭乏力便认定一种证', '结合病程、饮食二便和舌脉再辨'], correct: 1, node: '病程对照' },
            { title: '阴阳是总纲', guide: '本节结合现代中医诊断课程辨清八纲关系。表虚不等于里虚，不能用三个选项的多数票自动决定阴阳。', question: '出现表寒、表虚，可以直接投票算成阴证吗？', options: ['不能，须联系整组证候辨总纲', '可以，哪边多就选哪边'], correct: 0, node: '八纲关系' },
            { title: '把未知留在纸上', guide: '望见一种颜色，只是一项资料。环境光、示意插画与患者体征应区分；没采集的资料继续保留未知。', question: '没有本次舌象资料时怎么办？', options: ['拿教学图替患者补正常', '继续核对，不填成已观察'], correct: 1, node: '四诊来源' }
        ] },
    { id: 'jingui', title: '金匮要略 · 杂病研读', short: '金匮研读', price: 90, minLevel: 2, requires: '病程对照', direction: '杂病证候 · 初复诊对照', sources: [{ title: '中医经典书目 · 吉林省中医药管理局', url: 'https://jltcm.jl.gov.cn/zwgk/gkwj/202506/t20250620_3471944.html' }], units: [
            { title: '同样腹胀，起点不同', guide: '原创对照案：聚餐后嗳腐胀满，与一个月纳少乏力便溏，主诉相似，病程和伴随却不同。杂病研读先整理这些差异。', question: '两位患者都腹胀，能直接沿用同方吗？', options: ['不能，应比较诱因、病程及舌脉', '可以，病名相似就够了'], correct: 0, node: '候选方比较' },
            { title: '复诊重新立案', guide: '上次的判断是比较起点。本次自述与所见另记来源，既不抹掉过去，也不把上次所有体征默认复制成今天。', question: '复诊应怎样使用旧记录？', options: ['照抄为本次事实', '引用作对照，再收集本次资料'], correct: 1, node: '复诊对照' },
            { title: '两组证据都要看', guide: '气虚与血虚可以相兼；提出兼夹解释时，两组都应有依据。多加一个术语，并不等于解释更充分。', question: '判断气血两虚时，需要什么？', options: ['只要乏力一条', '两组相互支持的气血不足线索'], correct: 1, node: '兼夹辨证' }
        ] },
    { id: 'wenbing', title: '温病条辨 · 时序研读', short: '温病研读', price: 110, minLevel: 3, requires: '候选方比较', direction: '寒热辨别 · 津液与阶段', sources: [{ title: '经典书目 · 吉林省中医药管理局', url: 'https://jltcm.jl.gov.cn/zwgk/gkwj/202506/t20250620_3471944.html' }, { title: '益胃汤方证 · 香港浸会大学', url: 'https://sys01.lib.hkbu.edu.hk/cmed/cmfid/detail.php?id=F00143' }], units: [
            { title: '发热，还要问寒热', guide: '本节用教材方证比较练习。发热只是症状之一，要结合恶风寒、口渴、舌苔、病程等辨别，不能看见体温升高就直接贴热证。', question: '遇到发热，哪种做法更有依据？', options: ['先固定选热证', '继续问寒热感、汗、渴及伴随'], correct: 1, node: '寒热对照' },
            { title: '少吃，也可能是津液问题', guide: '口干、舌红少津、细数脉与久病胃纳差合看，思路可能不同于淡舌、虚弱脉的脾胃气虚。本节白话由方证资料改编。', question: '同样不想吃，首先比较什么？', options: ['津液、舌脉和完整伴随', '只比较谁吃得更少'], correct: 0, node: '津液对照' },
            { title: '一日一页，看变化', guide: '阶段不同，资料也会变化。把当天自述、观察和安排按时序保留，旧答案不能永远替代新的合参。', question: '后续出现新线索怎么办？', options: ['保留原案并新建本次判断', '改掉旧案让它一直显得正确'], correct: 0, node: '阶段记录' }
        ] },
    { id: 'jinjian', title: '医宗金鉴 · 四诊专题', short: '金鉴专题', price: 140, minLevel: 3, direction: '知识分类 · 四诊复盘', sources: [{ title: '医宗金鉴书目 · 浙大宁波理工学院图书馆', url: 'https://hotbook.nbt.edu.cn/nbt/?id=154667&what=detail' }], units: [
            { title: '按来源排好案头', guide: '《医宗金鉴》包含四诊心法等专题。本节把游戏记录按望、闻、问、切分签，帮助看清哪条来自自述、哪条来自观察。', question: '“患者说嘴干”应先记在哪类？', options: ['观察结论', '问询或自述'], correct: 1, node: '专题索引' },
            { title: '熟悉脉名，还要看出处', guide: '本节为原创诊察练习。音游的已采片段数是操作数据，不能据此凭空计算病例脉率，脉象名称须来自本例已载资料。', question: '命中9次就等于患者脉率9次吗？', options: ['不等于，两类记录分开', '等于，操作次数就是脉率'], correct: 0, node: '脉象对照' },
            { title: '选点与时机分开复盘', guide: '游戏铜人的点击时机训练手感，选点依据由病例资料另行核对。亮点按准不应覆盖组合错误。', question: '操作正好，选点无依据，怎样评价？', options: ['直接判治疗正确', '操作与依据分别反馈'], correct: 1, node: '基础选点组合' }
        ] },
    { id: 'zhongcan', title: '医学衷中参西录 · 对照研读', short: '衷中参西', price: 180, minLevel: 4, direction: '多来源资料 · 查证与协作', sources: [{ title: '医学衷中参西录书目 · 西南财经大学天府学院图书馆', url: 'https://jp.tfswufe.edu.cn/opac/book/98af5eed7eba910978201b8e34aeb3af' }], units: [
            { title: '分清观察与解释', guide: '本书的医论与医案提供研究历史的入口。本节为原创方法练习，把患者说过的话、检查记录和玩家解释分栏，避免相互冒充。', question: '“所以一定是某证”属于哪一栏？', options: ['未经核对的判断解释', '患者原始主诉'], correct: 0, node: '多来源对照' },
            { title: '资料不一致，继续查证', guide: '不同来源、时点、测量方法可能给出差异。先核对身份与日期，再寻求进一步评估，不为保持答案整齐而删掉矛盾。', question: '旧记录与本次描述冲突时怎么办？', options: ['删掉不合当前答案的一条', '保留双方并查清时点与来源'], correct: 1, node: '矛盾核对' },
            { title: '知道何时请人帮助', guide: '学习的目标包括识别自身资料和能力的边界。需要进一步检查或协作时，把原因和下一步说清楚，也是完整接诊。', question: '信息不足以妥善安排时，合适的下一步？', options: ['先保证能治好再说', '如实说明并安排进一步评估'], correct: 1, node: '协作与转介' }
        ] },
    { id: 'qianjin', title: '备急千金要方 · 大医精诚篇', short: '精诚专题', price: 60, direction: '平等待患 · 如实沟通', sources: [{ title: '大医精诚与千金要方 · 淄博市卫生健康委员会', url: 'https://ws.zibo.gov.cn/art/2024/6/6/art_1328_2820148.html' }], units: [
            { title: '每一位都认真听', guide: '“大医精诚”作为《备急千金要方》中的篇章进入游戏。这里练习先听患者处境，认真对待不同来访者，不按诊金多少减少说明。', question: '患者申请减免，诊察和沟通要怎样？', options: ['仍同样认真，只商量费用', '少解释一些以降低成本'], correct: 0, node: '医者沟通' },
            { title: '安心来自实话', guide: '患者着急时，可以安定地说明已有依据、未知与后续安排。善意不要求给出没有依据的保证。', question: '患者要求保证一定有效时怎样回应？', options: ['作出绝对保证', '说明依据和未知，商量可执行安排'], correct: 1, node: '真实说明' },
            { title: '复诊才知道后来', guide: '初诊方案匹配不等于已经好转。新自述和记录支持目标改善后，再记本次复诊事件；广告资源也不能改变患者事实。', question: '初诊结案时可以先记患者已治好吗？', options: ['不能，要等后续资料支持', '可以，只要选项全对'], correct: 0, node: '复诊目标核对' }
        ] }
];
export const BOOKS = ['neijing', 'shanghan', 'jingui', 'wenbing', 'jinjian', 'zhongcan', 'qianjin', 'jiayi', 'bencao', 'yian'].map(id => BOOK_CATALOG.find(b => b.id === id));
export const MASTERS = [
    { id: 'yue', name: '岳美中', era: '近现代', focus: '病案对照', bio: '以读经典、做临床、整理医案的学习方向为游戏设计参考。这里从比较病程与证据开始。', condition: '开馆即可请教', minLevel: 1, book: '', type: 'reasoning', theme: '把支持与未解释放在一起' },
    { id: 'cheng', name: '承淡安', era: '近现代', focus: '针灸入门', bio: '以针灸教育与整理研究为教学方向参考；游戏中先学习选点分工，再练习图谱操作。', condition: '开馆即可请教', minLevel: 1, book: '', type: 'needle', theme: '先选目标，再稳住准星' },
    { id: 'sun', name: '孙思邈', era: '古代', focus: '医者沟通', bio: '以《大医精诚》的勤学、仁心与平等待患为教学参考。精进医术，也认真听见每位患者的处境。', condition: '医术达到2级', minLevel: 2, book: '', type: 'reasoning', theme: '大医精诚 · 求真，也体察人心' },
    { id: 'zhang', name: '张仲景', era: '古代', focus: '候选方比较', bio: '围绕伤寒、杂病辨治的经典学习方向。游戏课程强调对照证据与候选，不背答案。', condition: '医术3级，拥有伤寒入门', minLevel: 3, book: 'shanghan', type: 'reasoning', theme: '同一主诉，为什么选不同候选' },
    { id: 'huangfu', name: '皇甫谧', era: '古代', focus: '经络图组织', bio: '以针灸典籍整理为学习方向参考，游戏中把分散目标组织成有依据的组合。', condition: '医术3级，拥有针灸入门', minLevel: 3, book: 'jiayi', type: 'needle', theme: '让一组目标有各自的分工' },
    { id: 'chengn', name: '程莘农', era: '近现代', focus: '针灸辨证与组合', bio: '长期从事针灸教学与临床研究。游戏进阶课程把病例依据、组合与复诊记录放在一起。', condition: '医术5级，承淡安2单元，一份针灸复诊', minLevel: 5, book: 'jiayi', type: 'needle', theme: '从复诊回看组合' }
];
export const GROWTH = [{ id: 'diagnosis', name: '诊察：病程对照', desc: '在辨证时并排看本次问到的起病经过和伴随表现。' }, { id: 'formula', name: '方药：材料分工', desc: '解锁有依据的额外材料调整格。' }, { id: 'needle', name: '针灸：组合复盘', desc: '把每个目标的选择依据与落点并排回顾。' }, { id: 'communication', name: '沟通：复诊札记', desc: '整理患者顾虑与下一次需要核对的内容。' }];
export const ROUTE_TITLES = { storyClinic: '本次来访', trialEnd: '试玩总结', patientMail: '历史病案', careDiary: '历史病案', title: '中医馆', saves: '我的医馆', comic: '开门第一位客人', home: '青禾医馆', queue: '今天谁来了', visit: '本次来访', observe: '观察', listen: '听一听', ask: '问一问', pulseReady: '准备切脉', pulse: '切脉采样', pulseResult: '诊脉结果', evidence: '把线索放在一起', diagnose: '我的判断', route: '这次怎样安排', formula: '方案与克数', adjust: '方案与克数', dispense: '方案与克数', communicate: '方案与克数', needleSelect: '先选这次的目标', needle: '针灸 · 瞄准', needleResult: '这一组完成了', settlement: '这次接诊已记录', revisit: '再次来访', record: '病案与人物札记', bookshop: '书肆', book: '经典详情', library: '我的书架', read: '经典研读', readResult: '这页读懂了', growth: '医术成长', masters: '名医故事', master: '名医小传', lessonConfirm: '本次学什么', dream: '梦中一课', lessonDone: '这一课，记住了', closeDay: '今天忙完了', inventory: '药柜', ledger: '医馆账本', upgrade: '让小馆更顺手', records: '历史病案', settings: '按自己的节奏玩', pause: '已暂停' };
