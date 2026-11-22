export const NEEDLE_TIMING = { cycleMs: 2600, perfectMs: 200, goodMs: 480 };
export function needleTimingPhase(elapsedMs, config = NEEDLE_TIMING) {
    const phase = ((Math.max(0, elapsedMs) % config.cycleMs) / config.cycleMs);
    const distanceMs = Math.abs(phase - .5) * config.cycleMs;
    const grade = distanceMs <= config.perfectMs ? '正好' : distanceMs <= config.goodMs ? '接近' : phase < .5 ? '稍早' : '稍晚';
    return { phase, brightness: .16 + .84 * Math.sin(Math.PI * phase) ** 4, distanceMs, grade };
}
export function needleTimingConfig(assist, beginner) {
    return { cycleMs: beginner ? 3200 : 2600, perfectMs: assist ? 400 : beginner ? 280 : 200, goodMs: assist ? 800 : beginner ? 650 : 480 };
}
function timingDirection(offset) {
    return offset < 0 ? 'early' : offset > 0 ? 'late' : 'center';
}
export function needleTimingReading({ phase, distanceMs, grade }) {
    const magnitude = Math.round(distanceMs);
    const signedTimingMs = phase < .5 && magnitude > 0 ? -magnitude : magnitude;
    return { signedTimingMs, direction: timingDirection(signedTimingMs), grade };
}
export function validNeedleTimingReading(value) {
    const reading = value;
    return !!reading && Number.isSafeInteger(reading.signedTimingMs) &&
        Math.abs(reading.signedTimingMs) <= needleTimingConfig(false, true).cycleMs / 2 &&
        reading.direction === timingDirection(reading.signedTimingMs) &&
        (reading.grade === '正好' || reading.direction !== 'center' &&
            (reading.grade === '接近' || reading.grade === (reading.direction === 'early' ? '稍早' : '稍晚')));
}
