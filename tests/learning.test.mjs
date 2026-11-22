import {dispense} from './dispensing-helper.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {CLINICAL_CASES,clinicalCase,AXES,PATTERNS} from '../qa/test-build/clinical.js';
import {ensureLearning,readingUnlocked,readInsightCost} from '../qa/test-build/learning.js';
import {BOOKS,SUN_CARE_SCENE} from '../qa/test-build/content.js';
const decision=c=>({eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]});
function arrive(g,id){for(let i=0;i<31&&!m.availableCases(g).some(c=>c.id===id);i++)g=m.closePeriod(g);assert.ok(m.availableCases(g).some(c=>c.id===id),'患者未在31日内到访：'+id);return g;}
function prepare(g,id,{correct=true,choice}={}){
 const c=clinicalCase(id);g=arrive(g,id);g=m.startCase(g,id);for(const q of c.info.questions)g=m.ask(g,q.id);
 for(const f of c.facts)if(!g.draft.clues.some(x=>x.id===f.id))g=m.addClue(g,f);
 g.draft.clinical=decision(c);g.draft.guess=PATTERNS.findIndex(p=>p.id===c.patterns[0]);g.draft.support=c.facts.map(f=>f.id);
 if(c.revisit){g.draft.followupOutcome=choice??c.revisit.outcome;}
 if(c.revisit?.outcome==='improved'||!correct){g.draft.route='observe';g.draft.recipe=m.emptyStock();}
 else {g=m.chooseFormula(g,c.rules[0].formula);g=m.buyPrescriptionShortage(g,'stock-'+id);}
 if(g.draft.route==='formula')g=dispense(g);return m.recordCareConversation(g,'reason');
}
const commit=(g,id,options)=>m.commitVisit(prepare(g,id,options));
const read=(g,id,i)=>{g=m.unlockReading(g,id,i);return m.completeRead(g,m.getBook(id).units[i].correct);};
test('接诊给感悟而非直接升级；初诊不能提前得医德，重复提交不重复奖励',()=>{
 let g=commit(legacyLearningGame(),'clinic-qinghe');assert.equal(g.learning.insight,10);assert.equal(g.learning.virtue,0);assert.equal(g.xp,0);assert.deepEqual(g.visits[0].rewards,{insight:10,virtue:0,experience:0});
 const twice=m.commitVisit(g);assert.equal(twice.learning.insight,10);assert.equal(twice.visits.length,1);
});
test('感悟解锁一节只扣一次，失败作答与续读不重扣，首次理解才增加经验',()=>{
 let g=commit(legacyLearningGame(),'clinic-qinghe');g=m.purchaseBook(g,'neijing');assert.throws(()=>m.completeRead({...g,selectedBook:'neijing',unitIndex:0},0),/开始本节/);
 g=m.unlockReading(g,'neijing',0);assert.equal(g.learning.insight,4);const snapshot=structuredClone(g);
 assert.throws(()=>m.completeRead(g,1-m.getBook('neijing').units[0].correct),/再想/);assert.deepEqual(g,snapshot);
 g=m.unlockReading(g,'neijing',0);assert.equal(g.learning.insight,4);g=m.completeRead(g,m.getBook('neijing').units[0].correct);assert.equal(g.xp,50);assert.equal(g.nodes.includes('病程对照'),true);
 g=m.completeRead(g,m.getBook('neijing').units[0].correct);assert.equal(g.xp,50);assert.equal(g.learning.insight,4);
 const before=structuredClone(g);assert.throws(()=>m.unlockReading(g,'neijing',1),/感悟不足/);assert.deepEqual(g,before);assert.equal(readingUnlocked(g,'neijing',0),true);
});
test('新的难度同时要求结案和医术，三次接诊所得足够读两节进入第二阶段',()=>{
 let g=legacyLearningGame();for(const c of CLINICAL_CASES.filter(c=>c.stage===1))g=commit(g,c.id);
 assert.equal(m.clinicalStage(g),1);assert.equal(m.pendingStage(g).required,2);assert.deepEqual(m.availableCases(g).filter(c=>c.initial).map(c=>c.id),[]);
 g=m.purchaseBook(g,'neijing');g=read(g,'neijing',0);g=read(g,'neijing',1);assert.equal(g.xp,100);assert.equal(m.level(g),2);assert.equal(m.clinicalStage(g),2);assert.equal(g.learning.insight,30-readInsightCost(0)-readInsightCost(1));g=m.closePeriod(g);assert.ok(m.availableCases(g).some(c=>c.id==='clinic-food'));
});
test('复诊隔五日才到访，独立对照与后续安排完成后才获得医德',()=>{
 let g=commit(legacyLearningGame(),'clinic-qinghe');const original=structuredClone(g.visits[0]);const a=m.followupAppointments(g)[0];assert.equal(a.dueDay,6);assert.equal(a.caseId,'follow-clinic-qinghe-1-improved');assert.equal(m.availableCases(g).some(c=>c.id===a.caseId),false);
 assert.throws(()=>m.startCase(g,a.caseId),/尚未|未开放|不能|当前/);
 g=m.closePeriod(g);assert.equal(m.availableCases(g).some(c=>c.id===a.caseId),false);g=arrive(g,a.caseId);assert.equal(g.day,a.dueDay);g=m.startCase(g,a.caseId);assert.equal(m.visitTask(g).route,'revisit');assert.equal(g.draft.previousVisitId,original.id);
 g=prepare(g,a.caseId);assert.equal(g.learning.virtue,0);g=m.commitVisit(g);assert.equal(g.visits[1].followupRecord.verified,true);assert.equal(g.learning.virtue,4);assert.equal(g.learning.insight,20);assert.deepEqual(g.learning.entries.filter(e=>e.currency==='virtue').map(e=>e.amount),[1,3]);assert.deepEqual(g.visits[0],original);assert.equal(m.followupAppointments(g).length,0);
 assert.equal(m.commitVisit(g).learning.virtue,4);
});
test('把未改善说成好转不得医德；重辨后在下一次独立复诊确认',()=>{
 let g=commit(legacyLearningGame(),'clinic-qinghe',{correct:false});assert.equal(g.learning.insight,8);g=m.closePeriod(g);let a=m.followupAppointments(g)[0];assert.ok(a.caseId.endsWith('unchanged'));
 g=commit(g,a.caseId,{choice:'improved'});assert.equal(g.learning.virtue,0);assert.equal(g.visits.at(-1).followupRecord.verified,false);assert.equal(g.visits.at(-1).clinicalReport.matched,true);
 g=m.closePeriod(g);a=m.followupAppointments(g)[0];assert.ok(a.caseId.includes('-2-improved'));g=commit(g,a.caseId);assert.equal(g.learning.virtue,4);assert.equal(g.visits.length,3);
});
test('改善后仍可明确待核实，但不冒领医德；无依据开药也不算改善复诊完成',()=>{
 let g=m.closePeriod(commit(legacyLearningGame(),'clinic-qinghe')),a=m.followupAppointments(g)[0];let uncertain=commit(g,a.caseId,{choice:'uncertain'});assert.equal(uncertain.learning.virtue,0);
 let wrong=prepare(g,a.caseId);wrong=m.chooseFormula(wrong,'B');wrong=m.buyPrescriptionShortage(wrong,'extra');wrong=dispense(wrong);wrong=m.recordCareConversation(wrong,'reason');wrong=m.commitVisit(wrong);assert.equal(wrong.learning.virtue,0);assert.equal(wrong.visits.at(-1).clinicalReport.matched,false);
});
test('未记录复诊变化不得结案，四条新自述已足以选择随访而非强制重做四诊',()=>{
 let g=m.closePeriod(commit(legacyLearningGame(),'clinic-qinghe')),a=m.followupAppointments(g)[0];g=prepare(g,a.caseId);delete g.draft.followupOutcome;assert.throws(()=>m.commitVisit(g),/本次变化/);g=prepare(g,a.caseId);g.draft.clues=g.draft.clues.filter(x=>!['tongue','pulse','observe','listen'].includes(x.id));g.draft.support=['course','digest','general','associated'];g=m.recordCareConversation(g,'reason');g=m.commitVisit(g);assert.equal(g.visits.at(-1).clinicalReport.matched,true);assert.equal(g.learning.virtue,4);
});
test('医德不足不能创建正式课，续课跨月不再扣医德且新月机会保留',()=>{
 let g=legacyLearningGame();assert.throws(()=>m.startLesson(g,'yue'),/医德不足/);assert.deepEqual(g.masterUses,{});
 g=m.closePeriod(commit(g,'clinic-qinghe'));g=commit(g,m.followupAppointments(g)[0].caseId);g=m.startLesson(g,'yue');assert.equal(g.learning.virtue,2);const id=g.lesson.id;
 g={...g,day:31};g=m.startLesson(g,'cheng');assert.equal(g.lesson.id,id);assert.equal(g.learning.virtue,2);assert.equal(m.monthlyAvailable(g),true);
});
test('旧馆迁移保留历史经验、旧章节与正在研读，感悟补给幂等且不追发旧医德',()=>{
 let g=commit(legacyLearningGame(),'clinic-qinghe');delete g.learning;g.xp=145;g.books=['shanghan'];g.readUnits=['shanghan-0'];g.route='read';g.selectedBook='shanghan';g.unitIndex=1;
 const old=structuredClone(g);g=ensureLearning(g);assert.equal(g.xp,145);assert.equal(g.learning.insight,8);assert.equal(g.learning.virtue,0);assert.deepEqual(g.visits,old.visits);assert.ok(g.learning.paidUnits.includes('shanghan-1'));assert.deepEqual(ensureLearning(g),g);
});
test('十部馆藏含精诚篇章，已购高级旧书不被新门槛锁回去',()=>{
 assert.equal(BOOKS.length,10);assert.ok(BOOKS.find(b=>b.id==='qianjin').title.includes('千金要方'));let g=legacyLearningGame();assert.ok(m.bookRequirement(g,'zhongcan'));g.books.push('zhongcan');assert.equal(m.bookRequirement(g,'zhongcan'),undefined);g=m.purchaseBook(g,'zhongcan');assert.equal(g.route,'read');
});
test('资源与复诊状态可恢复，非法资源、重复领取列表或变化枚举拒绝加载',()=>{
 let g=m.closePeriod(commit(legacyLearningGame(),'clinic-qinghe'));g=prepare(g,m.followupAppointments(g)[0].caseId);assert.equal(m.restoreSave(JSON.stringify(g)).draft.followupOutcome,'improved');
 for(const change of [s=>s.learning.virtue=-1,s=>s.learning.claimed.push(s.learning.claimed[0]),s=>s.draft.followupOutcome='cured']){const bad=structuredClone(g);change(bad);assert.equal(m.restoreSave(JSON.stringify(bad)),null);}
});
test('完整新馆闭环不依赖广告：接诊、读书、复诊、医德拜师与医术进阶',()=>{
 let g=legacyLearningGame();for(const c of CLINICAL_CASES.filter(c=>c.stage===1))g=commit(g,c.id);
 g=m.purchaseBook(g,'neijing');g=read(g,'neijing',0);g=read(g,'neijing',1);assert.equal(m.level(g),2);
 g=m.closePeriod(g);g=commit(g,m.followupAppointments(g)[0].caseId);g=m.startLesson(g,'sun');assert.equal(g.learning.virtue,2);
 g=m.practiceCareLesson(g,SUN_CARE_SCENE.correct);const before=g.xp;g=m.completeLesson(g);assert.equal(g.xp,before+80);assert.equal(g.lessons.length,1);assert.equal(g.learning.virtue,2);assert.equal(m.completeLesson(g).xp,g.xp);assert.equal(m.monthlyAvailable(g),false);
 g=commit(g,'clinic-food');
 assert.equal(m.pendingStage(g),undefined);
 assert.equal(m.clinicalStage({...g,xp:200}),2);
 g=commit(g,'clinic-qiblood');
 assert.deepEqual(g.visits.filter(v=>!v.followupRecord).map(v=>v.caseId),['clinic-qinghe','clinic-wind','clinic-blood','clinic-food','clinic-qiblood']);
 assert.equal(m.clinicalStage(g),2);assert.equal(m.pendingStage(g).required,3);
 assert.ok(g.learning.insight>=10);g=read(g,'neijing',2);assert.equal(m.level(g),3);assert.equal(m.clinicalStage(g),3);assert.equal(m.pendingStage(g),undefined);
 g=m.closePeriod(g);const seen=new Set();for(let i=0;i<31;i++){for(const c of m.availableCases(g))if(c.initial)seen.add(c.id);if(seen.has('clinic-yin')&&seen.has('clinic-stiff'))break;g=m.closePeriod(g);}assert.ok(seen.has('clinic-yin'));assert.ok(seen.has('clinic-stiff'));assert.ok(g.cash>=4);
});

test('学习资源迁移前的原始存档永久保留，后续保存不覆盖该归档',()=>{let g=legacyLearningGame();delete g.learning;const original=JSON.stringify(g),data=new Map([[m.SAVE_KEY,original]]),storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};g=ensureLearning(g);m.saveGame(storage,g);assert.equal(data.get(m.SAVE_KEY+'-before-learning-v1'),original);g=m.navigate(g,'library');m.saveGame(storage,g);assert.equal(data.get(m.SAVE_KEY+'-before-learning-v1'),original);assert.ok(m.restoreSave(data.get(m.SAVE_KEY)).learning);});

function legacyLearningGame(){const g=m.createGame();delete g.careTimeline;return g;}
