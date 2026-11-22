import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {clinicalCase,AXES} from '../qa/test-build/clinical.js';
import {scoreDiagnosis} from '../qa/test-build/treatment-evaluation.js';
import {assessClinical} from '../qa/test-build/clinical.js';

const start=()=>m.startCase(m.createGame(),'clinic-qinghe');
const decide=(g,eight)=>({...g.draft.clinical,eight});

test('八纲各组首次保存锁定，后续不能改值或删除，未答组仍可提交',()=>{
 let g=start();g=m.recordClinicalDecision(g,decide(g,{location:'表'}));
 const first=structuredClone(g.draft.diagnosticRun.decisions);
 g=m.recordClinicalDecision(g,decide(g,{location:'里',temperature:'寒热不显'}));
 assert.deepEqual(g.draft.clinical.eight,{location:'表',temperature:'寒热不显'});
 assert.equal(g.draft.diagnosticRun.decisions.eight.location,first.eight.location);
 g=m.recordClinicalDecision(g,decide(g,{}));
 assert.deepEqual(g.draft.clinical.eight,{location:'表',temperature:'寒热不显'});
});

test('待辨同样锁定，换view或临床route不能绕过模型入口',()=>{
 let g=start();g=m.recordClinicalDecision(g,decide(g,{temperature:'待辨'}));
 for(const route of ['diagnose','visit','adjust']){
  g={...g,route};g=m.recordClinicalDecision(g,{...decide(g,{temperature:'寒热不显'}),view:{axis:'temperature',step:'eight'}});
  assert.equal(g.draft.clinical.eight.temperature,'待辨');
 }
});

test('刷新、暂存与续诊继续锁住当前保存值',()=>{
 let g=start();g=m.recordClinicalDecision(g,decide(g,{temperature:'热'}));
 g=m.restoreSave(JSON.stringify(g));assert.ok(g);
 g=m.parkVisit(g);g=m.startCase(g,'clinic-qinghe');
 g=m.recordClinicalDecision(g,decide(g,{temperature:'寒热不显'}));
 assert.equal(g.draft.clinical.eight.temperature,'热');
});

test('失败未提交不污染原档，成功重试时可以提交另一个选择',()=>{
 const old=start(),raw=JSON.stringify(old),entries=new Map([[m.SAVE_KEY,raw]]);
 const storage={getItem:key=>entries.get(key)??null,setItem:(key,value)=>{if(key===m.SAVE_KEY)throw Error('quota');entries.set(key,value);}};
 const pending=m.recordClinicalDecision(old,decide(old,{temperature:'热'}));
 assert.throws(()=>m.saveGame(storage,pending),/quota/);
 assert.equal(old.draft.clinical.eight.temperature,undefined);
 assert.equal(entries.get(m.SAVE_KEY),raw);
 const retry=m.recordClinicalDecision(old,decide(old,{temperature:'寒热不显'}));
 assert.equal(retry.draft.clinical.eight.temperature,'寒热不显');
});

test('旧档首答错当前已改对不回退，历史首次计分保持原口径',()=>{
 let g=start(),c=clinicalCase(g.draft.caseId);
 g=m.recordClinicalDecision(g,decide(g,{location:'表'}));
 g.draft.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};
 g.draft.clues=structuredClone(c.facts);g.draft.route='formula';g.draft.formula='B';g.draft.recipe={...m.emptyStock(),...m.getFormula('B').recipe};
 g=m.restoreSave(JSON.stringify(g));assert.ok(g);
 const before=structuredClone(g.draft.diagnosticRun.decisions);
 const original=JSON.stringify(g);
 g=m.recordClinicalDecision(g,{...g.draft.clinical,eight:{...g.draft.clinical.eight,location:'表'}});
 assert.equal(g.draft.clinical.eight.location,'里');assert.deepEqual(g.draft.diagnosticRun.decisions,before);assert.equal(JSON.stringify(g),original);
 const d=g.draft,report=assessClinical(c.id,d.clinical,d.clues,d.clues.map(f=>f.id),'formula',d.formula,d.recipe);
 const score=scoreDiagnosis({...d,clinicalReport:report});
 assert.equal(score.items.find(i=>i.id==='eight').score,26.2);
});
