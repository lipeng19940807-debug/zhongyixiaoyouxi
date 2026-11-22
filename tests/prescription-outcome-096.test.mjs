import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {AXES,clinicalCase,assessClinical} from '../qa/test-build/clinical.js';
import {scoreDiagnosis,prescriptionFit,formulaScoreParts} from '../qa/test-build/treatment-evaluation.js';
import {simulateTreatment} from '../qa/test-build/treatment-simulation.js';
import {directTreatmentSummary,directTreatmentFeedback,prescriptionEvidenceMissing} from '../qa/test-build/treatment-result.js';

function ready(){
 let game=m.useSingleVisitResults(m.createGame());
 const c=clinicalCase('clinic-qinghe');
 game=m.startCase(game,c.id,true);
 for(const question of c.info.questions)game=m.ask(game,question.id);
 for(const clue of c.facts)game=m.addClue(game,clue);
 game=m.recordClinicalDecision(game,{eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),pattern:c.patterns[0],method:c.methods[0]});
 return m.buyPrescriptionShortage(m.chooseFormula(game,c.rules[0].formula),'outcome-stock');
}
const commit=game=>m.commitVisit(game,undefined,true);
const effect=simulation=>({improvement:simulation.improvement,onsetDays:simulation.onsetDays,recoveryDays:simulation.recoveryDays,outcome:simulation.outcome});
function authoredVisit(caseId,formula,changes={}){
 const base=commit(ready()).visits[0],c=clinicalCase(caseId);
 const clinical={eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),pattern:c.patterns[0],method:c.methods[0]};
 const recipe={...m.emptyStock(),...m.getFormula(formula).recipe,...changes};
 const report=assessClinical(caseId,clinical,c.facts,c.facts.map(f=>f.id),'formula',formula,recipe);
 return {...base,caseId,clues:c.facts,clinical,clinicalReport:report,formula,recipe,diagnosticRun:undefined};
}
const simulate=visit=>simulateTreatment(visit,scoreDiagnosis(visit,true));

test('同一正确处方在缺项或误判时维持同效同天数，综合分照扣且全额诊金',()=>{
 const complete=commit(ready()).visits[0];
 for(const change of [g=>{g.draft.clues=g.draft.clues.filter(f=>!['observe','tongue','pulse'].includes(f.id));},g=>{g.draft.clinical.eight.temperature='热';},g=>{g.draft.clinical.pattern='blood';},g=>{g.draft.clinical.method='补血调血';}]){
  const game=ready();change(game);
  const saved=commit(game),v=saved.visits[0];
  assert.deepEqual(effect(v.simulation),effect(complete.simulation));
  assert.equal(v.simulation.version,2);
  assert.ok(v.settlementReport.total<100);
  assert.equal(v.income,40);assert.equal(v.rewards.insight,8);
  assert.equal(v.ineffectiveSettlement,undefined);
  assert.equal(v.rewards.virtue,3);
  assert.ok(m.validateSave(saved));
 }
 const noFacts={...complete,clues:[],clinicalReport:{...complete.clinicalReport,pattern:false,method:false}};
 assert.deepEqual(effect(simulate(noFacts)),effect(complete.simulation));
});

test('许知夏全方缺望诊仍25%、第5日，同方全对一致',()=>{
 const v=authoredVisit('clinic-blood','C'),full=simulate(v);
 const missing={...v,clues:v.clues.filter(f=>f.id!=='observe'),clinicalReport:{...v.clinicalReport,evidence:false,missing:['observe']}};
 const partial=simulate(missing);
 assert.equal(full.improvement,25);assert.equal(full.onsetDays,5);
 assert.deepEqual(effect(partial),effect(full));
 assert.ok(scoreDiagnosis(missing,true).total<100);
});

test('病例实际支持的两种加减，漏问依据只扣评分，不改变处方药效',()=>{
 for(const [id,formula,herb,grams,fact] of [['clinic-qizhi','B','chenpi',4,'digest'],['clinic-stiff','guizhi','gegen',12,'course']]){
  const full=authoredVisit(id,formula,{[herb]:grams});
  const missing={...full,clues:full.clues.filter(f=>f.id!==fact)};
  missing.clinicalReport=assessClinical(id,missing.clinical,missing.clues,missing.clues.map(f=>f.id),'formula',formula,missing.recipe);
  missing.simulation=simulate(missing);
  assert.equal(prescriptionFit(missing).extra,false);
  assert.equal(formulaScoreParts(missing).extra,true);
  assert.ok(scoreDiagnosis(missing,true).total<scoreDiagnosis(full,true).total);
  assert.deepEqual(effect(simulate(missing)),effect(simulate(full)));
  assert.equal(simulate(missing).grade,100);
  assert.equal(prescriptionEvidenceMissing(missing),true);
  assert.match(directTreatmentFeedback(missing).join('；'),/加味依据尚未记录/);
  assert.doesNotMatch(directTreatmentFeedback(missing).join('；'),/配伍或克数有偏差/);
  const old={...missing,simulation:{...missing.simulation,version:1}};
  assert.match(directTreatmentFeedback(old).join('；'),/配伍或克数有偏差/);
 }
 const c=clinicalCase('clinic-qizhi'),rule=c.rules.find(rule=>rule.formula==='B'),original=rule.optional.chenpi.fact;
 try{
  rule.optional.chenpi.fact='absent-authored-fact';
  const v=authoredVisit(c.id,'B',{chenpi:4});
  assert.equal(prescriptionFit(v).extra,true);
  assert.equal(simulate(v).grade,35);
 }finally{rule.optional.chenpi.fact=original;}
});

test('处方本身的剂量分档，额外药35上限、错方和缺主药0',()=>{
 const base=authoredVisit('clinic-qinghe','B');
 for(const [count,grade] of [[0,100],[1,65],[2,35],[3,0]]){
  const v=structuredClone(base);
  for(const herb of ['renshen','baizhu','fuling'].slice(0,count))v.recipe[herb]=1;
  assert.equal(simulate(v).grade,grade);
 }
 const seven=authoredVisit('clinic-qizhi','yigong');seven.recipe.renshen=1;
 assert.equal(simulate(seven).grade,85);
 const extra=structuredClone(base);extra.recipe.chenpi=4;
 assert.equal(simulate(extra).grade,35);
 extra.recipe.renshen=0;assert.equal(simulate(extra).grade,0);
 const wrong=authoredVisit('clinic-qinghe','C');assert.equal(simulate(wrong).grade,0);
});

test('version1既有16.3%结案和实收不重算，新结果拒写后可重试且不重复奖励',()=>{
 const before=ready(),newGame=commit(before),old=structuredClone(newGame),v=old.visits[0];
 Object.assign(v.simulation,{version:1,grade:65,improvement:16.3,onsetDays:8,recoveryDays:null,outcome:'partial',reason:'必要线索仍缺人物望诊，改善档位受限'});
 old.careTimeline.courses[0].outcome='partial';
 const oldRaw=JSON.stringify(old),restored=m.restoreSave(oldRaw);
 assert.deepEqual(restored.visits[0].simulation,v.simulation);
 assert.equal(restored.visits[0].income,v.income);
 assert.match(directTreatmentSummary(restored.visits[0],'partial',[]).result,/16.3%.*第 8 个游戏日/);
 const baseline=JSON.stringify(before),data=new Map([[m.SAVE_KEY,baseline]]);let refuse=true;
 const storage={getItem:key=>data.get(key)??null,setItem(key,value){if(refuse&&key===m.SAVE_KEY)throw Error('拒写');data.set(key,value);}};
 assert.throws(()=>m.saveGame(storage,newGame,baseline),/拒写/);
 assert.equal(data.get(m.SAVE_KEY),baseline);
 refuse=false;m.saveGame(storage,newGame,baseline);
 const accepted=m.restoreSave(data.get(m.SAVE_KEY));
 assert.equal(accepted.visits[0].simulation.version,2);
 assert.equal(accepted.ledger.filter(entry=>entry.kind==='诊金').length,1);
 assert.equal(accepted.learning.entries.filter(entry=>entry.id==='recovery:clinic-qinghe').length,1);
 assert.equal(m.commitVisit(accepted),accepted);
});
