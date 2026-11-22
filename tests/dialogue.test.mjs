import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
// Historical workflow saves must retain their original cases and grading.
const legacyGame=()=>{const g=m.createGame();delete g.contentEdition;delete g.learning;g.selectedCase='yuning';return g;};
import * as d from '../qa/test-build/dialogue.js';
import {AXES,CLINICAL_CASES,DIGEST_RECHECK_CASE,clinicalCase,mealComparison} from '../qa/test-build/clinical.js';
import {scheduleFollowup} from '../qa/test-build/care-progress.js';
import { readFileSync,existsSync } from 'node:fs';
const fresh=()=>m.startCase(legacyGame(),'yuning');
test('追问保存当次原话及线索，回看去重、不赠经验',()=>{let g=fresh();g=m.ask(g,'when');g=m.ask(g,'when');assert.equal(g.draft.inquiry.turns.length,1);assert.equal(g.draft.questions.length,1);assert.equal(g.draft.clues.length,2);assert.equal(g.draft.inquiry.turns[0].answer,m.getCase('yuning').questions[0].answer);assert.equal(g.xp,0);assert.equal(g.cash,144);assert.deepEqual(d.nextQuestions(m.getCase('yuning'),g.draft.questions).map(q=>q.id),['change','tried']);});
test('任意顺序追问，不存在的问题不产生记录',()=>{let g=fresh();assert.equal(m.ask(g,'unknown'),g);g=m.ask(g,'tried');assert.equal(g.draft.inquiry.current,'tried');assert.equal(g.draft.clues.some(c=>c.id==='cycle'),false);});
test('旧结构与复诊只列真实问句，不出现问了也不回复的伪选项',()=>{
 const ids=CLINICAL_CASES.flatMap(c=>[c.id,'follow-'+c.id+'-1-improved','follow-'+c.id+'-1-unchanged']);
 const first=m.startCase(m.createGame(),'clinic-qinghe');
 for(const caseId of [...ids,DIGEST_RECHECK_CASE]){
  const c=clinicalCase(caseId);
  for(const q of c.info.questions){
   const options=d.inquiryOptions(c.id,q),source=options.find(option=>option.id===q.id);
   // A rendered option the save path rejects reads as a broken button to players.
   assert.equal(options.length,1);
   assert.deepEqual(options,[source]);
   assert.deepEqual(source,{id:q.id,text:q.question,hint:undefined});
   const g={...first,draft:{...first.draft,caseId}};
   const asked=m.ask(g,source.id);
   assert.deepEqual(asked.draft.clues.at(-1),q.clue);
   assert.equal(d.inquiryProgress(c.info,asked.draft.clues).collected,1);
  }
 }
});
test('计数只包含当前病例真实问询，主诉顾虑四诊及同名或同ID记录均不累加',()=>{
 let g=m.startCase(m.createGame(),'clinic-qinghe');
 const c=m.getCase(g.draft.caseId),q=c.questions[0],optionalId=mealComparison(c.id).evidenceId;
 g=m.askConcern(g);
 const unrelated=[...g.draft.clues,c.observation,c.listening,c.pulse,
  {...q.clue,id:'same-name'}, {...q.clue,title:'猜测病程'}, {...q.clue,kind:'观察'}];
 const empty=d.inquiryProgress(c,unrelated,optionalId);
 assert.deepEqual([empty.collected,empty.total,empty.requiredRemaining,empty.optionalRemaining],[0,4,3,1]);
 g=m.ask(m.ask(g,q.id),q.id);
 const repeated=d.inquiryProgress(c,[...unrelated,...g.draft.clues,q.clue],optionalId);
 assert.deepEqual([repeated.collected,repeated.total,repeated.requiredRemaining],[1,4,2]);
 assert.equal(g.draft.inquiry.turns.filter(t=>t.kind==='question').length,1);
 assert.equal(g.cash,144);
 assert.deepEqual(g.learning,m.createGame().learning);
});
test('沈青禾可以乱序收齐3条必要问答，饭后追问可补；旧档和暂存不改原话',()=>{
 let g=m.startCase(m.createGame(),'clinic-qinghe');
 const c=m.getCase(g.draft.caseId),progress=game=>d.inquiryProgress(c,game.draft.clues,mealComparison(c.id).evidenceId);
 for(const id of ['associated','general','course']){
  assert.equal(m.visitTask(g).route,'visit');
  g=m.ask(g,id);
 }
 assert.deepEqual(g.draft.questions,['associated','general','course']);
 assert.deepEqual([progress(g).collected,progress(g).total,progress(g).requiredRemaining],[3,4,0]);
 assert.equal(m.visitTask(g).route,'observe');
 const before=JSON.parse(JSON.stringify(g.draft));
 g=m.startCase(m.restoreSave(JSON.stringify(m.parkVisit(g))),c.id);
 assert.deepEqual(g.draft,before);
 g=m.ask(g,'digest');
 assert.equal(progress(g).collected,4);
 assert.equal(m.visitTask(g).route,'observe');
 const old=structuredClone(g);delete old.draft.inquiry;
 assert.equal(progress(m.restoreSave(JSON.stringify(old))).collected,4);
});
test('旧唐晚晴初诊可切换和续诊，保留独立复诊与三天饭后记录',()=>{
 let g=m.startCase(m.createGame(),'clinic-qinghe');
 for(const id of ['course','general','associated'])g=m.ask(g,id);
 g.draft.clinical={eight:{location:'里',temperature:'寒热不显',strength:'虚',yinYang:'阴证'},pattern:'spleen-qi',method:'益气健脾'};
 g.draft.route='observe';g=m.commitVisit(g);g=m.closePeriod(g);
 const c=clinicalCase('clinic-qizhi');
 const oldClinic={...g,contentEdition:undefined,xp:200};
 assert.equal(m.availableCases(oldClinic).some(patient=>patient.id===c.id),false);
 // Switching between two admitted cases requires both of today's slots.
 g=m.startCase({...g,xp:80},'clinic-wind');
 // A draft already admitted under the old rotation retains its case and recorded turns.
 g={...g,selectedCase:c.id,draft:{...g.draft,id:'visit-'+c.id,caseId:c.id,clues:[{...g.draft.clues[0],title:c.info.quote}]}};
 g=m.ask(g,'course');
 const saved=JSON.parse(JSON.stringify(g.draft));
 g=m.restoreSave(JSON.stringify(g));
 assert.deepEqual(m.availableCases(g).map(patient=>patient.id),[c.id,'clinic-wind']);
 assert.equal(m.availableCases({...g,contentEdition:undefined}).some(patient=>patient.id===c.id),true);
 g=m.startCase(g,'clinic-wind');
 assert.deepEqual(g.parkedDrafts[c.id],saved);
 g=m.startCase(m.restoreSave(JSON.stringify(g)),c.id);
 assert.deepEqual(g.draft,saved);
 for(const q of c.info.questions.filter(q=>q.id!=='digest'))g=m.ask(g,q.id);
 g=m.recordClinicalDecision(g,{eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:'spleen-qi',method:'益气健脾'});
 g.draft.route='observe';g=m.commitVisit(g);
 const initial=structuredClone(g.visits.at(-1));
 g=scheduleFollowup(g,initial.id,7);const due=m.followupAppointments(g).find(a=>a.caseId===DIGEST_RECHECK_CASE);
 for(let day=g.day;day<due.dueDay;day++)g=m.closePeriod(g);
 assert.equal(g.day,due.dueDay);
 g=m.startCase(g,DIGEST_RECHECK_CASE);
 const revisit=m.getCase(g.draft.caseId),progress=()=>d.inquiryProgress(revisit,g.draft.clues);
 assert.equal(progress().collected,0);
 const digest=revisit.questions.find(q=>q.id==='digest'),choices=d.inquiryOptions(revisit.id,digest);
 assert.deepEqual(choices.map(o=>o.id),[digest.id]);
 g=m.ask(g,'digest');
 assert.equal(progress().collected,1);
 assert.equal(progress().requiredRemaining,3);
 assert.match(g.draft.inquiry.turns[0].answer,/连记了三天/);
 assert.deepEqual(g.visits.at(-1),initial);
});
test('顾小川初诊问句贴合头痛发热，保留线索 ID、复诊问句和已存对白',()=>{
 const id='clinic-wind',c=clinicalCase(id),originalQuestions=['从什么时候开始，怎样出现的？','吃饭、二便和口渴怎么样？','怕冷发热、出汗和体力怎么样？','还有哪些不适，之前是否处理过？'];
 const relevant=[/头痛和发热.*什么时候/,/渴.*吃饭.*大小便/,/出汗.*吹到风/,/咽痛或喘促.*处理/];
 let g=m.startCase({...m.createGame(),period:3,day:3},id);
 assert.deepEqual(c.info.questions.map(q=>q.id),['course','digest','general','associated']);
 assert.deepEqual(clinicalCase('follow-'+id+'-1-improved').info.questions.map(q=>q.question),originalQuestions);
 c.info.questions.forEach((q,i)=>{
  const options=d.inquiryOptions(id,q);
  assert.match(q.question,relevant[i]);
  assert.deepEqual(options.map(o=>o.id),[q.id]);
  assert.notDeepEqual(options.map(o=>o.text),d.inquiryOptions('follow-'+id+'-1-improved',clinicalCase('follow-'+id+'-1-improved').info.questions[i]).map(o=>o.text));
  g=m.ask(g,q.id);
  assert.deepEqual(g.draft.clues.at(-1),q.clue);
 });
 g.draft.inquiry.turns[0].question=originalQuestions[0];
 const restored=m.restoreSave(JSON.stringify(g));
 assert.deepEqual(m.ask(restored,'course').draft.inquiry.turns,restored.draft.inquiry.turns);
 assert.equal(restored.draft.inquiry.turns[0].question,originalQuestions[0]);
});
test('顾虑支线单独存，不增加病程依据或自动替患者保证',()=>{let g=fresh();g=m.askConcern(g);g=m.askConcern(g);assert.equal(g.draft.inquiry.turns.length,1);assert.equal(g.draft.clues.length,1);assert.equal(g.draft.explanations.length,0);g=m.recordCareConversation(g,'concern');assert.equal(g.draft.careConversations.length,1);assert.equal(g.draft.clues.length,1);});
test('复诊和常规诊的对白来自当前病例',()=>{let g=fresh();g.draft.caseId='routine-3';g=m.ask(g,'when');assert.equal(g.draft.inquiry.turns[0].answer,m.getCase('routine-3').questions[0].answer);assert.notEqual(g.draft.inquiry.turns[0].answer,m.getCase('yuning').questions[0].answer);});
test('音频标记范围约束，来源明确，重复保存去重',()=>{let s={...d.emptyListen(),range:[-.2,1.4],pending:'自述重点'};s=d.saveListenMark(s,m.getCase('yuning'),'原话',5);assert.equal(s.marks[0].start,0);assert.equal(s.marks[0].end,5);assert.equal(s.marks[0].source,'narration');s=d.saveListenMark({...s,pending:'自述重点'},m.getCase('yuning'),'原话',5);assert.equal(s.marks.length,1);assert.throws(()=>d.saveListenMark({...s,pending:''},m.getCase('yuning'),'原话',5));});
test('修改片段沿用稳定ID，不额外生成一条',()=>{let s=d.saveListenMark({...d.emptyListen(),pending:'自述重点'},m.getCase('yuning'),'原话',5);const id=s.marks[0].id;s=d.saveListenMark({...s,editingId:id,range:[.2,.5],pending:'想再问清'},m.getCase('yuning'),'原话',5);assert.equal(s.marks.length,1);assert.equal(s.marks[0].id,id);assert.equal(s.marks[0].start,1);assert.equal(s.marks[0].tag,'想再问清');});
test('刷新保留待标记、范围和当前对白；旧存档兼容',()=>{let g=m.ask(fresh(),'when');g.draft.listeningState={...d.emptyListen(),position:.4,range:[.2,.8],pending:'暂不确定'};const r=m.restoreSave(JSON.stringify(g));assert.equal(r.draft.inquiry.current,'when');assert.equal(r.draft.listeningState.pending,'暂不确定');assert.equal(r.draft.listeningState.position,.4);assert.ok(m.restoreSave(JSON.stringify(legacyGame())));});
test('损坏或跨病例片段不会进入当前闻诊',()=>{const g=fresh();g.draft.listeningState=d.saveListenMark({...d.emptyListen(),pending:'自述重点'},m.getCase('zhou'),'原话',5);g.draft.inquiry={turns:'bad'};const r=m.restoreSave(JSON.stringify(g));assert.equal(r.draft.listeningState,undefined);assert.equal(r.draft.inquiry,undefined);});
test('接诊病案保留独立闻问快照，朗读标记不成为临床依据',()=>{let g=m.ask(m.ask(fresh(),'when'),'change');g.draft.listeningState=d.saveListenMark({...d.emptyListen(),pending:'自述重点'},m.getCase('yuning'),'原话',5);g.draft.guess=1;g.draft.support=['cycle'];g.draft.route='observe';g=m.recordCareConversation(g,'concern');g=m.commitVisit(g);assert.equal(g.visits[0].inquiry.turns.length,2);assert.equal(g.visits[0].listeningState.marks.length,1);assert.equal(g.visits[0].clues.some(c=>c.title==='自述重点'),false);assert.equal(g.xp,45);});
test('12段历史朗读和新版自述文件存在，时长与波形来自音频分析',()=>{const all=JSON.parse(readFileSync(new URL('../src/game/dialogue-audio.json',import.meta.url)));assert.equal(Object.keys(all).length,14);for(const asset of Object.values(all)){assert.ok(existsSync(new URL('../public/assets/game/'+asset.file,import.meta.url)));assert.ok(asset.duration>0);assert.equal(asset.peaks.length,100);assert.ok(asset.peaks.some(p=>p>0));assert.ok(asset.peaks.every(p=>p>=0&&p<=1));assert.match(asset.source,/not original/);}});
test('新版患者配音保留旧片段时间轴，回听修改不串到新录音',()=>{
 const c=m.getCase('xiaoman');
 const old=d.saveListenMark({...d.emptyListen(),assetId:'xiaoman-quote',range:[.2,.6],pending:'自述重点'},c,c.quote,2.94);
 let g=m.startCase({...legacyGame(),day:2,period:2},'xiaoman');g.draft.listeningState=old;
 g=m.restoreSave(JSON.stringify(g));assert.equal(g.draft.listeningState.marks[0].assetId,'xiaoman-quote');
 const active={...old,assetId:undefined,range:[0,1],pending:'想再问清'};
 const next=d.saveListenMark(active,c,'新版自述',10.96);
 assert.equal(next.marks[0].end,1.76);assert.equal(next.marks[1].assetId,'xiaoman-quote-qwen-v2');assert.ok(d.validListen(next,'xiaoman'));assert.equal(d.validListen(next,'zhou'),false);
 const previous=next.marks[0];const edited=d.saveListenMark({...next,assetId:previous.assetId,editingId:previous.id,range:[.1,.5],pending:'暂不确定'},c,previous.quote,2.94);
 assert.equal(edited.marks.find(x=>x.id===previous.id).assetId,'xiaoman-quote');assert.equal(d.listeningAssetId(edited,'xiaoman'),'xiaoman-quote');
 assert.equal(d.listeningAssetId({...old,assetId:undefined,editingId:old.marks[0].id},'xiaoman'),'xiaoman-quote');
});

test('主诉为不适部位；修正未完成接诊，不改已结算病案',()=>{
 let g=m.ask(m.ask(m.startCase({...legacyGame(),day:2,period:2},'xiaoman'),'when'),'change');
 assert.match(g.draft.clues[0].title,/肚子不舒服/);
 g.draft.clues[0].title='雨宁说你会先听人把话说完。';
 const unfinished=m.restoreSave(JSON.stringify(g));assert.equal(unfinished.draft.clues[0].title,m.getCase('xiaoman').quote);assert.equal(unfinished.draft.questions[0],'when');
 const draft=structuredClone(g.draft);
 g.draft.guess=1;g.draft.support=['timing'];g.draft.route='observe';g=m.recordCareConversation(g,'concern');g=m.commitVisit(g);g.draft=draft;
 const r=m.restoreSave(JSON.stringify(g));
 assert.equal(r.draft,null);
 assert.equal(r.visits[0].clues[0].title,'雨宁说你会先听人把话说完。');

 const v1={...d.emptyListen(),assetId:'xiaoman-quote-qwen-v1'};assert.ok(d.validListen(v1,'xiaoman'));
});
