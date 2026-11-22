export const PATIENT_INQUIRY_ROUNDS = {
    'clinic-wind': [
        { factId: 'course', title: '头痛发热从何时开始', options: [
                { key: 'A', question: '头痛和发热是什么时候开始的？当时吹风有什么感觉？', points: 10, feedback: '问清了头痛发热的起点，以及同时出现的怕风。' },
                { key: 'B', question: '头痛从什么时候开始？', points: 5, answer: '昨天开始头痛的。', feedback: '记下了头痛开始的时间，发热和怕风的经过还没问清。' },
                { key: 'C', question: '头痛是不是只在看书久了以后才出现？', points: 0, answer: '我也说不准跟看书有没有关系，主要是昨天开始头疼、身上发热。', feedback: '这次追问把注意力放在看书上，没有问出新的起病细节。' },
            ] },
        { factId: 'general', title: '汗出与遇风感受', options: [
                { key: 'A', question: '这次有出汗吗？', points: 5, answer: '有出汗。', feedback: '记下了有汗，吹风和出汗后到底怎样还不清楚。' },
                { key: 'B', question: '是不是要等汗全发出来才舒服？', points: 0, answer: '我说不准，最明显的是吹到风会不舒服。', feedback: '预设了发汗后的变化，没有问清汗出与遇风的关系。' },
                { key: 'C', question: '有出汗吗？吹风时怎样，有没有大汗后突然没力气？', points: 10, feedback: '问清了有汗、遇风更不适，并核对了大汗后的情况。' },
            ] },
        { factId: 'digest', title: '口渴与日常状态', options: [
                { key: 'A', question: '昨晚一顿是吃得太多才发热的吗？', points: 0, answer: '我说不准和那顿饭有没有关系。我来主要是因为头痛、发热。', feedback: '没有围绕发热时的口渴或日常变化取得新情况。' },
                { key: 'B', question: '发热这两天口渴吗？胃口和大小便有变化吗？', points: 10, feedback: '把口不渴、胃口和二便的情况放在一起核对清楚了。' },
                { key: 'C', question: '这两天想多喝水吗？', points: 5, answer: '不怎么渴。', feedback: '记下了不渴，胃口和大小便还没核对。' },
            ] },
    ],
    'clinic-blood': [
        { factId: 'course', title: '头晕出现的经过', options: [
                { key: 'A', question: '头晕大概有多久了？', points: 5, answer: '大概两个月了。', feedback: '记下了病程，头晕是逐渐出现还是突然发作还没问清。' },
                { key: 'B', question: '头晕从什么时候开始？是慢慢出现的，还是突然晕倒过？', points: 10, feedback: '问清了持续时间和逐渐出现的经过，并核对了有无突然晕倒。' },
                { key: 'C', question: '是昨天吹风以后才头晕的吗？', points: 0, answer: '不是昨天才开始。我刚说了，近两个月就容易头晕。', feedback: '把已持续两个月的主诉当成昨日发作，没有取得新情况。' },
            ] },
        { factId: 'daily', title: '近期头晕和心悸', options: [
                { key: 'A', question: '近来还容易头晕吗？会不会有心跳得快的时候？', points: 10, feedback: '问到了现在仍头晕，也记下了偶有心悸。' },
                { key: 'B', question: '最近还容易头晕吗？', points: 5, answer: '近来还是容易头晕。', feedback: '记下了近期仍容易头晕，还没有问到心悸。' },
                { key: 'C', question: '这些头晕就是吃太撑以后才有的吧？', points: 0, answer: '我也说不准。我这次是想把最近的头晕和月经变化讲清楚。', feedback: '预设了饭后才头晕，没问出近期发作时的具体情况。' },
            ] },
        { factId: 'associated', title: '经量和颜色', options: [
                { key: 'A', question: '这段时间月经跟以前比有什么变化？', points: 5, answer: '量比以前少。', feedback: '记下了经量变少，颜色和有无异常出血还没问清。' },
                { key: 'B', question: '经量少就是这一次不规律吧？', points: 0, answer: '我不敢这样说，只能先告诉您比以前少了。', feedback: '先替患者下了结论，没有取得这次月经的新细节。' },
                { key: 'C', question: '经量比以前少了，颜色怎么样？有持续大量出血或为此自行用药吗？', points: 10, feedback: '问清了经量、颜色，也核对了持续异常出血和用药。' },
            ] },
    ],
    'clinic-food': [
        { factId: 'course', title: '聚餐前后', options: [
                { key: 'A', question: '是早上起床才突然胀，和昨晚聚餐没关系吧？', points: 0, answer: '昨晚吃完就胀起来了，不是早上才开始。', feedback: '先把发作说成早上，患者只纠正了已经说过的时间。' },
                { key: 'B', question: '昨晚聚餐之后才胀的吗？', points: 5, answer: '是昨晚吃完以后才开始胀的。', feedback: '记下了发作时间，还没核对当时吃了多少和平时的状态。' },
                { key: 'C', question: '昨晚吃了多少？多久后开始胀？平时的胃口和体力怎样？', points: 10, feedback: '把吃得过多、饭后发作和平时胃口体力都好放在一起核对了。' },
            ] },
        { factId: 'digest', title: '胀满、嗳气与排便', options: [
                { key: 'A', question: '现在肚子、胃口和大便怎么样？打嗝是什么味道？', points: 10, feedback: '记下了胀满、不想吃饭、酸腐嗳气和排便不爽。' },
                { key: 'B', question: '是不是空腹饿久了，吃点东西就不胀？', points: 0, answer: '昨晚是吃完才开始胀，打嗝还有股酸味。', feedback: '往空腹方向追问，只得到主诉里的原有信息。' },
                { key: 'C', question: '今天排便顺不顺？', points: 5, answer: '今天大便不太爽快。', feedback: '记下了排便情况，胀满、胃口和嗳气还没问清。' },
            ] },
        { factId: 'general', title: '精神体力与寒热', options: [
                { key: 'A', question: '今天精神和体力怎么样？', points: 5, answer: '精神、体力还行。', feedback: '记下了精神体力，发热或怕冷的情况还没核对。' },
                { key: 'B', question: '今天有没有明显发热或怕冷？精神和体力怎么样？', points: 10, feedback: '问清了没有明显发热或怕冷，同时核对了精神和体力。' },
                { key: 'C', question: '这次是不是跟长期没力气、吃不下饭一样？', points: 0, answer: '我想说的是昨晚聚餐后肚子胀，打嗝还有股酸味。', feedback: '把急起的不适套进长期乏力，只得到对原主诉的纠正。' },
            ] },
    ],
    'clinic-qiblood': [
        { factId: 'digest', title: '吃得少与排便变化', options: [
                { key: 'A', question: '最近的饭量、大便和平时比怎么样？口渴吗？', points: 10, feedback: '问清了吃少、大便偏稀和口不渴三项情况。' },
                { key: 'B', question: '这阵子口渴吗？', points: 5, answer: '倒也不怎么渴。', feedback: '记下了不渴，还没问清吃得少和排便的变化。' },
                { key: 'C', question: '是不是只挑菜、不吃某一种菜才少吃？', points: 0, answer: '我说的是总体吃得比以前少，没留意是哪一种菜。', feedback: '把饭量变化当成挑菜，没有增加新线索。' },
            ] },
        { factId: 'general', title: '乏力、呼吸与说话', options: [
                { key: 'A', question: '是不是一出门吹风就发热，才没有力气？', points: 0, answer: '我刚才想说的是这阵子没力气、还头晕，跟刚才那个问法不是一回事。', feedback: '把长时间的乏力当成吹风后发热，没有问清活动时的感觉。' },
                { key: 'B', question: '最近说话还像平时那么有劲吗？', points: 5, answer: '说话没力气，也不太想多说。', feedback: '记下了说话没劲，肢体乏力、气短和寒热还没完整核对。' },
                { key: 'C', question: '手脚有劲吗？会不会气短、不想多说？有没有明显发热或怕风？', points: 10, feedback: '把四肢乏力、气短懒言和没有明显发热恶风记在一起。' },
            ] },
        { factId: 'associated', title: '头晕、心悸与其他情况', options: [
                { key: 'A', question: '头晕的时候，有没有彻底晕过去？', points: 5, answer: '没有晕过去。', feedback: '记下了没有晕厥，还没问到心悸、出血与自行进补的情况。' },
                { key: 'B', question: '头晕以外会心悸吗？有没有晕厥、突然大量出血，或自行进补？', points: 10, feedback: '问清了偶发心悸和头晕，并核对了出血、晕厥与自行进补。' },
                { key: 'C', question: '头晕应该跟今天有没有吃饱完全一样，对吧？', points: 0, answer: '我分不清。我只知道这阵子又头晕又乏力，饭也吃得少。', feedback: '用一个猜测把两组表现绑在一起，没有问到新的伴随情况。' },
            ] },
    ],
    'clinic-yin': [
        { factId: 'course', title: '胃部不适持续多久', options: [
                { key: 'A', question: '胃里不舒服有多久了？', points: 5, answer: '一个多月了。', feedback: '记下了持续时间，还没问清疼胀的特点和起病经过。' },
                { key: 'B', question: '胃里这种感觉多久了，是隐隐不舒服还是突然发作？之前有没有外感起病的经过？', points: 10, feedback: '问清了一个多月的隐隐不适、迁延经过和无外感起病的情况。' },
                { key: 'C', question: '是不是昨晚聚餐后才突然胃胀？', points: 0, answer: '我没说是聚餐引起的。我胃里隐隐不舒服，觉得饿却又不想吃。', feedback: '把迁延的主诉当成一顿饭后的突然发作，没问出新情况。' },
            ] },
        { factId: 'digest', title: '饿却不想吃，口干与便质', options: [
                { key: 'A', question: '有多久完全不觉得饿了？', points: 0, answer: '我还是会饿，只是饿了也不想吃。', feedback: '忽略了患者说的「觉得饿」，只得到原主诉。' },
                { key: 'B', question: '最近大便跟平时比干不干？', points: 5, answer: '比平时偏干。', feedback: '记下了便偏干，还没连起胃纳、口咽干燥和饮水的情况。' },
                { key: 'C', question: '饿的时候想不想吃？口咽、大便和喝水怎么样？有反复大量呕吐吗？', points: 10, feedback: '将饥而不欲食、口咽干、便偏干与饮水表现核对在一起。' },
            ] },
        { factId: 'general', title: '手足冷热与体力', options: [
                { key: 'A', question: '什么时候会觉得手脚心热？有没有怕风怕冷？体力比以前怎样？', points: 10, feedback: '问到了午后偶觉手足心热，并核对了寒感与体力。' },
                { key: 'B', question: '是吹冷风才会觉得手脚不舒服，对吗？', points: 0, answer: '我说不准和吹风有没有关系，刚才说的是胃里不舒服，嘴也干。', feedback: '把重点放在吹冷风，没问清冷热的时段与体力变化。' },
                { key: 'C', question: '最近体力有变差吗？', points: 5, answer: '体力不如以前了。', feedback: '记下了体力下降，冷热变化及发生时段还没核对。' },
            ] },
    ],
    'clinic-stiff': [
        { factId: 'course', title: '怕风发热与项背拘紧', options: [
                { key: 'A', question: '脖子紧就是低头太多，跟头痛发热无关吧？', points: 0, answer: '我也不能这么说，昨天发热怕风时脖子后面也拘得难受。', feedback: '先把项背不适归到低头，没有问清它和起病的时间关系。' },
                { key: 'B', question: '头痛发热从什么时候开始？和怕风、项背拘紧是否同时出现？', points: 10, feedback: '问清了起病时间，并把头痛发热、恶风和项背拘紧对应到同一段经过。' },
                { key: 'C', question: '发热从什么时候开始的？', points: 5, answer: '从昨天开始发热的。', feedback: '记下了起病时间，其他表现是否同时出现还没问清。' },
            ] },
        { factId: 'general', title: '汗出与吹风感受', options: [
                { key: 'A', question: '这次有出汗吗？吹风以后怎样，有没有大量出汗后晕厥？', points: 10, feedback: '问清了有汗、风吹不适，也核对了大量出汗后的情况。' },
                { key: 'B', question: '脖子僵的时候一定一滴汗都没有吧？', points: 0, answer: '不是一滴汗都没有，我刚才说了有点汗。', feedback: '预设了无汗，患者只纠正了主诉里的事实。' },
                { key: 'C', question: '这一阵子有没有出汗？', points: 5, answer: '有点汗。', feedback: '记下了有汗，吹风后的感受还没核对。' },
            ] },
        { factId: 'associated', title: '项背不适与伴随情况', options: [
                { key: 'A', question: '有没有反复呕吐？', points: 5, answer: '没有反复吐。', feedback: '只记下了有无反复呕吐，项背表现和其他伴随情况还没问清。' },
                { key: 'B', question: '脖子拘紧之前已经自己吃过药了吧？', points: 0, answer: '您先听我说说脖子后面拘得难受吧，这才是我刚才想问的。', feedback: '预设了已经用药，没有问清项背不适的伴随情况。' },
                { key: 'C', question: '项背拘紧时，有没有剧烈头痛伴意识异常或反复呕吐？之前自行用过药吗？', points: 10, feedback: '问清了项背拘紧的伴随情况，并核对了有无自行用药。' },
            ] },
    ],
};
