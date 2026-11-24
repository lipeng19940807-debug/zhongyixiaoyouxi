/** Shared game timing, never a claim about clinical needle technique. */
export type NeedleTimingConfig = { cycleMs: number; perfectMs: number; goodMs: number };
export type NeedleTimingGrade = '正好' | '接近' | '稍早' | '稍晚';
export type NeedleTimingDirection = 'early' | 'center' | 'late';
export type NeedleTimingReading = { signedTimingMs: number; direction: NeedleTimingDirection; grade: NeedleTimingGrade };
export const NEEDLE_TIMING: NeedleTimingConfig = { cycleMs: 2600, perfectMs: 200, goodMs: 480 };
export function needleTimingPhase(elapsedMs: number, config: NeedleTimingConfig = NEEDLE_TIMING) {
  const phase = ((Math.max(0, elapsedMs) % config.cycleMs) / config.cycleMs);
  const distanceMs = Math.abs(phase - .5) * config.cycleMs;
  const grade: NeedleTimingGrade = distanceMs <= config.perfectMs ? '正好' : distanceMs <= config.goodMs ? '接近' : phase < .5 ? '稍早' : '稍晚';
  return { phase, brightness: .16 + .84 * Math.sin(Math.PI * phase) ** 4, distanceMs, grade };
}
export function needleTimingConfig(assist: boolean, beginner: boolean, technique: 'bu' | 'ping' | 'xie' = 'ping'): NeedleTimingConfig {
  if (technique === 'xie') {
    return { cycleMs: beginner ? 2300 : 1850, perfectMs: assist ? 340 : beginner ? 230 : 170, goodMs: assist ? 680 : beginner ? 520 : 390 };
  }
  return { cycleMs: beginner ? 3200 : 2600, perfectMs: assist ? 400 : beginner ? 280 : 200, goodMs: assist ? 800 : beginner ? 650 : 480 };
}

function timingDirection(offset: number): NeedleTimingDirection {
  return offset < 0 ? 'early' : offset > 0 ? 'late' : 'center';
}

export function needleTimingReading({ phase, distanceMs, grade }: ReturnType<typeof needleTimingPhase>): NeedleTimingReading {
  const magnitude = Math.round(distanceMs);
  const signedTimingMs = phase < .5 && magnitude > 0 ? -magnitude : magnitude;
  return { signedTimingMs, direction: timingDirection(signedTimingMs), grade };
}

export function validNeedleTimingReading(value: unknown): value is NeedleTimingReading {
  const reading = value as NeedleTimingReading | undefined;
  return !!reading && Number.isSafeInteger(reading.signedTimingMs) &&
    Math.abs(reading.signedTimingMs) <= needleTimingConfig(false, true).cycleMs / 2 &&
    reading.direction === timingDirection(reading.signedTimingMs) &&
    (reading.grade === '正好' || reading.direction !== 'center' &&
      (reading.grade === '接近' || reading.grade === (reading.direction === 'early' ? '稍早' : '稍晚')));
}
