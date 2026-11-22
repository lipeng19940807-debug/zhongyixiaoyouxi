import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
// Historical workflow saves must retain their original cases and grading.
const legacyGame=()=>{const g=m.createGame();delete g.contentEdition;delete g.learning;g.selectedCase='yuning';return g;};
import { FORMULAS, MATERIALS, EXPANDED_HERBS } from '../qa/test-build/content.js';

function ready() {
 let g=m.startCase({...legacyGame(),day:2,period:2},'xiaoman');
 g=m.ask(g,'when');g=m.ask(g,'change');g.draft.guess=1;g.draft.support=['timing'];
 g=m.chooseFormula(g,'B');g.draft.explanations=['reason'];return g;
}
test('真实方名、药材名、方谱来源和整数克基准齐备',()=>{
 assert.deepEqual(FORMULAS.slice(0,3).map(f=>f.name),['芍药甘草汤','四君子汤','四物汤']);
 assert.equal(FORMULAS.length,22);assert.equal(new Set(FORMULAS.map(f=>f.id)).size,22);
 assert.ok(MATERIALS.every(m=>!m.name.includes('材料 ')));
 assert.ok(FORMULAS.every(f=>f.sources.length>0&&Object.values(f.recipe).every(g=>Number.isSafeInteger(g)&&g>0)));
});
test('旧库存和活动方药草稿为新药材补零，未购买的药材仍可按克补齐',()=>{
 let g=ready();
 const beforeCash=g.cash, beforeRenshen=g.stock.renshen;
 const old=structuredClone(g);
 for(const [id] of EXPANDED_HERBS){
  delete old.stock[id];
  delete old.draft.recipe[id];
  old.draft.treatmentUI?.undo&&delete old.draft.treatmentUI.undo[id];
  for(const recipe of Object.values(old.draft.treatmentUI?.recipes??{}))delete recipe[id];
 }
 g=m.restoreSave(JSON.stringify(old));
 assert.ok(g);
 assert.equal(g.cash,beforeCash);
 assert.equal(g.stock.renshen,beforeRenshen);
 assert.equal(g.stock.huangqi,0);
 assert.equal(g.draft.recipe.huangqi,0);
 assert.deepEqual(m.restoreSave(JSON.stringify(g)),g);
 g=m.buyStock(g,'huangqi',7,'expanded-herb');
 assert.equal(g.stock.huangqi,7);
 assert.equal(g.cash,beforeCash-2);
});
test('四君子汤基准为四味33g，加减1g不扣库存或现金',()=>{
 const g=ready();assert.equal(m.recipeWeight(g.draft.recipe),33);
 assert.deepEqual([g.draft.recipe.renshen,g.draft.recipe.baizhu,g.draft.recipe.fuling,g.draft.recipe.zhigancao],[9,9,9,6]);
 const adjusted=m.setHerbGrams(g,'renshen',10);assert.equal(m.recipeWeight(adjusted.draft.recipe),34);
 assert.equal(adjusted.cash,g.cash);assert.deepEqual(adjusted.stock,g.stock);assert.equal(g.draft.recipe.renshen,9);
});
test('输入拒绝小数、负数、NaN和超过本局上限的用量',()=>{
 const g=ready();for(const grams of [-1,1.5,NaN,Infinity,1000])assert.throws(()=>m.setHerbGrams(g,'renshen',grams));
});
test('缺药时保留计划克数，提交被阻止且不产生负库存',()=>{
 const g=m.setHerbGrams(ready(),'renshen',30);const stock=structuredClone(g.stock);
 assert.equal(m.canAffordRecipe(g,g.draft.recipe),false);assert.throws(()=>m.commitVisit(g),/库存不足/);assert.deepEqual(g.stock,stock);
});
test('提交按实际克数逐味扣减，病案保留同一张加减方',()=>{
 const g=m.setHerbGrams(ready(),'renshen',10),before=g.stock;
 const n=m.commitVisit(g);assert.equal(n.stock.renshen,before.renshen-10);assert.equal(n.stock.baizhu,before.baizhu-9);
 assert.equal(n.stock.fuling,before.fuling-9);assert.equal(n.stock.zhigancao,before.zhigancao-6);
 assert.equal(n.visits[0].recipe.renshen,10);assert.equal(m.recipeWeight(n.visits[0].recipe),34);assert.equal(n.visits[0].formulaName,'四君子汤（加减）');g.draft.recipe.renshen=7;assert.equal(n.visits[0].recipe.renshen,10);
 assert.equal(n.cash,g.cash+40);assert.equal(m.commitVisit(n).visits.length,1);
});
test('按克采购与成本取整共用规则，针灸仍按份且重复订单幂等',()=>{
 let g=legacyGame();const old=g.stock.renshen;
 g=m.buyStock(g,'renshen',1,'one-gram');assert.equal(g.stock.renshen,old+1);assert.equal(g.cash,143);
 assert.deepEqual(m.buyStock(g,'renshen',1,'one-gram'),g);
 g=m.buyStock(g,'baishao',10,'ten-grams');assert.equal(g.cash,141);assert.equal(g.stock.baishao,40);
 g=m.buyStock(g,'needle',2,'needles');assert.equal(g.cash,137);assert.equal(g.stock.needle,5);
 assert.equal(m.recipeCost({...m.emptyStock(),renshen:9,baizhu:9,fuling:9,zhigancao:6}),9);
});
test('一键补齐按当前加减方精确采购缺量，只记一笔账且不重复扣款',()=>{
 let g=m.chooseFormula(ready(),'C');g=m.setHerbGrams(g,'chenpi',13);g.stock.chuanxiong=2;g.stock.shudihuang=0;
 const before=structuredClone(g),plan=m.prescriptionShortage(g);
 assert.deepEqual(plan.items.map(x=>[x.id,x.grams]),[['chuanxiong',4],['shudihuang',12],['chenpi',3]]);
 assert.equal(plan.cost,5);
 const n=m.buyPrescriptionShortage(g,'fill-1');assert.equal(n.cash,g.cash-5);assert.equal(n.ledger.length,g.ledger.length+1);
 assert.equal(n.stock.chuanxiong,6);assert.equal(n.stock.shudihuang,12);assert.equal(n.stock.chenpi,13);assert.equal(n.stock.baishao,g.stock.baishao);assert.equal(n.stock.needle,g.stock.needle);
 assert.deepEqual(n.draft,g.draft);assert.deepEqual(g,before);assert.equal(m.canAffordRecipe(n,n.draft.recipe),true);
 assert.deepEqual(m.buyPrescriptionShortage(n,'fill-1'),n);assert.deepEqual(m.buyPrescriptionShortage(n,'fill-2'),n);
});
test('一键补齐资金不足时整单失败，不部分购买；没有方药时不采购',()=>{
 let g=m.chooseFormula(ready(),'C');g.stock.chuanxiong=0;g.stock.shudihuang=0;g.cash=1;const before=structuredClone(g);
 assert.throws(()=>m.buyPrescriptionShortage(g,'fill-poor'),/资金不足/);assert.deepEqual(g,before);
 assert.throws(()=>m.buyPrescriptionShortage(legacyGame(),'fill-no-draft'),/先选好/);
});
test('恢复基础会恢复当前方每味克数，并去掉额外加味',()=>{
 let g=m.setHerbGrams(ready(),'chenpi',2);g=m.setHerbGrams(g,'renshen',11);
 g=m.chooseFormula(g,'B');assert.equal(g.draft.recipe.renshen,9);assert.equal(g.draft.recipe.chenpi,0);
});
function legacyRaw(){
 const g=ready();delete g.inventoryVersion;g.stock={A:1,B:0,C:1,needle:3};
 g.route='adjust';g.draft.recipe={A:1,B:0,C:1,needle:0};return JSON.stringify(g);
}
test('旧抽象库存迁移到具名克数，现金、经验、草稿与病例线索保留',()=>{
 const raw=legacyRaw(),old=JSON.parse(raw),g=m.restoreSave(raw);
 assert.equal(g.inventoryVersion,2);assert.equal(g.cash,old.cash);assert.equal(g.xp,old.xp);assert.deepEqual(g.draft.clues,old.draft.clues);
 assert.equal(g.stock.renshen,9);assert.equal(g.stock.zhigancao,6);assert.equal(g.stock.needle,3);
 assert.equal(m.recipeWeight(g.draft.recipe),33);assert.equal(g.draft.migratedDose,true);assert.ok(!('A' in g.stock));
});
test('首次写入新版永久保留旧原文，后续保存不会覆盖迁移前归档',()=>{
 const raw=legacyRaw(),map=new Map([[m.SAVE_KEY,raw]]),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 let g=m.restoreSave(raw);m.saveGame(storage,g);assert.equal(map.get(m.SAVE_KEY+'-before-grams'),raw);
 g=m.setHerbGrams(g,'renshen',8);m.saveGame(storage,g);assert.equal(map.get(m.SAVE_KEY+'-before-grams'),raw);
 assert.equal(JSON.parse(map.get(m.SAVE_KEY)).draft.recipe.renshen,8);
});
test('历史病案不虚构当年克数，保留旧材料原始记录和结算',()=>{
 const old=JSON.parse(legacyRaw());old.visits=[{id:'historic',caseId:'yuning',recipe:{A:1,B:1,C:0,needle:0},route:'formula',formula:'A',cost:8,clues:[],shots:[]}];
 const g=m.restoreSave(JSON.stringify(old));assert.deepEqual(g.visits[0].legacyRecipe,{A:1,B:1,C:0,needle:0});assert.equal(g.visits[0].cost,8);
 assert.equal(m.recipeWeight(g.visits[0].recipe),0);
});

test('从方药切到针灸时，旧方药草稿不混入针灸成本和病案用料',()=>{
 let g=ready();g.draft.route='needle';g.draft.targets=['A','C','D'];const stock=structuredClone(g.stock);
 for(const target of g.draft.targets)g=m.recordShot(g,{id:'switch-'+target,target,error:1,grade:'精准'});
 const n=m.commitVisit(g);assert.equal(n.visits[0].cost,6);assert.equal(n.visits[0].recipe.needle,3);assert.equal(m.recipeWeight(n.visits[0].recipe),0);
 assert.equal(n.stock.renshen,stock.renshen);assert.equal(n.stock.needle,0);
});

test('损坏或小数克的新版草稿不会当成有效存档加载',()=>{
 const g=ready();g.draft.recipe.renshen=1.5;assert.equal(m.restoreSave(JSON.stringify(g)),null);
 g.draft.recipe.renshen=-1;assert.equal(m.restoreSave(JSON.stringify(g)),null);
 delete g.draft.recipe.renshen;assert.equal(m.restoreSave(JSON.stringify(g)),null);
});
