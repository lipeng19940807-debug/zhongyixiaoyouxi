import { comicRewardId } from './comic-reading.js';
import type { Game } from './model.js';

export type NeedleTechnique = 'bu' | 'xie' | 'ping';

export interface AcupointGuide {
  id: string;
  name: string;
  zone: string;
  meridian: string;
  role: string;
  x: number;
  y: number;
}

export const NEEDLE_TECHNIQUES: Record<
  NeedleTechnique,
  { id: NeedleTechnique; name: string; short: string; cue: string; holdMs?: number; rule: string }
> = {
  bu: {
    id: 'bu',
    name: '补法 · 缓按候气',
    short: '补法',
    cue: '按住穴位约半秒，待暖金光环聚满即得气',
    holdMs: 420,
    rule: '虚证宜补：轻缓守气，扶正固本',
  },
  ping: {
    id: 'ping',
    name: '平补平泻 · 调和',
    short: '平法',
    cue: '气环渐亮至峰值时轻点一下，调和气机',
    rule: '虚实夹杂或常规通络：和平调畅',
  },
  xie: {
    id: 'xie',
    name: '泻法 · 疾刺透邪',
    short: '泻法',
    cue: '青玉气环聚至最亮一刻果断轻点，疏通泄实',
    rule: '实证宜泻：明快透邪，行气止痛',
  },
};

const ACUPOINTS: Record<string, AcupointGuide> = {
  bl1: { id: 'bl1', name: '睛明', zone: '头面', meridian: '足太阳膀胱经', role: '清热明目、缓眼眶胀涩', x: 47, y: 19 },
  bl2: { id: 'bl2', name: '攒竹', zone: '头面', meridian: '足太阳膀胱经', role: '疏风清目、解眉棱酸痛', x: 53, y: 17.5 },
  st7: { id: 'st7', name: '下关', zone: '头面', meridian: '足阳明胃经', role: '通利颊颔、止牙关痛', x: 44.5, y: 21.2 },
  st6: { id: 'st6', name: '颊车', zone: '头面', meridian: '足阳明胃经', role: '疏通面颊、缓咬肌拘紧', x: 46, y: 22.8 },
  gb20: { id: 'gb20', name: '风池', zone: '颈项', meridian: '足少阳胆经', role: '疏风清头、缓项强头晕', x: 53.5, y: 23.5 },
  'jiaji-cervical': { id: 'jiaji-cervical', name: '颈夹脊', zone: '颈项', meridian: '经外奇穴', role: '舒筋通络、缓颈项酸麻', x: 50, y: 25.4 },
  li15: { id: 'li15', name: '肩髃', zone: '肩部', meridian: '手阳明大肠经', role: '通利肩节、举臂止痛', x: 35.5, y: 28.5 },
  sj14: { id: 'sj14', name: '肩髎', zone: '肩部', meridian: '手少阳三焦经', role: '祛风散寒、解肩后拘痛', x: 64.5, y: 28.8 },
  si9: { id: 'si9', name: '肩贞', zone: '肩部', meridian: '手太阳小肠经', role: '清利肩胛、通经止痹', x: 62.5, y: 31.5 },
  bl17: { id: 'bl17', name: '膈俞', zone: '胸背', meridian: '足太阳膀胱经', role: '宽膈降逆、止呃活血', x: 54.5, y: 35.5 },
  cv12: { id: 'cv12', name: '中脘', zone: '胸腹', meridian: '任脉', role: '和胃降逆、消胀止痛', x: 50, y: 39.5 },
  li11: { id: 'li11', name: '曲池', zone: '上肢', meridian: '手阳明大肠经', role: '清热通络、利肘臂麻痛', x: 33, y: 39.5 },
  pc6: { id: 'pc6', name: '内关', zone: '上肢', meridian: '手厥阴心包经', role: '宽胸理气、和胃止呕', x: 31.2, y: 46.5 },
  sj5: { id: 'sj5', name: '外关', zone: '上肢', meridian: '手少阳三焦经', role: '疏风通络、利手臂筋脉', x: 68.8, y: 46.5 },
  li4: { id: 'li4', name: '合谷', zone: '手部', meridian: '手阳明大肠经', role: '行气止痛、头面手腕要穴', x: 30.2, y: 51.2 },
  'ex-ue9': { id: 'ex-ue9', name: '八邪', zone: '手部', meridian: '经外奇穴', role: '通利指节、散寒除麻', x: 69.5, y: 52.5 },
  ashi: { id: 'ashi', name: '阿是', zone: '局部', meridian: '以痛为腧', role: '直达病所、疏通局部瘀滞', x: 50, y: 55.5 },
  sp10: { id: 'sp10', name: '血海', zone: '膝腿', meridian: '足太阴脾经', role: '活血养筋、濡润膝络', x: 43.5, y: 57.5 },
  'ex-le4': { id: 'ex-le4', name: '内膝眼', zone: '膝腿', meridian: '经外奇穴', role: '利节止痛、通膝内络脉', x: 44.5, y: 61.2 },
  st35: { id: 'st35', name: '犊鼻', zone: '膝腿', meridian: '足阳明胃经', role: '通利膝节、散寒除痹', x: 56, y: 61.2 },
  gb34: { id: 'gb34', name: '阳陵泉', zone: '膝腿', meridian: '足少阳胆经', role: '筋会要穴、舒筋利节', x: 59.5, y: 63.8 },
  st36: { id: 'st36', name: '足三里', zone: '小腿', meridian: '足阳明胃经', role: '健脾和胃、扶正强身', x: 41, y: 65.5 },
  sp9: { id: 'sp9', name: '阴陵泉', zone: '小腿', meridian: '足太阴脾经', role: '健脾化湿、利下肢沉重', x: 55.2, y: 65.5 },
  st38: { id: 'st38', name: '条口', zone: '小腿', meridian: '足阳明胃经', role: '远道通肩、舒筋活络', x: 41.2, y: 69.2 },
  sp6: { id: 'sp6', name: '三阴交', zone: '小腿', meridian: '足太阴脾经', role: '调补肝脾肾、和血通络', x: 55.8, y: 72.8 },
  st41: { id: 'st41', name: '解溪', zone: '踝足', meridian: '足阳明胃经', role: '通利踝节、行气消肿', x: 40.5, y: 76.2 },
  gb40: { id: 'gb40', name: '丘墟', zone: '踝足', meridian: '足少阳胆经', role: '舒利外踝、通胆经络', x: 59.8, y: 77 },
  ki3: { id: 'ki3', name: '太溪', zone: '踝足', meridian: '足少阴肾经', role: '滋阴益肾、强筋壮骨', x: 42.5, y: 77.6 },
  bl60: { id: 'bl60', name: '昆仑', zone: '踝足', meridian: '足太阳膀胱经', role: '舒筋活络、止踝跟痛', x: 61, y: 78.2 },
};

/** Read-only atlas order. Every entry is a teaching point, not a clinical prescription. */
export const ACUPOINT_LIST: readonly AcupointGuide[] = Object.values(ACUPOINTS);

/** Derived from sealed needle reports; no new save field is written for the atlas. */
export function learnedAcupointIds(game: Pick<Game, 'visits'>): string[] {
  const ids = new Set<string>();
  for (const visit of game.visits) {
    for (const point of visit.clinicalReport?.needle?.points ?? []) {
      const id = point.id.toLowerCase();
      if (ACUPOINTS[id]) ids.add(id);
    }
  }
  return [...ids];
}

export function hasNeedleRecord(game: Pick<Game, 'visits'>): boolean {
  return game.visits.some(visit => !!visit.clinicalReport?.needle);
}

export function acupointsByZone(): { zone: string; points: AcupointGuide[] }[] {
  const zones = new Map<string, AcupointGuide[]>();
  for (const point of ACUPOINT_LIST) {
    const list = zones.get(point.zone) ?? [];
    list.push(point);
    zones.set(point.zone, list);
  }
  return [...zones.entries()].map(([zone, points]) => ({ zone, points }));
}

export function acupointInfo(id: string, fallbackName?: string): AcupointGuide {
  const key = id.toLowerCase();
  const found = ACUPOINTS[key];
  if (found) return found;
  return {
    id,
    name: fallbackName ?? id,
    zone: '经络',
    meridian: '经络要穴',
    role: '疏通气机、调和经络',
    x: 50,
    y: 50,
  };
}

export function recommendedTechniqueFor(deficiency?: string): NeedleTechnique {
  if (!deficiency) return 'ping';
  if (deficiency.includes('夹杂')) return 'ping';
  if (deficiency.includes('虚')) return 'bu';
  if (deficiency.includes('实')) return 'xie';
  return 'ping';
}

export interface NeedleMasterBonuses {
  /** 读完皇甫谧《针灸甲乙经》：展示所属经络与配穴提示 */
  meridianHint: boolean;
  /** 读完承淡安：放宽候气得气判定窗口 */
  widerWindow: boolean;
  /** 读完程莘农：结案展示名医点拨 */
  masterNote: boolean;
  unlockedNames: string[];
}

export function needleMasterBonuses(game: Pick<Game, 'learning'>): NeedleMasterBonuses {
  const claimed = new Set(game.learning?.claimed ?? []);
  const meridianHint = claimed.has(comicRewardId('huangfu_mi-comic12-v1'));
  const widerWindow = claimed.has(comicRewardId('cheng_danan-comic12-v1'));
  const masterNote = claimed.has(comicRewardId('cheng_xinnong-comic12-v1'));
  const unlockedNames = [
    meridianHint && '皇甫谧 · 经络提示',
    widerWindow && '承淡安 · 候气从容',
    masterNote && '程莘农 · 配穴点拨',
  ].filter((x): x is string => Boolean(x));
  return { meridianHint, widerWindow, masterNote, unlockedNames };
}
