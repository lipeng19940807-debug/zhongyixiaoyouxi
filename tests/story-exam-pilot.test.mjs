import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {storyPortraitAsset,storySceneFeature,newObservation,saveObservation} from '../qa/test-build/observation.js';
import * as m from '../qa/test-build/model.js';
import {storyCase,STORY_CASES,stepStory,newStoryProgress,validStoryProgress} from '../qa/test-build/story-clinic.js';
import {storyExamFor,storyExamChoice,STORY_EXAM_PILOT} from '../qa/test-build/story-exam-pilot.js';
const read=(f)=>JSON.parse(fs.readFileSync(f,'utf8'));
const cap=(g)=>m.restoreSave(JSON.stringify(g));
const R='qa/story-exam-pilot';

test('已补病例自然题头不泄题、选项独立保留原答索引、2急症保持分流',()=>{
 assert.equal(Object.keys(STORY_EXAM_PILOT).length,26);
 assert.equal(STORY_CASES.filter(c=>c.urgent&&!storyExamFor(c.id)).length,2);
 assert.ok(STORY_CASES.every(c=>Boolean(c.urgent) !== Boolean(storyExamFor(c.id))));
 for(const [id,p] of Object.entries(STORY_EXAM_PILOT)){
  const c=storyCase(id);assert.equal(p.turns.length,c.questions.length);
  assert.notEqual(c.opening,STORY_CASES.find(old=>old.id===id).opening);
  assert.ok(!c.tongue.used);
  for(const [i,v] of p.turns.entries()){
   const choices=[0,1,2].map(k=>storyExamChoice(id,i,k));
   assert.equal(new Set(choices.map(x=>x.question)).size,3);
   assert.ok(choices.every(x=>x.question!==v.topic));
   assert.equal(choices.filter(x=>x.answer).length,2);
   assert.equal(choices[i%3].question,v.primary);
  }
 }
});

test('旧已结案原线索不重写、原证据／计划中的草稿不退回；较早问诊新增步骤但保存已有原话',()=>{
 const base=read(R+'/pre-story-xu-zhao.json'),id='story-xu-zhao';
 const older=read('qa/trial-day20/legacy-56-settlement.json'),newer=cap(older);
 assert.deepEqual(newer.visits,older.visits);
 let start=m.startPlayableCase(base,id);
 const oldChief=STORY_CASES.find(c=>c.id===id).opening;
 start.draft.clues[0].title=oldChief;
 start=m.advanceStoryClinic(start,{type:'answer',index:0,choice:0});
 assert.equal(start.draft.clues[0].title,oldChief);assert.deepEqual(start.draft.storyProgress.read,[0]);
 const reopened=cap(start);assert.equal(reopened.draft.clues[0].title,oldChief);assert.deepEqual(reopened.draft.storyProgress.read,[0]);
 const finished=cap({...reopened,route:'diagnose',draft:{...reopened.draft,storyProgress:{...reopened.draft.storyProgress,read:[0,1,2,3],round:3,stage:'evidence'}}});
 assert.ok(finished);assert.equal(finished.route,'diagnose');assert.equal(finished.draft.storyProgress.observation,undefined);
});

test('急症优先通路不要求观察、舌象或采样，不能借用试点状态',()=>{
 for(const c of STORY_CASES.filter(c=>c.urgent)){
  const s=newStoryProgress();
  assert.equal(stepStory(c,s,{type:'observeStory',marked:true}),s);
  assert.equal(stepStory(c,s,{type:'finishStoryPulse',hits:9}),s);
  assert.equal(validStoryProgress(c,{...s,stage:'observe'}),false);
  assert.equal(stepStory(c,s,{type:'help'}).help,true);
 }
});

test('冻结 .59 真正写出的两个草稿：周岚原位置继续，赵闻远旧方案不倒回新诊察',()=>{
 const paths='qa/story-exam-expansion/',oldZhou=read(paths+'parent59-zhou-ask.json');
 let z=cap(oldZhou);
 assert.equal(z.route,'visit');assert.deepEqual(z.draft.storyProgress.read,[0]);assert.equal(z.draft.storyProgress.answerChoices[0],0);
 assert.equal(z.draft.clues[0].title,oldZhou.draft.clues[0].title);
 z=m.advanceStoryClinic(z,{type:'next'});
 for(let ix=1;ix<4;ix++){z=m.advanceStoryClinic(z,{type:'answer',index:ix,choice:ix%3});z=m.advanceStoryClinic(z,{type:'next'});}
 assert.equal(z.route,'observe');
 const oldZhao=read(paths+'parent59-zhao-plan.json'),v=cap(oldZhao),id='story-zhao-wenyuan', c=storyCase(id);
 assert.equal(v.route,'adjust');assert.equal(v.draft.storyProgress.observation,undefined);
 assert.deepEqual(v.visits,oldZhao.visits);
 const done=m.advanceStoryClinic(m.advanceStoryClinic(v,{type:'decision',index:c.accepted}),{type:'submit'});
 assert.equal(done.route,'settlement');assert.equal(done.visits.at(-1).caseId,id);
 assert.equal(done.visits.at(-1).storyProgress.observation,undefined);
});

test('26位都可只按原图位置记录可辨画面，不把插画或未圈区域算诊断证据',()=>{
 for(const [id,spec] of Object.entries(STORY_EXAM_PILOT)){
  const asset=storyPortraitAsset(id),[x,y,w,h]=spec.region;
  const box={x,y,w,h};assert.ok(asset);
  assert.ok(x>=0&&y>=0&&w>=.025&&h>=.025&&x+w<=1.001&&y+h<=1.001);
  assert.ok(fs.existsSync('public/assets/game/'+asset.file));
  assert.equal(storySceneFeature(asset,box,'other'),spec.visible);
  const s=newObservation(asset), mark={id:'point',part:'other',feature:spec.visible,assetId:s.assetId,source:'patient',status:'pending',createdAt:1};
  assert.equal(saveObservation({...s,pending:{...mark,box}},asset).marks[0].status,'pending');
  const outside={x:0,y:0,w:.025,h:.025};
  assert.throws(()=>saveObservation({...s,pending:{...mark,box:outside}},asset),/重新圈选/);
  assert.equal(saveObservation({...s,pending:{...mark,box:outside,feature:'暂不确定'}},asset).marks[0].status,'uncertain');
 }
});
