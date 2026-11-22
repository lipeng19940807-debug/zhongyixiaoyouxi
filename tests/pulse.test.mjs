import test from 'node:test';
import assert from 'node:assert/strict';
import { PULSE_NOTES, PULSE_DURATION, PULSE_WINDOW, nextPulseNote, pulseNotePosition, pulseGestureComplete, restoredPulseSamples, activePulseLanes, pulseChart } from '../src/game/pulse.ts';

test('原9秒寸关尺谱面保留，三类手势均可完成', () => {
  assert.equal(PULSE_DURATION, 9);
  assert.equal(PULSE_NOTES.length, 9);
  assert.equal(new Set(PULSE_NOTES.map(n => n.id)).size, 9);
  assert.deepEqual([...new Set(PULSE_NOTES.map(n => n.lane))], [0, 1, 2]);
  assert.deepEqual([...new Set(PULSE_NOTES.map(n => n.type))].sort(), ['hold', 'slide', 'tap']);
  assert.ok(PULSE_NOTES.every(n => n.time > 0 && n.time + .26 < 9));
});
test('每个音符的采样时点都与金色判定线准确对齐', () => {
  for (const n of PULSE_NOTES) {
    assert.equal(pulseNotePosition(n.time, n.time), 100);
    assert.ok(pulseNotePosition(n.time, n.time - .3) < 100);
    assert.ok(pulseNotePosition(n.time, n.time + .3) > 100);
  }
});
test('漏过一个音符不会挡住同轨后续，已采样不重复返回', () => {
  const first = PULSE_NOTES[0], second = PULSE_NOTES[3];
  assert.equal(nextPulseNote(0, first.time, new Set()).id, first.id);
  assert.equal(nextPulseNote(0, first.time + PULSE_WINDOW + .01, new Set()).id, second.id);
  assert.equal(nextPulseNote(0, second.time, new Set([first.id, second.id])).id, PULSE_NOTES[6].id);
  assert.equal(nextPulseNote(0, 9, new Set()), undefined);
});
test('长按需要完成保持，短滑需要真实位移，早松不会补记', () => {
  const hold = PULSE_NOTES.find(n => n.type === 'hold');
  const slide = PULSE_NOTES.find(n => n.type === 'slide');
  assert.equal(pulseGestureComplete(hold, 259, 0), false);
  assert.equal(pulseGestureComplete(hold, 260, 0), true);
  assert.equal(pulseGestureComplete(slide, 1000, 19), false);
  assert.equal(pulseGestureComplete(slide, 100, 20), true);
  assert.equal(pulseGestureComplete(slide, 100, -25), true);
});
test('暂停按真实音符ID恢复，后采到的片段不会被误还原成开头音符', () => {
  const restored = restoredPulseSamples([4, 7, 7, 99], 6, 2);
  assert.deepEqual([...restored], [4, 7]);
  assert.equal(nextPulseNote(1, PULSE_NOTES[7].time, restored), undefined);
  assert.doesNotThrow(() => restoredPulseSamples(undefined, 3.5, 2));
});

test('双轨难度只在两拍之间换轨，不会在音符抵线时切列',()=>{
 const paired=pulseChart('paired');
 assert.equal(paired[4].time,4.22);
 assert.deepEqual(activePulseLanes('paired',4.22),[0,1]);
 assert.deepEqual(activePulseLanes('paired',4.7),[0,1]);
 assert.deepEqual(activePulseLanes('paired',4.75),[1,2]);
});
