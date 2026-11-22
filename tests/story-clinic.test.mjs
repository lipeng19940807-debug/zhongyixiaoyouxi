import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as m from '../qa/test-build/model.js';
import {EXPANDED_HERBS} from '../qa/test-build/content.js';
import {clinicalCase,AXES,CLINICAL_CASES} from '../qa/test-build/clinical.js';
import {STORY_CASES,storyCase,validStoryProgress,storyNoPulseRequired,storyEvidenceDirect} from '../qa/test-build/story-clinic.js';
import {storyExamFor} from '../qa/test-build/story-exam-pilot.js';
import {settingsExitRoute,settingsEntryReturn} from '../qa/test-build/settings-navigation.js';
const archive=(g)=>{assert.ok(m.validateSave(g));const restored=m.restoreSave(JSON.stringify(g));assert.ok(restored);return restored};
const listing=(g)=>m.availableCases(g).map(c=>c.id);
function book(g){
 if(g.xp>=200)return g;
 const b=g.readUnits.length<3?'neijing':'qianjin',i=g.readUnits.length<3?g.readUnits.length:g.readUnits.length-3;
 if(!g.books.includes(b))g=m.purchaseBook(g,b);
 return m.completeRead(m.unlockReading(g,b,i),m.getBook(b).units[i].correct);
}
function oldLoop(){
 // A real test.53-style base save: standard stock, no seeded XP/money, transactions, case decisions and existing save route.
 let g=m.useSingleVisitResults(m.createGame());let history=[];
 while(g.day<=4){
  const seen=[];
  for(let i=0;i<2;i++){
   const a=m.availableCases(g)[0];if(!a)break;
   assert.ok(!storyCase(a.id));g=m.startCase(g,a.id);
   const c=clinicalCase(a.id);
   for(let f of c.facts)g=m.addClue(g,f);
   const decision={eight:Object.fromEntries(AXES.map(x=>[x.id,c.eight[x.id][0]])),pattern:c.patterns[0],method:c.methods[0]};
   g=m.recordClinicalDecision(g,decision);g=m.chooseFormula(g,c.rules[0].formula);
   g=m.commitVisit(m.buyPrescriptionShortage(g,'supply-'+a.id));
   seen.push(a.id);g=book(g);
  }
  history.push(seen);g=archive(g);
  if(g.day===4)break;
  g=m.closePeriod(g);
 }
 assert.deepEqual(history.map(x=>x.length),[1,2,2,2]);
 assert.equal(g.visits.length,7);
 return archive(g);
}
function completeStory(g,c){
 let s=m.startPlayableCase(g,c.id);
 assert.equal(s.route,'visit');
 const ask=(a)=>{s=m.advanceStoryClinic(s,a);return s};
 if(c.urgent){
  assert.equal(ask({type:'read',index:0}).draft.storyProgress.read.length,0);
  assert.strictEqual(m.advanceStoryClinic(s,{type:'receipt'}),s);
  ask({type:'help'});s=archive(s);assert.equal(s.draft.storyProgress.help,true);
  ask({type:'handoff',index:c.handoff.length-1});ask({type:'receipt'});
 }else{
  assert.strictEqual(m.advanceStoryClinic(s,{type:'decision',index:c.accepted}),s);
  c.questions.forEach((_,i)=>{ask({type:'answer',index:i,choice:i%3});ask({type:'next'});});
  if(storyExamFor(c.id)&&!storyEvidenceDirect(c.id)){
   assert.equal(s.route,'observe');assert.strictEqual(m.advanceStoryClinic(s,{type:'recordStoryPulse'}),s);
   ask({type:'observeStory',marked:false});
   if(!storyNoPulseRequired(c.id)){
    assert.equal(s.route,'pulseReady');
    assert.strictEqual(m.advanceStoryClinic(s,{type:'finishStoryPulse',hits:9}),s);
    s=m.finishDiagnosticPulse(m.navigate(s,'pulse'),8);assert.equal(s.route,'pulseResult');
    assert.ok(!s.draft.clues.some(f=>f.id==='pulse'));
    ask({type:'recordStoryPulse'});assert.equal(s.draft.storyProgress.pulseSegments,8);
   }else assert.equal(s.draft.storyProgress.pulseSegments,undefined);
  }
  assert.equal(s.route,'diagnose');
  if(c.evidence){
   if(Array.isArray(c.evidenceAccepted)){
    const wrong=c.evidence.findIndex((_,i)=>!c.evidenceAccepted.includes(i));
    ask({type:'evidence',index:wrong});ask({type:'evidence',index:c.evidenceAccepted[0]});ask({type:'verify'});
    assert.strictEqual(m.advanceStoryClinic(s,{type:'decision',index:c.accepted}),s);
    ask({type:'evidence',index:wrong});ask({type:'evidence',index:c.evidenceAccepted[1]});ask({type:'verify'});
   }else{
    ask({type:'evidence',index:(c.evidenceAccepted+1)%3});
    assert.strictEqual(m.advanceStoryClinic(s,{type:'decision',index:c.accepted}),s);
    ask({type:'evidence',index:c.evidenceAccepted});
   }
  }
  ask({type:'next'});assert.equal(s.route,'adjust');
  ask({type:'decision',index:(c.accepted+1)%3});s=archive(s);assert.ok(s.draft);
  ask({type:'decision',index:c.accepted});assert.equal(s.route,'adjust');assert.equal(s.visits.length,g.visits.length);
  s=archive(s);ask({type:'submit'});
 }
 assert.equal(s.route,'settlement');assert.equal(s.draft,null);
 assert.equal(g.cash,s.cash);assert.deepEqual(g.stock,s.stock);
 assert.equal(s.visits.length,g.visits.length+1);
 assert.equal(s.visits.at(-1).caseId,c.id);
 assert.equal(s.visits.at(-1).directResult,true);
 assert.equal(m.followupAppointments(s).length,0);
 assert.strictEqual(m.advanceStoryClinic(s,c.urgent?{type:'receipt'}:{type:'decision',index:c.accepted}),s);
 const recovered=archive(s);
 assert.equal(recovered.visits.at(-1).caseId,c.id);
 return recovered;
}
test('28 新病例去重、28张立绘，排班D5–D20；早期7人不变',()=>{
 assert.equal(STORY_CASES.length,28);
 assert.equal(new Set(STORY_CASES.map(c=>c.id)).size,28);
 assert.equal(new Set(STORY_CASES.map(c=>c.name)).size,28);
 assert.ok(STORY_CASES.every(c=>!CLINICAL_CASES.some(x=>x.id===c.id||x.info.name===c.name)));
 assert.ok(STORY_CASES.every(c=>fs.existsSync('public/assets/game/'+c.portrait)&&!c.tongue.used));
 assert.equal(STORY_CASES.filter(c=>c.urgent).length,2);
 assert.deepEqual(Array.from({length:16},(_,i)=>STORY_CASES.filter(c=>c.day===i+5).length),[2,2,2,1,2,2,1,2,2,2,2,2,1,2,1,2]);
 assert.deepEqual(listing(m.createGame()),['clinic-qinghe']);
});
test('真实模型新档D1→D20，D4原档接班，首版试玩全部例结案/存档不变，类型无复诊',()=>{
 let g=oldLoop(),original=g.visits.map(v=>structuredClone(v));
 if(process.env.STORY_QA_FIXTURE)fs.writeFileSync('qa/story-expansion/old-day4.json',JSON.stringify(g));
 g=archive(m.closePeriod(g));
 if(process.env.STORY_QA_FIXTURE)fs.writeFileSync('qa/story-expansion/old-day5.json',JSON.stringify(g));
 const days=[], engineTrace=g.visits.map(v=>({caseId:v.caseId,day:v.day}));
 for(let day=5;day<=20;day++){
  assert.equal(g.day,day);
  const due=m.ACTIVE_STORY_CASES.filter(c=>c.day===day);
  assert.deepEqual(listing(g),due.map(x=>x.id));
  for(const c of due){
   if(process.env.STORY_QA_FIXTURE)fs.writeFileSync('qa/story-exam-pilot/pre-'+c.id+'.json',JSON.stringify(m.navigate(g,'queue')));
   if(process.env.STORY_QA_FIXTURE&&day===20&&c===due.at(-1))fs.writeFileSync('qa/trial-day20/pre-final.json',JSON.stringify(m.navigate(g,'home')));
   g=completeStory(g,c);
   engineTrace.push({caseId:c.id,day,route:g.route,storyObservation:g.visits.at(-1).storyProgress.observation??null});
  }
  assert.equal(listing(g).length,0);
  days.push(due.length);
  if(day!==20)g=archive(m.closePeriod(g));
 }
 assert.equal(g.visits.length,m.TRIAL_PATIENT_COUNT);assert.deepEqual(g.visits.slice(0,7),original);
 assert.ok(g.cash>=0);assert.equal(m.followupAppointments(g).length,0);
 assert.deepEqual(days,Array.from({length:16},(_,i)=>m.ACTIVE_STORY_CASES.filter(c=>c.day===i+5).length));
 assert.equal(m.trialComplete(g),true);assert.equal(g.trialPromptShown,undefined);assert.equal(g.trialReviewPromptDay,20);
 const finished=m.closePeriod(g);
 assert.deepEqual(listing(finished),[]);assert.equal(finished.day,20);assert.equal(finished.route,'trialEnd');
 assert.equal(m.navigate(g,'closeDay').route,'trialEnd');
 if(process.env.STORY_FINAL_TRACE)fs.writeFileSync(process.env.STORY_FINAL_TRACE,JSON.stringify({scope:'production domain functions and serialized restart each visit; first seven completed with stock and real prescriptions; separate browser clicks',visits:engineTrace,total:finished.visits.length,day:finished.day,pending:listing(finished),next:finished.route},null,2)+'\n');

});
test('旧档晚到可补接、锁定空队列可更新、草稿草稿跨设置可恢复',()=>{
 const init=oldLoop();const late={...init,day:28,period:28,dailyQueue:{day:28,ids:[],limit:2},route:'home'};
 let g=archive(late);
 assert.deepEqual(listing(g),['story-zhou-lan','story-lin-xiaokui']);
 g=m.startPlayableCase(g,'story-zhou-lan');g=m.advanceStoryClinic(g,{type:'answer',index:0,choice:0});
 g=archive(m.navigate(g,'settings'));
 assert.equal(settingsExitRoute(settingsEntryReturn('storyClinic','home')),'storyClinic');
 g=archive(m.navigate(g,'visit'));
 assert.deepEqual(g.draft.storyProgress.read,[0]);
 g=archive(m.startPlayableCase(g,'story-lin-xiaokui'));
 g=archive(m.startPlayableCase(g,'story-zhou-lan'));
 assert.deepEqual(g.draft.storyProgress.read,[0]);
 const invalid={...g.draft.storyProgress,read:[0,0]};
 assert.equal(validStoryProgress(storyCase(g.draft.caseId),invalid),false);
 assert.equal(m.restoreSave(JSON.stringify({...g,draft:{...g.draft,storyProgress:invalid}})),null);
 const {stage,round,answerChoices,...legacyProgress}=g.draft.storyProgress;
 const legacy=archive({...g,route:'storyClinic',draft:{...g.draft,storyProgress:legacyProgress}});
 assert.equal(legacy.route,'visit');assert.deepEqual(legacy.draft.storyProgress.read,[0]);assert.equal(legacy.draft.storyProgress.round,1);
 assert.equal(m.closePeriod(late).day,28);
 assert.equal(m.trialDay(m.closePeriod(late)),20);
 assert.equal(m.closePeriod(late).route,'queue');
});

test('test.55/56已在第16日结局旧档续到第17天，不重复扣当天营业费或重放D16弹窗',()=>{
 for(const name of ['legacy-56-settlement','legacy-55-feedback']){
  const raw=fs.readFileSync('qa/trial-day20/'+name+'.json','utf8');
  const source=JSON.parse(raw),g=m.restoreSave(raw);
  assert.ok(g);
  assert.equal(g.day,17);assert.equal(g.period,17);assert.equal(g.lastClosedPeriod,16);assert.equal(g.route,'home');
  for(const k of ['cash','ledger','transactions','visits','lessons','books','trialPromptShown','trialFeedback'])assert.deepEqual(g[k],source[k]);
  assert.deepEqual(g.stock,{...Object.fromEntries(EXPANDED_HERBS.map(([id])=>[id,0])),...source.stock});
  assert.equal(g.trialReviewPromptDay,undefined);assert.equal(m.trialComplete(g),false);
  assert.equal(listing(g).length,1);
  assert.ok(m.validateSave(g));assert.deepEqual(m.restoreSave(JSON.stringify(g)),JSON.parse(JSON.stringify(g)));
 }
 const older=JSON.parse(fs.readFileSync('qa/story-unification/legacy-full-test54.json','utf8'));
 const loaded=m.restoreSave(JSON.stringify(older));assert.equal(loaded.day,17);assert.equal(loaded.period,17);
 assert.deepEqual(loaded.ledger,older.ledger);assert.deepEqual(loaded.visits,older.visits);
});
