import fs from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as m from '../qa/test-build/model.js';
import {storyCase,STORY_CASES,storyTask,recordedStoryCase} from '../qa/test-build/story-clinic.js';
const ids=['xu-zhao','jiang-ling','song-yuqiao','zhao-wenyuan'].map(name=>'story-'+name);
const fresh=id=>m.restoreSave(fs.readFileSync('qa/story-exam-pilot/pre-'+id+'.json','utf8'));
const restore=m.restoreSave;
function asked(id){
 let x=m.startPlayableCase(fresh(id),id);
 for(let i=0;i<4;i++){
  x=m.advanceStoryClinic(x,{type:'answer',index:i,choice:i%3});
  x=m.advanceStoryClinic(x,{type:'next'});
 }
 return x;
}
for(const id of ids)test(id+' 四轮病人自述、真实两段记录、跳过资料均可结案保档',()=>{
 const c=storyCase(id),start=asked(id);
 assert.equal(start.route,'observe');assert.equal(storyTask(c,start.draft.storyProgress).label,'对照两段资料');
 assert.equal(c.sourceCards.length,2);assert.notEqual(c.sourceCards[0].questionIndex,c.sourceCards[1].questionIndex);
 const f=c.sourceCards.map(card=>start.draft.clues.find(x=>x.id==='story-note-'+card.questionIndex));
 assert.deepEqual(f.map(cl=>cl.title),c.sourceCards.map(card=>c.questions[card.questionIndex].answer));
 const empty={...start,draft:{...start.draft,clues:start.draft.clues.filter(x=>x.id!==f[0].id)}};
 assert.strictEqual(m.advanceStoryClinic(empty,{type:'reviewStorySources'}),empty);
 for(const type of ['reviewStorySources','observeStory']){
  let g=m.advanceStoryClinic(start,type==='observeStory'?{type,marked:false}:{type});
  assert.equal(g.route,'diagnose');assert.equal(g.draft.storyProgress.sourceReview,type==='reviewStorySources'?true:undefined);
  assert.ok(!g.draft.clues.some(cl=>/tongue|pulse/.test(cl.id)));
  g=restore(JSON.stringify(g));
  if(c.evidence){
   g=m.advanceStoryClinic(g,{type:'evidence',index:0});
   assert.equal(m.advanceStoryClinic(g,{type:'archive'}),g);
   g=m.advanceStoryClinic(g,{type:'evidence',index:1});
  }
  g=m.advanceStoryClinic(g,{type:'archive'});
  assert.equal(g.route,'settlement');const saved=restore(JSON.stringify(g));
  assert.equal(saved.visits.at(-1).caseId,id);
  assert.equal(saved.visits.at(-1).note,c.feedback);
  assert.equal(saved.visits.at(-1).storyProgress.pulseSegments,undefined);
  assert.equal(saved.visits.at(-1).storyProgress.sourceReview,type==='reviewStorySources'?true:undefined);
  assert.equal(m.advanceStoryClinic(saved,{type:'archive'}),saved);
 }
});
test('旧赵闻远已进入方案不倒退；历史原文、反馈和接受索引保持不变',()=>{
 const old=JSON.parse(fs.readFileSync('qa/story-exam-expansion/parent59-zhao-plan.json','utf8'));
 const g=restore(JSON.stringify(old)),id='story-zhao-wenyuan',oldCase=STORY_CASES.find(c=>c.id===id),c=storyCase(id);
 assert.equal(g.route,'adjust');assert.equal(c.evidenceAccepted,oldCase.evidenceAccepted);
 assert.deepEqual(g.visits,old.visits);
 assert.equal(recordedStoryCase(c,g.draft.clues),oldCase);
 const archived=m.advanceStoryClinic(g,{type:'archive'});
 assert.equal(archived.visits.at(-1).note,oldCase.feedback);
 assert.ok(archived.visits.at(-1).clues.some(f=>f.detail===old.draft.clues[1].detail));
});
