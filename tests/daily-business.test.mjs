import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import * as review from '../qa/test-build/period-review.js';
import * as care from '../qa/test-build/care-progress.js';

function closing(g){g.route='closeDay';return {route:'closeDay',day:g.day,period:g.period,targetDay:care.careAdvanceTarget(g),prepaidTarget:g.careTimeline?.pendingAdvance?.targetDay};}
test('daily charge, stale confirmation, refresh and month boundary',()=>{
 let g=m.createGame();g.day=30;g.period=7;g.cash=100;const intent=closing(g),n=review.closePeriodFromReview(g,intent);
 assert.equal(n.day,31);assert.equal(n.cash,96);assert.equal(n.ledger.find(l=>l.kind==='营业').amount,-4);assert.equal(m.month(n),2);
 assert.deepEqual(review.closePeriodFromReview(n,intent),n);
 const restored=m.restoreSave(JSON.stringify(n));assert.ok(restored);assert.equal(restored.day,31);assert.equal(restored.cash,96);
 assert.deepEqual(review.closePeriodFromReview(restored,intent),restored);
});
test('old prepaid segment advances one day at a time without recharging',()=>{
 let g=m.createGame();g.day=10;g.period=3;g.lastClosedPeriod=2;g.careTimeline.pendingAdvance={targetDay:13,period:3};
 for(let d=11;d<=13;d++){const intent=closing(g);g=review.closePeriodFromReview(g,intent);assert.equal(g.day,d);assert.equal(g.cash,144);if(d<13)assert.equal(g.careTimeline.pendingAdvance.targetDay,13);else assert.equal(g.careTimeline.pendingAdvance,undefined);}
 const intent=closing(g);g=review.closePeriodFromReview(g,intent);assert.equal(g.day,14);assert.equal(g.cash,140);
});
test('daily cap preserves unfinished visits and defers everyone else',()=>{
 let g=m.createGame();assert.equal(m.availableCases(g).length,1);const first=m.availableCases(g)[0].id;g=m.startCase(g,first);g=m.parkVisit(g);assert.deepEqual(m.availableCases(g).map(c=>c.id),[first]);
 g=m.closePeriod(g);assert.equal(g.day,2);assert.deepEqual(m.availableCases(g).map(c=>c.id),[first]);
 g.xp=80;assert.equal(m.availableCases(g).length,2);assert.ok(m.availableCases(g).some(c=>c.id===first));
 const next=m.availableCases(g).find(c=>c.id!==first).id;g=m.startCase(g,next);assert.equal(m.availableCases(g).length,2);g=m.closePeriod(g);assert.equal(g.day,3);assert.ok(m.availableCases(g).some(c=>c.id===first));assert.ok(m.availableCases(g).some(c=>c.id===next));
});
test('storage rejection preserves old snapshot and retry commits same daily close once',()=>{
 let g=m.createGame();const intent=closing(g),next=review.closePeriodFromReview(g,intent),map=new Map([[m.SAVE_KEY,JSON.stringify(g)]]);let fail=true;
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>{if(k===m.SAVE_KEY&&fail)throw Error('拒写');map.set(k,v);},removeItem:k=>map.delete(k)};
 assert.throws(()=>m.saveGame(storage,next,map.get(m.SAVE_KEY)),/拒写/);assert.equal(JSON.parse(map.get(m.SAVE_KEY)).day,1);
 fail=false;m.saveGame(storage,next,map.get(m.SAVE_KEY));const saved=m.restoreSave(map.get(m.SAVE_KEY));assert.equal(saved.day,2);assert.equal(saved.cash,140);assert.deepEqual(review.closePeriodFromReview(saved,intent),saved);
});

test('due follow-up has a slot, later waits; old course letter arrives on its day',()=>{
 let g=m.createGame();g.day=8;g.period=3;
 const ids=m.availableCases(g).map(c=>c.id);assert.equal(ids.length,1);
 // Model an already-booked legacy appointment and a previous course; processing keeps the existing branch.
 const initial={id:'old-visit',caseId:'clinic-qinghe',day:1,clues:[],guess:0,correct:true,route:'observe',formula:'',recipe:m.emptyStock(),targets:[],shots:[],income:0,cost:0,xp:0,note:''};
 g.visits.push(initial);
 g.careTimeline.appointments.push({id:'appointment:old-visit',visitId:'old-visit',root:'clinic-qinghe',createdDay:1,days:7,dueDay:8,round:1,caseId:'follow-clinic-qinghe-1-unchanged',status:'due',reply:''});
 assert.equal(m.availableCases(g)[0].id,'follow-clinic-qinghe-1-unchanged');assert.equal(m.availableCases(g).length,1);
 g.careTimeline.courses.push({version:1,id:'course:old-visit',visitId:'old-visit',root:'clinic-qinghe',createdDay:1,reviewDay:9,outcome:'partial',goals:[],forecast:[],processed:false});
 g=m.closePeriod(g);assert.equal(g.day,9);assert.equal(g.careTimeline.messages.length,1);assert.equal(g.careTimeline.messages[0].day,9);assert.equal(g.careTimeline.appointments[0].status,'due');
});

test('same-day queue survives reload; parked draft and deferred arrivals survive rotation',()=>{
 let g=m.createGame();g=m.startCase(g,'clinic-qinghe');g=m.parkVisit(g);g=m.closePeriod(g);g.xp=80;
 const parked=structuredClone(g.parkedDrafts['clinic-qinghe']);const today=m.availableCases(g).map(c=>c.id);const restored=m.restoreSave(JSON.stringify(g));assert.ok(restored);assert.deepEqual(m.availableCases(restored).map(c=>c.id),today);
 const seen=new Set();for(let i=0;i<20;i++){for(const c of m.availableCases(g))seen.add(c.id);assert.deepEqual(g.parkedDrafts['clinic-qinghe'],parked);assert.ok(m.availableCases(g).length<=2);g=m.closePeriod(g);}
 assert.ok(seen.has('clinic-wind'));assert.ok(seen.has('clinic-blood'));
});
test('overdue appointments and unstarted visitors are all rediscovered over game days',()=>{
 let g=m.createGame();g.day=8;g.period=3;g.cash=1000;
 const visit={id:'old-visit',caseId:'clinic-qinghe',day:1,clues:[],guess:0,correct:true,route:'observe',formula:'',recipe:m.emptyStock(),targets:[],shots:[],income:0,cost:0,xp:0,note:''};g.visits.push(visit);
 for(const [i,id] of ['follow-clinic-qinghe-1-unchanged','follow-clinic-blood-1-unchanged','follow-clinic-wind-1-unchanged'].entries())g.careTimeline.appointments.push({id:'test-'+i,visitId:'old-visit',root:'clinic-qinghe',createdDay:1,days:7,dueDay:8,round:1,caseId:id,status:'due',reply:''});
 const targets=['follow-clinic-qinghe-1-unchanged','follow-clinic-blood-1-unchanged','follow-clinic-wind-1-unchanged','clinic-wind','clinic-blood'],seen=new Set();
 for(let i=0;i<30;i++){for(const c of m.availableCases(g))seen.add(c.id);g=m.closePeriod(g);}for(const id of targets)assert.ok(seen.has(id),id+' was starved');
});

test('queue checkpoint rejects corrupt IDs for writing and recovers old patient data on read',()=>{
 let g=m.createGame();g=m.startCase(g,'clinic-qinghe');const draft=structuredClone(g.draft);assert.deepEqual(g.dailyQueue,{day:1,ids:['clinic-qinghe'],limit:1});
 for(const badQueue of [{day:1,ids:['not-a-case']},{day:2,ids:['clinic-qinghe']},{day:1,ids:['clinic-qinghe','clinic-qinghe']},null]){
  const bad=structuredClone(g);bad.dailyQueue=badQueue;assert.equal(m.validateSave(bad),false);const restored=m.restoreSave(JSON.stringify(bad));assert.ok(restored);assert.equal(restored.dailyQueue,undefined);assert.deepEqual(restored.draft,draft);
 }
 const old=structuredClone(g);delete old.dailyQueue;const restored=m.restoreSave(JSON.stringify(old));assert.ok(restored);assert.deepEqual(restored.draft,draft);
});
test('first admission checkpoint is committed only after successful storage and rejects competing changes',()=>{
 const old=m.createGame(),raw=JSON.stringify(old),next=m.startCase(old,'clinic-qinghe'),map=new Map([[m.SAVE_KEY,raw]]);let fail=true;
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>{if(k===m.SAVE_KEY&&fail)throw Error('quota');map.set(k,v);}};
 assert.throws(()=>m.saveGame(storage,next,raw),/quota/);assert.equal(map.get(m.SAVE_KEY),raw);assert.equal(old.dailyQueue,undefined);
 fail=false;m.saveGame(storage,next,raw);const saved=m.restoreSave(map.get(m.SAVE_KEY));assert.deepEqual(saved.dailyQueue,next.dailyQueue);
 const stale=raw,latest=map.get(m.SAVE_KEY);assert.throws(()=>m.saveGame(storage,m.navigate(old,'home'),stale),/另一页面/);assert.equal(map.get(m.SAVE_KEY),latest);
});
