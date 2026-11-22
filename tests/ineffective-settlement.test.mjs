import test from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../qa/test-build/model.js';
import {AXES,clinicalCase} from '../qa/test-build/clinical.js';
import {coursePreview} from '../qa/test-build/care-progress.js';
import {directTreatmentSummary,treatmentAmounts,isIneffectiveTreatment} from '../qa/test-build/treatment-result.js';

function ready({xp=0,fee='standard',outcome='ineffective',missing=false}={}){
 let game=model.useSingleVisitResults({...model.createGame(),xp});
 const c=clinicalCase('clinic-qinghe');
 game=model.startCase(game,c.id);
 for(const question of c.info.questions)game=model.ask(game,question.id);
 for(const clue of c.facts)if(!missing||clue.id!=='pulse')game=model.addClue(game,clue);
 game=model.recordClinicalDecision(game,{
  eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),
  pattern:outcome==='ineffective'?'blood':c.patterns[0],method:c.methods[0],
 });
 const formula=outcome==='ineffective'?'A':c.rules[0].formula;
 game=model.chooseFormula(game,formula);
 if(outcome==='partial')game.draft.clinical.eight.location='表';
 game=model.buyPrescriptionShortage(game,'settlement-regression-stock');
 return model.setVisitFee(game,fee);
}
function settle(options){
 const before=ready(options),after=model.commitVisit(before,undefined,true),visit=after.visits.at(-1);
 return {before,after,visit};
}

test('无效治疗按等级与约定诊金后减半，账本/奖励/结果封存一致',()=>{
 for(const [xp,fee,quoted,paid,growth] of [[0,'standard',40,20,0],[80,'standard',48,24,4],[80,'half',24,12,2],[80,'waived',0,0,0]]){
  const {before,after,visit}=settle({xp,fee});
  const preview=coursePreview(after,visit);
  assert.equal(preview.state,'uncertain');
  assert.equal(directTreatmentSummary(visit,preview.state,preview.goals).title,'治疗无效');
  assert.equal(isIneffectiveTreatment(visit,preview.state),true);
  assert.equal(visit.income,paid);
  assert.equal(visit.care.fee.paid,paid);
  assert.equal(visit.rewards.insight,4);
  assert.deepEqual(visit.ineffectiveSettlement,{feeBefore:quoted,insightBefore:8});
  assert.equal(visit.growthBonus?.fee??0,growth);
  assert.equal(after.cash,before.cash+paid);
  assert.equal(after.ledger.find(entry=>entry.id===visit.id).amount,paid);
  assert.equal(after.learning.insight,before.learning.insight+4);
  assert.equal(after.learning.entries.find(entry=>entry.id==='insight:'+visit.id).amount,4);
  assert.equal(treatmentAmounts(visit).income,paid);
  assert.ok(model.validateSave(after));
  assert.deepEqual(model.restoreSave(JSON.stringify(after)).visits.at(-1),JSON.parse(JSON.stringify(visit)));
  assert.equal(model.commitVisit(after),after);
  const duplicate=model.commitVisit({...after,draft:before.draft});
  assert.equal(duplicate.cash,after.cash);
  assert.deepEqual(duplicate.ledger,after.ledger);
 }
});

test('证据不足同属无效时减半，部分改善/有效/观察按原规则',()=>{
 const missing=settle({missing:true});
 assert.equal(missing.visit.income,20);
 assert.equal(missing.visit.rewards.insight,4);
 for(const [outcome,insight,state] of [['effective',10,'recovered'],['partial',8,'recovered']]){
  const {visit,after}=settle({outcome,xp:80});
  assert.equal(coursePreview(after,visit).state,state);
  assert.equal(visit.income,48);
  assert.equal(visit.rewards.insight,insight);
  assert.equal(visit.ineffectiveSettlement,undefined);
 }
 const before=ready({outcome:'effective',xp:80});
 before.draft.route='observe';
 const observed=model.commitVisit(before);
 assert.equal(observed.visits.at(-1).income,24);
 assert.equal(observed.visits.at(-1).ineffectiveSettlement,undefined);
 assert.equal(isIneffectiveTreatment({...missing.visit,route:'needle'},'uncertain'),false);
});

test('旧结案保持原实收，新增结案存档拒写可重试且不重复付奖',()=>{
 const {before,after,visit}=settle();
 const historical=structuredClone(after);
 delete historical.visits[0].ineffectiveSettlement;
 historical.visits[0].income=40;historical.visits[0].care.fee.paid=40;
 historical.visits[0].rewards.insight=8;
 historical.ledger.find(entry=>entry.id===visit.id).amount=40;
 const restored=model.restoreSave(JSON.stringify(historical));
 assert.equal(restored.visits[0].income,40);
 assert.equal(restored.visits[0].rewards.insight,8);
 assert.equal(treatmentAmounts(restored.visits[0]).settlementNote,undefined);
 const invalid=structuredClone(after);invalid.visits[0].ineffectiveSettlement.feeBefore=41;
 assert.ok(model.validateSave(invalid)); // odd quoted values use floor rounding
 invalid.visits[0].ineffectiveSettlement.feeBefore=42;
 assert.equal(model.validateSave(invalid),false);
 const missingFee=structuredClone(after);delete missingFee.visits[0].care.fee;
 assert.equal(model.validateSave(missingFee),false);
 const oldRaw=JSON.stringify(before),map=new Map([[model.SAVE_KEY,oldRaw]]);
 let refuse=true;
 const storage={getItem:key=>map.get(key)??null,setItem(key,value){if(refuse&&key===model.SAVE_KEY)throw Error('拒写');map.set(key,value);}};
 assert.throws(()=>model.saveGame(storage,after,oldRaw),/拒写/);
 assert.equal(map.get(model.SAVE_KEY),oldRaw);
 refuse=false;model.saveGame(storage,after,oldRaw);
 const saved=model.restoreSave(map.get(model.SAVE_KEY));
 assert.equal(saved.visits[0].income,20);
 assert.equal(saved.ledger.filter(entry=>entry.kind==='诊金').length,1);
 assert.equal(saved.learning.entries.filter(entry=>entry.id==='insight:'+visit.id).length,1);
});
