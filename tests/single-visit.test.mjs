import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {scheduleFollowup,processCareEvents} from '../qa/test-build/care-progress.js';
import {clinicalCase,AXES} from '../qa/test-build/clinical.js';
function complete(single=false){let g=m.createGame();g.cash=1000;g=m.startCase(g,'clinic-qinghe');if(single)g=m.useSingleVisitResults(g);const c=clinicalCase('clinic-qinghe');for(const f of c.facts)g=m.addClue(g,f);g.draft.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};g=m.chooseFormula(g,c.rules[0].formula);return m.commitVisit(m.buyPrescriptionShortage(g,'single-stock'));}
test('单次结案立即发反馈及原恢复额度一次，等待/刷新不重复领取',()=>{
 const g=complete(true),v=g.visits.at(-1);assert.equal(v.directResult,true);assert.equal(v.rewards.virtue,3);assert.equal(g.learning.virtue,3);assert.ok(g.careTimeline.courses.every(c=>c.processed));assert.ok(m.validateSave(g));assert.equal(m.commitVisit(g),g);
 const n=m.useSingleVisitResults(m.restoreSave(JSON.stringify(g)));processCareEvents(n,99);assert.equal(n.learning.virtue,3);assert.equal(n.careTimeline.messages.length,0);assert.deepEqual(n.visits,JSON.parse(JSON.stringify(g.visits)));assert.deepEqual(m.followupAppointments(n),[]);
});
test('旧预约不再到诊、原病案/奖励/预约不删除，未生成的回访不再处理',()=>{
 let old=complete(),v=old.visits.at(-1);old=scheduleFollowup(old,v.id,7);old.day=8;old.dailyQueue={day:8,ids:[old.careTimeline.appointments[0].caseId],limit:1};const snapshot=structuredClone(old);let g=m.useSingleVisitResults(m.restoreSave(JSON.stringify(old)));assert.deepEqual(g.visits,JSON.parse(JSON.stringify(snapshot.visits)));assert.deepEqual(g.careTimeline.appointments,snapshot.careTimeline.appointments);assert.deepEqual(g.learning,snapshot.learning);assert.equal(g.dailyQueue,undefined);assert.deepEqual(m.followupAppointments(g),[]);assert.ok(!m.availableCases(g).some(c=>c.id.startsWith('follow-')));assert.throws(()=>scheduleFollowup(g,v.id,7),/无需预约/);processCareEvents(g,99);const virtue=g.learning.virtue;assert.equal(virtue,snapshot.learning.virtue);processCareEvents(g,99);assert.equal(g.learning.virtue,virtue);assert.deepEqual(g.careTimeline.messages,snapshot.careTimeline.messages);assert.ok(m.validateSave(g));assert.ok(m.restoreSave(JSON.stringify(g)));
});
test('已经开始/暂存的旧复诊草稿原样保留但不再接诊',()=>{
 let old=complete();old=scheduleFollowup(old,old.visits.at(-1).id,7);
 const a=old.careTimeline.appointments[0];old.day=a.dueDay;old=m.startCase(old,a.caseId);const draft=JSON.parse(JSON.stringify(old.draft));let g=m.useSingleVisitResults(m.restoreSave(JSON.stringify(old)));assert.equal(g.draft,null);assert.deepEqual(g.parkedDrafts[draft.caseId],draft);assert.ok(!m.availableCases(g).some(c=>c.id===draft.caseId));g=m.parkVisit(g);const parked=JSON.parse(JSON.stringify(g.parkedDrafts));g=m.useSingleVisitResults(m.restoreSave(JSON.stringify(g)));assert.deepEqual(g.parkedDrafts,parked);assert.deepEqual(m.followupAppointments(g),[]);assert.ok(m.validateSave(g));
});
