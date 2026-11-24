import test from 'node:test';
import assert from 'node:assert/strict';
import {holdProgress,pulseReleaseFeedback,shouldReportPulseMiss} from '../src/game/pulse-feedback.ts';
import {PULSE_HOLD_MS,pulseGestureComplete,PULSE_NOTES,pulseSamplingResult} from '../src/game/pulse.ts';
test('进度100%与真实260ms门槛一致，提前松手不成功',()=>{
 const note=PULSE_NOTES.find(n=>n.type==='hold');
 for(const ms of [0,120,259,259.99,260,261,1000])assert.equal(holdProgress(ms,PULSE_HOLD_MS)===100,pulseGestureComplete(note,ms,0));
 assert.equal(holdProgress(-5,260),0);assert.equal(holdProgress(1000,260),100);
});
test('失败文案区分提前松手与滑动不足',()=>{assert.deepEqual(pulseReleaseFeedback('hold'),{kind:'early',text:'提前松手 · 未计入'});assert.deepEqual(pulseReleaseFeedback('slide'),{kind:'short',text:'滑动不足 · 未计入'});});
test('正在保持、已采与已报失败不误报漏采，真漏拍只在窗后报告',()=>{
 const empty=new Set();
 assert.equal(shouldReportPulseMiss(1,1,1.46,.46,empty,empty,[]),false);
 assert.equal(shouldReportPulseMiss(1,1,1.47,.46,empty,empty,[]),true);
 assert.equal(shouldReportPulseMiss(1,1,2,.46,empty,empty,[1]),false);
 assert.equal(shouldReportPulseMiss(1,1,2,.46,new Set([1]),empty,[]),false);
 assert.equal(shouldReportPulseMiss(1,1,2,.46,empty,new Set([1]),[]),false);
});
test('80分规则不变：7段78分未达标，8段89分达标',()=>{assert.equal(pulseSamplingResult(7).usable,false);assert.equal(pulseSamplingResult(8).usable,true);});

test('near the late edge a valid hold keeps its visible mark at the line until release',async()=>{
 const {pulseNoteDisplayPosition}=await import('../src/game/pulse-feedback.ts');
 const {PULSE_WINDOW,pulseChart,pulseNotePosition}=await import('../src/game/pulse.ts');
 for (const mode of ['gestures','paired','full']) {
   const note=pulseChart(mode).find(n=>n.type==='hold');
   const timing=note.time+PULSE_WINDOW-.01;
   assert.ok(pulseNotePosition(note.time,timing) <= 125);
   assert.ok(pulseNotePosition(note.time,timing+.26) > 125); // original crop dropped the mark mid-hold
   for (let ms=0;ms<=260;ms+=10) assert.equal(pulseNoteDisplayPosition(pulseNotePosition(note.time,timing+ms/1000),true),100);
   assert.equal(pulseNoteDisplayPosition(89,true),89);
   assert.equal(pulseNoteDisplayPosition(130,false),130);
   assert.equal(pulseGestureComplete(note,259,0),false);
   assert.equal(pulseGestureComplete(note,260,0),true);
 }
});
