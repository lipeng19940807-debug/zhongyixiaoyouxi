import type { Game } from './model.js';

export type FacilityId =
  | 'cabinet'
  | 'herb-cabinet-1'
  | 'herb-cabinet-2'
  | 'tea-bench-1'
  | 'tea-bench-2'
  | 'plaque-1'
  | 'plaque-2'
  | 'copper-stand';

export interface FacilityDef {
  id: FacilityId;
  line: 'pharmacy' | 'seating' | 'reputation' | 'study';
  lineName: string;
  name: string;
  price: number;
  summary: string;
  effect: string;
  requiresFacility?: FacilityId;
  minLevel?: number;
  minVirtue?: number;
}

export const CLINIC_FACILITIES: readonly FacilityDef[] = [
  {
    id: 'herb-cabinet-1',
    line: 'pharmacy',
    lineName: '百子药柜',
    name: '杉木百子柜',
    price: 100,
    summary: '分格清晰、干燥防潮，街坊药商愿意给熟客价。',
    effect: '药材与银针采购 9 折',
  },
  {
    id: 'herb-cabinet-2',
    line: 'pharmacy',
    lineName: '百子药柜',
    name: '樟木防潮药柜',
    price: 220,
    summary: '高柜铜环配齐，低库存常用药可一键批量补仓。',
    effect: '采购升级为 8 折 · 药柜开放一键补齐常用料',
    requiresFacility: 'herb-cabinet-1',
    minLevel: 2,
  },
  {
    id: 'tea-bench-1',
    line: 'seating',
    lineName: '候诊茶座',
    name: '暖茶长凳',
    price: 120,
    summary: '门口添置长凳与热茶壶，街坊愿意多坐一会儿候诊。',
    effect: '每日可接诊上限 +1 位',
  },
  {
    id: 'tea-bench-2',
    line: 'seating',
    lineName: '候诊茶座',
    name: '屏风雅座',
    price: 260,
    summary: '半隔屏风配青瓷茶席，整洁雅致、口碑渐起。',
    effect: '每日可接诊上限再 +1 · 每日「整理诊所」首位有效结案 +6 文',
    requiresFacility: 'tea-bench-1',
    minLevel: 3,
  },
  {
    id: 'plaque-1',
    line: 'reputation',
    lineName: '杏林牌匾',
    name: '木匾 · 青禾医馆',
    price: 150,
    summary: '挂起街坊认可的木质牌匾，诊金更稳，减免更显医德。',
    effect: '标准诊金 +6 文 · 减免/半价时额外 +1 医德',
    minVirtue: 6,
  },
  {
    id: 'plaque-2',
    line: 'reputation',
    lineName: '杏林牌匾',
    name: '鎏金牌匾 · 仁心济世',
    price: 320,
    summary: '四邻传颂的仁心名馆，慕名来访者络绎不绝。',
    effect: '标准诊金累计 +12 文 · 有效结案额外 +1 医德',
    requiresFacility: 'plaque-1',
    minVirtue: 12,
  },
  {
    id: 'cabinet',
    line: 'study',
    lineName: '书案与明堂',
    name: '紫檀病案柜',
    price: 80,
    summary: '把脉案与方证归档成册，复盘更顺手，领悟更快。',
    effect: '每次有效结案额外 +2 感悟',
  },
  {
    id: 'copper-stand',
    line: 'study',
    lineName: '书案与明堂',
    name: '铜人明堂架',
    price: 180,
    summary: '诊案旁立起精铸铜人与经络图轴，候气施针更从容。',
    effect: '针灸候气判定窗口放宽 · 每次有效结案累计 +3 感悟',
    requiresFacility: 'cabinet',
    minLevel: 2,
  },
];

export interface AssistantOption {
  id: '接待' | '库存提醒' | '病案整理';
  title: string;
  effect: string;
}

export const ASSISTANT_OPTIONS: readonly AssistantOption[] = [
  { id: '接待', title: '接待', effect: '每日首位有效结案额外 +4 文茶水口碑赏' },
  { id: '库存提醒', title: '库存提醒', effect: '首页药柜低库存提醒 · 药材/银针采购额外省 1 文' },
  { id: '病案整理', title: '病案整理', effect: '每次有效结案额外 +1 感悟' },
];

export function facilityDef(id: string): FacilityDef | undefined {
  return CLINIC_FACILITIES.find(f => f.id === id);
}

export function clinicTier(facilities: readonly string[]): 1 | 2 | 3 {
  const count = facilities.length;
  if (count >= 5) return 3;
  if (count >= 2) return 2;
  return 1;
}

export function clinicBrand(facilities: readonly string[]): {
  tier: 1 | 2 | 3;
  name: string;
  subtitle: string;
  sceneFile: string;
  operatingCost: number;
} {
  const tier = clinicTier(facilities);
  const hasGoldPlaque = facilities.includes('plaque-2');
  const hasWoodPlaque = facilities.includes('plaque-1');
  const name = hasGoldPlaque ? '仁心济世 · 青禾堂' : hasWoodPlaque ? '青禾医馆' : '仁心小诊所';
  const subtitle = tier === 3 ? '杏林名医堂' : tier === 2 ? '街坊口碑馆' : '初创街坊馆';
  const sceneFile =
    tier === 3
      ? 'light3d/clinic-interior-lv3.webp'
      : tier === 2
        ? 'light3d/clinic-interior-lv2.webp'
        : 'light3d/clinic-interior.webp';
  const operatingCost = tier === 3 ? 8 : tier === 2 ? 6 : 4;
  return { tier, name, subtitle, sceneFile, operatingCost };
}

export function facilityDiscountFactor(facilities: readonly string[]): number {
  if (facilities.includes('herb-cabinet-2')) return 0.8;
  if (facilities.includes('herb-cabinet-1')) return 0.9;
  return 1;
}

export function facilityDiscountLabel(facilities: readonly string[]): string | null {
  if (facilities.includes('herb-cabinet-2')) return '8折';
  if (facilities.includes('herb-cabinet-1')) return '9折';
  return null;
}

export function facilityCapacityBonus(facilities: readonly string[]): number {
  return (facilities.includes('tea-bench-1') ? 1 : 0) + (facilities.includes('tea-bench-2') ? 1 : 0);
}

export function facilityFeeBonus(facilities: readonly string[]): number {
  if (facilities.includes('plaque-2')) return 12;
  if (facilities.includes('plaque-1')) return 6;
  return 0;
}

export function facilityInsightBonus(facilities: readonly string[]): number {
  if (facilities.includes('copper-stand')) return 3;
  if (facilities.includes('cabinet')) return 2;
  return 0;
}

export function facilityRequirement(
  game: Pick<Game, 'facilities' | 'learning' | 'visits'>,
  id: string,
  medicalLevel: number,
  cumulativeVirtueCount: number,
): string | undefined {
  const def = facilityDef(id);
  if (!def) return '未找到这项医馆改善。';
  if (game.facilities.includes(def.id)) return '已完成改善';
  if (def.requiresFacility && !game.facilities.includes(def.requiresFacility)) {
    const prev = facilityDef(def.requiresFacility);
    return `需先完成「${prev?.name ?? def.requiresFacility}」`;
  }
  if (def.minLevel && medicalLevel < def.minLevel) {
    return `需医术达到 ${def.minLevel} 级`;
  }
  if (def.minVirtue && cumulativeVirtueCount < def.minVirtue) {
    return `需累计医德达到 ${def.minVirtue}（当前 ${cumulativeVirtueCount}）`;
  }
  return undefined;
}
