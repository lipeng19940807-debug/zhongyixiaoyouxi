export const PULSE_DURATION = 9;
export const PULSE_WINDOW = 0.46;
export const PULSE_HOLD_MS = 260;
export const PULSE_SLIDE_PX = 20;
export const PULSE_TRAVEL = 2.25;
export const PULSE_NOTES = Array.from({ length: 9 }, (_, i) => ({
    id: i, lane: i % 3, time: 0.9 + i * 0.83,
    type: i === 2 || i === 5 ? 'hold' : i === 7 ? 'slide' : 'tap',
}));
export const PULSE_DIFFICULTY_LABELS = { sequential: '入门 · 逐轨轻点', gestures: '进阶 · 逐轨手势', paired: '熟练 · 双轨配合', full: '精进 · 三轨合采' };
export function pulseChart(mode) {
    if (mode === 'full')
        return PULSE_NOTES;
    if (mode === 'paired')
        return PULSE_NOTES.map((n, i) => ({ ...n, lane: i < 4 ? i % 2 : 1 + i % 2 }));
    return Array.from({ length: 9 }, (_, i) => ({ id: i, lane: Math.floor(i / 3), time: Math.floor(i / 3) * 3 + .7 + (i % 3) * .78,
        type: mode === 'gestures' ? (i === 4 ? 'hold' : i === 7 ? 'slide' : 'tap') : 'tap' }));
}
export function activePulseLanes(mode, elapsed) {
    return mode === 'sequential' || mode === 'gestures' ? [Math.min(2, Math.floor(Math.max(0, elapsed) / 3))] : mode === 'paired' ? (elapsed < 4.75 ? [0, 1] : [1, 2]) : [0, 1, 2];
}
export const completedPulseVisits = (visits) => visits.filter(v => v.clues?.some(c => c.id === 'pulse')).length;
export function choosePulseDifficulty(completedVisits, skillLevel, caseDifficulty = 1) {
    if (completedVisits < 3)
        return 'sequential';
    if (skillLevel >= 5 && caseDifficulty >= 4)
        return 'full';
    if (skillLevel >= 3 && caseDifficulty >= 2)
        return 'paired';
    return 'gestures';
}
export function nextPulseNote(lane, elapsed, completed, notes = PULSE_NOTES, window = PULSE_WINDOW) {
    return notes.filter(n => n.lane === lane && !completed.has(n.id) && n.time >= elapsed - window)
        .sort((a, b) => Math.abs(a.time - elapsed) - Math.abs(b.time - elapsed))[0];
}
export function pulseNotePosition(noteTime, elapsed) {
    return 100 + (elapsed - noteTime) / PULSE_TRAVEL * 100;
}
export function pulseGestureComplete(note, heldMs, movedX) {
    return note.type === 'tap' || (note.type === 'hold' ? heldMs >= PULSE_HOLD_MS : Math.abs(movedX) >= PULSE_SLIDE_PX);
}
export function restoredPulseSamples(ids, elapsed, hits, notes = PULSE_NOTES) {
    if (Array.isArray(ids))
        return new Set(ids.filter(id => notes.some(n => n.id === id)));
    // Old saves recorded only the sample count. Exclude past notes on continuation
    // rather than letting a completed note earn another sample.
    return new Set(notes.filter(n => n.time < elapsed - PULSE_WINDOW).slice(0, hits).map(n => n.id));
}
// Gameplay sampling score, not a medical accuracy percentage. Existing saves retain real hit counts.
export const PULSE_REFERENCE_SCORE = 80;
export function pulseSamplingResult(hits, total = 9) {
    if (!Number.isSafeInteger(total) || total < 1 || !Number.isSafeInteger(hits) || hits < 0 || hits > total)
        throw Error('切脉采集数量不正确。');
    const score = Math.round(hits / total * 100);
    return { score, threshold: PULSE_REFERENCE_SCORE, usable: score >= PULSE_REFERENCE_SCORE, hits, total, missed: total - hits };
}
