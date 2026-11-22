import test from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../qa/test-build/model.js';
import {clinicalCase,clinicalNeedleBasis} from '../qa/test-build/clinical.js';
import {patientAsset,clinicalTongue,newObservation} from '../qa/test-build/observation.js';
import {observationTargets} from '../qa/test-build/observation-targets.js';
import {QINGHE_CASE,qingheInquiryScore,requiredInquiryFacts} from '../qa/test-build/qinghe-inquiry.js';
import {clinicalGuidance} from '../qa/test-build/clinical-guidance.js';

const patient=clinicalCase(QINGHE_CASE);
const newGame=()=>model.useGuidedExams(model.useDirectResults(model.createGame()));
const start=()=>model.startPlayableCase(newGame(),QINGHE_CASE);
function answers(keys){
 let g=start();
 for(const [index,key] of keys.entries()){
  g=model.answerQingheInquiry(g,index,key);
  g=model.nextQingheQuestion(g);
 }
 return g;
}
function saveObservation(g,asset){
 const targets=observationTargets(QINGHE_CASE,asset);
 return model.recordDiagnosticObservation(g,asset,targets,newObservation(asset),true);
}

test('三轮九项回答的分值与真实记录分别计算，满档才能取得对应正本线索',()=>{
 const paths=[
  [['A','C','B'],30,['digest','course','general']],
  [['B','A','C'],15,['qinghe-ask-partial-digest','qinghe-ask-partial-course','qinghe-ask-partial-general']],
  [['C','B','A'],0,[]],
 ];
 for(const [keys,score,ids] of paths){
  const g=answers(keys);
  assert.equal(qingheInquiryScore(g.draft.qingheInquiry),score);
  assert.deepEqual(g.draft.clues.slice(1).map(clue=>clue.id),ids);
  assert.equal(g.draft.inquiry.turns.length,3);
  assert.equal(model.guidedExamTask(g).view,'face');
  assert.equal(Boolean(clinicalNeedleBasis(QINGHE_CASE,g.draft.clues)),score===30);
 }
});

test('只有首选入档，回到已答轮、连点及旧问法入口均不能改写得分',()=>{
 const g=start();
 assert.equal(model.guidedExamTask(g).route,'visit');
 assert.equal(model.answerQingheInquiry(g,2,'B'),g);
 assert.equal(model.ask(g,'digest'),g);
 const first=model.answerQingheInquiry(g,0,'B');
 assert.equal(model.answerQingheInquiry(first,0,'A'),first);
 assert.equal(model.answerQingheInquiry(first,1,'C'),first);
 const restored=model.restoreSave(JSON.stringify(first));
 assert.deepEqual(restored.draft.qingheInquiry,{version:1,answers:['B'],awaitingNext:true});
 assert.equal(restored.draft.inquiry.turns[0].answer,'比平时稀一些。');
 const next=model.nextQingheQuestion(restored);
 assert.equal(model.answerQingheInquiry(next,0,'A'),next);
 assert.equal(next.draft.qingheInquiry.awaitingNext,undefined);
 assert.equal(model.useGuidedExams(model.navigate(next,'diagnose')).route,'visit');
 assert.equal(qingheInquiryScore(next.draft.qingheInquiry),5);
});

test('三轮全偏也可实际继续诊察及观察结案，封存零分且不伪造依据',()=>{
 let g=model.startCasePlanDiagnosis(answers(['C','B','A']));
 assert.equal(g.route,'observe');
 g=saveObservation(g,patientAsset(patient.info.portrait));
 g=saveObservation(g,clinicalTongue(QINGHE_CASE));
 g=model.finishDiagnosticPulse(g,0);
 assert.equal(model.guidedExamTask(g).route,'pulseResult');
 g=model.recordGuidedPulseResult(g);
 assert.equal(g.route,'diagnose');
 assert.throws(()=>model.chooseCasePlanObservation(g),/八纲四组/);
 g=model.recordClinicalDecision(g,{...g.draft.clinical,eight:{location:'待辨',temperature:'待辨',strength:'待辨',yinYang:'待辨'}});
 g=model.chooseCasePlanObservation(g);
 g=model.setCasePlanTarget(g,'meal');
 const done=model.finishCasePlan(g,'observe');
 assert.equal(done.visits.length,1);
 assert.equal(done.route,'settlement');
 assert.equal(done.visits[0].route,'observe');
 assert.equal(qingheInquiryScore(done.visits[0].qingheInquiry),0);
 assert.equal(done.visits[0].clinicalReport.matched,false);
 assert.ok(done.visits[0].clinicalReport.missing.includes('胃口与便次'));
 assert.equal(done.visits[0].clues.length,1);
 assert.equal(model.commitVisit(done).visits.length,1);
 assert.equal(model.restoreSave(JSON.stringify(done)).visits[0].qingheInquiry.answers[0],'C');
});

test('初诊脉诊后须选完四组八纲，旧草稿的证候与治法得以保留',()=>{
 let g=answers(['A','C','B']);
 g=saveObservation(g,patientAsset(patient.info.portrait));
 g=saveObservation(g,clinicalTongue(QINGHE_CASE));
 g=model.finishDiagnosticPulse(g,9);
 assert.equal(model.recordGuidedPulseResult(g).route,'diagnose');
 g=model.recordGuidedPulseResult(g);
 g=model.recordClinicalDecision(g,{...g.draft.clinical,eight:{location:'里'},view:{axis:'location',step:'pattern'}});
 assert.throws(()=>model.finishClinicalDiagnosis(g),/八纲四组/);
 assert.throws(()=>model.chooseCasePlanObservation(g),/八纲四组/);
 assert.equal(model.navigate(g,'adjust').route,'diagnose');
 const old=structuredClone(g);old.route='adjust';
 old.draft.clinical={...old.draft.clinical,pattern:'spleen-qi',method:'益气健脾'};
 const restored=model.useGuidedExams(model.restoreSave(JSON.stringify(old)));
 assert.equal(restored.route,'diagnose');
 assert.equal(restored.draft.clinical.pattern,'spleen-qi');
 assert.equal(restored.draft.clinical.method,'益气健脾');
 g=model.recordClinicalDecision(restored,{...restored.draft.clinical,eight:{location:'里',temperature:'待辨',strength:'待辨',yinYang:'待辨'}});
 assert.equal(model.finishClinicalDiagnosis(g).route,'adjust');
});

test('沈青禾依据建议按实际三轮原始事实，不把部分回答当完整依据',()=>{
 const required=requiredInquiryFacts(QINGHE_CASE,true);
 const complete=answers(['A','C','B']);
 const full=clinicalGuidance(QINGHE_CASE,complete.draft.clues,complete.draft.diagnosticRun,required);
 assert.equal(full.axes.location.ready,true);
 assert.deepEqual(full.axes.location.choices,['里']);
 assert.deepEqual(full.axes.location.basis.map(item=>item.id),['course','digest']);
 const partial=answers(['B','C','B']);
 const missing=clinicalGuidance(QINGHE_CASE,partial.draft.clues,partial.draft.diagnosticRun,required);
 assert.equal(missing.axes.location.ready,false);
 assert.deepEqual(missing.axes.location.choices,[]);
 assert.deepEqual(missing.axes.location.missing,['digest']);
});

test('旧版当前与暂存问答资料续用原流程，且未接受新轮次格式时不补分',()=>{
 let legacy=model.startCase(newGame(),QINGHE_CASE,true);
 legacy=model.ask(legacy,'meal-baseline');
 const current=model.restoreSave(JSON.stringify(legacy));
 const parked=model.restoreSave(JSON.stringify(model.parkVisit(legacy)));
 for(const game of [current,parked]){
  const resumed=model.startPlayableCase(game,QINGHE_CASE);
  assert.equal(resumed.draft.qingheInquiry,undefined);
  assert.deepEqual(resumed.draft.inquiry,legacy.draft.inquiry);
 }
 const malformed=start();
 malformed.draft.qingheInquiry.answers=['D'];
 assert.equal(model.restoreSave(JSON.stringify(malformed)),null);
});
