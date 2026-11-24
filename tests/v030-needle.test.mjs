import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as m from '../qa/test-build/model.js';
import {AXES,clinicalCase,clinicalNeedleRule,expectedNeedleTechnique,QINGHE_NEEDLE} from '../qa/test-build/clinical.js';
import {scoreDiagnosis} from '../qa/test-build/treatment-evaluation.js';
import {needleTierOf,simulateTreatment} from '../qa/test-build/treatment-simulation.js';
import {ACUPOINT_LIST,learnedAcupointIds} from '../qa/test-build/acupoint-guide.js';
import {trialRank,trialRecordSummary} from '../qa/test-build/trial-summary.js';
import {scoredInquiryRounds} from '../qa/test-build/qinghe-inquiry.js';
import {clinicalTongue,newObservation,patientAsset} from '../qa/test-build/observation.js';
import {confirmObservation,draftObservation,observationTargets} from '../qa/test-build/observation-targets.js';
import {needleTimingConfig,needleTimingPhase,needleTimingReading} from '../qa/test-build/needle-timing.js';
import {STORY_CASES} from '../qa/test-build/story-clinic.js';

const restore = game => {
 const saved = m.restoreSave(JSON.stringify(game));
 assert.ok(saved, '正常接诊存档必须能恢复');
 return saved;
};
const baseline = () => {
 const game = m.restoreSave(readFileSync('qa/story-expansion/old-53-day5.json', 'utf8'));
 assert.ok(game);
 return m.useGuidedExams(m.useSingleVisitResults(game));
};
function completeExam(game, caseId, pulseHits=8){
 const authored=clinicalCase(caseId);
 let next=m.startPlayableCase(game,caseId);
 const rounds=scoredInquiryRounds(caseId);
 assert.equal(rounds.length,3);
 for(const [index,round] of rounds.entries()){
  next=m.answerScoredInquiry(next,index,round.options.find(option=>option.points===10).key);
  next=m.nextScoredQuestion(next);
 }
 next=m.startCasePlanDiagnosis(next);
 for(const view of ['face','tongue'])next=m.closeUnavailableObservation(next,view);
 next=m.finishDiagnosticPulse(m.navigate(next,'pulse'),pulseHits);
 next=m.recordGuidedPulseResult(next);
 const eight=Object.fromEntries(AXES.map(axis=>[axis.id,authored.eight[axis.id][0]]));
 next=m.recordClinicalDecision(next,{eight,pattern:'',method:''});
 next=m.recordClinicalDecision(next,{eight,pattern:authored.patterns[0],method:''});
 next=m.recordClinicalDecision(next,{eight,pattern:authored.patterns[0],method:authored.methods[0]});
 next=m.finishClinicalDiagnosis(restore(next));
 assert.equal(next.route,'adjust');
 return next;
}
function finishNeedle(game, points, technique){
 let next=m.startClinicalNeedle(game);
 const deficit=points.length-next.stock.needle;
 if(deficit>0)next=m.buyStock(next,'needle',deficit,'v030-needle-'+next.draft.id);
 for(const id of points)next=m.toggleClinicalNeedlePoint(next,id);
 if(technique)next={...next,draft:{...next.draft,needleTechnique:technique}};
 next=m.startClinicalNeedleTiming(next);
 const phase=needleTimingPhase(1600,needleTimingConfig(false,true));
 for(const target of points){
  next=m.recordShot(next,{id:next.draft.id+'-'+target,target,error:phase.distanceMs/40,timingMs:Math.round(phase.distanceMs),...needleTimingReading(phase)});
 }
 next=m.navigate(next,'needleResult');
 return restore(m.commitVisit(next));
}

const qinghePoints=QINGHE_NEEDLE.points.map(id=>({...QINGHE_NEEDLE.options.find(option=>option.id===id)}));
function needleVisit(points,technique){
 return {caseId:'clinic-qinghe',route:'needle',formula:'',recipe:{...m.emptyStock(),needle:points.length},clues:[],targets:points.map(p=>p.id),shots:[],
  clinicalReport:{caseRevision:'20261101-v1',sources:[],eight:[],pattern:false,method:false,evidence:true,missing:[],formula:null,dose:null,doseIssues:[],matched:false,summary:'',
   needle:{ruleId:QINGHE_NEEDLE.id,basis:'饭后胀闷，嗳气后稍舒',points,...(technique?{technique}:{})}}};
}

test('手法写入草稿、刷新后保留，并在结案报告里封存',()=>{
 const c=clinicalCase('clinic-qinghe');
 let game=m.startCase(m.useSingleVisitResults(m.createGame()),c.id);
 for(const q of c.info.questions)game=m.ask(game,q.id);
 for(const clue of c.facts.filter(f=>['observe','tongue','pulse'].includes(f.id)))game=m.addClue(game,clue);
 game=m.finishClinicalDiagnosis(m.recordClinicalDecision(game,{eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),pattern:c.patterns[0],method:c.methods[0]}));
 game=m.startClinicalNeedle(game);
 assert.equal(game.draft.needleTechnique,'bu');
 game={...game,draft:{...game.draft,needleTechnique:'xie'}};
 const restored=restore(game);
 assert.equal(restored.draft.needleTechnique,'xie');
 const committed=finishNeedle(m.navigate(restored,'needleSelect'),QINGHE_NEEDLE.points,'xie');
 assert.equal(committed.visits[0].clinicalReport.needle.technique,'xie');
 assert.equal(committed.visits[0].settlementReport.items.at(-1).score,24);
});

test('旧报告缺手法仍可恢复，显示为未记录且不重算旧分',()=>{
 const committed=finishNeedle(m.navigate(restore((()=>{
  const c=clinicalCase('clinic-qinghe');
  let g=m.startCase(m.useSingleVisitResults(m.createGame()),c.id);
  for(const q of c.info.questions)g=m.ask(g,q.id);
  for(const clue of c.facts.filter(f=>['observe','tongue','pulse'].includes(f.id)))g=m.addClue(g,clue);
  return m.finishClinicalDiagnosis(m.recordClinicalDecision(g,{eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]}));
 })()),'needleSelect'),QINGHE_NEEDLE.points);
 const old=structuredClone(committed);
 delete old.visits[0].clinicalReport.needle.technique;
 old.visits[0].settlementReport.items.at(-1).title='针灸选穴';
 old.visits[0].settlementReport.items.at(-1).score=30;
 const restored=restore(old);
 assert.equal(restored.visits[0].clinicalReport.needle.technique,undefined);
 assert.equal(restored.visits[0].settlementReport.items.at(-1).score,30);
});

test('针灸处置按 24 选穴 + 6 手法计分；缺手法只计选穴',()=>{
 const all=qinghePoints;
 const bu=scoreDiagnosis(needleVisit(all,'bu'),true);
 assert.equal(bu.items.at(-1).title,'针灸处置');
 assert.equal(bu.items.at(-1).score,30);
 assert.match(bu.items.at(-1).reason,/24\/24/);
 assert.match(bu.items.at(-1).reason,/6\/6/);
 const xie=scoreDiagnosis(needleVisit(all,'xie'),true);
 assert.equal(xie.items.at(-1).score,24);
 assert.match(xie.items.at(-1).reason,/0\/6/);
 const legacy=scoreDiagnosis(needleVisit(all),true);
 assert.equal(legacy.items.at(-1).score,24);
 assert.match(legacy.items.at(-1).reason,/旧记录未记录手法/);
});

test('三档定性疗效：全中且手法相合、命中过半、命中不足一半',()=>{
 const all=qinghePoints,tech=expectedNeedleTechnique('clinic-qinghe');
 assert.equal(needleTierOf(needleVisit(all,tech)),'clear');
 assert.equal(needleTierOf(needleVisit(all,'xie')),'relaxed');
 assert.equal(needleTierOf(needleVisit(all.slice(0,2),tech)),'relaxed');
 assert.equal(needleTierOf(needleVisit(all.slice(0,1),tech)),'limited');
 for(const [tier,points,technique] of [['clear',all,tech],['relaxed',all.slice(0,2),tech],['limited',all.slice(0,1),tech]]){
  const v=needleVisit(points,technique),score=scoreDiagnosis(v,true),sim=simulateTreatment(v,score);
  assert.equal(sim.needleTier,tier);
  assert.equal(sim.version,3);
  assert.equal(sim.improvement,null);
  assert.equal(sim.onsetDays,null);
  assert.doesNotMatch(sim.reason,/%|游戏日/);
 }
});

test('收效有限按方药同款半价结算，经络通畅一次发 3 医德',()=>{
 const story=STORY_CASES.find(item=>item.id==='story-lu-qian');
 const rule=clinicalNeedleRule(story.id);
 const base=completeExam({...baseline(),day:story.day,period:story.day,cash:9999},story.id);
 const wrong=rule.options.filter(point=>!rule.points.includes(point.id)).slice(0,3).map(point=>point.id);
 const limited=finishNeedle(base,[rule.points[0],...wrong]);
 const lv=limited.visits.at(-1);
 assert.ok(lv.ineffectiveSettlement,'命中不足一半应半价');
 assert.equal(lv.income,Math.floor(lv.ineffectiveSettlement.feeBefore/2));
 assert.equal(lv.rewards.insight,Math.floor(lv.ineffectiveSettlement.insightBefore/2));
 assert.equal(lv.simulation.needleTier,'limited');
 assert.equal(lv.rewards.virtue,0);

 const base2=completeExam({...baseline(),day:story.day,period:story.day,cash:9999},story.id);
 const clear=finishNeedle(base2,rule.points,expectedNeedleTechnique(story.id));
 const cv=clear.visits.at(-1);
 assert.equal(cv.simulation.needleTier,'clear');
 assert.ok(cv.rewards.virtue>=3,'经络通畅应发 3 医德');
 assert.ok(clear.learning.claimed.includes('recovery:'+story.id));
 const virtue=clear.learning.virtue;
 assert.strictEqual(m.commitVisit(clear),clear);
 assert.equal(clear.learning.virtue,virtue);
});

test('已习得穴位与二十日行医录都由现有病案推导',()=>{
 const committed=finishNeedle(m.navigate(restore((()=>{
  const c=clinicalCase('clinic-qinghe');
  let g=m.startCase(m.useSingleVisitResults(m.createGame()),c.id);
  for(const q of c.info.questions)g=m.ask(g,q.id);
  for(const clue of c.facts.filter(f=>['observe','tongue','pulse'].includes(f.id)))g=m.addClue(g,clue);
  return m.finishClinicalDiagnosis(m.recordClinicalDecision(g,{eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]}));
 })()),'needleSelect'),QINGHE_NEEDLE.points);
 assert.equal(learnedAcupointIds(committed).length,3);
 assert.ok(ACUPOINT_LIST.length>=29);
 const summary=trialRecordSummary(committed);
 assert.equal(summary.needle,1);
 assert.equal(summary.learnedPoints,3);
 assert.equal(summary.pointTotal,ACUPOINT_LIST.length);
 assert.equal(summary.total,1);
 assert.equal(trialRank({total:0,formula:0,needle:0,level:1,virtue:0,comics:0,learnedPoints:0}).title,'初立杏林');
 assert.equal(trialRank({total:20,formula:4,needle:3,level:3,virtue:0,comics:0,learnedPoints:0}).title,'针药兼通');
 assert.equal(trialRank({total:30,formula:5,needle:3,level:4,virtue:12,comics:4,learnedPoints:10}).title,'仁心济世');
});

test('泻法节奏周期比平法更明快，且保留原有默认配置',()=>{
 const ping=needleTimingConfig(false,true,'ping');
 const xie=needleTimingConfig(false,true,'xie');
 const def=needleTimingConfig(false,true);
 assert.deepEqual(ping,def);
 assert.ok(xie.cycleMs<ping.cycleMs,'泻法周期应短于平法');
 assert.ok(xie.perfectMs<ping.perfectMs,'泻法完美窗口应更紧凑');
});
