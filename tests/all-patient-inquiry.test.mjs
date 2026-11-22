import test from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../qa/test-build/model.js';
import {AXES,PATTERNS,clinicalCase} from '../qa/test-build/clinical.js';
import {clinicalGuidance,diagnosisChoiceEvidence,diagnosisChoiceFeedback} from '../qa/test-build/clinical-guidance.js';
import {clinicalTongue,newObservation,patientAsset} from '../qa/test-build/observation.js';
import {observationTargets} from '../qa/test-build/observation-targets.js';
import {requiredInquiryFacts,scoredInquiryOf,scoredInquiryOutcome,scoredInquiryRounds,scoredInquiryScore} from '../qa/test-build/qinghe-inquiry.js';

const patients=['clinic-qinghe','clinic-wind','clinic-blood','clinic-food','clinic-qiblood','clinic-yin','clinic-stiff'];
const newGame=()=>model.useGuidedExams(model.useDirectResults(model.createGame()));

function choiceEvidence(game){
 const d=game.draft;
 const required=d.scoredInquiry?requiredInquiryFacts(d.caseId,true):undefined;
 return diagnosisChoiceEvidence(game,clinicalGuidance(d.caseId,d.clues,d.diagnosticRun,required));
}

function selectAnswers(game,caseId,points){
 const rounds=scoredInquiryRounds(caseId);
 assert.equal(rounds.length,3);
 for(const [index,round] of rounds.entries()){
  const option=round.options.find(item=>item.points===points);
  const outcome=scoredInquiryOutcome(caseId,index,option.key);
  game=model.answerScoredInquiry(game,index,option.key);
  assert.equal(game.draft.inquiry.turns.at(-1).answer,outcome.answer);
  const other=round.options.find(item=>item.key!==option.key);
  assert.equal(model.answerScoredInquiry(game,index,other.key),game);
  if(points===10)assert.equal(outcome.clue.id,round.factId);
  else if(points===5)assert.ok(outcome.clue.id.endsWith('-partial-'+round.factId));
  else assert.equal(outcome.clue,undefined);
  game=model.nextScoredQuestion(game);
 }
 return game;
}

function completeExam(game,caseData,points){
 game=model.startCasePlanDiagnosis(game);
 for(const asset of [patientAsset(caseData.info.portrait),clinicalTongue(caseData.id)]){
  assert.equal(model.guidedExamTask(game).route,'observe');
  game=model.recordDiagnosticObservation(game,asset,observationTargets(caseData.id,asset),newObservation(asset),true,points===10);
 }
 assert.equal(model.guidedExamTask(game).route,'pulseReady');
 if(points===10){
  game.draft.pulseSampleIds=Array.from({length:9},(_,i)=>i);
  game.draft.pulseElapsed=9;
 }
 game=model.finishDiagnosticPulse(game,points===10?9:0);
 assert.equal(model.guidedExamTask(game).route,'pulseResult');
 game=model.recordGuidedPulseResult(game);
 assert.equal(game.route,'diagnose');
 const decision={
  eight:Object.fromEntries(AXES.map(axis=>[axis.id,caseData.eight[axis.id][0]])),
  pattern:caseData.patterns[0],method:caseData.methods[0],
 };
 game=model.recordClinicalDecision(game,{...decision,pattern:'',method:''});
 game=model.recordClinicalDecision(game,{...decision,method:''});
 return model.finishClinicalDiagnosis(model.recordClinicalDecision(game,decision));
}

test('七位常规病例三问全准可用原方证结案，全偏可留观且不会补出依据',()=>{
 let game=newGame();
 game.xp=200;
 for(const key of Object.keys(game.stock))game.stock[key]=999;
 for(const id of patients){
  const c=clinicalCase(id);
  const started=model.startPlayableCase(game,id);
  const full=selectAnswers(started,id,10);
  const partial=selectAnswers(started,id,5);
  assert.equal(scoredInquiryScore(id,scoredInquiryOf(partial.draft)),15);
  assert.equal(partial.draft.clues.length,4);
  assert.ok(partial.draft.clues.slice(1).every(clue=>!c.facts.some(original=>original.id===clue.id)));
  const partialEvidence=choiceEvidence(partial);
  assert.ok(partialEvidence.gaps.length,id);
  assert.ok(partialEvidence.basis.includes(partial.draft.clues.at(-1).title),id);
  assert.equal(diagnosisChoiceFeedback(id,{eight:{},pattern:c.patterns[0],method:c.methods[0]},partialEvidence).pattern,'waiting',id);
  const zero=selectAnswers(started,id,0);
  assert.equal(zero.draft.clues.length,1);
  assert.equal(scoredInquiryScore(id,scoredInquiryOf(zero.draft)),0);
  const archived=completeExam(zero,c,0);
  const missing=choiceEvidence(archived);
  assert.equal(diagnosisChoiceFeedback(id,archived.draft.clinical,missing).method,'waiting',id);
  const observed=archived.draft.casePlan
   ? model.finishCasePlan(model.setCasePlanTarget(model.chooseCasePlanObservation(archived),model.getCase(id).id==='clinic-qinghe'?'meal':id==='clinic-blood'?'daily':'wind'),'observe')
   : model.commitVisit(archived,'observe');
  const observation=observed.visits.at(-1);
  assert.equal(observation.route,'observe',id);
  assert.equal(observation.clinicalReport.matched,false,id);
  assert.equal(scoredInquiryScore(id,scoredInquiryOf(observation)),0,id);
  assert.ok(model.restoreSave(JSON.stringify(observed)),id);
  assert.deepEqual(model.followupAppointments(observed),[]);
  const decided=completeExam(full,c,10);
  const evidence=choiceEvidence(decided);
  assert.deepEqual(evidence.gaps,[],id);
  assert.deepEqual(diagnosisChoiceFeedback(id,decided.draft.clinical,evidence),{pattern:'correct',method:'correct',methodConflicts:false},id);
  game=model.commitVisit(model.chooseFormula(decided,c.info.formula));
  const visit=game.visits.at(-1);
  assert.equal(scoredInquiryScore(id,scoredInquiryOf(visit)),30,id);
  assert.deepEqual(visit.clinicalReport.missing,[],id);
  assert.equal(visit.clinicalReport.matched,true,id);
  assert.ok(model.restoreSave(JSON.stringify(game)),id);
  game=model.closePeriod(game);
 }
});

test('旧版非引导案证候、治法分别判定，修改关联治法，重载保留首次记录',()=>{
 const id=patients[0],c=clinicalCase(id);
 const finished=completeExam(selectAnswers(model.startPlayableCase(newGame(),id),id,10),c,10);
 const correct=finished.draft.clinical,wrong=PATTERNS.find(p=>p.id!==correct.pattern);
 const initial=model.navigate({...finished,draft:{...finished.draft,clinical:undefined,diagnosticRun:{...finished.draft.diagnosticRun,decisions:undefined}}},'diagnose');
 delete initial.guidedExams;
 const evidence=choiceEvidence(initial);
 assert.deepEqual(diagnosisChoiceFeedback(id,{eight:{},pattern:'',method:''},evidence),{pattern:'unselected',method:'unselected',methodConflicts:false});
 const wrongPattern=model.recordClinicalDecision(initial,{...correct,pattern:wrong.id,method:''});
 assert.equal(diagnosisChoiceFeedback(id,wrongPattern.draft.clinical,evidence).pattern,'review');
 const wrongMethod=model.recordClinicalDecision(wrongPattern,{...correct,method:wrong.method});
 assert.equal(diagnosisChoiceFeedback(id,wrongMethod.draft.clinical,evidence).method,'review');
 const corrected=model.recordClinicalDecision(wrongMethod,correct);
 assert.equal(diagnosisChoiceFeedback(id,corrected.draft.clinical,evidence).method,'correct');
 const conflict=model.recordClinicalDecision(corrected,{...correct,pattern:wrong.id});
 assert.equal(conflict.draft.clinical.method,correct.method);
 assert.deepEqual(diagnosisChoiceFeedback(id,conflict.draft.clinical,evidence),{pattern:'review',method:'review',methodConflicts:true});
 const restored=model.restoreSave(JSON.stringify(conflict));
 assert.deepEqual(restored.draft.clinical,conflict.draft.clinical);
 assert.equal(restored.draft.diagnosticRun.decisions.pattern,wrong.id);
 assert.equal(restored.draft.diagnosticRun.decisions.method,wrong.method);
 assert.equal(model.finishClinicalDiagnosis(model.recordClinicalDecision(restored,correct)).route,'adjust');
});

test('正常接诊顺序提交，拒写无锁，保存后八纲及证法旧答不可覆盖',()=>{
 const id=patients[0],c=clinicalCase(id);
 const finished=completeExam(selectAnswers(model.startPlayableCase(newGame(),id),id,10),c,10);
 const right=finished.draft.clinical,wrong=PATTERNS.find(p=>p.id!==right.pattern);
 const ready=model.navigate({...finished,draft:{...finished.draft,clinical:{...right,pattern:'',method:''},diagnosticRun:{...finished.draft.diagnosticRun,decisions:undefined}}},'diagnose');
 assert.equal(model.recordClinicalDecision(ready,{...right,pattern:''}),ready);
 assert.equal(model.recordClinicalDecision(model.navigate(ready,'visit'),right).draft.clinical.pattern,'');
 const proposed=model.recordClinicalDecision(ready,{...right,pattern:wrong.id});
 assert.equal(proposed.draft.clinical.pattern,wrong.id);
 assert.equal(proposed.draft.clinical.method,'');

 const raw=JSON.stringify(ready),stored=new Map([[model.SAVE_KEY,raw]]);
 let reject=true;
 const storage={getItem:key=>stored.get(key)??null,setItem(key,value){if(reject&&key===model.SAVE_KEY)throw Error('拒绝写入');stored.set(key,value);}};
 assert.throws(()=>model.saveGame(storage,proposed,raw),/拒绝写入/);
 assert.equal(model.restoreSave(stored.get(model.SAVE_KEY)).draft.clinical.pattern,'');
 reject=false;
 model.saveGame(storage,proposed,raw);
 const current=model.restoreSave(stored.get(model.SAVE_KEY));
 assert.equal(model.recordClinicalDecision(current,{...right,method:''}),current);
 const both=model.recordClinicalDecision(current,{...right,method:wrong.method});
 assert.equal(both.draft.clinical.pattern,wrong.id);
 assert.equal(both.draft.clinical.method,wrong.method);
 const parked=model.restoreSave(JSON.stringify(model.parkVisit(both)));
 const resumed=model.navigate(model.startPlayableCase(parked,id),'diagnose');
 const changed=model.recordClinicalDecision(resumed,{...right,eight:{...right.eight,location:'表'}});
 assert.equal(changed.draft.clinical.eight.location,right.eight.location);
 assert.equal(changed.draft.clinical.pattern,wrong.id);
 assert.equal(changed.draft.clinical.method,wrong.method);
 assert.equal(changed.draft.diagnosticRun.decisions.pattern,wrong.id);
 assert.equal(changed.draft.diagnosticRun.decisions.method,wrong.method);
 assert.equal(model.finishClinicalDiagnosis(changed).route,'adjust');
});

test('后段病例旧草稿不补题，新草稿按患者锁定所选并可从暂存还原',()=>{
 let game=newGame();
 game.xp=200;
 for(const id of patients.slice(0,3)){
  const c=clinicalCase(id),started=model.startPlayableCase(game,id);
  const full=completeExam(selectAnswers(started,id,10),c,10);
  for(const key of Object.keys(full.stock))full.stock[key]=999;
  game=model.closePeriod(model.commitVisit(model.chooseFormula(full,c.info.formula)));
 }
 const id='clinic-food';
 const old=model.ask(model.startCase(game,id,true), 'course');
 for(const source of [old,model.parkVisit(old)]){
  const restored=model.restoreSave(JSON.stringify(source));
  const resumed=model.startPlayableCase(restored,id);
  assert.equal(scoredInquiryOf(resumed.draft),undefined);
  assert.deepEqual(resumed.draft.inquiry,old.draft.inquiry);
 }
 const fresh=model.startPlayableCase(game,id);
 assert.equal(model.ask(fresh,'course'),fresh);
 const saved=model.answerScoredInquiry(fresh,0,scoredInquiryRounds(id)[0].options.find(option=>option.points===5).key);
 const restored=model.restoreSave(JSON.stringify(model.parkVisit(saved)));
 const resumed=model.startPlayableCase(restored,id);
 assert.deepEqual(resumed.draft.inquiry,saved.draft.inquiry);
 assert.equal(scoredInquiryScore(id,scoredInquiryOf(resumed.draft)),5);
 assert.equal(model.answerScoredInquiry(resumed,0,'A'),resumed);
});
