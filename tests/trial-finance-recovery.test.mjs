import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as m from '../qa/test-build/model.js';
import {BOOKS} from '../qa/test-build/content.js';
import {storyCase,STORY_CASES,storyNoPulseRequired} from '../qa/test-build/story-clinic.js';
import {storyExamFor} from '../qa/test-build/story-exam-pilot.js';
import {closePeriodFromReview} from '../qa/test-build/period-review.js';
const d5=()=>m.useSingleVisitResults(m.restoreSave(readFileSync('qa/story-expansion/old-day5.json','utf8')));
function realPurchaseToZero(){
 let g=d5();
 const b=BOOKS.find(x=>!g.books.includes(x.id)&&!m.bookRequirement(g,x.id)&&x.price>0&&g.cash>x.price);
 assert.ok(b);
 const cost=g.cash-b.price;
 for(let remainder=cost,i=0;remainder;) {
  const part=Math.min(remainder,200);
  const n=m.buyStock(g,'zhigancao',part*10,'test-finance-purchase-'+i++);
  assert.equal(g.cash-n.cash,part);
  g=n;remainder-=part;
 }
 assert.equal(g.cash,b.price);
 const result=m.purchaseBook(g,b.id);
 assert.ok(result.books.includes(b.id));assert.equal(result.cash,0);
 return result;
}
function finish(g,c){
 let s=m.startPlayableCase(g,c.id);
 const a=x=>s=m.advanceStoryClinic(s,x);
 if(c.urgent){a({type:'help'});a({type:'handoff',index:0});a({type:'receipt'});}
 else{
  c.questions.forEach((_,index)=>{a({type:'answer',index,choice:index%3});a({type:'next'});});
  if(storyExamFor(c.id)){
   a({type:'observeStory',marked:false});
   if(!storyNoPulseRequired(c.id)){s=m.finishDiagnosticPulse(m.navigate(s,'pulse'),0);a({type:'recordStoryPulse'});}
  }
  if(Array.isArray(c.evidenceAccepted)){for(const index of c.evidenceAccepted)a({type:'evidence',index});a({type:'verify'});}
  else if(c.evidence)a({type:'evidence',index:c.evidenceAccepted});
  a({type:'next'});a({type:'decision',index:c.accepted});a({type:'submit'});
 }
 assert.equal(s.draft,null);assert.equal(s.visits.at(-1).caseId,c.id);assert.equal(s.visits.at(-1).income,0);assert.equal(s.cash,g.cash);
 return s;
}
function checkOneDay(g){
 g=m.navigate(g,'closeDay');
 const expected={route:'closeDay',day:g.day,period:g.period,targetDay:g.day+1};
 const r=closePeriodFromReview(g,expected);
 assert.equal(r.day,g.day+1);assert.equal(r.period,g.period+1);assert.equal(r.cash,g.cash);
 const id='period-'+g.period;assert.deepEqual(r.ledger[0],{id,title:'余额不足 · 本期免营业费',amount:0,kind:'营业',day:g.day,ref:undefined});
 assert.equal(r.transactions.filter(x=>x===id).length,1);
 assert.strictEqual(closePeriodFromReview(r,expected),r);
 const resumed=m.restoreSave(JSON.stringify(r));assert.ok(resumed);assert.equal(resumed.day,r.day);
 assert.equal(resumed.ledger.filter(x=>x.id===id).length,1);assert.equal(resumed.cash,r.cash);
 return resumed;
}
test('第5天用真实采购和购书把旧档现金花到0；两位0诊金后仍能结算，原病案/采购和书籍全保留',()=>{
 let g=realPurchaseToZero();
 assert.equal(g.day,5);
 assert.equal(m.availableCases(g).length,2);
 const original=g.visits;const before=g.ledger;
 for(const c of m.ACTIVE_STORY_CASES.filter(c=>c.day===5))g=finish(g,c);
 assert.deepEqual(g.visits.slice(0,7),original);
 assert.deepEqual(g.ledger,before);assert.equal(m.availableCases(g).length,0);
 g=checkOneDay(g);assert.equal(g.day,6);
});
test('D5–19 连续0诊金和现金0，每期一次免收，D20完成全部首版试玩例且仍不进第21日',()=>{
 let g=realPurchaseToZero();
 for(let day=5;day<=20;day++){
  assert.equal(g.day,day);
  for(const c of m.availableCases(g))g=finish(g,storyCase(c.id));
  if(day<20)g=checkOneDay(g);
 }
 assert.equal(m.trialComplete(g),true);assert.equal(g.visits.length,m.TRIAL_PATIENT_COUNT);assert.equal(g.cash,0);
 const end=m.closePeriod(g);
 assert.equal(end.day,20);assert.equal(end.route,'trialEnd');assert.deepEqual(end.ledger,g.ledger);
 assert.equal(g.ledger.filter(x=>x.title.includes('本期免')).length,15);
 assert.ok(g.ledger.every(x=>!x.id.startsWith('period-')||x.amount<=0));
});
test('余额充足依原价扣且不重复；旧非试玩路径守旧；已付待推进不扣或另记一条',()=>{
 const funded=m.useSingleVisitResults(m.createGame());
 const r=m.closePeriod(funded);assert.equal(r.cash,funded.cash-4);assert.equal(r.ledger[0].title,'每日营业开销');
 assert.strictEqual(m.closePeriod(r,funded.period),r);
 const exact=m.closePeriod({...funded,cash:4});assert.equal(exact.cash,0);assert.equal(exact.ledger[0].amount,-4);
 const broke=m.closePeriod({...funded,cash:3});assert.equal(broke.cash,3);assert.equal(broke.ledger[0].amount,0);
 assert.throws(()=>m.closePeriod({...funded,contentEdition:1,cash:3}),/今日开销还差1文/);
 const advance={...r,cash:0,careTimeline:{...r.careTimeline,pendingAdvance:{targetDay:r.day+1,period:r.period}}};
 const later=m.closePeriod(advance);assert.equal(later.cash,0);assert.equal(later.period,advance.period);assert.deepEqual(later.ledger,advance.ledger);
});
test('0文旧档首次保存失败，旧主档字节不动；相同动作重试及重启仍只记录一次',()=>{
 const before=m.navigate(realPurchaseToZero(),'closeDay');
 const raw=JSON.stringify(before),values=new Map([[m.SAVE_KEY,raw]]);
 let reject=true;
 const storage={getItem:k=>values.get(k)??null,setItem(k,v){if(k===m.SAVE_KEY&&reject)throw Error('模拟配额拒写');values.set(k,v);}};
 const candidate=m.closePeriod(before);
 assert.throws(()=>m.saveGame(storage,candidate,raw),/模拟配额拒写/);
 assert.equal(storage.getItem(m.SAVE_KEY),raw);assert.equal(m.restoreSave(storage.getItem(m.SAVE_KEY)).day,before.day);
 reject=false;m.saveGame(storage,candidate,raw);
 const saved=m.restoreSave(storage.getItem(m.SAVE_KEY));assert.equal(saved.day,before.day+1);assert.equal(saved.cash,0);
 const id='period-'+before.period;
 assert.equal(saved.transactions.filter(x=>x===id).length,1);assert.equal(saved.ledger.filter(x=>x.id===id).length,1);
 assert.throws(()=>m.saveGame(storage,candidate,raw),/另一页面已更新/);
});
