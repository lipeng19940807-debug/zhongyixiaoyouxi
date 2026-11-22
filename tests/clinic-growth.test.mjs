import test from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../qa/test-build/model.js';
import {AXES,clinicalCase} from '../qa/test-build/clinical.js';
import {scheduleFollowup} from '../qa/test-build/care-progress.js';

function prepare(game,id){
 const c=clinicalCase(id);
 game=model.startCase(game,id);
 for(const question of c.info.questions)game=model.ask(game,question.id);
 for(const clue of c.facts)game=model.addClue(game,clue);
 const decision={
  eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),
  pattern:c.patterns[0],method:c.methods[0],
 };
 game=model.recordClinicalDecision(game,decision);
 if(c.revisit){
  game.draft.followupOutcome=c.revisit.outcome;
  game.draft.route='observe';
  return game;
 }
 game=model.chooseFormula(game,c.rules[0].formula);
 return model.buyPrescriptionShortage(game,'clinic-growth-test-'+id);
}

function read(game,index){
 return model.completeRead(model.unlockReading(game,'neijing',index),model.getBook('neijing').units[index].correct);
}

test('研读实际升级后可同日把第二位加入锁定的候诊顺序，旧档和刷新亦适用',()=>{
 let game=model.commitVisit(prepare(model.createGame(),'clinic-qinghe'));
 game=read(model.purchaseBook(game,'neijing'),0);
 assert.equal(model.level(game),1);
 game=model.closePeriod(game);
 assert.equal(game.day,2);
 assert.deepEqual(model.availableCases(game).map(c=>c.id),['clinic-wind']);
 game=model.commitVisit(prepare(game,'clinic-wind'));
 assert.deepEqual(model.dailyClinicCapacity(game),{limit:1,finished:1,admitted:0,slots:0});
 assert.deepEqual(model.availableCases(game),[]);
 const old=structuredClone(game);
 delete old.dailyQueue.limit;
 for(const snapshot of [game,model.restoreSave(JSON.stringify(old))]){
  const promoted=read(snapshot,1);
  assert.equal(promoted.day,2);
  assert.equal(model.level(promoted),2);
  assert.deepEqual(model.availableCases(promoted).map(c=>c.id),['clinic-blood']);
  assert.deepEqual(model.readingClinicGrowth(promoted),{addedSlot:true,cases:[],availableToday:false,waitingToday:['许知夏']});
  const resumed=model.restoreSave(JSON.stringify(promoted));
  assert.deepEqual(model.availableCases(resumed).map(c=>c.id),['clinic-blood']);
  const started=model.startCase(resumed,'clinic-blood');
  assert.deepEqual(started.dailyQueue,{day:2,ids:['clinic-wind','clinic-blood'],limit:2});
  assert.equal(model.dailyClinicCapacity(started).slots,0);
  assert.throws(()=>model.startCase(started,'clinic-food'),/尚未到/);
 }
});

test('二级诊金使用新标准减免，奖金随本次结案封存且不重领',()=>{
 const first=model.createGame();
 const one=model.commitVisit(prepare(first,'clinic-qinghe')).visits[0];
 assert.equal(one.income,40);
 assert.equal(one.growthBonus,undefined);
 const ready=prepare({...first,xp:80},'clinic-qinghe');
 for(const [choice,paid,fee] of [['standard',48,8],['half',24,4],['waived',0,0]]){
  const before=model.setVisitFee(ready,choice),closed=model.commitVisit(before),visit=closed.visits[0];
  assert.deepEqual(visit.care.fee,{choice,standard:48,paid});
  assert.deepEqual(visit.growthBonus,{fee,virtue:1});
  assert.equal(closed.cash,before.cash+paid);
  assert.equal(visit.rewards.virtue,1);
  assert.equal(model.commitVisit(closed),closed);
  assert.deepEqual(model.restoreSave(JSON.stringify(closed)).visits[0].growthBonus,visit.growthBonus);
 }
});

test('八纲判断错误不发医德，合理复诊留观的额外奖励与原奖励同次入账',()=>{
 const wrong=prepare({...model.createGame(),xp:80},'clinic-qinghe');
 wrong.draft.clinical.eight.location='表';
 const failed=model.commitVisit(wrong).visits[0];
 assert.equal(failed.growthBonus.fee,8);
 assert.equal(failed.growthBonus.virtue,0);
 const old=model.commitVisit(prepare(model.createGame(),'clinic-qinghe'));
 let game=scheduleFollowup({...old,xp:80},old.lastVisitId,7);
 while(game.day<8)game=model.closePeriod(game);
 const followup=game.careTimeline.appointments[0].caseId;
 const closed=model.commitVisit(prepare(game,followup));
 const visit=closed.visits.at(-1);
 assert.equal(visit.followupRecord.observationClosed,true);
 assert.equal(visit.income,24);
 assert.deepEqual(visit.growthBonus,{fee:4,virtue:1});
 assert.equal(visit.rewards.virtue,5);
 assert.deepEqual(closed.visits[0],old.visits[0]);
});

test('二级结案拒写可用同次结果重试，账本和医德仅各写一次',()=>{
 const before=prepare({...model.createGame(),xp:80},'clinic-qinghe');
 const after=model.commitVisit(before),oldRaw=JSON.stringify(before),map=new Map([[model.SAVE_KEY,oldRaw]]);
 let refuse=true;
 const storage={
  getItem:key=>map.get(key)??null,
  setItem(key,value){
   if(refuse&&key===model.SAVE_KEY)throw Error('拒写');
   map.set(key,value);
  },
 };
 assert.throws(()=>model.saveGame(storage,after,oldRaw),/拒写/);
 assert.equal(map.get(model.SAVE_KEY),oldRaw);
 refuse=false;
 model.saveGame(storage,after,oldRaw);
 const accepted=model.restoreSave(map.get(model.SAVE_KEY));
 assert.equal(accepted.ledger.filter(l=>l.kind==='诊金').length,1);
 assert.equal(accepted.learning.entries.filter(e=>e.id==='growth-virtue:'+accepted.lastVisitId).length,1);
 assert.equal(model.commitVisit(accepted),accepted);
});

test('先升二级再结清入门病例才开放进阶接诊，按当天实际空位追加',()=>{
 let game=model.commitVisit(prepare({...model.createGame(),xp:80},'clinic-qinghe'));
 game=model.closePeriod(game);
 game=model.commitVisit(prepare(game,'clinic-wind'));
 assert.equal(model.clinicalStage(game),1);
 assert.throws(()=>model.startCase(game,'clinic-food'),/尚未到/);
 const full=model.commitVisit(prepare(game,'clinic-blood'));
 let receipt=model.visitClinicGrowth(full,full.visits.at(-1));
 assert.deepEqual(receipt.cases.map(c=>c.id),['clinic-food','clinic-qiblood']);
 assert.deepEqual(receipt.waitingToday,[]);
 assert.equal(model.visitClinicGrowth(full,full.visits[0]),undefined);

 game=model.closePeriod(game);
 game=model.commitVisit(prepare(game,'clinic-blood'));
 assert.equal(model.clinicalStage(game),2);
 assert.equal(game.visits.at(-1).unlockedClinicalStage,2);
 assert.equal(model.dailyClinicCapacity(game).slots,1);
 assert.deepEqual(game.dailyQueue.ids,['clinic-blood','clinic-food']);
 receipt=model.visitClinicGrowth(game,game.visits.at(-1));
 assert.deepEqual(receipt.waitingToday.map(c=>c.id),['clinic-food']);
 const restored=model.restoreSave(JSON.stringify(game));
 assert.deepEqual(model.visitClinicGrowth(restored,restored.visits.at(-1)),receipt);
 const tomorrow=model.closePeriod(restored);
 assert.equal(model.visitClinicGrowth(tomorrow,tomorrow.visits.at(-1)),undefined);
});

test('完成原先修条件后，研读与师承跨入三级都会补当天候诊空位',()=>{
 let game=model.commitVisit(prepare({...model.createGame(),xp:180},'clinic-qinghe'));
 game=model.closePeriod(game);
 game=model.commitVisit(prepare(game,'clinic-wind'));
 game=model.commitVisit(prepare(game,'clinic-blood'));
 game=model.closePeriod(game);
 game=model.commitVisit(prepare(game,'clinic-food'));
 game=model.closePeriod(game);
 game=model.commitVisit(prepare(game,'clinic-qiblood'));
 assert.equal(model.clinicalStage(game),2);
 assert.equal(model.dailyClinicCapacity(game).slots,1);
 assert.deepEqual(model.availableCases(game),[]);

 const reading=read(model.purchaseBook(game,'neijing'),0);
 assert.equal(model.clinicalStage(reading),3);
 assert.deepEqual(model.readingClinicGrowth(reading).cases.map(c=>c.id),['clinic-yin','clinic-stiff']);
 assert.deepEqual(model.availableCases(reading).map(c=>c.id),['clinic-yin']);
 assert.equal(model.visitClinicGrowth(reading,reading.visits.at(-1)),undefined);

 const lesson=model.startLesson({...game,learning:{...game.learning,virtue:10}},'yue');
 const mentored=model.completeLesson(model.finishPractice(lesson));
 assert.equal(model.clinicalStage(mentored),3);
 assert.deepEqual(model.availableCases(mentored).map(c=>c.id),['clinic-yin']);
 assert.deepEqual(mentored.dailyQueue.ids,['clinic-qiblood','clinic-yin']);
});
