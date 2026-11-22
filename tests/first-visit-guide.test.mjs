import test from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../qa/test-build/model.js';
import {AXES,clinicalCase} from '../qa/test-build/clinical.js';
import {firstVisitLesson} from '../qa/test-build/first-visit-lesson.js';
import {clinicalTongue,newObservation,patientAsset,patientObservationKey} from '../qa/test-build/observation.js';
import {confirmObservation,draftObservation,observationTargets} from '../qa/test-build/observation-targets.js';
import {scoredInquiryRounds} from '../qa/test-build/qinghe-inquiry.js';

const FIRST = 'clinic-qinghe';

test('第一位患者沈青禾从开馆到结案全程 8 步新手引导均可触发且随状态精确切换',()=>{
 // 1. 主页 -> 候诊簿 -> 开场主诉
 let g=model.useGuidedExams(model.useSingleVisitResults(model.createGame()));
 assert.equal(g.route,'title');
 assert.equal(firstVisitLesson(g),undefined);

 g=model.navigate(g,'home');
 assert.equal(firstVisitLesson(g)?.step,1);
 assert.equal(firstVisitLesson(g)?.id,'home-welcome');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.trainee-task .game-button.primary');

 g=model.navigate(g,'queue');
 assert.equal(firstVisitLesson(g)?.step,1);
 assert.equal(firstVisitLesson(g)?.id,'queue-pick');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.patient-row');

 g=model.navigate(g,'comic');
 assert.equal(firstVisitLesson(g)?.step,1);
 assert.equal(firstVisitLesson(g)?.id,'comic-opening');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.game-footer .game-button.primary');

 // 2. 三轮问诊：作答前 -> 待点下一轮 -> 问诊全部完成
 g=model.startPlayableCase(g,FIRST);
 assert.equal(g.route,'visit');
 assert.equal(firstVisitLesson(g)?.step,2);
 assert.equal(firstVisitLesson(g)?.id,'inquiry-round-1');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'[data-testid="qinghe-inquiry-option-A"]');

 const rounds=scoredInquiryRounds(FIRST);
 for(let i=0;i<rounds.length;i++){
  const r=rounds[i];
  const best=r.options.find(o=>o.points===10).key;
  assert.equal(firstVisitLesson(g)?.guideTarget?.selector,`[data-testid="qinghe-inquiry-option-${best}"]`);
  g=model.answerScoredInquiry(g,i,best);
  assert.equal(firstVisitLesson(g)?.step,2);
  if(i<rounds.length-1){
   assert.equal(firstVisitLesson(g)?.id,`inquiry-next-${i+1}`);
   assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.game-footer .game-button.primary');
   g=model.nextScoredQuestion(g);
   assert.equal(firstVisitLesson(g)?.id,`inquiry-round-${i+2}`);
  }else{
   assert.equal(firstVisitLesson(g)?.id,'inquiry-done');
   assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.game-footer .game-button.primary');
  }
 }
 g=model.startCasePlanDiagnosis(g);
 // startCasePlanDiagnosis 推进到人物望诊；若仍停留在 visit 时检查 inquiry-done
 const visitDone=firstVisitLesson({...g,route:'visit'});
 assert.equal(visitDone?.id,'inquiry-done');

 // 3. 人物望诊（第 3/8 步，floating 模式）：未圈选 -> 待选描述 -> 待确认 -> 全部完成
 assert.equal(g.route,'observe');
 assert.equal(firstVisitLesson(g)?.step,3);
 assert.equal(firstVisitLesson(g)?.mode,'floating');
 assert.equal(firstVisitLesson(g)?.id,'observe-face-mark');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'[data-observe-part="complexion"]');

 const faceKey=patientObservationKey(g.draft.id,'face');
 const faceAsset=patientAsset(clinicalCase(FIRST).info.portrait);
 const faceTargets=observationTargets(FIRST,faceAsset);
 let faceSession=newObservation(faceAsset);
 for(let i=0;i<faceTargets.targets.length;i++){
  const target=faceTargets.targets[i];
  assert.equal(firstVisitLesson({...g,observationSessions:{...g.observationSessions,[faceKey]:faceSession}})?.guideTarget?.selector,`[data-observe-part="${target.part}"]`);
  faceSession=draftObservation(faceSession,faceAsset,faceTargets,target.regions[0],target.part).session;
  let tmp={...g,observationSessions:{...g.observationSessions,[faceKey]:faceSession}};
  assert.equal(firstVisitLesson(tmp)?.id,'observe-face-describe');
  assert.equal(firstVisitLesson(tmp)?.guideTarget?.selector,`[data-observe-choice="${target.accepted[0]}"]`);
  faceSession={...faceSession,pending:{...faceSession.pending,feature:target.accepted[0]}};
  tmp={...g,observationSessions:{...g.observationSessions,[faceKey]:faceSession}};
  assert.equal(firstVisitLesson(tmp)?.id,'observe-face-confirm');
  assert.equal(firstVisitLesson(tmp)?.guideTarget?.selector,'.observe-actions .observe-primary');
  faceSession=confirmObservation(faceSession,faceAsset,faceTargets,true);
  g=model.recordDiagnosticObservation(g,faceAsset,faceTargets,faceSession);
  g={...g,observationSessions:{...g.observationSessions,[faceKey]:faceSession}};
 }
 assert.equal(firstVisitLesson(g)?.id,'observe-face-done');
 assert.equal(firstVisitLesson(g)?.guideTarget?.dialogSelector,'[data-guide-action="observe-review-confirm"]');

 // 若玩家在人物望诊中切到形态研习（study:face），不展示临床引导
 assert.equal(firstVisitLesson({...g,activeObservation:'study:face'}),undefined);

 // 4. 舌象望诊（第 4/8 步，floating 模式）
 g=model.recordDiagnosticObservation(g,faceAsset,faceTargets,faceSession,true);
 const tongueKey=patientObservationKey(g.draft.id,'tongue');
 g={...g,activeObservation:tongueKey};
 assert.equal(firstVisitLesson(g)?.step,4);
 assert.equal(firstVisitLesson(g)?.mode,'floating');
 assert.equal(firstVisitLesson(g)?.id,'observe-tongue-mark');

 const tongueAsset=clinicalTongue(FIRST);
 const tongueTargets=observationTargets(FIRST,tongueAsset);
 let tongueSession=newObservation(tongueAsset);
 for(const target of tongueTargets.targets){
  assert.equal(firstVisitLesson({...g,observationSessions:{...g.observationSessions,[tongueKey]:tongueSession}})?.guideTarget?.selector,`[data-observe-part="${target.part}"]`);
  tongueSession=draftObservation(tongueSession,tongueAsset,tongueTargets,target.regions[0],target.part).session;
  assert.equal(firstVisitLesson({...g,observationSessions:{...g.observationSessions,[tongueKey]:tongueSession}})?.id,'observe-tongue-describe');
  tongueSession={...tongueSession,pending:{...tongueSession.pending,feature:target.accepted[0]}};
  assert.equal(firstVisitLesson({...g,observationSessions:{...g.observationSessions,[tongueKey]:tongueSession}})?.id,'observe-tongue-confirm');
  tongueSession=confirmObservation(tongueSession,tongueAsset,tongueTargets,true);
  g=model.recordDiagnosticObservation(g,tongueAsset,tongueTargets,tongueSession);
  g={...g,observationSessions:{...g.observationSessions,[tongueKey]:tongueSession}};
 }
 assert.equal(firstVisitLesson(g)?.id,'observe-tongue-done');
 assert.equal(firstVisitLesson(g)?.guideTarget?.dialogSelector,'[data-guide-action="observe-review-confirm"]');
 g=model.recordDiagnosticObservation(g,tongueAsset,tongueTargets,tongueSession,true);

 // 5. 切脉准备 -> 切脉中不遮挡 -> 切脉结果（第 5/8 步）
 g=model.navigate(g,'pulseReady');
 assert.equal(firstVisitLesson(g)?.step,5);
 assert.equal(firstVisitLesson(g)?.id,'pulse-ready');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.pulse-finish-button');
 assert.equal(firstVisitLesson({...g,route:'pulse'}),undefined);

 const lowPulse=model.finishDiagnosticPulse(model.navigate(g,'pulse'),5);
 assert.equal(firstVisitLesson(lowPulse)?.step,5);
 assert.equal(firstVisitLesson(lowPulse)?.id,'pulse-result-low');
 assert.equal(firstVisitLesson(lowPulse)?.guideTarget?.selector,'.pulse-result-button.secondary');

 g=model.finishDiagnosticPulse(model.navigate(g,'pulse'),9);
 assert.equal(firstVisitLesson(g)?.step,5);
 assert.equal(firstVisitLesson(g)?.id,'pulse-result-usable');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.pulse-result-button.primary');

 // 6. 辨证：八纲逐组 -> 四组总览 -> 证候 -> 治法（第 6/8 步）
 g=model.recordGuidedPulseResult(g);
 assert.equal(g.route,'diagnose');
 assert.equal(firstVisitLesson(g)?.step,6);
 assert.equal(firstVisitLesson(g)?.id,'diagnose-eight-0');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'[data-eight-choice="里"]');

 const qinghe=clinicalCase(FIRST);
 const partialEight=model.recordClinicalDecision(g,{eight:{location:qinghe.eight.location[0]},pattern:'',method:'',view:{step:'eight',axis:'location'}});
 assert.equal(firstVisitLesson(partialEight)?.guideTarget?.selector,'.clinical-next');

 const eight=Object.fromEntries(AXES.map(a=>[a.id,qinghe.eight[a.id][0]]));
 g=model.recordClinicalDecision(g,{eight,pattern:'',method:''});
 assert.equal(firstVisitLesson(g)?.id,'diagnose-eight-review');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.clinical-next');

 g=model.recordClinicalDecision(g,{eight,pattern:'',method:'',view:{step:'pattern',axis:'location'}});
 assert.equal(firstVisitLesson(g)?.id,'diagnose-pattern');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,`[data-pattern-id="${qinghe.patterns[0]}"]`);

 g=model.recordClinicalDecision(g,{eight,pattern:qinghe.patterns[0],method:'',view:{step:'pattern',axis:'location'}});
 assert.equal(firstVisitLesson(g)?.id,'diagnose-method');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,`[data-method-label="${qinghe.methods[0]}"]`);

 g=model.recordClinicalDecision(g,{eight,pattern:qinghe.patterns[0],method:qinghe.methods[0],view:{step:'pattern',axis:'location'}});
 assert.equal(firstVisitLesson(g)?.id,'diagnose-complete');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.clinical-next');

 // 7. 以证选方与处方加减（第 7/8 步）
 g=model.finishClinicalDiagnosis(g);
 assert.equal(g.route,'adjust');
 assert.equal(firstVisitLesson(g)?.step,7);
 assert.equal(firstVisitLesson(g)?.id,'plan-select');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,`[data-formula-id="${qinghe.rules[0].formula}"]`);

 g=model.chooseFormula(g,qinghe.rules[0].formula);
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.care-board-footer .care-primary');
 g={...g,draft:{...g.draft,treatmentUI:{...g.draft.treatmentUI,step:'adjust'}}};
 assert.equal(firstVisitLesson(g)?.step,7);
 assert.equal(firstVisitLesson(g)?.id,'plan-adjust');
 assert.ok(['.care-restock','.plan-confirm .care-primary'].includes(firstVisitLesson(g)?.guideTarget?.selector));

 // 8. 结案页面（第 8/8 步）
 g=model.commitVisit(g);
 assert.equal(g.route,'settlement');
 assert.equal(firstVisitLesson(g)?.step,8);
 assert.equal(firstVisitLesson(g)?.id,'settlement-recap');
 assert.equal(firstVisitLesson(g)?.guideTarget?.selector,'.treatment-button.primary');

 // 第二位患者（顾小川）不再触发首诊新手引导
 g=model.closePeriod(g);
 g=model.startPlayableCase(g,'clinic-wind');
 assert.equal(firstVisitLesson(g),undefined);
 assert.equal(firstVisitLesson({...g,practice:'lesson'}),undefined);
});
