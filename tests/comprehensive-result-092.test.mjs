import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {AXES,clinicalCase} from '../qa/test-build/clinical.js';
import {capturePulse} from '../qa/test-build/diagnostic-play.js';
import {scoreDiagnosis} from '../qa/test-build/treatment-evaluation.js';
import {simulateTreatment} from '../qa/test-build/treatment-simulation.js';
import {directTreatmentSummary} from '../qa/test-build/treatment-result.js';
function ready(){
 let g=m.useSingleVisitResults(m.createGame());
 const c=clinicalCase('clinic-qinghe');
 g=m.startCase(g,c.id,true);
 for(const question of c.info.questions)g=m.ask(g,question.id);
 for(const fact of c.facts)g=m.addClue(g,fact);
 g=m.recordClinicalDecision(g,{eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),pattern:c.patterns[0],method:c.methods[0]});
 g=m.chooseFormula(g,c.rules[0].formula);
 return m.buyPrescriptionShortage(g,'full-score-stock');
}
function close(g){return m.commitVisit(g,undefined,true);}
function result(g){return close(g).visits.at(-1);}

test('完整操作封存100，分项与总分同源，重看和旧案不回算',()=>{
 const g=close(ready()),v=g.visits[0];
 assert.equal(v.settlementReport.version,3);
 assert.deepEqual(v.settlementReport.items.map(i=>i.score),[20,30,20,30]);
 assert.equal(v.settlementReport.total,100);
 assert.equal(v.simulation.improvement,100);
 assert.deepEqual(v.simulation.symptoms,['食欲','活动耐受']);
 assert.equal(v.rewards.insight,10);
 assert.ok(m.validateSave(g));
 const saved=m.restoreSave(JSON.stringify(g)),before=JSON.stringify(saved);
 assert.match(directTreatmentSummary(saved.visits[0],'recovered',[]).result,/改善 100%/);
 assert.equal(JSON.stringify(saved),before);
 const old=structuredClone(g);delete old.visits[0].simulation;delete old.visits[0].settlementReport;
 const oldRaw=JSON.stringify(old),restored=m.restoreSave(oldRaw);
 assert.equal(restored.visits[0].simulation,undefined);
 assert.equal(restored.visits[0].settlementReport,undefined);
 assert.equal(restored.visits[0].income,40);
});

test('采样、缺舌与错轴继续扣综合分，正确方药效果保持完整',()=>{
 const sampling=ready();sampling.draft.diagnosticRun=capturePulse(capturePulse(sampling.draft.diagnosticRun,{hits:8,total:9,layer:'middle'}),{hits:9,total:9,layer:'middle'});
 const improved=result(sampling);
 assert.ok(improved.settlementReport.total<100);
 assert.equal(improved.simulation.grade,100);
 const missing=ready();missing.draft.clues=missing.draft.clues.filter(f=>f.id!=='tongue');
 const absent=result(missing);
 assert.equal(absent.simulation.improvement,100);
 assert.ok(absent.simulation.missing.includes('tongue'));
 assert.match(absent.simulation.reason,/方剂、配伍和剂量均符合/);
 assert.equal(absent.clinicalReport.matched,false);
 assert.equal(absent.rewards.insight,8);
 assert.equal(absent.rewards.virtue,3);
 const wrong=ready();wrong.draft.clinical.eight.location='表';
 const v=result(wrong);
 assert.equal(v.settlementReport.items[1].score,22.5);
 assert.equal(v.simulation.improvement,100);
});

test('处置30拆解清楚，偏低剂量分级，缺主药或错方0且半奖',()=>{
 const low=m.setHerbGrams(ready(),'renshen',1),partial=result(low);
 assert.equal(partial.simulation.improvement,65);
 assert.match(partial.settlementReport.items[3].reason,/方剂 10\/10 · 配伍 10\/10 · 剂量 7.5\/10/);
 assert.equal(partial.income,40);assert.equal(partial.rewards.insight,8);
 for(const change of [g=>m.setHerbGrams(g,'renshen',0),g=>m.buyPrescriptionShortage(m.chooseFormula(g,'C'),'wrong-stock')]){
  const v=result(change(ready()));
  assert.equal(v.simulation.improvement,0);
  assert.equal(v.income,20);assert.equal(v.rewards.insight,4);
  assert.ok(v.settlementReport.items[0].score>0);
  assert.ok(v.settlementReport.items[1].score>0);
 }
});

test('自然部分改善病例满分仍获匹配感悟，观察无药物疗效',()=>{
 const v=result(ready()),c=clinicalCase('clinic-blood');
 const blood={...v,caseId:c.id,clues:c.facts,clinical:{eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),pattern:c.patterns[0],method:c.methods[0]},clinicalReport:{...v.clinicalReport,caseRevision:c.revision},formula:c.rules[0].formula,recipe:{...m.emptyStock(),...m.getFormula(c.rules[0].formula).recipe},diagnosticRun:undefined};
 const score=scoreDiagnosis(blood,true),simulation=simulateTreatment(blood,score);
 assert.equal(score.total,100);assert.equal(score.matched,true);
 assert.equal(simulation.grade,100);assert.equal(simulation.improvement,25);
 const observe=ready();observe.draft.route='observe';observe.draft.casePlan.target='meal';
 const saved=close(observe),observed=saved.visits[0];
 assert.equal(observed.settlementReport.items[3].score,30);
 assert.equal(observed.settlementReport.items[3].title,'观察安排');
 assert.equal(observed.simulation.improvement,null);
 assert.equal(observed.ineffectiveSettlement,undefined);
 assert.ok(m.validateSave(saved));
});

test('旧草稿首错后改对仍保留半轴，分项与总分准确相加且可保存',()=>{
 const g=ready();g.draft.diagnosticRun.decisions.eight.location='表';
 const after=close(g),v=after.visits[0];
 assert.equal(v.settlementReport.items[1].score,26.25);
 assert.equal(v.settlementReport.total,96.25);
 assert.equal(v.simulation.grade,100);
 assert.equal(Math.round(v.settlementReport.items.reduce((sum,i)=>sum+i.score,0)*100)/100,v.settlementReport.total);
 assert.ok(m.validateSave(after));
 const tampered=structuredClone(after);tampered.visits[0].simulation.improvement=-1;
 assert.equal(m.validateSave(tampered),false);
});
