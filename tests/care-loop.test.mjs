import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import * as care from '../qa/test-build/care-progress.js';
import * as te from '../qa/test-build/treatment-evaluation.js';
import {clinicalCase,AXES,DIGEST_RECHECK_CASE} from '../qa/test-build/clinical.js';
import {clinicalGuidance} from '../qa/test-build/clinical-guidance.js';
function prepared(id='clinic-qinghe'){let g=m.createGame();delete g.learning;g=m.startCase(g,'clinic-qinghe');g.period=4;g.day=38;g.cash=1000;const c=clinicalCase(id);g.draft.caseId=id;g.draft.id='visit-'+id;g.selectedCase=id;g.draft.clues=[{id:'chief',kind:'自述',title:c.info.quote,detail:'本次原始主诉'}];for(const f of c.facts)g=m.addClue(g,f);g.draft.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};g=m.chooseFormula(g,c.rules[0].formula);return g;}
function complete(id='clinic-qinghe',change){let g=prepared(id);if(change)g=change(g);g=m.buyPrescriptionShortage(g,'care-test-stock');return m.commitVisit(g);}
const last=g=>g.visits.at(-1);
const advanceTo=(g,day)=>{while(g.day<day)g=m.closePeriod(g);return g;};
test('唐晚晴复诊新增独立饭后日记，改约及刷新保持分支，修订不回写初诊',()=>{
 let g=complete('clinic-qizhi',g=>{
  g.draft.clues=g.draft.clues.filter(f=>f.id!=='digest');
  g.draft.clinical={...g.draft.clinical,eight:{...g.draft.clinical.eight,strength:'虚'},pattern:'spleen-qi',method:'益气健脾'};
  return m.chooseFormula(g,'B');
 });
 const initial=JSON.parse(JSON.stringify(last(g)));
 assert.equal(initial.clinicalReport.matched,false);
 g=care.scheduleFollowup(g,initial.id,14);
 assert.equal(g.careTimeline.appointments[0].caseId,DIGEST_RECHECK_CASE);
 g=m.restoreSave(JSON.stringify(g));
 assert.ok(g);
 g=care.scheduleFollowup(g,initial.id,7);
 assert.equal(g.careTimeline.appointments[0].caseId,DIGEST_RECHECK_CASE);
 g=advanceTo(g,45);
 assert.ok(m.availableCases(g).some(c=>c.id===DIGEST_RECHECK_CASE));
 g=m.startCase(g,DIGEST_RECHECK_CASE);
 assert.equal(g.draft.previousVisitId,initial.id);
 assert.equal(g.draft.clinical.pattern,'');
 const newCase=clinicalCase(DIGEST_RECHECK_CASE);
 const oldDigest=clinicalCase('clinic-qizhi').facts.find(f=>f.id==='digest');
 const newDigest=newCase.facts.find(f=>f.id==='digest');
 assert.notEqual(newDigest.title,oldDigest.title);
 for(const q of newCase.info.questions)g=m.ask(g,q.id);
 assert.deepEqual(clinicalGuidance(DIGEST_RECHECK_CASE,g.draft.clues).comparison.patterns,['qi-stagnation']);
 assert.equal(clinicalGuidance(DIGEST_RECHECK_CASE,g.draft.clues.map(f=>f.id==='digest'?oldDigest:f)).comparison.meal.recorded,false);
 g.draft.followupOutcome='unchanged';
 for(const clue of newCase.facts.filter(f=>['observe','tongue','pulse'].includes(f.id)))g=m.addClue(g,clue);
 g=m.recordClinicalDecision(g,{eight:Object.fromEntries(AXES.map(a=>[a.id,newCase.eight[a.id][0]])),pattern:'qi-stagnation',method:newCase.methods[0]});
 g=m.chooseFormula(g,'yigong');
 g=m.buyPrescriptionShortage(g,'recheck-stock');
 g=m.restoreSave(JSON.stringify(m.commitVisit(g)));
 assert.ok(g);
 assert.deepEqual(g.visits[0],initial);
 assert.equal(last(g).clinical.pattern,'qi-stagnation');
 assert.equal(last(g).clinicalReport.matched,true);
 assert.equal(last(g).followupRecord.expected,'unchanged');
 assert.ok(last(g).clues.some(f=>f.title===newDigest.title));
 assert.equal(g.careTimeline.appointments[0].status,'completed');
});
test('五方与最多两项有据推荐，伪造同ID事实不能解锁',()=>{const g=prepared('clinic-qizhi');assert.equal(te.formulaCandidates(g.draft.caseId).length,5);assert.deepEqual(te.recommendedFormulas(g.draft.caseId,g.draft.clues),['yigong','B']);g.draft.clues=g.draft.clues.map(f=>f.id==='pulse'?{...f,title:'猜测脉虚弱'}:f);assert.deepEqual(te.recommendedFormulas(g.draft.caseId,g.draft.clues),[]);});
test('每克即时评估：陈皮2待核对，3/4/6同为可接受；性味不变',()=>{let g=m.chooseFormula(prepared('clinic-qizhi'),'B');g=m.setHerbGrams(g,'chenpi',2);const low=te.treatmentEvaluation(g.draft,'chenpi');assert.equal(low.doseState,'low');assert.equal(low.matched,false);for(const n of [3,4,6]){g=m.setHerbGrams(g,'chenpi',n);const e=te.treatmentEvaluation(g.draft,'chenpi');assert.equal(e.doseState,'fit');assert.equal(e.matched,true);assert.equal(e.properties.text,low.properties.text);}assert.equal(m.recipeWeight(g.draft.recipe),39);});
test('切换方剂保留各自加减草稿；基础恢复仍为显式操作',()=>{let g=m.chooseFormula(prepared('clinic-qizhi'),'B',true);g=m.setHerbGrams(g,'chenpi',4);g=m.chooseFormula(g,'yigong',true);g=m.setHerbGrams(g,'renshen',10);g=m.chooseFormula(g,'B',true);assert.equal(g.draft.recipe.chenpi,4);assert.equal(g.draft.recipe.renshen,9);assert.deepEqual(m.restoreSave(JSON.stringify(g)).draft,JSON.parse(JSON.stringify(g.draft)));assert.equal(m.chooseFormula(g,'B').draft.recipe.chenpi,0);});
test('结案冻结100分，多解同分，新局缺关键事实按实际扣分，关键药味漏掉即使高分也待核对',()=>{const one=complete('clinic-qizhi'),two=complete('clinic-qizhi',g=>m.setHerbGrams(m.chooseFormula(g,'B'),'chenpi',4));assert.equal(last(one).settlementReport.total,100);assert.equal(last(two).settlementReport.total,100);const missing=complete('clinic-qizhi',g=>{g.draft.clues=g.draft.clues.filter(f=>f.id!=='pulse');return g;});assert.equal(last(missing).settlementReport.total,97);assert.equal(last(missing).settlementReport.matched,false);const partial=complete('clinic-qizhi',g=>m.setHerbGrams(g,'chenpi',0));assert.ok(last(partial).settlementReport.total>80);assert.equal(last(partial).settlementReport.matched,false);assert.equal(m.restoreSave(JSON.stringify(two)).visits[0].settlementReport.total,100);assert.deepEqual(m.commitVisit(two),two);});
test('协商7～30日含自选10日，确认不跳日、不扣费、不多结案；修改同约不复制',()=>{let g=complete(),v=last(g),snapshot=structuredClone(g);for(const n of [6,31,7.5])assert.throws(()=>care.scheduleFollowup(g,v.id,n),/7～30/);g=care.setAppointmentDraft(g,v.id,10);assert.equal(g.careTimeline.appointments.length,0);assert.equal(g.day,snapshot.day);g=care.scheduleFollowup(g,v.id,10);assert.equal(g.careTimeline.appointments[0].dueDay,48);assert.equal(g.cash,snapshot.cash);assert.deepEqual(g.visits,snapshot.visits);assert.equal(care.scheduleFollowup(g,v.id,10),g);g=care.scheduleFollowup(g,v.id,30);assert.equal(g.careTimeline.appointments.length,1);assert.equal(g.careTimeline.appointments[0].dueDay,68);assert.ok(m.validateSave(g));});
test('每日推进到约期当天，逐日收费且到期复诊占候诊名额',()=>{let g=care.scheduleFollowup(complete('clinic-blood'), 'visit-clinic-blood',7);const cash=g.cash,period=g.period;g=advanceTo(g,45);assert.equal(g.day,45);assert.equal(m.followupAppointments(g)[0].dueDay,45);assert.equal(g.cash,cash-28);assert.equal(g.period,period+7);assert.equal(g.careTimeline.pendingAdvance,undefined);assert.ok(m.availableCases(g).some(c=>c.id.startsWith('follow-')));assert.ok(m.availableCases(g).length<=2);assert.ok(m.validateSave(g));});
test('恢复是新的定日回访，取消未开始预约/移出候诊；读信和重复推进不重复奖励',()=>{let g=complete('clinic-qizhi');const initial=m.createGame().learning;g.learning=initial;g=care.scheduleFollowup(g,last(g).id,14);assert.equal(g.learning.virtue,0);g=advanceTo(g,48);assert.equal(g.day,48);assert.equal(g.careTimeline.messages[0].kind,'recovered');assert.equal(g.careTimeline.appointments[0].status,'cancelled-recovered');assert.equal(m.followupAppointments(g).length,0);assert.equal(g.learning.virtue,3);const raw=JSON.stringify(g);g=care.openPatientMessage(g);assert.equal(g.learning.virtue,3);care.processCareEvents(g,g.day);assert.equal(g.careTimeline.messages.length,1);assert.equal(g.learning.virtue,3);assert.equal(g.careTimeline.messages[0].read,true);assert.equal(last(g).rewards?.virtue??0,0);assert.ok(m.restoreSave(raw));assert.ok(m.validateSave(g));assert.throws(()=>care.scheduleFollowup(g,last(g).id,14),/恢复/);});
test('部分改善不取消预约；已经到诊或暂存的患者不被晚信清掉',()=>{let g=care.scheduleFollowup(complete('clinic-blood'),'visit-clinic-blood',21);while(g.day<52)g=m.closePeriod(g);assert.equal(g.careTimeline.messages[0].kind,'partial');assert.equal(g.careTimeline.appointments[0].status,'scheduled');let n=care.scheduleFollowup(complete('clinic-qizhi'),'visit-clinic-qizhi',7);n=advanceTo(n,45);const id=m.followupAppointments(n)[0].caseId;n=m.startCase(n,id);n=m.parkVisit(n);const draft=structuredClone(n.parkedDrafts[id]);n=advanceTo(n,48);assert.equal(n.careTimeline.messages[0].kind,'partial');assert.deepEqual(n.parkedDrafts[id],draft);assert.ok(m.availableCases(n).some(c=>c.id===id));});
test('旧档未开始的固定5日复诊变为待协商，已开诊保留，旧案不补分/消息',()=>{let g=complete();delete g.careTimeline;delete g.visits[0].settlementReport;const before=JSON.parse(JSON.stringify(g.visits)),old=m.followupAppointments(g)[0];assert.equal(old.dueDay,last(g).day+5);const restored=m.restoreSave(JSON.stringify(g));assert.deepEqual(restored.visits,before);assert.equal(m.followupAppointments(restored).length,0);assert.deepEqual(restored.careTimeline,care.newCareTimeline());g=advanceTo(g,old.dueDay);g=m.startCase(g,old.caseId);const d=JSON.parse(JSON.stringify(g.draft)),n=m.restoreSave(JSON.stringify(g));assert.deepEqual(n.draft,d);assert.ok(m.availableCases(n).some(c=>c.id===d.caseId));});
test('新预约与评分严格校验，写失败保留旧主档且旧版迁移原档留备份',()=>{const g=care.scheduleFollowup(complete(),'visit-clinic-qinghe',14),bad=structuredClone(g);bad.careTimeline.appointments[0].days=6;assert.equal(m.validateSave(bad),false);const score=structuredClone(g);score.visits[0].settlementReport.total=99;assert.equal(m.validateSave(score),false);const legacy=structuredClone(g);delete legacy.careTimeline;const raw=JSON.stringify(legacy),map=new Map([[m.SAVE_KEY,raw]]),storage={getItem:k=>map.get(k)??null,setItem(k,v){if(k===m.SAVE_KEY)throw Error('quota');map.set(k,v);}};assert.throws(()=>m.saveGame(storage,g,raw),/quota/);assert.equal(map.get(m.SAVE_KEY),raw);assert.equal(map.get(m.SAVE_KEY+'-before-care-loop-v1'),raw);assert.ok(m.restoreSave(map.get(m.BACKUP_KEY)));});
function bloodFollowup(){
 let g=complete('clinic-blood');g.learning=m.createGame().learning;
 g=care.scheduleFollowup(g,last(g).id,14);
 g=care.scheduleFollowup(g,last(g).id,7);
 g=advanceTo(g,45);
 const {caseId}=m.followupAppointments(g)[0],c=clinicalCase(caseId);
 g=m.startCase(g,caseId);
 for(const question of c.info.questions)g=m.ask(g,question.id);
 g.draft.followupOutcome='improved';
 g=m.recordClinicalDecision(g,{eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]});
 return m.finishClinicalDiagnosis(g);
}
test('许知夏核对改善后以观察结案，医德和预约只写一次，经量仍待核对',()=>{
 const before=bloodFollowup(),id=before.draft.id,appointment=before.careTimeline.appointments[0];
 assert.equal(before.draft.route,null);
 assert.equal(m.visitTask(before).label,'确认观察安排');
 assert.equal(m.canConcludeFollowupWithObservation(before),true);
 const g=m.commitVisit(before,'observe'),v=last(g);
 assert.equal(v.route,'observe');
 assert.equal(v.followupRecord.verified,true);
 assert.equal(v.followupRecord.observationClosed,true);
 assert.match(v.followupRecord.comparisons[1].after,/经量变化仍待下一周期核对/);
 assert.equal(care.verifiedRecovery(v),false);
 assert.equal(g.cash,before.cash+20);
 assert.deepEqual(g.stock,before.stock);
 assert.deepEqual(v.rewards,{insight:10,virtue:1,experience:0});
 assert.equal(g.learning.virtue,before.learning.virtue+1);
 assert.equal(g.learning.insight,before.learning.insight+10);
 assert.equal(g.learning.entries.filter(e=>e.id==='observation-closure:'+id).length,1);
 assert.equal(g.ledger.filter(e=>e.id===id).length,1);
 assert.equal(g.visits.length,before.visits.length+1);
 assert.deepEqual(g.visits[0],before.visits[0]);
 assert.deepEqual(g.careTimeline.courses,before.careTimeline.courses);
 assert.deepEqual(g.careTimeline.appointments,[{...appointment,status:'completed'}]);
 assert.deepEqual(m.followupAppointments(g),[]);
 assert.match(care.followupBookingBlock(g,v),/已归档/);
 assert.throws(()=>care.setAppointmentDraft(g,v.id,14),/已归档/);
 assert.throws(()=>care.scheduleFollowup(g,v.id,14),/已归档/);
 const reloaded=m.restoreSave(JSON.stringify(g));
 assert.deepEqual(reloaded,JSON.parse(JSON.stringify(g)));
 assert.equal(m.commitVisit(reloaded,'observe'),reloaded);
 assert.deepEqual(m.commitVisit({...reloaded,draft:before.draft},'observe'),reloaded);
 const invalid=structuredClone(g);last(invalid).followupRecord.chosen='uncertain';
 assert.equal(m.validateSave(invalid),false);
});
test('缺失或伪造问诊、未确认改善及辨证不符都保留后续核对，观察不发医德',()=>{
 const ready=bloodFollowup();
 for(const incomplete of [
  d=>{d.clues=d.clues.filter(f=>f.id!=='associated');},
  d=>{d.clues.find(f=>f.id==='associated').title='经量已经恢复';},
  d=>{d.followupOutcome='uncertain';},
  d=>{d.clinical.eight.temperature='热';},
 ]){
  const before=structuredClone(ready);incomplete(before.draft);
  assert.equal(m.canConcludeFollowupWithObservation(before),false);
  assert.throws(()=>m.commitVisit(before,'observe'),/仍待核对/);
  before.draft.route='observe';
  const g=m.commitVisit(before),v=last(g);
  assert.equal(v.followupRecord.verified,false);
  assert.equal(v.followupRecord.observationClosed,undefined);
  assert.equal(g.learning.virtue,0);
  assert.equal(care.followupBookingBlock(g,v),undefined);
  assert.equal(care.scheduleFollowup(g,v.id,14).careTimeline.appointments.at(-1).round,2);
  assert.ok(m.validateSave(g));
 }
});
test('观察结案主档写入失败时保留草稿，重试只入一次账',()=>{
 const before=bloodFollowup(),raw=JSON.stringify(before),map=new Map([[m.SAVE_KEY,raw]]);
 let blocked=true;
 const storage={getItem:k=>map.get(k)??null,setItem(k,v){if(blocked&&k===m.SAVE_KEY)throw Error('quota');map.set(k,v);}};
 const attempted=m.commitVisit(before,'observe');
 assert.throws(()=>m.saveGame(storage,attempted,raw),/quota/);
 assert.equal(map.get(m.SAVE_KEY),raw);
 assert.equal(map.get(m.BACKUP_KEY),raw);
 blocked=false;
 const retry=m.commitVisit(m.restoreSave(raw),'observe');
 m.saveGame(storage,retry,raw);
 const saved=m.restoreSave(map.get(m.SAVE_KEY));
 assert.deepEqual(saved,{...JSON.parse(JSON.stringify(attempted)),revision:before.revision+2});
 assert.equal(m.commitVisit(saved,'observe'),saved);
});
test('未迁移学习资源的旧草稿仍按旧规则加20经验，本次只增加克制用药的医德',()=>{
 const before=bloodFollowup();
 delete before.learning;
 delete before.careTimeline;
 const g=m.commitVisit(before,'observe'),v=last(g);
 assert.deepEqual(v.rewards,{insight:0,virtue:1,experience:20});
 assert.equal(g.xp,before.xp+20);
 assert.equal(g.learning.virtue,1);
 assert.equal(g.learning.entries.some(e=>e.id==='recovery:clinic-blood'),false);
 assert.ok(m.restoreSave(JSON.stringify(g)));
});
test('完整旧观察病案可只读归档，字段不足仍可约期',()=>{
 const g=m.commitVisit(bloodFollowup(),'observe'),v=last(g);
 delete v.followupRecord.observationClosed;
 v.rewards.virtue=0;
 g.learning.virtue=0;
 g.learning.entries=g.learning.entries.filter(e=>e.currency!=='virtue');
 g.learning.claimed=g.learning.claimed.filter(id=>!id.startsWith('observation-closure:'));
 const before=JSON.parse(JSON.stringify(g)),restored=m.restoreSave(JSON.stringify(g)),visit=last(restored);
 assert.equal(care.observationArchived(visit),true);
 assert.match(care.followupBookingBlock(restored,visit),/已归档/);
 assert.deepEqual(restored,before);
 delete visit.clinicalReport;
 assert.equal(care.observationArchived(visit),false);
 assert.equal(care.followupBookingBlock(restored,visit),undefined);
});
test('旧来信不取消后来复诊预约；协商草稿跨刷新仍未登记',()=>{let g=complete('clinic-qizhi');g=care.setAppointmentDraft(g,last(g).id,21);g=m.restoreSave(JSON.stringify(g));assert.equal(g.careTimeline.appointmentDraft.days,21);assert.equal(g.careTimeline.appointments.length,0);g=care.scheduleFollowup(g,last(g).id,7);g=advanceTo(g,45);const id=m.followupAppointments(g)[0].caseId,c=clinicalCase(id);g=m.startCase(g,id);for(const f of c.facts)g=m.addClue(g,f);g.draft.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};g.draft.followupOutcome='uncertain';g.draft.route='observe';g=m.commitVisit(g);g=care.scheduleFollowup(g,last(g).id,21);const appointment=structuredClone(g.careTimeline.appointments.at(-1));g=m.closePeriod(g);assert.deepEqual(g.careTimeline.appointments.at(-1),appointment);assert.equal(g.careTimeline.messages.length,0);});
test('可选加味越界也影响评分，关键规则未通过不能出现满分',()=>{let g=prepared('clinic-qinghe');g=m.setHerbGrams(g,'chenpi',999);const c=clinicalCase(g.draft.caseId);const score=te.scoreDiagnosis({...g.draft,clinicalReport:(awaitReport(g))});assert.equal(score.matched,false);assert.ok(score.total<100);function awaitReport(x){return te.treatmentEvaluation(x.draft,'chenpi').report;}});
