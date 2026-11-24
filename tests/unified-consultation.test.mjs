import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as model from '../qa/test-build/model.js';
import {AXES,clinicalCase,clinicalNeedleRule} from '../qa/test-build/clinical.js';
import {scoredInquiryRounds} from '../qa/test-build/qinghe-inquiry.js';
import {STORY_CASES} from '../qa/test-build/story-clinic.js';
import {clinicalTongue,newObservation,patientAsset} from '../qa/test-build/observation.js';
import {confirmObservation,draftObservation,observationTargets} from '../qa/test-build/observation-targets.js';
import {formulaCandidates} from '../qa/test-build/treatment-evaluation.js';
import {needleTimingConfig,needleTimingPhase,needleTimingReading} from '../qa/test-build/needle-timing.js';

const first = 'story-zhou-lan';
const restore = (game) => {
 const saved = model.restoreSave(JSON.stringify(game));
 assert.ok(saved, '正常接诊存档必须能恢复');
 return saved;
};
const baseline = (path='qa/story-expansion/old-53-day5.json') => {
 const game = model.restoreSave(readFileSync(path, 'utf8'));
 assert.ok(game);
 return model.useGuidedExams(model.useSingleVisitResults(game));
};
function completeExam(game, caseId, pulseHits=8, questionPoints=10, checkArt=false){
 const authored=clinicalCase(caseId);
 let next=model.startPlayableCase(game,caseId);
 assert.equal(next.route,'visit');
 assert.equal(next.draft.storyProgress,undefined);
 assert.equal(next.draft.clues[0].title,authored.info.quote);
 assert.throws(()=>model.finishClinicalDiagnosis(next),/先完成本次诊察/);
 const rounds=scoredInquiryRounds(caseId);
 assert.equal(rounds.length,3);
 for(const [index,round] of rounds.entries()){
  next=model.answerScoredInquiry(next,index,round.options.find(option=>option.points===questionPoints).key);
  if(index===0){
   next=restore(model.parkVisit(next));
   next=model.startPlayableCase(next,caseId);
   assert.equal(next.draft.scoredInquiry.answers.length,1);
  }
  next=model.nextScoredQuestion(next);
 }
 next=model.startCasePlanDiagnosis(next);
 assert.equal(next.activeObservation,'patient:'+next.draft.id);
 // Check the missing-art branch independently of asset delivery: no source fact is invented.
 for(const [view,id] of [['face','observe'],['tongue','tongue']]){
  assert.equal(model.guidedExamTask(next).view,view);
  const asset=checkArt&&(view==='face'?patientAsset(authored.info.portrait):clinicalTongue(caseId));
  const targets=asset&&observationTargets(caseId,asset);
  if(targets){
   assert.ok(targets.targets.length>0);
   let session=newObservation(asset);
   for(const target of targets.targets){
    const selected=draftObservation(session,asset,targets,target.regions[0],target.part).session;
    assert.equal(selected.pending.part,target.part);
    session=confirmObservation({...selected,pending:{...selected.pending,feature:target.accepted[0]}},asset,targets,true);
    next=model.recordDiagnosticObservation(next,asset,targets,session);
   }
   next=model.recordDiagnosticObservation(next,asset,targets,session,true);
   assert.equal(next.draft.clues.find(clue=>clue.id===id).title,targets.factText);
  }else{
   next=model.closeUnavailableObservation(next,view);
   assert.ok(!next.draft.clues.some(clue=>clue.id===id));
  }
  assert.equal(next.draft.diagnosticRun.observations[view].closed,true);
  const destination=model.guidedExamTask(next);
  next=model.navigate(next,destination.route);
 }
 assert.equal(next.route,'pulseReady');
 next=restore(model.finishDiagnosticPulse(model.navigate(next,'pulse'),pulseHits));
 assert.equal(next.route,'pulseResult');
 assert.equal(!!next.draft.clues.find(clue=>clue.id==='pulse'),pulseHits>=8);
 next=model.recordGuidedPulseResult(next);
 assert.equal(next.route,'diagnose');
 assert.equal(model.requiresEightJudgments(next),true);
 const eight=Object.fromEntries(AXES.map(axis=>[axis.id,authored.eight[axis.id][0]]));
 next=model.recordClinicalDecision(next,{eight,pattern:'',method:''});
 next=model.recordClinicalDecision(next,{eight,pattern:authored.patterns[0],method:''});
 next=model.recordClinicalDecision(next,{eight,pattern:authored.patterns[0],method:authored.methods[0]});
 assert.equal(next.draft.clinical.pattern,authored.patterns[0]);
 next=model.finishClinicalDiagnosis(restore(next));
 assert.equal(next.route,'adjust');
 return next;
}
function finishNeedle(game, points){
 let next=model.startClinicalNeedle(game);
 for(const id of points)next=model.toggleClinicalNeedlePoint(next,id);
 const deficit=points.length-next.stock.needle;
 if(deficit>0)next=model.buyStock(next,'needle',deficit,'test-needle-'+next.draft.id);
 next=model.startClinicalNeedleTiming(next);
 const phase=needleTimingPhase(1600,needleTimingConfig(false,true));
 for(const target of points){
  next=model.recordShot(next,{
   id:next.draft.id+'-'+target,target,error:phase.distanceMs/40,timingMs:Math.round(phase.distanceMs),...needleTimingReading(phase),
  });
 }
 next=model.navigate(next,'needleResult');
 return model.commitVisit(next);
}

test('后续26位沿原版全流程结案，两位急症保留先求援，历史病案不变',()=>{
 let game=baseline();
 const previous=structuredClone(game.visits);
 for(let day=5;day<=20;day++){
  assert.equal(game.day,day);
  const today=model.ACTIVE_STORY_CASES.filter(story=>story.day===day);
  assert.deepEqual(model.availableCases(game).map(info=>info.id),today.map(story=>story.id));
  for(const story of today){
   if(story.urgent){
    game=model.startPlayableCase(game,story.id);
    assert.equal(game.draft.clinical,undefined);
    assert.strictEqual(model.advanceStoryClinic(game,{type:'receipt'}),game);
    game=model.advanceStoryClinic(game,{type:'help'});
    game=model.advanceStoryClinic(game,{type:'handoff',index:story.handoff.length-1});
    game=restore(model.advanceStoryClinic(game,{type:'receipt'}));
    assert.equal(game.visits.at(-1).route,'story');
   }else{
    const clinical=clinicalCase(story.id);
    assert.ok(clinical,story.id);
    const hasReviewArt=['story-zhou-lan','story-bai-weiyang'].includes(story.id);
    game=completeExam(game,story.id,8,10,hasReviewArt);
    if(hasReviewArt)assert.ok(game.draft.clues.some(clue=>clue.id==='observe'),story.id);
    if(hasReviewArt)assert.ok(game.draft.clues.some(clue=>clue.id==='tongue'),story.id+' 已有已审核舌图，应写入本次舌象线索');
    const needle=clinicalNeedleRule(story.id);
    if(clinical.rules.length){
     const expected=clinical.rules[0].formula;
     assert.ok(formulaCandidates(story.id).some(formula=>formula.id===expected),story.id);
     game=model.chooseFormula(game,expected);
     game=model.buyPrescriptionShortage(game,'test-stock-'+story.id);
     if(story.id!==first)assert.throws(()=>model.commitVisit(game),/重要线索待核对/);
     game=restore(model.commitVisit(game,undefined,true));
    }else{
     assert.ok(needle,story.id);
     game=restore(finishNeedle(game,needle.points));
    }
    const result=game.visits.at(-1);
    assert.ok(result.clinicalReport,story.id);
    assert.equal(result.storyProgress,undefined);
    assert.ok(result.settlementReport.total<100,'缺图不能得到满分');
    assert.equal(result.route,clinical.rules.length?'formula':'needle');
   }
   assert.equal(game.visits.at(-1).caseId,story.id);
  }
  if(day<20)game=restore(model.closePeriod(game));
 }
 assert.deepEqual(game.visits.slice(0,7),previous);
 assert.equal(game.visits.length,model.TRIAL_PATIENT_COUNT);
 assert.equal(model.trialComplete(game),true);
 assert.equal(game.trialReviewPromptDay,20);
 assert.equal(model.closePeriod(game).route,'trialEnd');
});

test('针灸病例首版下线不可接诊；开启开关后可带缺口和错误提交继续并仅结案时扣针具',()=>{
 const start=baseline('qa/story-exam-pilot/pre-story-lu-qian.json');
 const story=STORY_CASES.find(story=>story.id==='story-lu-qian');
 assert.ok(story);
 if(!model.ACTIVE_STORY_CASES.some(item=>item.id===story.id)){
  assert.throws(()=>completeExam({...start,day:story.day,period:story.day,cash:9999},story.id,6,0),/尚未到本次来访时段/);
  return;
 }
 const game=completeExam({...start,day:story.day,period:story.day,cash:9999},story.id,6,0);
 const rule=clinicalNeedleRule(story.id);
 const wrong=rule.options.find(point=>!rule.points.includes(point.id)).id;
 const closed=restore(finishNeedle(game,[...rule.points.slice(1),wrong]));
 const result=closed.visits.at(-1);
 assert.equal(result.clinicalReport.needle.basis,'本次选穴依据待核对');
 assert.equal(result.clinicalReport.matched,false);
 assert.equal(result.settlementReport.items.find(item=>item.id==='formula').score,24*(rule.points.length-1)/rule.points.length+6);
 assert.equal(result.recipe.needle,rule.points.length);
 assert.equal(closed.stock.needle,Math.max(0,game.stock.needle-rule.points.length));
 assert.strictEqual(model.commitVisit(closed),closed);
});

test('周岚脸颊已确认后，直接圈左眼仍会独立进入神情核对',()=>{
 const asset=patientAsset(clinicalCase(first).info.portrait);
 const targets=observationTargets(first,asset);
 const cheeks=draftObservation(newObservation(asset),asset,targets,{x:.55,y:.33,w:.11,h:.09}).session;
 assert.equal(cheeks.pending.part,'complexion');
 const confirmed=confirmObservation({...cheeks,pending:{...cheeks.pending,feature:'面色少华'}},asset,targets,true);
 const eye=draftObservation(confirmed,asset,targets,{x:.36,y:.277,w:.11,h:.09}).session;
 assert.equal(eye.pending.part,'spirit');
 assert.deepEqual(eye.marks,confirmed.marks);
});

test('既有核对草稿保留往日原话与步骤，同日没开始的患者走统一接诊',()=>{
 const raw=readFileSync('qa/story-exam-expansion/parent59-zhou-ask.json','utf8');
 const legacy=model.restoreSave(raw);
 assert.ok(legacy);
 assert.equal(legacy.draft.caseId,first);
 const game=model.useGuidedExams(model.useSingleVisitResults(legacy));
 const original=structuredClone(game.draft);
 const reopened=restore(model.startPlayableCase(model.parkVisit(game),first));
 assert.deepEqual(reopened.draft.storyProgress,original.storyProgress);
 assert.deepEqual(reopened.draft.clues,original.clues);
 assert.equal(reopened.draft.scoredInquiry,undefined);
 const next=model.startPlayableCase(reopened,'story-lin-xiaokui');
 assert.equal(next.draft.storyProgress,undefined);
 assert.equal(next.draft.scoredInquiry.answers.length,0);
 assert.deepEqual(next.parkedDrafts[first].clues,original.clues);
});
