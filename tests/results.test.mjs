import test from 'node:test';
import assert from 'node:assert/strict';
import {authoredPulseFindings,pulseResultView,PULSE_DIMENSIONS} from '../src/game/pulse-findings.ts';
import {treatmentAmounts,treatmentOutcome} from '../src/game/treatment-result.ts';

test('authored pulse mapping is case-specific, not a fixed 沉/细 mock',()=>{
 assert.deepEqual(authoredPulseFindings('脉虚弱。').map(x=>x.id),['force']);
 assert.deepEqual(authoredPulseFindings('脉浮缓。').map(x=>x.id),['position','rate']);
 assert.deepEqual(authoredPulseFindings('脉细数。').map(x=>x.id),['rate','width']);
 assert.deepEqual(authoredPulseFindings('脉滑有力。').map(x=>x.id),['force','flow']);
 assert.ok(!authoredPulseFindings('脉虚弱。').some(x=>x.value==='沉'));
});

test('clarity controls how many authored findings are visible',()=>{
 const clear=pulseResultView('脉浮缓。',9);
 assert.equal(clear.visible.length,2);
 assert.equal(clear.remaining,PULSE_DIMENSIONS.length-2);
 const partial=pulseResultView('脉浮缓。',7);
 assert.equal(partial.visible.length,1);
 assert.equal(partial.usable,false);
 const blurred=pulseResultView('脉浮缓。',3);
 assert.equal(blurred.visible.length,0);
 assert.match(blurred.summary,/未看清/);
});

test('locked dimensions never expose their value in the result view',()=>{
 const view=pulseResultView('脉虚弱。',9);
 assert.equal(view.visible.length,1);
 assert.equal(view.remaining,7);
 const visibleIds=new Set(view.visible.map(x=>x.id));
 for(const item of PULSE_DIMENSIONS)if(!visibleIds.has(item.id))assert.ok(!view.visible.some(x=>x.id===item.id));
 assert.match(view.summary,/其余维度尚待辨识/);
});

test('treatment labels map to the sealed state instead of a fixed success',()=>{
 assert.equal(treatmentOutcome('recovered').title,'有所好转');
 assert.equal(treatmentOutcome('partial').title,'有改善方向');
 assert.equal(treatmentOutcome('uncertain').title,'尚未确认好转');
 assert.equal(treatmentOutcome('needle').title,'针灸记录已收好');
 assert.notEqual(treatmentOutcome('uncertain').tone,'positive');
});

test('amounts are projected from the visit, including zero virtue',()=>{
 const visit={income:40,rewards:{virtue:0,insight:8},care:{fee:{choice:'standard'}}};
 const amounts=treatmentAmounts(visit);
 assert.equal(amounts.incomeLabel,'+40 文');
 assert.equal(amounts.virtueLabel,'+0');
 assert.equal(amounts.virtueNote,'本次未新增');
 assert.equal(amounts.insightLabel,'+8');
 const waived={income:0,rewards:{virtue:3,insight:10},care:{fee:{choice:'waived'}}};
 assert.equal(treatmentAmounts(waived).incomeLabel,'0 文');
 assert.equal(treatmentAmounts(waived).virtueLabel,'+3');
 assert.equal(treatmentAmounts(waived).virtueNote,'已入账');
 const negative={income:0,rewards:{virtue:-2,insight:0},care:{fee:{choice:'standard'}}};
 assert.equal(treatmentAmounts(negative).virtueLabel,'-2');
 assert.equal(treatmentAmounts(negative).virtueNote,'已扣除');
 assert.equal(treatmentAmounts(waived).feeNote,'本次免诊金');
});
