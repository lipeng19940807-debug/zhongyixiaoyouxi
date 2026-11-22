import test from 'node:test';
import assert from 'node:assert/strict';
import {pulseChart, activePulseLanes,completedPulseVisits,choosePulseDifficulty,nextPulseNote,restoredPulseSamples,PULSE_NOTES} from '../src/game/pulse.ts';
import {needleTimingConfig,needleTimingPhase,needleTimingReading} from '../src/game/needle-timing.ts';

test('前3次来访始终逐轨轻点，不因高等级旧数据直接跳三轨',()=>{
 for(let visits=0;visits<3;visits++)assert.equal(choosePulseDifficulty(visits,8,5),'sequential');
 const chart=pulseChart('sequential');assert.equal(chart.length,9);
 assert.ok(chart.every(n=>n.type==='tap'));
 for(const n of chart)assert.deepEqual(activePulseLanes('sequential',n.time),[n.lane]);
 assert.deepEqual(chart.map(n=>n.lane),[0,0,0,1,1,1,2,2,2]);
});
test('手势、双轨与三轨需要渐进技能及病例条件',()=>{
 assert.equal(choosePulseDifficulty(3,1,1),'gestures');
 assert.equal(choosePulseDifficulty(8,3,2),'paired');
 assert.equal(choosePulseDifficulty(8,5,1),'gestures');
 assert.equal(choosePulseDifficulty(8,5,4),'full');
 for(const n of pulseChart('paired'))assert.ok(activePulseLanes('paired',n.time).includes(n.lane));
 assert.deepEqual(pulseChart('full'),PULSE_NOTES);
});
test('单轨谱恢复用本次ID且找音符不会匹配到旧三轨时间',()=>{
 const notes=pulseChart('sequential');
 const saved=restoredPulseSamples([0,2,4,4,99],4.5,3,notes);
 assert.deepEqual([...saved],[0,2,4]);
 assert.equal(nextPulseNote(1,notes[3].time,saved,notes).id,3);
 assert.equal(nextPulseNote(0,notes[3].time,saved,notes),undefined);
});
test('针灸随时间先变亮再变暗，最亮时点击才是正好',()=>{
 const c=needleTimingConfig(false,false);
 const dark=needleTimingPhase(0,c),peak=needleTimingPhase(c.cycleMs/2,c),late=needleTimingPhase(c.cycleMs*.95,c);
 assert.ok(dark.brightness<peak.brightness);assert.ok(late.brightness<peak.brightness);
 assert.equal(dark.grade,'稍早');assert.equal(peak.grade,'正好');assert.equal(late.grade,'稍晚');
 assert.equal(peak.distanceMs,0);
});
test('针灸漏看一轮可等下一轮，不要求疯狂连点',()=>{
 const c=needleTimingConfig(false,true);
 assert.equal(needleTimingPhase(c.cycleMs*.5,c).grade,'正好');
 assert.equal(needleTimingPhase(c.cycleMs*3.5,c).grade,'正好');
 assert.equal(needleTimingPhase(c.cycleMs*3.5,c).distanceMs,0);
});
test('针灸同样偏差下保留早晚方向，不把窗口内的点击全写成对上峰值',()=>{
 const config=needleTimingConfig(false,false);
 const read=offset=>needleTimingReading(needleTimingPhase(config.cycleMs/2+offset,config));
 assert.deepEqual(read(-500),{signedTimingMs:-500,direction:'early',grade:'稍早'});
 assert.deepEqual(read(-100),{signedTimingMs:-100,direction:'early',grade:'正好'});
 assert.deepEqual(read(0),{signedTimingMs:0,direction:'center',grade:'正好'});
 assert.deepEqual(read(100),{signedTimingMs:100,direction:'late',grade:'正好'});
 assert.deepEqual(read(500),{signedTimingMs:500,direction:'late',grade:'稍晚'});
});
test('新手节奏较慢，辅助只放宽同一时机窗口，不改判定峰值',()=>{
 const normal=needleTimingConfig(false,false),beginner=needleTimingConfig(false,true),assist=needleTimingConfig(true,false);
 assert.ok(beginner.cycleMs>normal.cycleMs);assert.ok(beginner.perfectMs>normal.perfectMs);
 const t=normal.cycleMs/2+300;
 assert.notEqual(needleTimingPhase(t,normal).grade,'正好');
 assert.equal(needleTimingPhase(t,assist).grade,'正好');
 assert.equal(needleTimingPhase(normal.cycleMs/2,assist).distanceMs,0);
});

test('未采脉的复诊不推进脉诊难度，前三次实际切脉仍保持逐轨轻点',()=>{const visits=[{clues:[{id:'pulse'}]},{clues:[{id:'digest'}]},{clues:[{id:'general'}]}];assert.equal(completedPulseVisits(visits),1);assert.equal(choosePulseDifficulty(completedPulseVisits(visits),8,5),'sequential');});
