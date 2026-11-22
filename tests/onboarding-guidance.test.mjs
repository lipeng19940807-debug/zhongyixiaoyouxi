import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {CLINICAL_CASES,clinicalCase,AXES} from '../qa/test-build/clinical.js';
import {clinicalGuidance,diagnosisFeedback} from '../qa/test-build/clinical-guidance.js';

test('医术一级的接诊每日限一位，未来病例不能绕过候诊簿直接开始',()=>{
 let g=m.createGame();assert.deepEqual(m.availableCases(g).map(c=>c.id),['clinic-qinghe']);
 assert.throws(()=>m.startCase(g,'clinic-wind'),/尚未/);
 g=m.startCase(g,'clinic-qinghe');const draft=structuredClone(g.draft);
 g=m.parkVisit(g);assert.deepEqual(m.availableCases(g).map(c=>c.id),['clinic-qinghe']);
 g=m.closePeriod(g);assert.equal(m.availableCases(g).filter(c=>c.initial).length,1);
 g=m.startCase(g,'clinic-qinghe');assert.deepEqual(g.draft,draft);
});
test('旧版首日已接待与暂存多人，更新后不隐藏活动记录或重置病案',()=>{
 let old=m.startCase(m.createGame(),'clinic-qinghe');
 for(const id of ['course','general','associated'])old=m.ask(old,id);
 old=m.recordClinicalDecision(old,{eight:{location:'里',temperature:'待辨',strength:'待辨',yinYang:'待辨'},pattern:'uncertain',method:'补充询查，暂缓用药'});
 old.draft.route='observe';old=m.closePeriod(m.commitVisit(old));old.xp=80;
 old=m.startCase(old,'clinic-wind');old=m.parkVisit(old);old=m.startCase(old,'clinic-blood');
 old.period=1;old.day=1;old.xp=0;delete old.dailyQueue;const raw=JSON.stringify(old),restored=m.restoreSave(raw);
 assert.ok(restored);assert.deepEqual(new Set(m.availableCases(restored).map(c=>c.id)),new Set(['clinic-wind','clinic-blood']));
 assert.deepEqual(m.startCase(restored,'clinic-wind').draft,old.parkedDrafts['clinic-wind']);
 assert.equal(JSON.stringify(old),raw);
});
test('主诉、圈选或伪造同名线索不解锁推荐；判断不自动预填',()=>{
 const c=CLINICAL_CASES[0],g=m.startCase(m.createGame(),c.id),before=JSON.stringify(g);
 for(const clues of [g.draft.clues,c.facts.map(f=>({...f,title:'玩家自行猜测'}))]){
  const h=clinicalGuidance(c.id,clues);assert.equal(h.ready,false);assert.deepEqual(h.patterns,[]);
  for(const a of AXES){assert.equal(h.axes[a.id].ready,false);assert.deepEqual(h.axes[a.id].choices,[]);}
 }
 clinicalGuidance(c.id,c.facts);assert.equal(JSON.stringify(g),before);assert.deepEqual(g.draft.clinical.eight,{});
});
test('八纲按各自关键证据开放，缺少脉象不能提前推荐虚实与总纲',()=>{
 const c=CLINICAL_CASES[0],h=clinicalGuidance(c.id,c.facts.filter(f=>['course','digest'].includes(f.id)));
 assert.equal(h.axes.location.ready,true);assert.deepEqual(h.axes.location.choices,['里']);
 assert.equal(h.axes.strength.ready,false);assert.ok(h.axes.strength.missing.includes('pulse'));
 assert.equal(h.ready,false);assert.deepEqual(h.patterns,[]);assert.equal(h.explanation,'');
});
test('全部病例依据完整才提供证候与治法，保留有出处的多解；缺任一必需项撤回完整推荐',()=>{
 for(const c of [...CLINICAL_CASES,clinicalCase('follow-clinic-qinghe-1-improved')]){
  const h=clinicalGuidance(c.id,c.facts);assert.equal(h.ready,true,c.id);
  assert.deepEqual(h.patterns,c.patterns);assert.deepEqual(h.methods,c.methods);assert.equal(h.explanation,c.differential);
  for(const a of AXES)assert.deepEqual(h.axes[a.id].choices,c.eight[a.id]);
  for(const id of c.requiredFacts){const partial=clinicalGuidance(c.id,c.facts.filter(f=>f.id!==id));assert.equal(partial.ready,false,c.id+id);assert.deepEqual(partial.patterns,[]);}
 }
 assert.equal(clinicalGuidance('unknown',[]),undefined);
});

test('沈青禾后的新来访先顾小川再许知夏，本案饭后追问保留',()=>{
 const opening=m.createGame();
 assert.deepEqual(m.availableCases(opening).map(c=>c.id),['clinic-qinghe']);
 let first=m.startCase(opening,'clinic-qinghe');
 for(const q of ['course','general','associated'])first=m.ask(first,q);
 first=m.recordClinicalDecision(first,{eight:{location:'里',temperature:'待辨',strength:'待辨',yinYang:'待辨'},pattern:'uncertain',method:'补充询查，暂缓用药'});
 first.draft.route='observe';
 const next=m.closePeriod(m.commitVisit(first));
 assert.deepEqual(m.availableCases(next).map(c=>c.id),['clinic-wind']);
 assert.deepEqual(m.availableCases({...next,xp:80}).map(c=>c.id),['clinic-wind','clinic-blood']);
 assert.throws(()=>m.startCase(next,'clinic-qizhi'),/尚未/);
 let g=m.startCase(opening,'clinic-qinghe');
 for(const q of ['course','general','associated'])g=m.ask(g,q);
 assert.equal(m.visitTask(g).route,'observe');
 const guidance=clues=>clinicalGuidance('clinic-qinghe',clues,g.draft.diagnosticRun);
 const pending=guidance(g.draft.clues).comparison;
 assert.deepEqual(pending.patterns,['qi-stagnation','spleen-qi']);
 assert.doesNotMatch([pending.meal.heading,pending.meal.prompt,pending.meal.takeaway].join(' '),/唐晚晴|对照病例|两位患者/);
 const otherAnswer=clinicalCase('clinic-qizhi').facts.find(f=>f.id==='digest');
 assert.equal(guidance([...g.draft.clues,otherAnswer]).comparison.meal.recorded,false);
 g=m.ask(g,'digest');
 assert.deepEqual(guidance(g.draft.clues).comparison.patterns,['spleen-qi']);
 assert.equal(guidance(g.draft.clues).ready,false);
 const previous={eight:{},pattern:'qi-stagnation',method:'益气健脾'};
 assert.equal(diagnosisFeedback('clinic-qinghe',previous,g.draft.clues,g.draft.diagnosticRun).pattern,'review');
 assert.deepEqual(g.draft.clinical.eight,{});
});
