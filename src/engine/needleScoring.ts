import {
  ACUPOINTS,
  NEEDLE_TECHNIQUES,
  type AcupunctureCase,
  type NeedleTechnique,
} from '../data/acupunctureData';

export type TimingGrade = '正好' | '稍早' | '稍晚';

export interface NeedlingSettings {
  assist: boolean;
  masterBonus: boolean;
  muted: boolean;
  haptics: boolean;
  showHints: boolean;
  phonePreview: boolean;
}

export interface TimingConfig {
  cycleMs: number;
  perfectWindowMs: number;
  holdTargetMs: number;
  swipeThresholdPx: number;
  allowTapForXie: boolean;
}

export interface TimingAttempt {
  acupointId: string;
  acupointName: string;
  technique: NeedleTechnique;
  grade: TimingGrade;
  signedTimingMs: number; // negative = early, 0 = center, positive = late
  errorRatio: number; // 0..1
}

export interface AcupointEvaluationItem {
  acupointId: string;
  acupointName: string;
  meridian: string;
  matchTier: '核心主穴' | '循经配穴' | '关联较弱';
  pointScore: number;
  attempt?: TimingAttempt;
}

export interface AcupunctureReviewReport {
  caseId: string | null;
  technique: NeedleTechnique;
  acupointScore: number; // out of 24
  techniqueScore: number; // out of 6
  techniqueChoiceScore: number; // out of 3
  techniqueExecutionScore: number; // out of 3
  totalScore: number; // out of 30
  efficacyTier: '经络通畅' | '局部松缓' | '收效有限';
  virtueDelta: number;
  feeText: string;
  halfPriceApplied: boolean;
  summaryLine: string;
  techniqueFeedback: string;
  pointItems: AcupointEvaluationItem[];
  missedPrimaryNames: string[];
  perfectCount: number;
  averageAbsErrorMs: number;
}

export function getTimingConfig(
  technique: NeedleTechnique,
  settings: Pick<NeedlingSettings, 'assist' | 'masterBonus'>,
): TimingConfig {
  const eased = settings.assist || settings.masterBonus;
  const doubleEased = settings.assist && settings.masterBonus;

  const baseCycle = technique === 'xie' ? 1720 : 2200;
  const cycleMs = Math.round(baseCycle * (doubleEased ? 1.24 : eased ? 1.14 : 1));

  const basePerfect = technique === 'xie' ? 175 : 210;
  const perfectWindowMs = Math.round(
    basePerfect * (doubleEased ? 1.4 : eased ? 1.25 : 1),
  );

  const baseHold = NEEDLE_TECHNIQUES.bu.holdMs ?? 420;
  const holdTargetMs = Math.round(
    baseHold * (doubleEased ? 0.76 : eased ? 0.84 : 1),
  );

  return {
    cycleMs,
    perfectWindowMs,
    holdTargetMs,
    swipeThresholdPx: eased ? 18 : 24,
    allowTapForXie: settings.assist,
  };
}

/**
 * Computes the breathing resonance of the Qi ring.
 * Peak occurs at phase = 0.5 inside every cycle.
 */
export function sampleTimingPhase(elapsedMs: number, config: TimingConfig) {
  const cyclePos = ((elapsedMs % config.cycleMs) + config.cycleMs) % config.cycleMs;
  const normalized = cyclePos / config.cycleMs; // 0..1
  // Smooth bell peaking at 0.5
  const resonance = 0.5 - 0.5 * Math.cos(normalized * Math.PI * 2);
  const signedTimingMs = Math.round(cyclePos - config.cycleMs * 0.5);
  const absErr = Math.abs(signedTimingMs);
  const halfCycle = config.cycleMs * 0.5;
  const errorRatio = Math.min(1, absErr / halfCycle);

  let grade: TimingGrade = '正好';
  if (absErr > config.perfectWindowMs) {
    grade = signedTimingMs < 0 ? '稍早' : '稍晚';
  }

  return {
    normalized,
    resonance,
    signedTimingMs,
    errorRatio,
    grade,
    inSweetSpot: absErr <= config.perfectWindowMs,
  };
}

export function evaluateAcupunctureSession(
  clinicalCase: AcupunctureCase | null,
  chosenIds: string[],
  technique: NeedleTechnique,
  attempts: TimingAttempt[],
): AcupunctureReviewReport {
  const attemptMap = new Map<string, TimingAttempt>();
  for (const item of attempts) {
    attemptMap.set(item.acupointId, item);
  }

  const perfectCount = attempts.filter((a) => a.grade === '正好').length;
  const avgAbsErr =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + Math.abs(a.signedTimingMs), 0) /
            attempts.length,
        )
      : 0;

  // Execution subscore (0..3)
  const executionRatio =
    attempts.length > 0
      ? attempts.reduce(
          (sum, a) => sum + (a.grade === '正好' ? 1 : a.errorRatio < 0.45 ? 0.65 : 0.35),
          0,
        ) / attempts.length
      : 0;
  const techniqueExecutionScore = Math.round(executionRatio * 3);

  // Free copper-figure practice mode (no clinical case)
  if (!clinicalCase) {
    const pointItems: AcupointEvaluationItem[] = chosenIds.map((id) => {
      const point = ACUPOINTS[id];
      return {
        acupointId: id,
        acupointName: point?.name ?? id,
        meridian: point?.meridian ?? '经络穴位',
        matchTier: '核心主穴',
        pointScore: chosenIds.length > 0 ? Math.round(24 / chosenIds.length) : 0,
        attempt: attemptMap.get(id),
      };
    });
    const techniqueChoiceScore = 3;
    const techniqueScore = techniqueChoiceScore + techniqueExecutionScore;
    const acupointScore = 24;
    const totalScore = acupointScore + techniqueScore;
    const efficacyTier: AcupunctureReviewReport['efficacyTier'] =
      techniqueExecutionScore >= 3
        ? '经络通畅'
        : techniqueExecutionScore >= 2
          ? '局部松缓'
          : '收效有限';

    return {
      caseId: null,
      technique,
      acupointScore,
      techniqueScore,
      techniqueChoiceScore,
      techniqueExecutionScore,
      totalScore,
      efficacyTier,
      virtueDelta: 0,
      feeText: '铜人试手 · 不计诊金',
      halfPriceApplied: false,
      summaryLine:
        perfectCount === attempts.length && attempts.length > 0
          ? `本轮试手 ${attempts.length} 穴全数得气，手法节律稳定。`
          : `本轮试手完成 ${attempts.length} 穴，其中 ${perfectCount} 穴正好得气，平均偏差 ${avgAbsErr}ms。`,
      techniqueFeedback: `当前练习「${NEEDLE_TECHNIQUES[technique].name}」，可对比补/平/泻三种手势节奏。`,
      pointItems,
      missedPrimaryNames: [],
      perfectCount,
      averageAbsErrorMs: avgAbsErr,
    };
  }

  // Clinical case mode (24 points for acupoints + 6 points for technique)
  const primarySet = new Set(clinicalCase.primaryAcupoints);
  const supportSet = new Set(clinicalCase.supportingAcupoints);
  const unitPrimary = Math.round(24 / Math.max(1, clinicalCase.primaryAcupoints.length));
  const unitSupport = Math.round(unitPrimary * 0.65);

  let rawAcupointScore = 0;
  const pointItems: AcupointEvaluationItem[] = chosenIds.map((id) => {
    const point = ACUPOINTS[id];
    let matchTier: AcupointEvaluationItem['matchTier'] = '关联较弱';
    let pointScore = 2;

    if (primarySet.has(id)) {
      matchTier = '核心主穴';
      pointScore = unitPrimary;
    } else if (supportSet.has(id)) {
      matchTier = '循经配穴';
      pointScore = unitSupport;
    }

    rawAcupointScore += pointScore;
    return {
      acupointId: id,
      acupointName: point?.name ?? id,
      meridian: point?.meridian ?? '经络穴位',
      matchTier,
      pointScore,
      attempt: attemptMap.get(id),
    };
  });

  const acupointScore = Math.min(24, rawAcupointScore);

  // Technique choice subscore (0..3)
  let techniqueChoiceScore = 1;
  let techniqueFeedback = '';
  if (technique === clinicalCase.recommendedTechnique) {
    techniqueChoiceScore = 3;
    techniqueFeedback = `定法契合：本例属${clinicalCase.syndromeType}，选用「${NEEDLE_TECHNIQUES[technique].short}」顺应虚实补泻。`;
  } else if (clinicalCase.acceptableTechniques.includes(technique)) {
    techniqueChoiceScore = 2;
    techniqueFeedback = `定法尚稳：选用「${NEEDLE_TECHNIQUES[technique].short}」可缓其势，若改用「${NEEDLE_TECHNIQUES[clinicalCase.recommendedTechnique].short}」更贴合${clinicalCase.syndromeType}病机。`;
  } else {
    techniqueChoiceScore = 0;
    techniqueFeedback = `补泻失宜：本例为${clinicalCase.syndromeType}，宜用「${NEEDLE_TECHNIQUES[clinicalCase.recommendedTechnique].short}」，误用「${NEEDLE_TECHNIQUES[technique].short}」易削弱疗效。`;
  }

  const techniqueScore = techniqueChoiceScore + techniqueExecutionScore;
  const totalScore = acupointScore + techniqueScore;

  const missedPrimaryNames = clinicalCase.primaryAcupoints
    .filter((id) => !chosenIds.includes(id))
    .map((id) => ACUPOINTS[id]?.name ?? id);

  let efficacyTier: AcupunctureReviewReport['efficacyTier'] = '收效有限';
  let virtueDelta = 0;
  let feeText = '诊金半价 · 15 文';
  let halfPriceApplied = true;
  let summaryLine = '取穴或补泻偏离本例病机，患者自觉松解有限，按规半价结案。';

  if (totalScore >= 24 && techniqueChoiceScore >= 2) {
    efficacyTier = '经络通畅';
    virtueDelta = 3;
    feeText = '诊金全额 · 36 文';
    halfPriceApplied = false;
    summaryLine = '取穴切中病所且行针得气，患者当场觉得患处温通轻快。';
  } else if (totalScore >= 16) {
    efficacyTier = '局部松缓';
    virtueDelta = 2;
    feeText = '诊金全额 · 30 文';
    halfPriceApplied = false;
    summaryLine = '症状略有松缓，但选穴配伍或补泻时机仍有进一步精准空间。';
  }

  return {
    caseId: clinicalCase.id,
    technique,
    acupointScore,
    techniqueScore,
    techniqueChoiceScore,
    techniqueExecutionScore,
    totalScore,
    efficacyTier,
    virtueDelta,
    feeText,
    halfPriceApplied,
    summaryLine,
    techniqueFeedback,
    pointItems,
    missedPrimaryNames,
    perfectCount,
    averageAbsErrorMs: avgAbsErr,
  };
}
