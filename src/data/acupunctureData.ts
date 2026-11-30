export type NeedleTechnique = 'bu' | 'ping' | 'xie';

export type BodyRegionId =
  | 'all'
  | 'head_neck'
  | 'trunk_shoulder'
  | 'arm_hand'
  | 'leg_foot';

export interface AcupointGuide {
  id: string;
  name: string;
  zone: string;
  region: Exclude<BodyRegionId, 'all'>;
  meridian: string;
  role: string;
  safetyNote: string;
  x: number;
  y: number;
}

export interface TechniqueMeta {
  id: NeedleTechnique;
  name: string;
  short: string;
  gestureLabel: string;
  assistGestureLabel: string;
  cue: string;
  assistCue: string;
  rule: string;
  holdMs?: number;
  accentHex: string;
  softBgClass: string;
  borderClass: string;
  textClass: string;
  deqiPhrase: string;
}

export interface AcupunctureCase {
  id: string;
  patientName: string;
  ageText: string;
  dayLabel: string;
  title: string;
  chiefComplaint: string;
  syndromeType: '实证' | '虚证' | '虚实夹杂';
  syndromeSummary: string;
  fourExamClues: {
    inquiry: string;
    observation: string;
    pulse: string;
  };
  recommendedTechnique: NeedleTechnique;
  acceptableTechniques: NeedleTechnique[];
  primaryAcupoints: string[];
  supportingAcupoints: string[];
  maxPicks: number;
  clinicalReasoning: string;
  sourceNote: string;
  contraindicationNote: string;
}

export const NEEDLE_TECHNIQUES: Record<NeedleTechnique, TechniqueMeta> = {
  bu: {
    id: 'bu',
    name: '补法 · 缓按候气',
    short: '补法',
    gestureLabel: '按住穴位约 0.42 秒，暖金气环聚满即得气',
    assistGestureLabel: '按住穴位约 0.34 秒，暖金气环聚满即得气',
    cue: '虚证宜补：按住不放，随暖金光环向针尖收拢至满盈',
    assistCue: '已开辅助：蓄力时间略缩短，轻按稳守即可得气',
    rule: '虚证宜补：轻缓守气，扶正固本',
    holdMs: 420,
    accentHex: '#B87B1E',
    softBgClass: 'bg-[#F8F0DF]',
    borderClass: 'border-[#B87B1E]/35',
    textClass: 'text-[#8C5B12]',
    deqiPhrase: '温润得气',
  },
  ping: {
    id: 'ping',
    name: '平补平泻 · 调和',
    short: '平法',
    gestureLabel: '松绿气环呼至最亮峰值时轻点一下',
    assistGestureLabel: '松绿气环慢速起伏，峰值亮带放宽，轻点即得气',
    cue: '气环舒缓起伏，待松绿亮带与靶心重合时轻点调和',
    assistCue: '已开辅助：节律放缓、亮带判定更宽，轻点即可',
    rule: '虚实夹杂或常规通络：和平调畅',
    accentHex: '#2C6B54',
    softBgClass: 'bg-[#E9F2EE]',
    borderClass: 'border-[#2C6B54]/35',
    textClass: 'text-[#215441]',
    deqiPhrase: '和平调畅',
  },
  xie: {
    id: 'xie',
    name: '泻法 · 疾刺透邪',
    short: '泻法',
    gestureLabel: '青玉气环聚至最亮一刻，顺势向下轻滑疾刺',
    assistGestureLabel: '已开辅助：青玉气环聚峰时向下轻滑或直接轻点皆可',
    cue: '实证宜泻：紧盯青玉气环收至最亮瞬间，果断下滑进针',
    assistCue: '已开辅助：放宽判定窗，并支持单点替代滑动进针',
    rule: '实证宜泻：明快透邪，行气止痛',
    accentHex: '#1F6E7A',
    softBgClass: 'bg-[#E7F2F4]',
    borderClass: 'border-[#1F6E7A]/35',
    textClass: 'text-[#18545E]',
    deqiPhrase: '疾刺透邪',
  },
};

export const BODY_REGIONS: Array<{
  id: BodyRegionId;
  label: string;
  shortLabel: string;
  viewBox: string;
  hint: string;
}> = [
  {
    id: 'all',
    label: '全身总览',
    shortLabel: '全身',
    viewBox: '0 8 100 80',
    hint: '点选任意部位放大局部，密集穴位更易精准点中',
  },
  {
    id: 'head_neck',
    label: '头面颈项',
    shortLabel: '头颈',
    viewBox: '28 11 44 21',
    hint: '睛明、攒竹、下关、颊车、风池、颈夹脊',
  },
  {
    id: 'trunk_shoulder',
    label: '肩背胸腹',
    shortLabel: '肩躯',
    viewBox: '21 24 58 35',
    hint: '肩髃、肩髎、肩贞、膈俞、中脘、阿是',
  },
  {
    id: 'arm_hand',
    label: '上肢手部',
    shortLabel: '臂手',
    viewBox: '16 33 68 26',
    hint: '曲池、内关、外关、合谷、八邪',
  },
  {
    id: 'leg_foot',
    label: '膝腿踝足',
    shortLabel: '膝足',
    viewBox: '26 53 48 31',
    hint: '血海、膝眼、犊鼻、阳陵泉、足三里、三阴交、太溪等',
  },
];

export const ACUPOINTS: Record<string, AcupointGuide> = {
  bl1: {
    id: 'bl1',
    name: '睛明',
    zone: '头面',
    region: 'head_neck',
    meridian: '足太阳膀胱经',
    role: '清热明目、缓眼眶胀涩',
    safetyNote: '紧贴眶内缘轻缓进针，禁大幅提插捻转，出针按压防淤青。',
    x: 47,
    y: 19,
  },
  bl2: {
    id: 'bl2',
    name: '攒竹',
    zone: '头面',
    region: 'head_neck',
    meridian: '足太阳膀胱经',
    role: '疏风清目、解眉棱酸痛',
    safetyNote: '沿皮平刺为主，避开深刺眶上切迹血管。',
    x: 53,
    y: 17.5,
  },
  st7: {
    id: 'st7',
    name: '下关',
    zone: '头面',
    region: 'head_neck',
    meridian: '足阳明胃经',
    role: '通利颊颔、止牙关痛',
    safetyNote: '闭口取穴直刺，避免过度深刺伤及上颌动脉。',
    x: 44.5,
    y: 21.2,
  },
  st6: {
    id: 'st6',
    name: '颊车',
    zone: '头面',
    region: 'head_neck',
    meridian: '足阳明胃经',
    role: '疏通面颊、缓咬肌拘紧',
    safetyNote: '咬牙取咬肌隆起处，直刺或向地仓平刺。',
    x: 46,
    y: 22.8,
  },
  gb20: {
    id: 'gb20',
    name: '风池',
    zone: '颈项',
    region: 'head_neck',
    meridian: '足少阳胆经',
    role: '疏风清头、缓项强头晕',
    safetyNote: '针尖微朝鼻尖方向斜刺，严格控制深度，避开延髓。',
    x: 53.5,
    y: 23.5,
  },
  'jiaji-cervical': {
    id: 'jiaji-cervical',
    name: '颈夹脊',
    zone: '颈项',
    region: 'head_neck',
    meridian: '经外奇穴',
    role: '舒筋通络、缓颈项酸麻',
    safetyNote: '颈椎棘突旁微向脊柱斜刺，禁直刺过深触及椎管。',
    x: 50,
    y: 25.4,
  },
  li15: {
    id: 'li15',
    name: '肩髃',
    zone: '肩部',
    region: 'trunk_shoulder',
    meridian: '手阳明大肠经',
    role: '通利肩节、举臂止痛',
    safetyNote: '外展上臂取前凹陷处，针感酸胀即可，勿强牵肩关节。',
    x: 35.5,
    y: 28.5,
  },
  sj14: {
    id: 'sj14',
    name: '肩髎',
    zone: '肩部',
    region: 'trunk_shoulder',
    meridian: '手少阳三焦经',
    role: '祛风散寒、解肩后拘痛',
    safetyNote: '肩峰后下方凹陷处直刺或向肩关节中心斜刺。',
    x: 64.5,
    y: 28.8,
  },
  si9: {
    id: 'si9',
    name: '肩贞',
    zone: '肩部',
    region: 'trunk_shoulder',
    meridian: '手太阳小肠经',
    role: '清利肩胛、通经止痹',
    safetyNote: '腋后纹头上 1 寸，切忌向内上方深刺入胸腔。',
    x: 62.5,
    y: 31.5,
  },
  bl17: {
    id: 'bl17',
    name: '膈俞',
    zone: '胸背',
    region: 'trunk_shoulder',
    meridian: '足太阳膀胱经',
    role: '宽膈降逆、止呃活血',
    safetyNote: '背部腧穴须向下或向脊柱斜刺，严禁深直刺以防气胸。',
    x: 54.5,
    y: 35.5,
  },
  cv12: {
    id: 'cv12',
    name: '中脘',
    zone: '胸腹',
    region: 'trunk_shoulder',
    meridian: '任脉',
    role: '和胃降逆、消胀止痛',
    safetyNote: '过饱或极度空腹慎深刺，妊娠期及腹部术后瘢痕避开。',
    x: 50,
    y: 39.5,
  },
  li11: {
    id: 'li11',
    name: '曲池',
    zone: '上肢',
    region: 'arm_hand',
    meridian: '手阳明大肠经',
    role: '清热通络、利肘臂麻痛',
    safetyNote: '屈肘成直角取肘横纹外端，直刺安全宽裕。',
    x: 33,
    y: 39.5,
  },
  pc6: {
    id: 'pc6',
    name: '内关',
    zone: '上肢',
    region: 'arm_hand',
    meridian: '手厥阴心包经',
    role: '宽胸理气、和胃止呕',
    safetyNote: '两筋之间直刺，若有触电麻感向手指放散应微退针。',
    x: 31.2,
    y: 46.5,
  },
  sj5: {
    id: 'sj5',
    name: '外关',
    zone: '上肢',
    region: 'arm_hand',
    meridian: '手少阳三焦经',
    role: '疏风通络、利手臂筋脉',
    safetyNote: '腕背横纹上 2 寸尺桡骨间直刺，避开骨膜。',
    x: 68.8,
    y: 46.5,
  },
  li4: {
    id: 'li4',
    name: '合谷',
    zone: '手部',
    region: 'arm_hand',
    meridian: '手阳明大肠经',
    role: '行气止痛、头面手腕要穴',
    safetyNote: '孕妇慎刺、禁强泻法刺激；肌肉丰厚处直刺。',
    x: 30.2,
    y: 51.2,
  },
  'ex-ue9': {
    id: 'ex-ue9',
    name: '八邪',
    zone: '手部',
    region: 'arm_hand',
    meridian: '经外奇穴',
    role: '通利指节、散寒除麻',
    safetyNote: '微握拳取指缝赤白肉际，向上斜刺避开掌骨间小血管。',
    x: 69.5,
    y: 52.5,
  },
  ashi: {
    id: 'ashi',
    name: '阿是',
    zone: '局部',
    region: 'trunk_shoulder',
    meridian: '以痛为腧',
    role: '直达病所、疏通局部瘀滞',
    safetyNote: '以局部压痛结节为点，先避开大血管、神经干及胸背危险区。',
    x: 50,
    y: 55.5,
  },
  sp10: {
    id: 'sp10',
    name: '血海',
    zone: '膝腿',
    region: 'leg_foot',
    meridian: '足太阴脾经',
    role: '活血养筋、濡润膝络',
    safetyNote: '髌底内侧端上 2 寸股内侧肌隆起处直刺，局部较安全。',
    x: 43.5,
    y: 57.5,
  },
  'ex-le4': {
    id: 'ex-le4',
    name: '内膝眼',
    zone: '膝腿',
    region: 'leg_foot',
    meridian: '经外奇穴',
    role: '利节止痛、通膝内络脉',
    safetyNote: '屈膝取髌韧带内侧凹陷，微向外后斜刺，严格无菌防关节感染。',
    x: 44.5,
    y: 61.2,
  },
  st35: {
    id: 'st35',
    name: '犊鼻',
    zone: '膝腿',
    region: 'leg_foot',
    meridian: '足阳明胃经',
    role: '通利膝节、散寒除痹',
    safetyNote: '髌韧带外侧凹陷处向内后斜刺，勿直抵髌骨面。',
    x: 56,
    y: 61.2,
  },
  gb34: {
    id: 'gb34',
    name: '阳陵泉',
    zone: '膝腿',
    region: 'leg_foot',
    meridian: '足少阳胆经',
    role: '筋会要穴、舒筋利节',
    safetyNote: '腓骨小头前下方凹陷处直刺，避开腓总神经干。',
    x: 59.5,
    y: 63.8,
  },
  st36: {
    id: 'st36',
    name: '足三里',
    zone: '小腿',
    region: 'leg_foot',
    meridian: '足阳明胃经',
    role: '健脾和胃、扶正强身',
    safetyNote: '犊鼻下 3 寸、胫骨前缘外一横指直刺，扶正要穴安全性高。',
    x: 41,
    y: 65.5,
  },
  sp9: {
    id: 'sp9',
    name: '阴陵泉',
    zone: '小腿',
    region: 'leg_foot',
    meridian: '足太阴脾经',
    role: '健脾化湿、利下肢沉重',
    safetyNote: '胫骨内侧髁下缘凹陷直刺，避开大隐静脉。',
    x: 55.2,
    y: 65.5,
  },
  st38: {
    id: 'st38',
    name: '条口',
    zone: '小腿',
    region: 'leg_foot',
    meridian: '足阳明胃经',
    role: '远道通肩、舒筋活络',
    safetyNote: '小腿前外侧直刺，可配合患者轻缓活动患肩。',
    x: 41.2,
    y: 69.2,
  },
  sp6: {
    id: 'sp6',
    name: '三阴交',
    zone: '小腿',
    region: 'leg_foot',
    meridian: '足太阴脾经',
    role: '调补肝脾肾、和血通络',
    safetyNote: '孕妇禁针；内踝尖上 3 寸胫骨内侧缘后际直刺。',
    x: 55.8,
    y: 72.8,
  },
  st41: {
    id: 'st41',
    name: '解溪',
    zone: '踝足',
    region: 'leg_foot',
    meridian: '足阳明胃经',
    role: '通利踝节、行气消肿',
    safetyNote: '踝横纹中央两筋间直刺，避开足背动脉搏动处。',
    x: 40.5,
    y: 76.2,
  },
  gb40: {
    id: 'gb40',
    name: '丘墟',
    zone: '踝足',
    region: 'leg_foot',
    meridian: '足少阳胆经',
    role: '舒利外踝、通胆经络',
    safetyNote: '外踝前下方凹陷处直刺，踝部皮薄宜轻刺。',
    x: 59.8,
    y: 77,
  },
  ki3: {
    id: 'ki3',
    name: '太溪',
    zone: '踝足',
    region: 'leg_foot',
    meridian: '足少阴肾经',
    role: '滋阴益肾、强筋壮骨',
    safetyNote: '内踝尖与跟腱间凹陷直刺，注意避开胫后动脉。',
    x: 42.5,
    y: 77.6,
  },
  bl60: {
    id: 'bl60',
    name: '昆仑',
    zone: '踝足',
    region: 'leg_foot',
    meridian: '足太阳膀胱经',
    role: '舒筋活络、止踝跟痛',
    safetyNote: '孕妇禁针；外踝尖与跟腱间直刺，深度宜适中。',
    x: 61,
    y: 78.2,
  },
};

export const ACUPOINT_LIST: readonly AcupointGuide[] = Object.values(ACUPOINTS);

export const MERIDIAN_GROUPS: Array<{
  name: string;
  pointIds: string[];
}> = [
  {name: '足太阳膀胱经', pointIds: ['bl1', 'bl2', 'bl17', 'bl60']},
  {name: '足阳明胃经', pointIds: ['st7', 'st6', 'st35', 'st36', 'st38', 'st41']},
  {name: '手阳明大肠经', pointIds: ['li15', 'li11', 'li4']},
  {name: '足少阳胆经', pointIds: ['gb20', 'gb34', 'gb40']},
  {name: '足太阴脾经', pointIds: ['sp10', 'sp9', 'sp6']},
  {name: '手少阳三焦经', pointIds: ['sj14', 'sj5']},
  {name: '经外奇穴', pointIds: ['jiaji-cervical', 'ex-ue9', 'ex-le4']},
];

export const ACUPUNCTURE_CASES: AcupunctureCase[] = [
  {
    id: 'case-chen-neck',
    patientName: '陈阿伯',
    ageText: '56 岁 · 街坊木匠',
    dayLabel: '第 6 日 · 纯针灸病例',
    title: '夜吹穿堂风，晨起落枕项强',
    chiefComplaint: '今早醒来右侧颈项板滞僵痛，转头牵扯肩背，不敢低头看活计。',
    syndromeType: '实证',
    syndromeSummary: '风寒客络 · 经气闭阻（实证）',
    fourExamClues: {
      inquiry: '昨夜未关窗吹了半宿风，颈右侧压着有条索样紧硬痛点，无明显怕冷发烧。',
      observation: '头略偏向患侧，舌淡红、苔薄白，颈侧肌肉拘紧。',
      pulse: '脉浮紧有力，按之不虚。',
    },
    recommendedTechnique: 'xie',
    acceptableTechniques: ['xie', 'ping'],
    primaryAcupoints: ['gb20', 'jiaji-cervical', 'ashi'],
    supportingAcupoints: ['li4', 'sj5', 'si9'],
    maxPicks: 3,
    clinicalReasoning:
      '本例属外邪袭络、经筋拘急之实证，治宜疏风通络、疾刺透邪。主取风池疏风清头、颈夹脊直舒项筋、阿是松解局部痛结，配以泻法行气止痛最为契合。',
    sourceNote: '教学改编自针灸学「落枕·风寒阻络」典型医案；游戏内判定仅作玩法模拟，不构成诊疗建议。',
    contraindicationNote: '风池须向鼻尖微斜控深，颈夹脊勿深直刺；急性期切忌暴力扳颈。',
  },
  {
    id: 'case-shen-stomach',
    patientName: '沈青禾',
    ageText: '28 岁 · 书铺掌柜',
    dayLabel: '第 9 日 · 针药双路线',
    title: '劳倦思虑，胃脘隐痛喜温按',
    chiefComplaint: '近旬赶点书目三餐不定，胃脘绵绵隐痛，按着暖水袋才觉松快，人也发倦。',
    syndromeType: '虚证',
    syndromeSummary: '脾胃气虚 · 中焦失濡（虚证）',
    fourExamClues: {
      inquiry: '空腹时隐痛更显，吃点热粥便缓，大便偏溏，午后提不起精神。',
      observation: '面色略萎黄，舌淡胖、边有齿痕、苔薄白。',
      pulse: '脉细弱，重按无力。',
    },
    recommendedTechnique: 'bu',
    acceptableTechniques: ['bu', 'ping'],
    primaryAcupoints: ['st36', 'cv12', 'sp6'],
    supportingAcupoints: ['pc6', 'bl17'],
    maxPicks: 3,
    clinicalReasoning:
      '脉细弱、舌淡胖且喜温喜按，属典型脾胃虚寒气弱之虚证，宜取「补法·缓按候气」。足三里健脾扶正、中脘温运胃气、三阴交调补脾经，缓守候气以资化源。',
    sourceNote: '教学改编自中医针灸「胃痛·脾胃虚弱」教材范例；仅作玩法模拟，不构成诊疗建议。',
    contraindicationNote: '中脘过饱极饥皆忌深刺；三阴交凡妊娠者严禁针刺。',
  },
  {
    id: 'case-liu-shoulder',
    patientName: '刘疏雨',
    ageText: '43 岁 · 绣坊师傅',
    dayLabel: '第 13 日 · 针药双路线',
    title: '久坐挑绣，肩节拘紧抬臂不利',
    chiefComplaint: '右肩酸沉发紧两个月，抬手梳头费力，入夜受凉更胀，白日活动略松。',
    syndromeType: '虚实夹杂',
    syndromeSummary: '劳损兼寒 · 筋络痹阻（虚实夹杂）',
    fourExamClues: {
      inquiry: '常年伏案绣花耗气血，又逢阴雨着凉，肩前外侧及肩后皆有牵痛。',
      observation: '右肩外展受限，舌淡红略暗、苔白微腻。',
      pulse: '脉弦细，尺部略弱。',
    },
    recommendedTechnique: 'ping',
    acceptableTechniques: ['ping', 'xie', 'bu'],
    primaryAcupoints: ['li15', 'sj14', 'st38'],
    supportingAcupoints: ['li11', 'si9', 'ashi'],
    maxPicks: 3,
    clinicalReasoning:
      '久劳气血不足为本、风寒痹阻为标，属虚实夹杂，用「平补平泻」调和经气最稳妥。肩髃、肩髎分通肩前肩后，远道配条口通经舒肩，远近相配。',
    sourceNote: '教学改编自针灸临床「漏肩风·远近配穴」经典治法；仅作玩法模拟，不构成诊疗建议。',
    contraindicationNote: '条口行针可嘱轻缓微动患肩，但忌大幅强掰造成肩袖撕裂。',
  },
  {
    id: 'case-zhou-knee',
    patientName: '周叔',
    ageText: '61 岁 · 茶叶摊主',
    dayLabel: '第 16 日 · 纯针灸病例',
    title: '阴雨湿重，双膝酸冷上下坡费劲',
    chiefComplaint: '一遇回南天膝眼发凉发沉，蹲起咔嗒作响，走远路腿肚酸胀。',
    syndromeType: '虚实夹杂',
    syndromeSummary: '寒湿留着 · 筋脉失养（虚实夹杂）',
    fourExamClues: {
      inquiry: '多年守早市站立受湿，热敷略轻，夜间膝周发酸但不红肿灼热。',
      observation: '膝周微凉无红肿，舌淡苔白腻。',
      pulse: '脉沉濡略缓。',
    },
    recommendedTechnique: 'ping',
    acceptableTechniques: ['ping', 'bu'],
    primaryAcupoints: ['ex-le4', 'st35', 'gb34'],
    supportingAcupoints: ['sp10', 'sp9', 'st36'],
    maxPicks: 3,
    clinicalReasoning:
      '膝为筋之府，本例寒湿滞络兼年老筋脉渐亏，宜平补平泻通利关节。内膝眼配犊鼻（双膝眼）直达膝络，佐阳陵泉（筋会）舒筋利节，气血得行则酸冷自缓。',
    sourceNote: '教学改编自针灸学「膝痹·寒湿阻络」教学案例；仅作玩法模拟，不构成诊疗建议。',
    contraindicationNote: '膝眼贴近关节腔须严格局部清洁，微向内后斜刺，红肿热痛急性积液期慎刺。',
  },
];
