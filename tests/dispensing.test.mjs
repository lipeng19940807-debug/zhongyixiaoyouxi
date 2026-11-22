import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {freshDispensing,dispensingAction,validDispensing,dispensingComplete,dispensingProfile,currentWeighHerb} from '../qa/test-build/dispensing.js';
import {dispense} from './dispensing-helper.mjs';
import {CLINICAL_CASES,AXES,PATTERNS} from '../qa/test-build/clinical.js';
import {EXPANDED_HERBS} from '../qa/test-build/content.js';
const draft=(formula='B')=>m.chooseFormula(m.startCase(m.createGame(),'clinic-qinghe'),formula);
function formed(g){const c=CLINICAL_CASES[0];for(const f of c.facts)g=m.addClue(g,f);g.draft.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};g.draft.guess=0;g.draft.support=c.facts.map(f=>f.id);return g;}
function untilHeat(){let g=m.openDispensing(draft());while(g.draft.dispensing.stage==='weigh'){const s=g.draft.dispensing,id=currentWeighHerb(s);g=m.changeDispensing(g,{type:'measure',grams:s.recipe[id]});g=m.changeDispensing(g,{type:'weigh'});}g=m.changeDispensing(g,{type:'resume'});for(let i=0;i<12;i++)g=m.changeDispensing(g,{type:'tick',dt:.5});return m.changeDispensing(g,{type:'heat'});}
test('称量必须与当前处方完全一致，过量、漏药不能入包',()=>{
 let g=m.openDispensing(draft()),s=g.draft.dispensing,id=currentWeighHerb(s);
 assert.ok(validDispensing(s));assert.throws(()=>m.changeDispensing(g,{type:'weigh'}),/克数/);
 g=m.changeDispensing(g,{type:'measure',grams:s.recipe[id]+1});assert.throws(()=>m.changeDispensing(g,{type:'weigh'}),/克数/);
 assert.throws(()=>m.changeDispensing(g,{type:'measure',grams:1.5}),/整数/);
 assert.throws(()=>m.changeDispensing(g,{type:'pack'}),/核对/);
});
test('完整两煎、姓名药签核对与完成动作不扣款、不重复扣材料',()=>{
 const original=draft(),before=structuredClone(original.stock),cash=original.cash;let g=dispense(original),s=g.draft.dispensing;
 assert.ok(validDispensing(s));assert.equal(s.stage,'done');assert.deepEqual(s.filtered,[1,2]);assert.equal(s.nameChecked,true);assert.equal(s.labelChecked,true);
 assert.deepEqual(g.stock,before);assert.equal(g.cash,cash);assert.equal(m.changeDispensing(g,{type:'pack'}),g);assert.equal(dispensingComplete(s,g.draft.formula,g.draft.recipe),true);
 assert.equal(g.draft.guess,null);assert.deepEqual(g.draft.support,[]);
});
test('操作辅助不改变辨证、方药和奖励；结案时库存只扣一次并保存过程',()=>{
 let g=draft(),c=CLINICAL_CASES[0];for(const f of c.facts)g=m.addClue(g,f);
 g.draft.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};g.draft.guess=PATTERNS.findIndex(p=>p.id===c.patterns[0]);g.draft.support=c.facts.map(f=>f.id);g=m.recordCareConversation(g,'reason');
 assert.equal(m.commitVisit(g).visits.length,1);assert.equal(m.commitVisit(g).visits[0].dispensing,undefined);const before=structuredClone(g.stock),recipe=structuredClone(g.draft.recipe);g=dispense(g);g=m.commitVisit(g);
 assert.equal(g.visits[0].correct,true);assert.equal(g.visits[0].dispensing.usedAssist,true);assert.equal(g.learning.insight,10);
 for(const id of Object.keys(recipe))assert.equal(g.stock[id],before[id]-recipe[id]);
 const twice=m.commitVisit(g);assert.deepEqual(twice.stock,g.stock);assert.equal(twice.visits.length,1);
});
test('暂停、刷新、暂存换人保留本味称量与阶段，不离线煎煮',()=>{
 let g=m.openDispensing(draft());g=m.changeDispensing(g,{type:'measure',grams:3});let r=m.restoreSave(JSON.stringify(g));assert.equal(r.draft.dispensing.grams,3);
 g=untilHeat();g=m.changeDispensing(g,{type:'tick',dt:.5});r=m.restoreSave(JSON.stringify(g));assert.equal(r.draft.dispensing.paused,true);const b=structuredClone(r.draft.dispensing.brew);r=m.changeDispensing(r,{type:'tick',dt:10000});assert.deepEqual(r.draft.dispensing.brew,b);
 r=formed(r);r=m.parkVisit(r);r=m.closePeriod(r);r.xp=80;r=m.startCase(r,'clinic-wind');r=m.startCase(r,'clinic-qinghe');assert.equal(r.route,'adjust');assert.deepEqual(r.draft.dispensing.brew,b);
});
test('大dt不补算后台时间，未沸、未稳、未滤完均不得前进',()=>{
 let g=untilHeat(),before=g.draft.dispensing.brew.heat;g=m.changeDispensing(g,{type:'tick',dt:999});assert.ok(g.draft.dispensing.brew.heat-before<25);assert.throws(()=>m.changeDispensing(g,{type:'filter'}),/起沸/);
 assert.throws(()=>m.changeDispensing(g,{type:'collect'}),/滤出/);
});
test('持续大火导致本轮失败，重试保留称量记录且不重复耗材',()=>{
 let g=untilHeat(),stock=structuredClone(g.stock);for(let i=0;i<80;i++)g=m.changeDispensing(g,{type:'tick',dt:.5});
 assert.equal(g.draft.dispensing.brew.stage,'burned');assert.equal(g.draft.dispensing.paused,true);assert.throws(()=>m.changeDispensing(g,{type:'filter'}),/起沸/);
 const weighed=structuredClone(g.draft.dispensing.weighed);g=m.changeDispensing(g,{type:'retry'});assert.equal(g.draft.dispensing.retries,1);assert.deepEqual(g.draft.dispensing.weighed,weighed);assert.deepEqual(g.stock,stock);
});
test('改方或改克数使旧完成记录失效，只有明确重新核药才重开阶段',()=>{
 let g=dispense(draft()),old=structuredClone(g.draft.dispensing);g=m.setHerbGrams(g,'renshen',10);
 assert.deepEqual(g.draft.dispensing,old);assert.equal(dispensingComplete(old,g.draft.formula,g.draft.recipe),false);assert.equal(m.visitTask(formed(g)).route,'adjust');
 assert.throws(()=>m.changeDispensing(g,{type:'pack'}),/变化/);g=m.openDispensing(g);assert.equal(g.draft.dispensing.stage,'weigh');assert.equal(g.draft.dispensing.recipe.renshen,10);
});
test('丸剂与特殊处理配方只调剂核签，不伪造普通汤剂工序',()=>{
 for(const formula of ['baohe','yiwei']){let g=draft(formula);g=m.buyPrescriptionShortage(g,'stock-'+formula);g=dispense(g);assert.equal(dispensingProfile(formula,g.draft.recipe).standard,false);assert.deepEqual(g.draft.dispensing.filtered,[]);assert.equal(g.draft.dispensing.soak,0);assert.ok(validDispensing(g.draft.dispensing));}
});
test('旧草稿/已结案病案无新字段可加载，不补造煎药历史',()=>{
 let g=draft();delete g.draft.dispensingRequired;assert.ok(m.restoreSave(JSON.stringify(g)));assert.equal(m.restoreSave(JSON.stringify(g)).draft.dispensing,undefined);
});
test('新增药材前的已结案调剂仍按原记录读回，不改动病案处方',()=>{
 const archived=m.commitVisit(dispense(formed(draft())));
 for(const [id] of EXPANDED_HERBS){
  delete archived.stock[id];
  delete archived.visits[0].recipe[id];
  delete archived.visits[0].dispensing.recipe[id];
 }
 const restored=m.restoreSave(JSON.stringify(archived));
 assert.ok(restored);
 assert.deepEqual(restored.visits,JSON.parse(JSON.stringify(archived.visits)));
 assert.equal(restored.stock.huangqi,0);
});
test('损坏的调剂字段拒绝加载，旧原文由保存层保留',()=>{
 const g=dispense(draft());for(const mutate of [s=>s.soak=-1,s=>s.weighed.renshen=99,s=>s.filtered=[1,1],s=>s.brew.heat=Infinity,s=>s.nameChecked=false,s=>s.stage='filter',s=>s.filtered=[2,1]]){const bad=structuredClone(g);mutate(bad.draft.dispensing);assert.equal(m.restoreSave(JSON.stringify(bad)),null);}
});
