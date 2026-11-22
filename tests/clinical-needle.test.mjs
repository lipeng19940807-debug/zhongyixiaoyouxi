import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {AXES,CLINICAL_CASES,clinicalCase,clinicalNeedleRule,QINGHE_NEEDLE} from '../qa/test-build/clinical.js';
import {coursePreview,processCareEvents,scheduleFollowup} from '../qa/test-build/care-progress.js';
import {needleTimingConfig,needleTimingPhase,needleTimingReading} from '../qa/test-build/needle-timing.js';

const {caseId,points}=QINGHE_NEEDLE;
const c=clinicalCase(caseId);
const digest=c.info.questions.find(question=>question.id==='digest');
const diagnosis={eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),pattern:c.patterns[0],method:c.methods[0]};

function ready(askMeal=true){
 let game=m.startCase(m.createGame(),caseId);
 for(const q of c.info.questions)if(askMeal||q.id!=='digest')game=m.ask(game,q.id);
 for(const clue of c.facts.filter(f=>['observe','tongue','pulse'].includes(f.id)))game=m.addClue(game,clue);
 return m.finishClinicalDiagnosis(m.recordClinicalDecision(game,diagnosis));
}

function select(game,ids=points){
 let selected=m.startClinicalNeedle(game);
 for(const id of ids)selected=m.toggleClinicalNeedlePoint(selected,id);
 return selected;
}

function shot(game,target,elapsed=1600){
 const result=needleTimingPhase(elapsed,needleTimingConfig(false,true));
 return {id:game.draft.id+'-'+target,target,error:result.distanceMs/40,timingMs:Math.round(result.distanceMs),...needleTimingReading(result)};
}

function completeClicks(game,elapsed=1600){
 let next=m.startClinicalNeedleTiming(game);
 for(const target of next.draft.targets.slice(next.draft.shots.length))next=m.recordShot(next,shot(next,target,elapsed));
 return m.navigate(next,'needleResult');
}

function memoryStorage(){
 const state=new Map();
 return {refuse:false,getItem:key=>state.get(key)??null,setItem(key,value){
  if(this.refuse&&key===m.SAVE_KEY)throw Error('主档拒绝写入');
  state.set(key,value);
 }};
}

test('针灸入口仅对沈青禾初诊开启，必须有本次饭后原话和相应证候治法',()=>{
 assert.deepEqual(CLINICAL_CASES.filter(item=>clinicalNeedleRule(item.id)).map(item=>item.id),[caseId]);
 assert.equal(clinicalNeedleRule('follow-'+caseId+'-1-unchanged'),undefined);
 const game=ready(false);
 assert.equal(m.visitTask(game).step,2);
 assert.throws(()=>m.startClinicalNeedle(game),/补问饭后变化/);
 const fake=m.addClue(game,{...digest.clue,kind:'观察'});
 assert.throws(()=>m.startClinicalNeedle(fake),/补问饭后变化/);
 const old=m.restoreSave(JSON.stringify(m.ask(game,'digest')));
 assert.equal(old.draft.inquiry.turns.find(turn=>turn.id==='digest').answer,digest.answer);
 assert.equal(m.startClinicalNeedle(old).route,'needleSelect');
 const wrong=m.recordClinicalDecision(old,{...diagnosis,pattern:'qi-stagnation'});
 assert.throws(()=>m.startClinicalNeedle(wrong),/证候和对应治法/);
 assert.throws(()=>m.startClinicalNeedle({...old,practice:'book'}),/完成本次诊察/);
});

test('选穴空选、错选、重复及跨靶点击不能开始或结案',()=>{
 const game=ready();
 const empty=m.startClinicalNeedle(game);
 assert.throws(()=>m.startClinicalNeedleTiming(empty),/选齐三穴/);
 assert.throws(()=>m.commitVisit(empty),/选齐三穴/);
 const wrong=select(game,['ST36','LI4','CV12']);
 assert.throws(()=>m.startClinicalNeedleTiming(wrong),/研习参考不同/);
 assert.throws(()=>m.toggleClinicalNeedlePoint(wrong,'PC6'),/移除一个/);
 assert.throws(()=>m.toggleClinicalNeedlePoint(wrong,'unknown'),/不能修改/);
 const fixed=m.toggleClinicalNeedlePoint(m.toggleClinicalNeedlePoint(wrong,'LI4'),'PC6');
 const active=m.startClinicalNeedleTiming(fixed);
 assert.throws(()=>m.recordShot(active,shot(active,'CV12')),/当前亮起/);
 assert.throws(()=>m.recordShot(active,{...shot(active,'ST36'),direction:'late'}),/当前亮起/);
 const firstShot=shot(active,'ST36');
 const first=m.recordShot(active,firstShot);
 assert.equal(m.recordShot(first,firstShot),first);
 assert.throws(()=>m.toggleClinicalNeedlePoint(first,'PC6'),/不能修改/);
 assert.throws(()=>m.commitVisit(first),/三次点击/);
 assert.equal(first.stock.needle,game.stock.needle);
});

test('中断后从准备页恢复同一组合、同一次已记录点击和饭后原话',()=>{
 let game=m.startClinicalNeedleTiming(select(ready(),['PC6','ST36','CV12']));
 game=m.recordShot(game,shot(game,'PC6',750));
 const restored=m.restoreSave(JSON.stringify(game));
 assert.equal(restored.route,'pause');
 assert.equal(restored.returnTo,'needleSelect');
 assert.equal(m.visitTask(restored).route,'needleSelect');
 assert.equal(restored.draft.inquiry.turns.find(turn=>turn.id==='digest').answer,digest.answer);
 assert.deepEqual(restored.draft.targets,game.draft.targets);
 assert.deepEqual(restored.draft.shots,game.draft.shots);
 const resumed=completeClicks(m.navigate(restored,'needleSelect'),2500);
 assert.equal(m.visitTask(resumed).route,'needleResult');
 assert.deepEqual(resumed.draft.shots.map(s=>s.direction),['early','late','late']);
 assert.equal(resumed.stock.needle,3);
});

test('新针灸结案一次扣三份，只封存真实选穴与点击，手感与选穴计分分开',()=>{
 const selected=select(ready());
 const game=completeClicks(selected,750);
 const result=m.commitVisit(game),v=result.visits[0];
 assert.equal(result.route,'settlement');
 assert.equal(result.stock.needle,0);
 assert.equal(result.cash,game.cash+v.income);
 assert.equal(v.cost,6);
 assert.equal(v.recipe.needle,3);
 assert.equal(m.recipeSummary(v.recipe),'');
 assert.equal(result.transactions.filter(id=>id===v.id).length,1);
 assert.equal(result.learning.insight,10);
 assert.equal(m.commitVisit(result),result);
 assert.equal(v.clinicalReport.formula,null);
 assert.equal(v.clinicalReport.needle.basis,digest.answer);
 assert.deepEqual(v.clinicalReport.needle.points.map(p=>p.name),['足三里','中脘','内关']);
 assert.deepEqual(v.shots,game.draft.shots);
 assert.deepEqual(m.restoreSave(JSON.stringify(result)).visits,JSON.parse(JSON.stringify(result.visits)));
 assert.equal(v.settlementReport.items.at(-1).title,'针灸选穴');
 assert.equal(v.settlementReport.items.at(-1).score,30);
 assert.deepEqual(v.settlementReport,m.commitVisit(completeClicks(selected)).visits[0].settlementReport);
});

test('拒写结案时旧主档可续，重试只提交一次，冲突挡住迟到的写入',()=>{
 const game=completeClicks(select(ready())),storage=memoryStorage();
 m.saveGame(storage,game,null);
 const raw=storage.getItem(m.SAVE_KEY),pending=m.commitVisit(m.restoreSave(raw));
 storage.refuse=true;
 assert.throws(()=>m.saveGame(storage,pending,raw),/拒绝写入/);
 assert.equal(storage.getItem(m.SAVE_KEY),raw);
 assert.equal(m.restoreSave(storage.getItem(m.BACKUP_KEY)).stock.needle,3);
 storage.refuse=false;
 m.saveGame(storage,pending,raw);
 const saved=storage.getItem(m.SAVE_KEY);
 assert.throws(()=>m.saveGame(storage,pending,raw),/另一页面已更新/);
 const restored=m.restoreSave(saved);
 assert.equal(restored.stock.needle,0);
 assert.equal(restored.visits.length,1);
 assert.equal(storage.getItem(m.SAVE_KEY),saved);
});

test('库存不足时保存选穴但不能开练或结案，采购后能按原组合继续',()=>{
 const selected=select(ready());
 const short={...selected,stock:{...selected.stock,needle:2}};
 assert.throws(()=>m.startClinicalNeedleTiming(short),/耗材不足/);
 const restocked=m.buyStock(short,'needle',1,'clinical-needle-test-buy');
 const done=completeClicks(restocked);
 assert.deepEqual(done.draft.targets,selected.draft.targets);
 assert.throws(()=>m.commitVisit({...done,stock:{...done.stock,needle:2}}),/耗材不足/);
 assert.equal(m.commitVisit(done).stock.needle,0);
});

test('改回方药或观察不扣针具，之前加减的克数可重新选回',()=>{
 let prepared=m.chooseFormula(ready(),'B',true);
 prepared=m.setHerbGrams(prepared,'renshen',8);
 const active=m.startClinicalNeedleTiming(select(prepared));
 const first=m.recordShot(active,shot(active,points[0]));
 const switched=m.leaveClinicalNeedle(first);
 assert.equal(switched.stock.needle,3);
 assert.equal(switched.draft.route,null);
 assert.deepEqual(switched.draft.targets,[]);
 assert.deepEqual(switched.draft.shots,[]);
 assert.equal(m.chooseFormula(switched,'B',true).draft.recipe.renshen,8);
 assert.equal(m.chooseFormula(first,'B',true).draft.clinicalNeedleId,undefined);
 const observed=m.commitVisit({...switched,draft:{...switched.draft,route:'observe',recipe:m.emptyStock()}});
 assert.equal(observed.stock.needle,3);
 assert.equal(observed.visits[0].clinicalReport.needle,undefined);
});

test('保留未标记的旧针灸即时扣耗材和历史记录',()=>{
 const modern=ready();
 const old={...modern,route:'needle',draft:{...modern.draft,route:'needle',targets:['A','B','C']}};
 const partial=m.recordShot(old,{id:'legacy-A',target:'A',grade:'接近',error:3});
 assert.equal(partial.stock.needle,2);
 assert.equal(partial.draft.recipe.needle,1);
 const restored=m.restoreSave(JSON.stringify(partial));
 assert.throws(()=>m.startClinicalNeedle(restored),/旧针灸记录/);
 assert.deepEqual(restored.draft.shots,partial.draft.shots);
 const full=m.recordShot(m.recordShot(restored,{id:'legacy-B',target:'B',grade:'接近',error:3}),{id:'legacy-C',target:'C',grade:'正好',error:0});
 const result=m.commitVisit(full);
 assert.equal(result.stock.needle,0);
 assert.equal(result.visits[0].recipe.needle,3);
 assert.equal(result.visits[0].clinicalReport.needle,undefined);
});

test('针灸复盘等待新的复诊记录，约期照常，无预写好转或取消',()=>{
 const result=m.commitVisit(completeClicks(select(ready()))),v=result.visits[0];
 assert.equal(v.clinicalReport.matched,true);
 assert.equal(coursePreview(result,v).title,'等待复诊记录');
 assert.equal(coursePreview(result,v).days,null);
 assert.deepEqual(result.careTimeline.courses,[]);
 const booked=scheduleFollowup(result,v.id,14),appointment=booked.careTimeline.appointments[0];
 assert.equal(appointment.caseId,'follow-'+caseId+'-1-unchanged');
 assert.deepEqual(booked.careTimeline.courses,[]);
 const restored=m.restoreSave(JSON.stringify(booked));
 processCareEvents(restored,20);
 assert.equal(restored.careTimeline.appointments[0].status,'due');
 assert.deepEqual(restored.careTimeline.messages,[]);
 assert.deepEqual(restored.visits,JSON.parse(JSON.stringify(result.visits)));
});

test('新针灸损坏记录拒绝恢复，未写回旧证据',()=>{
 const done=completeClicks(select(ready()));
 const corruptDraft=structuredClone(done);
 corruptDraft.draft.shots[0].signedTimingMs=9999;
 assert.equal(m.restoreSave(JSON.stringify(corruptDraft)),null);
 const corruptVisit=m.commitVisit(done);
 corruptVisit.visits[0].clinicalReport.needle.basis='替换后的错误原话';
 assert.equal(m.restoreSave(JSON.stringify(corruptVisit)),null);
 assert.equal(done.draft.clues.find(f=>f.id==='digest').title,digest.answer);
});
