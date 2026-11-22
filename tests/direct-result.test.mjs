import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../qa/test-build/model.js';
import {clinicalCase,AXES} from '../qa/test-build/clinical.js';
import {coursePreview,scheduleFollowup,setAppointmentDraft} from '../qa/test-build/care-progress.js';
import {directTreatmentSummary} from '../src/game/treatment-result.ts';

const {
 addClue,ask,availableCases,buyPrescriptionShortage,chooseFormula,closePeriod,commitVisit,
 completeRead,createGame,finishCasePlan,finishClinicalDiagnosis,getBook,level,openDream,
 purchaseBook,recordClinicalDecision,restoreSave,reviewCasePlanNote,setCasePlanTarget,
 startCase,startCasePlanDiagnosis,startLesson,unlockReading,useDirectResults,validateSave
}=model;

function initialQinghe(g=useDirectResults(createGame())){
 return ask(ask(startCase(g,'clinic-qinghe',true),'meal-baseline'),'course');
}
function prescription(g,pattern,method,formula){
 const c=clinicalCase(g.draft.caseId);
 for(const fact of c.facts)g=addClue(g,fact);
 g=startCasePlanDiagnosis(g);
 g=recordClinicalDecision(g,{eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),pattern,method});
 g=chooseFormula(finishClinicalDiagnosis(g),formula);
 return commitVisit(buyPrescriptionShortage(g,'direct-test-stock-'+g.draft.id));
}
function qinghe(g){
 return prescription(initialQinghe(g),'spleen-qi','益气健脾','B');
}
function takeOldRoute(g,id){
 const c=clinicalCase(id);
 g=startCase(g,id);
 for(const q of c.info.questions)g=ask(g,q.id);
 for(const clue of c.facts.filter(f=>['observe','tongue','pulse'].includes(f.id)))g=addClue(g,clue);
 const decision={eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),pattern:c.patterns[0],method:c.methods[0]};
 g=chooseFormula(finishClinicalDiagnosis(recordClinicalDecision(g,decision)),c.rules[0].formula);
 return commitVisit(buyPrescriptionShortage(g,'direct-old-route-'+id));
}
const read=(g,id,index)=>completeRead(unlockReading(g,id,index),getBook(id).units[index].correct);

test('新三病例结案直接封存，可继续候诊，无预约且奖励不重发',()=>{
 let g=qinghe();
 const first=g.visits[0],preview=coursePreview(g,first);
 assert.equal(first.directResult,true);
 assert.equal(first.rewards.insight,10);
 assert.equal(preview.state,'recovered');
 assert.match(directTreatmentSummary(first,preview.state,preview.goals).result,/食欲、活动耐受改善 100%.*第 3 个游戏日见效，8 个游戏日完全恢复/);
 assert.throws(()=>scheduleFollowup(g,first.id,7),/直接结案/);
 assert.throws(()=>setAppointmentDraft(g,first.id,7),/直接结案/);
 g=closePeriod(g);
 g=ask(ask(startCase(g,'clinic-wind',true),'general'),'course');
 g=prescription(g,'wind-cold-def','解肌发表，调和营卫','guizhi');
 g=closePeriod(g);
 g=ask(startCase(g,'clinic-blood',true),'daily');
 g=finishCasePlan(setCasePlanTarget(g,'daily'),'observe');
 const fresh=restoreSave(JSON.stringify(g));
 assert.ok(validateSave(fresh));
 assert.deepEqual(fresh.visits.map(v=>v.directResult),[true,true,true]);
 assert.equal(fresh.careTimeline.appointments.length,0);
 assert.equal(commitVisit(fresh),fresh);
 assert.match(directTreatmentSummary(fresh.visits.at(-1),'observe',[]).title,/未用药 · 记录已归档/);
});

test('升级前未约旧案不变且不能新约，升级前已确认预约可改期并正常到诊归档',()=>{
 const old=qinghe(createGame()),original=old.visits[0];
 const unloaded=useDirectResults(restoreSave(JSON.stringify(old)));
 assert.deepEqual(unloaded.visits[0],JSON.parse(JSON.stringify(original)));
 assert.throws(()=>scheduleFollowup(unloaded,original.id,7),/此前已经确认/);
 assert.throws(()=>setAppointmentDraft(unloaded,original.id,7),/此前已经确认/);
 let g=useDirectResults(restoreSave(JSON.stringify(scheduleFollowup(old,original.id,7))));
 const appointment=g.careTimeline.appointments[0];
 g=scheduleFollowup(g,original.id,8);
 assert.equal(g.careTimeline.appointments[0].id,appointment.id);
 assert.equal(g.careTimeline.appointments[0].dueDay,9);
 while(g.day<9)g=closePeriod(g);
 assert.equal(g.day,9);
 g=startCase(g,appointment.caseId,true);
 assert.equal(g.route,'revisit');
 g=finishCasePlan(reviewCasePlanNote(reviewCasePlanNote(g,0),1),'archive');
 assert.equal(g.careTimeline.appointments[0].status,'completed');
 assert.equal(g.visits.at(-1).directResult,true);
 assert.equal(g.visits.at(-1).followupRecord.observationClosed,true);
 assert.deepEqual(g.visits[0],JSON.parse(JSON.stringify(original)));
 assert.throws(()=>scheduleFollowup(g,g.lastVisitId,7),/直接结案/);
});

test('非前三病例也直接结案，旧来信医德和研读能到达三级与进阶患者',()=>{
 let g=qinghe();
 g=closePeriod(g);
 g=ask(ask(startCase(g,'clinic-wind',true),'general'),'course');
 g=prescription(g,'wind-cold-def','解肌发表，调和营卫','guizhi');
 g=closePeriod(g);
 g=ask(startCase(g,'clinic-blood',true),'daily');
 g=finishCasePlan(setCasePlanTarget(g,'daily'),'observe');
 g=purchaseBook(g,'neijing');
 g=read(read(g,'neijing',0),'neijing',1);
 assert.equal(level(g),2);
 while(g.day<11)g=closePeriod(g);
 assert.equal(g.day,11);
 assert.equal(g.careTimeline.appointments.length,0);
 assert.equal(g.learning.virtue,3);
 assert.equal(g.careTimeline.messages.find(m=>m.root==='clinic-qinghe').kind,'recovered');
 assert.equal(openDream(g,'pulse','trial').learning.virtue,3);
 assert.equal(startLesson(g,'cheng').learning.virtue,1);
 g=takeOldRoute(g,'clinic-food');
 assert.equal(g.visits.at(-1).directResult,true);
 assert.throws(()=>scheduleFollowup(g,g.lastVisitId,7),/直接结案/);
 g=takeOldRoute(g,'clinic-qiblood');
 g=read(g,'neijing',2);
 g=purchaseBook(g,'shanghan');
 g=read(g,'shanghan',0);
 assert.equal(level(g),3);
 assert.equal(g.learning.claimed.filter(id=>id==='recovery:clinic-qinghe').length,1);
 g=closePeriod(g);
 assert.ok(availableCases(g).some(c=>c.id==='clinic-yin'));
 g=closePeriod(g);
 assert.ok(availableCases(g).some(c=>c.id==='clinic-stiff'));
});

test('缺证方药保留评分缺口，正确处方仍按本例完整效果推演',()=>{
 let g=ask(startCase(closePeriod(qinghe()),'clinic-wind',true),'course');
 g=recordClinicalDecision(startCasePlanDiagnosis(g),{eight:{},pattern:'wind-cold-def',method:'解肌发表，调和营卫'});
 g=chooseFormula(finishClinicalDiagnosis(g),'guizhi');
 g=buyPrescriptionShortage(g,'direct-test-missing');
 assert.throws(()=>commitVisit(g),/还有重要线索/);
 const v=commitVisit(g,undefined,true).visits.at(-1);
 const summary=directTreatmentSummary(v,'partial',[]);
 assert.match(summary.title,/治疗有效/);
 assert.ok(v.clinicalReport.missing.includes('汗出时遇风的感受'));
 assert.match(summary.result,/完全恢复/);
 assert.equal(v.simulation.outcome,'recovered');
 assert.equal(v.rewards.virtue,0); // This legacy directResults fixture keeps deferred care rewards.
 assert.ok(v.settlementReport.total<100);
});

test('有候诊时结果页进入日结核对不扣钱、不推进，返回后仍可接诊',()=>{
 let g=closePeriod(qinghe());g.xp=80;
 g=prescription(ask(ask(startCase(g,'clinic-wind',true),'general'),'course'),'wind-cold-def','解肌发表，调和营卫','guizhi');
 const waiting=availableCases(g);assert.ok(waiting.length>0);
 const before={day:g.day,cash:g.cash,period:g.period,visits:structuredClone(g.visits),ledger:structuredClone(g.ledger)};
 const review=model.navigate(g,'closeDay');
 assert.equal(review.day,before.day);assert.equal(review.cash,before.cash);assert.equal(review.period,before.period);
 assert.deepEqual(review.visits,before.visits);assert.deepEqual(review.ledger,before.ledger);
 const cancelled=model.navigate(review,'home');
 assert.equal(cancelled.day,before.day);assert.equal(cancelled.cash,before.cash);
 assert.ok(availableCases(cancelled).some(c=>c.id===waiting[0].id));
 const next=startCase(cancelled,waiting[0].id,true);assert.equal(next.draft.caseId,waiting[0].id);
});
