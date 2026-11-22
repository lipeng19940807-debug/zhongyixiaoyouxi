import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {careAdvanceTarget,scheduleFollowup} from '../qa/test-build/care-progress.js';
import {clinicalCase,AXES} from '../qa/test-build/clinical.js';
import {closePeriodFromReview,waitingToStart} from '../qa/test-build/period-review.js';

const review=g=>m.navigate(g,'closeDay');
const intent=g=>({route:'closeDay',day:g.day,period:g.period,targetDay:careAdvanceTarget(g),prepaidTarget:g.careTimeline?.pendingAdvance?.targetDay});
function continuing(){
 const g=review(m.createGame());
 Object.assign(g,{day:3,period:2,lastClosedPeriod:1});
 g.careTimeline.pendingAdvance={targetDay:6,period:2};
 assert.ok(m.validateSave(g));
 return g;
}
function storage(raw,policy=()=>{}){
 const data=new Map([[m.SAVE_KEY,raw]]);
 return {getItem:key=>data.get(key)??null,setItem:(key,value)=>{if(policy(key,value)!==false)data.set(key,value);}};
}

test('营业核对页一次确认扣4文并推进一日，草稿和其他资源不变',()=>{
 const g=review(m.ask(m.startCase(m.createGame(),'clinic-qinghe'),'course')),before=structuredClone(g);
 const next=closePeriodFromReview(g,intent(g));
 assert.deepEqual(next,m.closePeriod(g,g.period));
 assert.equal(next.cash,g.cash-4);assert.equal(next.day,g.day+1);assert.equal(next.period,g.period+1);
 assert.equal(next.route,'home');assert.equal(next.ledger.filter(x=>x.kind==='营业').length,1);
 assert.deepEqual(next.draft,g.draft);assert.deepEqual(next.stock,g.stock);assert.deepEqual(next.learning,g.learning);
 assert.equal(next.xp,g.xp);assert.deepEqual(g,before);
});

test('普通段同一旧回调重放不再次推进或扣费',()=>{
 const g=review(m.createGame()),expected=intent(g),next=closePeriodFromReview(g,expected);
 assert.strictEqual(closePeriodFromReview(next,expected),next);
 const reopened=review(next);
 assert.strictEqual(closePeriodFromReview(reopened,expected),reopened);
});

test('已付费剩余日程逐日续到原目标，旧回调不误开新段',()=>{
 let g=continuing();const initial=g.cash,period=g.period,ledger=structuredClone(g.ledger);
 for(let day=4;day<=6;day++){g=review(g);const expected=intent(g),next=closePeriodFromReview(g,expected);assert.equal(next.day,day);assert.equal(next.cash,initial);assert.equal(next.period,period);assert.deepEqual(next.ledger,ledger);assert.strictEqual(closePeriodFromReview(next,expected),next);if(day<6)assert.equal(next.careTimeline.pendingAdvance.targetDay,6);else assert.equal(next.careTimeline.pendingAdvance,undefined);g=next;}
 g=review(g);const next=closePeriodFromReview(g,intent(g));assert.equal(next.day,7);assert.equal(next.cash,initial-4);assert.equal(next.period,period+1);
});

test('真实约期到日出现且旧回调不再推进',()=>{
 let g=m.startCase(m.createGame(),'clinic-qinghe');const c=clinicalCase('clinic-qinghe');
 for(const fact of c.facts)g=m.addClue(g,fact);
 g.draft.clinical={eight:Object.fromEntries(AXES.map(axis=>[axis.id,c.eight[axis.id][0]])),pattern:c.patterns[0],method:c.methods[0]};
 g.draft.route='observe';g=m.commitVisit(g);g=scheduleFollowup(g,g.visits.at(-1).id,7);
 const startCash=g.cash;while(g.day<7){g=review(g);g=closePeriodFromReview(g,intent(g));}
 assert.equal(g.careTimeline.appointments[0].status,'scheduled');g=review(g);const expected=intent(g),next=closePeriodFromReview(g,expected);
 assert.equal(next.day,8);assert.equal(next.cash,startCash-28);assert.equal(next.careTimeline.appointments[0].status,'due');assert.ok(m.availableCases(next).some(c=>c.id===next.careTimeline.appointments[0].caseId));assert.strictEqual(closePeriodFromReview(next,expected),next);assert.ok(m.validateSave(next));
});

test('取消或离开核对页后的旧回调不结算，重新打开后由新确认执行',()=>{
 for(const g of [review(m.createGame()),continuing()]){
  const expected=intent(g),cancelled=m.navigate(g,'home');
  assert.strictEqual(closePeriodFromReview(cancelled,expected),cancelled);
  const settings=m.navigate(g,'settings');
  assert.strictEqual(closePeriodFromReview(settings,expected),settings);
  const reopened=review(cancelled);
  assert.deepEqual(closePeriodFromReview(reopened,intent(reopened)),m.closePeriod(reopened,reopened.period));
 }
});

test('当前日期、营业段或剩余目标变化后不接受旧页面确认',()=>{
 const g=continuing(),expected=intent(g);
 for(const next of [
  {...g,day:g.day+1},
  {...g,period:g.period+1},
  {...g,careTimeline:{...g.careTimeline,pendingAdvance:{targetDay:7,period:g.period}}},
 ])assert.strictEqual(closePeriodFromReview(next,expected),next);
 assert.strictEqual(closePeriodFromReview(g,{...expected,route:'home'}),g);
});

test('资金不足拒绝结算，已付费剩余日程无需再支付',()=>{
 const g=review(m.createGame());g.cash=3;const before=structuredClone(g);
 assert.throws(()=>closePeriodFromReview(g,intent(g)),/今日开销还差1文/);assert.deepEqual(g,before);
 const pending=continuing();pending.cash=0;
 const next=closePeriodFromReview(pending,intent(pending));
 assert.equal(next.day,4);assert.equal(next.cash,0);assert.equal(next.period,pending.period);
});

test('结算保存失败保留原状态与原主档，重试同一待存快照只结算一次',()=>{
 for(const original of [review(m.createGame()),continuing()])for(const failure of ['throw','silent']){
  let current=original,blocked=true;
  const raw=JSON.stringify(current),expected=intent(current);
  const store=storage(raw,key=>{
   if(blocked&&key===m.SAVE_KEY){if(failure==='throw')throw Error('QuotaExceededError');return false;}
  });
  const pending=closePeriodFromReview(current,expected);
  assert.throws(()=>m.saveGame(store,pending,raw),failure==='throw'?/QuotaExceededError/:/读回/);
  assert.strictEqual(current,original);assert.equal(store.getItem(m.SAVE_KEY),raw);
  assert.equal(store.getItem(m.BACKUP_KEY),raw);
  blocked=false;m.saveGame(store,pending,raw);current=pending;
  const restored=m.restoreSave(store.getItem(m.SAVE_KEY));assert.ok(restored);
  assert.equal(restored.cash,pending.cash);assert.equal(restored.day,pending.day);assert.equal(restored.period,pending.period);
  assert.strictEqual(closePeriodFromReview(current,expected),current);
  assert.strictEqual(closePeriodFromReview(restored,expected),restored);
  assert.equal(restored.ledger.filter(x=>x.kind==='营业').length,pending.ledger.filter(x=>x.kind==='营业').length);
 }
});

test('另页更新时结算写入失败，不覆盖新主档或已有备份',()=>{
 const g=review(m.createGame()),raw=JSON.stringify(g),store=storage(raw);
 m.saveGame(store,m.navigate(g,'library'),raw);
 const latest=store.getItem(m.SAVE_KEY),backup=store.getItem(m.BACKUP_KEY);
 assert.throws(()=>m.saveGame(store,closePeriodFromReview(g,intent(g)),raw),/另一页面/);
 assert.equal(store.getItem(m.SAVE_KEY),latest);assert.equal(store.getItem(m.BACKUP_KEY),backup);
});

test('旧档刷新后核对页继续可用，未结算不扣费，已付费续程不重复收费',()=>{
 const old=review(m.createGame());delete old.careTimeline;
 for(const g of [old,continuing()]){
  const raw=JSON.stringify(g),restored=m.restoreSave(raw);assert.ok(restored);
  assert.equal(restored.cash,g.cash);assert.equal(restored.day,g.day);assert.equal(restored.period,g.period);
  assert.equal(restored.route,'closeDay');
  const next=closePeriodFromReview(restored,intent(restored));
  assert.deepEqual(next,m.closePeriod(restored,restored.period));
  const store=storage(raw);m.saveGame(store,next,raw);
  const reloaded=m.restoreSave(store.getItem(m.SAVE_KEY));assert.ok(reloaded);
  assert.equal(reloaded.cash,next.cash);assert.equal(reloaded.day,next.day);assert.equal(reloaded.period,next.period);
  assert.strictEqual(closePeriodFromReview(reloaded,intent(restored)),reloaded);
 }
});

test('日结未开始候诊不把在诊或暂存草稿当作新候诊',()=>{let g=m.createGame();assert.equal(waitingToStart(g),1);g=m.startCase(g,'clinic-qinghe');assert.equal(waitingToStart(g),0);g=m.parkVisit(g);assert.equal(waitingToStart(g),0);g=m.closePeriod(g);assert.equal(waitingToStart(g),0);g.xp=80;assert.equal(waitingToStart(g),1);});
