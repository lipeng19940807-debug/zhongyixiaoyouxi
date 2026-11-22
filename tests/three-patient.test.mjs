import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addClue,ask,availableCases,chooseFormula,clinicalNeedleEligibility,closePeriod,commitVisit,createGame,finishCasePlan,finishClinicalDiagnosis,parkVisit,recordClinicalDecision,recordShot,restoreSave,reviewCasePlanNote,setCasePlanTarget,startCase,startClinicalNeedle,startClinicalNeedleTiming,toggleClinicalNeedlePoint,startCasePlanDiagnosis,validateSave,visitTask} from '../qa/test-build/model.js';
import {clinicalCase,QINGHE_NEEDLE} from '../qa/test-build/clinical.js';
import {needleTimingConfig,needleTimingPhase,needleTimingReading} from '../qa/test-build/needle-timing.js';
import {followupBookingBlock,scheduleFollowup} from '../qa/test-build/care-progress.js';
import {planComparisons,planEvidence,planFeedback} from '../qa/test-build/three-patient-plan.js';
const open=(g,id)=>startCase(g,id,true);
const advanceTo=(g,day)=>{while(g.day<day)g=closePeriod(g);return g;};
const awaitCase=(g,id)=>{for(let i=0;i<31&&!availableCases(g).some(c=>c.id===id);i++)g=closePeriod(g);assert.ok(availableCases(g).some(c=>c.id===id),'患者未在31日内到访：'+id);return g;};
const askAll=(g,ids)=>ids.reduce(ask,g);
const eight={location:'里',temperature:'寒热不显',strength:'虚',yinYang:'阴证'};
const checkNotes=g=>reviewCasePlanNote(reviewCasePlanNote(g,0),1);
const qinghe=(g=createGame())=>askAll(open(g,'clinic-qinghe'),['meal-baseline','course']);
function prescription(g,pattern,method,formula){
 g=startCasePlanDiagnosis(g);
 g=recordClinicalDecision(g,{eight:{},pattern,method});
 return chooseFormula(finishClinicalDiagnosis(g),formula);
}
function observe(g,target){
 return finishCasePlan(setCasePlanTarget(g,target),'observe');
}
function finishQinghe(g=qinghe()){
 return commitVisit(prescription(g,'spleen-qi','益气健脾','B'));
}

test('沈两条真实线索可无饭后追问结案，临床针灸仍要求追问与原辨证',()=>{
 const initial=qinghe();
 assert.deepEqual(planEvidence(initial.draft).missing,[]);
 assert.match(clinicalNeedleEligibility(initial.draft),/饭后变化/);
 assert.match(clinicalNeedleEligibility(ask(initial,'digest').draft),/辨证/);
 const g=finishQinghe(initial);
 const v=g.visits[0];
 assert.equal(v.clinicalReport.matched,true);
 assert.equal(v.settlementReport,undefined);
 assert.match(v.care.basis[0],/大便/);
 assert.equal(planFeedback(v).title,'本次判断有依据');
 assert.equal(g.careTimeline.courses[0].reviewDay,11);
 assert.ok(validateSave(g));
});

test('缺证方药需要确认，评分不掩盖缺口，选择观察有独立目标和奖励',()=>{
 const g=ask(open(createGame(),'clinic-qinghe'),'meal-baseline');
 const plan=prescription(g,'spleen-qi','益气健脾','B');
 assert.throws(()=>commitVisit(plan),/待核对/);
 const committed=commitVisit(plan,undefined,true);
 assert.equal(committed.visits[0].clinicalReport.matched,false);
 assert.match(planFeedback(committed.visits[0]).detail,/病程、体力或可靠脉象/);
 assert.equal(committed.visits[0].settlementReport,undefined);
 for(const target of ['meal','energy']){
  const observed=observe(g,target);
  assert.equal(observed.visits[0].casePlan.target,target);
  assert.equal(observed.visits[0].rewards.virtue,0);
  assert.equal(observed.visits[0].income,20);
 }
});

test('三案按每日营业走到第8日, 沈观察归档并完成同一预约',()=>{
 let g=finishQinghe();
 g=scheduleFollowup(g,g.lastVisitId,7);
 assert.equal(g.careTimeline.appointments[0].dueDay,8);
 g=closePeriod(g);
 assert.equal(g.day,2);
 g=ask(open(g,'clinic-wind'),'course');
 assert.deepEqual(planEvidence(g.draft).missing,['汗出时遇风的感受']);
 g=ask(g,'general');
 assert.deepEqual(planEvidence(g.draft).missing,[]);
 g=observe(g,'wind');
 g=closePeriod(g);
 g=ask(open(g,'clinic-blood'),'daily');
 assert.deepEqual(planEvidence(g.draft).missing,['上一次经量与色泽','唇色或可靠脉象']);
 g=observe(g,'cause');
 g=advanceTo(g,8);
 assert.equal(g.day,8);
 const first=g.careTimeline.appointments[0];
 g=open(g,first.caseId);
 assert.equal(g.route,'revisit');
 assert.equal(g.careTimeline.appointments[0].status,'checked-in');
 assert.equal(planComparisons(g,g.draft).length,2);
 assert.throws(()=>finishCasePlan(g,'archive'),/两条记录/);
 g=reviewCasePlanNote(g,0);
 g=restoreSave(JSON.stringify(g));
 assert.deepEqual(g.draft.casePlan.reviewed,[0]);
 g=finishCasePlan(reviewCasePlanNote(g,1),'archive');
 assert.equal(g.visits.length,4);
 assert.equal(g.careTimeline.appointments[0].status,'completed');
 assert.equal(g.visits.at(-1).followupRecord.observationClosed,true);
 assert.ok(validateSave(g));
 assert.deepEqual(commitVisit(g),g);
 assert.equal(g.learning.entries.filter(item=>item.id==='recovery:clinic-qinghe').length,1);
});

test('旧在诊、暂存和已约沿旧规则续接，不自动挂新版病例字段',()=>{
 let g=startCase(createGame(),'clinic-qinghe');
 g=ask(g,'course');
 assert.equal(open(g,'clinic-qinghe').draft.casePlan,undefined);
 let parked=parkVisit(g);
 parked=restoreSave(JSON.stringify(parked));
 assert.equal(open(parked,'clinic-qinghe').draft.casePlan,undefined);
 const definition=clinicalCase('clinic-qinghe');
 g=askAll(g,definition.info.questions.map(q=>q.id));
 for(const clue of definition.facts.filter(f=>['observe','tongue','pulse'].includes(f.id)))g=addClue(g,clue);
 g=recordClinicalDecision(g,{eight,pattern:'spleen-qi',method:'益气健脾'});
 g=commitVisit(chooseFormula(finishClinicalDiagnosis(g),'B'));
 const v=g.visits[0];
 assert.ok(v.settlementReport);
 assert.equal(v.casePlan,undefined);
 g=scheduleFollowup(g,v.id,7);
 g=awaitCase(g,g.careTimeline.appointments[0].caseId);
 const restored=restoreSave(JSON.stringify(g));
 assert.deepEqual(restored.visits[0],JSON.parse(JSON.stringify(v)));
 const reopened=open(restored,restored.careTimeline.appointments[0].caseId);
 assert.equal(reopened.draft.casePlan,undefined);
 assert.equal(visitTask(reopened).route,'revisit');
});

test('许完成本次观察只留下一周期备注，没有新的预约或恢复奖励',()=>{
 let g=awaitCase(closePeriod(finishQinghe()),'clinic-blood');
 g=askAll(open(g,'clinic-blood'),['daily','associated']);
 const clue={id:'observe',kind:'观察',title:'面色、唇色偏淡。',detail:'确实记录到唇色。'};
 g.draft.clues.push(clue);
 g=commitVisit(prescription(g,'blood','补血调血','C'));
 const first=g.visits.at(-1);
 assert.equal(first.clinicalReport.matched,true);
 g=scheduleFollowup(g,first.id,7);
 g=awaitCase(g,g.careTimeline.appointments[0].caseId);
 g=open(g,g.careTimeline.appointments[0].caseId);
 g=finishCasePlan(checkNotes(g),'archive');
 const follow=g.visits.at(-1);
 assert.equal(follow.casePlan.partial,true);
 assert.equal(follow.rewards.virtue,1);
 assert.equal(g.careTimeline.appointments[0].status,'completed');
 assert.match(followupBookingBlock(g,follow),/无需再次约诊/);
 assert.match(planFeedback(follow).detail,/待下一周期/);
 assert.equal(g.careTimeline.appointments.length,1);
 assert.ok(restoreSave(JSON.stringify(g)));
});

test('沈新版入口保留三穴针灸结算与原复诊，耗材只扣一次',()=>{
 let g=ask(qinghe(),'digest');
 g=startCasePlanDiagnosis(g);
 g=recordClinicalDecision(g,{eight,pattern:'spleen-qi',method:'益气健脾'});
 g=finishClinicalDiagnosis(g);
 g=startClinicalNeedle(g);
 for(const id of QINGHE_NEEDLE.points)g=toggleClinicalNeedlePoint(g,id);
 g=startClinicalNeedleTiming(g);
 const timing=needleTimingPhase(1600,needleTimingConfig(false,true));
 for(const target of g.draft.targets)g=recordShot(g,{id:g.draft.id+'-'+target,target,error:timing.distanceMs/40,timingMs:Math.round(timing.distanceMs),...needleTimingReading(timing)});
 g=commitVisit(g);
 const v=g.visits[0];
 assert.equal(v.casePlan,undefined);
 assert.equal(v.clinicalReport.needle.points.length,3);
 assert.equal(g.stock.needle,0);
 assert.deepEqual(commitVisit(g),g);
 assert.equal(g.careTimeline.courses.length,0);
 g=scheduleFollowup(g,v.id,7);
 g=awaitCase(g,g.careTimeline.appointments[0].caseId);
 assert.equal(open(g,g.careTimeline.appointments[0].caseId).draft.casePlan,undefined);
});

test('顾的未完全恢复手记分开记录退热和汗风，可追踪继续核对的目标',()=>{
 let g=closePeriod(finishQinghe());
 g=observe(ask(open(g,'clinic-wind'),'course'),'wind');
 g=scheduleFollowup(g,g.lastVisitId,7);
 g=awaitCase(g,g.careTimeline.appointments[0].caseId);
 g=open(g,g.careTimeline.appointments[0].caseId);
 assert.match(planComparisons(g,g.draft)[0].after,/发热少些/);
 assert.match(planComparisons(g,g.draft)[1].after,/这一组还没好转/);
 g=finishCasePlan(setCasePlanTarget(checkNotes(g),'weather'),'observe');
 assert.equal(g.visits.at(-1).casePlan.target,'weather');
 assert.match(planFeedback(g.visits.at(-1)).detail,/汗出与遇风/);
 assert.equal(g.visits.at(-1).rewards.virtue,0);
 assert.ok(restoreSave(JSON.stringify(g)));
});

test('完成当日第一位后原第二位仍候诊，刷新后保持',()=>{
 let g=closePeriod(finishQinghe());g.xp=80;const before=availableCases(g).map(c=>c.id);assert.deepEqual(before,['clinic-wind','clinic-blood']);
 g=observe(ask(open(g,before[0]),'course'),'wind');const after=availableCases(g).map(c=>c.id);assert.deepEqual(after,[before[1]]);
 const restored=restoreSave(JSON.stringify(g));assert.ok(restored);assert.deepEqual(availableCases(restored).map(c=>c.id),after);assert.equal(restored.visits.at(-1).caseId,before[0]);
});

test('第3日真实完成第一位后原第二位仍可接诊并可恢复',()=>{
 let g=advanceTo(finishQinghe(),3);g.xp=80;const ids=availableCases(g).map(c=>c.id);assert.equal(ids.length,2);assert.ok(ids.includes('clinic-wind'));assert.ok(ids.includes('clinic-blood'));
 const first=ids[0],second=ids[1];g=first==='clinic-wind'?observe(ask(open(g,first),'course'),'wind'):observe(ask(open(g,first),'daily'),'cause');
 assert.deepEqual(availableCases(g).map(c=>c.id),[second]);g=restoreSave(JSON.stringify(g));assert.ok(g);assert.deepEqual(availableCases(g).map(c=>c.id),[second]);g=open(g,second);assert.equal(g.draft.caseId,second);
});
