import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
const base='qa/legacy-pulse70/';
function read(x){const raw=fs.readFileSync(base+x+'.json','utf8');return [JSON.parse(raw),m.restoreSave(raw)];}
const quoteFields=g=>g.draft.clues.filter(c=>c.id==='chief'||c.id.startsWith('story-note-'));
for(const fixture of ['tcm69-old-pulse-ready','tcm69-old-pulse-running','old-finished-pulse'])
test(fixture+' 用户主动跨越旧脉诊、退出候诊留档、不会提前归档或给奖',()=>{
 const [old,g]=read(fixture),expected=fixture==='old-finished-pulse'?'pulseResult':'pulseReady';
 assert.equal(m.retiredStoryPulsePhase(g),expected);assert.deepEqual(g.visits,old.visits);
 const parked=m.restoreSave(JSON.stringify(m.parkVisit(g)));assert.equal(parked.draft,null);
 assert.deepEqual(parked.parkedDrafts[g.draft.caseId],g.draft);
 assert.deepEqual(m.availableCases(parked),m.availableCases(g));
 let resumed=m.startPlayableCase(parked,g.draft.caseId);assert.equal(m.retiredStoryPulsePhase(resumed),expected);
 const next=m.continueRetiredStoryPulse(resumed);
 assert.equal(next.route,'diagnose');assert.equal(next.draft.caseId,g.draft.caseId);
 assert.equal(next.draft.storyProgress.pulseSegments,g.draft.storyProgress.pulseSegments);
 assert.deepEqual([next.draft.pulseElapsed,next.draft.pulseHits,next.draft.pulseSampleIds],[old.draft.pulseElapsed,old.draft.pulseHits,old.draft.pulseSampleIds]);
 assert.deepEqual(quoteFields(next),quoteFields(g));assert.deepEqual(next.visits,old.visits);
 assert.equal(m.continueRetiredStoryPulse(next),next);
 assert.equal(m.advanceStoryClinic(next,{type:'archive'}),next);
 const done=m.advanceStoryClinic(m.advanceStoryClinic(next,{type:'evidence',index:0}),{type:'archive'});
 assert.equal(done.visits.length,old.visits.length+1);
 assert.equal(done.visits.at(-1).caseId,'story-jiang-fu');assert.deepEqual(done.visits.slice(0,-1),old.visits);
 assert.deepEqual([done.cash,done.xp,done.virtue,done.ledger],[old.cash,old.xp,old.virtue,old.ledger]);
 assert.equal(m.advanceStoryClinic(done,{type:'archive'}),done);
 assert.equal(m.followupAppointments(done).length,0);
 const nextIds=m.availableCases(done).map(x=>x.id);
 assert.ok(nextIds.every(id=>m.ACTIVE_STORY_CASES.some(c=>c.id===id)));assert.ok(nextIds.length<=1);
});
test('首位原版患者继续诊脉，兼容分支不能绕过必要步骤',()=>{
 const [old,g]=read('original-qinghe-pulse');assert.equal(g.draft.caseId,'clinic-qinghe');assert.equal(m.guidedExamTask(g).route,'pulseReady');
 assert.equal(m.retiredStoryPulsePhase(g),undefined);assert.equal(m.continueRetiredStoryPulse(g),g);
 const pulse=m.finishDiagnosticPulse(m.navigate(g,'pulse'),0);assert.equal(pulse.route,'pulseResult');
 assert.equal(m.recordGuidedPulseResult(pulse).route,'diagnose');
});
