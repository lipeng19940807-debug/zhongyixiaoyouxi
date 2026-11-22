import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
// Historical workflow saves must retain their original cases and grading.
const legacyGame=()=>{const g=m.createGame();delete g.contentEdition;delete g.learning;g.selectedCase='yuning';return g;};

function ready(route='formula'){
 let g=m.startCase(legacyGame(),'yuning');g=m.ask(g,'when');g=m.ask(g,'change');
 g.draft.guess=1;g.draft.support=['cycle'];g.draft.route=route;
 if(route==='formula')g=m.chooseFormula(g,'A');
 return m.recordCareConversation(g,'reason');
}
test('照常诊金保持原经济循环，减免不改变诊察依据和经验',()=>{
 const original=ready(),standard=m.commitVisit(original),half=m.commitVisit(m.setVisitFee(original,'half')),waived=m.commitVisit(m.setVisitFee(original,'waived'));
 assert.equal(standard.cash,184);assert.equal(half.cash,164);assert.equal(waived.cash,144);
 for(const g of [standard,half,waived]){
  assert.equal(g.xp,45);assert.equal(g.visits[0].correct,true);
  assert.deepEqual(g.stock,standard.stock);assert.deepEqual(g.visits[0].clues,standard.visits[0].clues);
  assert.equal(g.visits[0].cost,5);assert.deepEqual(m.availableCases(g).map(c=>c.id),m.availableCases(standard).map(c=>c.id));
 }
 assert.equal(original.draft.feeChoice,undefined);assert.equal(original.cash,144);
});
test('免诊金仍留零元账和稳定事务ID，回看或重复提交不能重复奖励',()=>{
 const d=m.setVisitFee(ready(),'waived'),g=m.commitVisit(d),row=g.ledger.find(l=>l.ref===g.lastVisitId);
 assert.equal(row.amount,0);assert.match(row.title,/免本次诊金/);assert.equal(g.ledger.reduce((s,l)=>s+l.amount,0),g.cash);
 const again=m.commitVisit({...g,draft:d.draft});assert.equal(again.cash,144);assert.equal(again.xp,45);assert.equal(again.visits.length,1);assert.equal(again.ledger.filter(l=>l.id===row.id).length,1);
});
test('沟通与观察的诊金同样可商量，不额外制造治疗或消耗',()=>{
 const original=ready('observe'),g=m.commitVisit(m.setVisitFee(original,'half'));
 assert.equal(g.visits[0].income,10);assert.equal(g.visits[0].care.fee.standard,20);assert.equal(g.visits[0].cost,0);
 assert.deepEqual(g.stock,original.stock);assert.equal(g.visits[0].route,'observe');
});
test('实际说过的话保存为快照，反复点按不刷奖励或堆叠重复对话',()=>{
 let g=ready();g=m.recordCareConversation(g,'concern');const before=g;
 g=m.recordCareConversation(g,'concern');assert.equal(g.draft.careConversations.length,2);assert.equal(g.cash,144);assert.equal(g.xp,0);
 assert.match(g.draft.careConversations.find(c=>c.id==='concern').doctor,/小店/);
 g=m.recordCareConversation(g,'limits');g=m.recordCareConversation(g,'followup');g=m.commitVisit(g);
 assert.equal(g.visits[0].care.conversations.length,4);assert.deepEqual(g.visits[0].care.basis,['过去在相近日子也出现过']);
 assert.match(g.visits[0].care.conversations.find(c=>c.id==='limits').doctor,/切脉尚未形成可比较片段/);
 assert.equal(before.draft.careConversations.length,2);
});
test('未知信息按本次实际记录生成，不把未观察写成正常',()=>{
 let g=ready('observe');assert.ok(m.unresolvedCare(g.draft).includes('人物观察尚未记录'));
 g=m.addClue(g,m.getCase('yuning').observation);assert.ok(!m.unresolvedCare(g.draft).includes('人物观察尚未记录'));
 g=m.addClue(g,m.getCase('yuning').pulse);g.draft.pulseHits=2;assert.ok(m.unresolvedCare(g.draft).includes('脉率尚待确认'));
 g.draft.pulseHits=4;assert.ok(!m.unresolvedCare(g.draft).includes('脉率尚待确认'));
 assert.ok(m.unresolvedCare(g.draft).includes('脉象的律、力、长、宽、流、紧尚未观察'));
});
test('判断改变后可直接结案，旧对话仍按发生时的快照保存',()=>{
 let g=ready('observe');const text=g.draft.careConversations[0].doctor;g.draft.guess=0;
 const saved=m.commitVisit(g);assert.equal(saved.visits[0].care.conversations[0].doctor,text);assert.equal(g.draft.careConversations[0].doctor,text);
 g=m.recordCareConversation(g,'reason');const done=m.commitVisit(g);assert.notEqual(done.visits[0].care.conversations[0].doctor,text);assert.equal(done.visits[0].correct,false);
});
test('引用必须来自本次病案，凭空写一个支持ID不能完成接诊',()=>{
 const g=ready();g.draft.support=['made-up'];assert.throws(()=>m.commitVisit(g),/本次判断依据/);
});
test('旧存档和历史病案仍可读，不追补未发生的沟通或减免',()=>{
 const g=m.commitVisit(ready());delete g.visits[0].care;const restored=m.restoreSave(JSON.stringify(g));
 assert.ok(restored);assert.equal(restored.visits[0].care,undefined);assert.equal(restored.visits[0].income,40);
 const oldDraft=ready();delete oldDraft.draft.careConversations;delete oldDraft.draft.feeChoice;
 const next=m.commitVisit(m.restoreSave(JSON.stringify(oldDraft)));assert.deepEqual(next.visits[0].care.conversations,[]);assert.equal(next.visits[0].care.fee.choice,'standard');
});
test('新对白与费用跨刷新恢复，非法减免设置不覆盖旧存档',()=>{
 const g=m.setVisitFee(m.recordCareConversation(ready(),'limits'),'waived');const restored=m.restoreSave(JSON.stringify(g));
 assert.equal(restored.draft.feeChoice,'waived');assert.deepEqual(restored.draft.careConversations,g.draft.careConversations);
 const bad=structuredClone(g);bad.draft.feeChoice='extra-reward';assert.equal(m.restoreSave(JSON.stringify(bad)),null);
 assert.throws(()=>m.setVisitFee(g,'extra-reward'),/诊金安排/);
});
test('孙思邈新课从2级开放，练习完成才可结课，诊断经验不随之增加',()=>{
 assert.throws(()=>m.startLesson(legacyGame(),'sun'),/尚未满足/);
 let g=legacyGame();g.xp=80;g=m.startLesson(g,'sun');assert.equal(g.practiceGuess,null);assert.equal(m.monthlyAvailable(g),false);
 assert.throws(()=>m.completeLesson(g),/自己练习/);assert.throws(()=>m.practiceCareLesson(g,0),/安慰不能替代/);assert.equal(g.lesson.practiced,false);
 g=m.practiceCareLesson(g,2);assert.equal(g.lesson.practiced,true);g=m.completeLesson(g);assert.equal(g.lessons.length,1);assert.ok(g.nodes.includes('医者沟通 · 1'));assert.equal(g.xp,80);assert.equal(g.cash,144);
});
test('免费复习或读书练习不会完成另一位老师的待学课程',()=>{
 let g=m.startLesson(legacyGame(),'cheng');const id=g.lesson.id;g.selectedMaster='sun';g.practice='review';g=m.practiceCareLesson(g,2);
 assert.equal(g.lesson.id,id);assert.equal(g.lesson.practiced,false);g=m.completeLesson(g);assert.equal(g.lessons.length,0);assert.equal(g.lesson.practiced,false);
 g.practice='book';g=m.finishPractice(g);assert.equal(g.route,'read');assert.equal(g.lesson.practiced,false);
 g.practice='lesson';g.selectedMaster='cheng';g=m.finishPractice(g);assert.equal(g.lesson.practiced,true);
});
test('旧月孙思邈课跨月完成，不占新月机会，复习不重复开放节点',()=>{
 let g=legacyGame();g.xp=80;g=m.startLesson(g,'sun');g.day=31;g=m.practiceCareLesson(g,2);g=m.completeLesson(g);
 assert.equal(m.monthlyAvailable(g),true);const nodes=[...g.nodes];g.practice='review';g=m.practiceCareLesson(g,2);g=m.completeLesson(g);assert.deepEqual(g.nodes,nodes);assert.equal(g.lessons.length,1);assert.equal(m.monthlyAvailable(g),true);
});
