import {test} from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as model from '../qa/test-build/model.js';
import {storyCase} from '../qa/test-build/story-clinic.js';
const fixture=id=>model.restoreSave(fs.readFileSync('qa/story-exam-pilot/pre-'+id+'.json','utf8'));
function askAll(g,id){
 let s=model.startPlayableCase(g,id),c=storyCase(id);
 assert.strictEqual(model.advanceStoryClinic(s,{type:'reviewStoryAudio',mode:'played'}),s);
 for(let i=0;i<c.questions.length;i++){
  s=model.advanceStoryClinic(s,{type:'answer',index:i,choice:i%3});
  s=model.advanceStoryClinic(s,{type:'next'});
 }
 assert.equal(s.route,'observe');return s;
}
test('D19真实两段端点，字幕或听读记录均有正确进度门；不生成舌脉、重复结案',()=>{
 for(const name of ['shen-short.mp3','shen-long.mp3']){
  const f=fs.readFileSync('public/assets/game/story-observation/'+name);
  assert.ok(f.length>4000&&f.subarray(0,3).toString()==='ID3');
 }
 const id='story-shen-yanlan',start=askAll(fixture(id),id);
 for(const mode of ['captions','played']){
  let x=model.advanceStoryClinic(start,{type:'reviewStoryAudio',mode});
  assert.equal(x.route,'diagnose');assert.ok(x.draft.clues.find(c=>c.id==='story-audio-review'));
  assert.ok(!x.draft.clues.some(c=>/pulse|tongue/.test(c.id)));
  x=model.restoreSave(JSON.stringify(x));assert.equal(x.draft.storyProgress.audioReview,mode);
  assert.strictEqual(model.advanceStoryClinic(x,{type:'archive'}),x);
  x=model.advanceStoryClinic(x,{type:'evidence',index:1});
  x=model.advanceStoryClinic(x,{type:'archive'});
  assert.equal(x.visits.at(-1).storyProgress.audioReview,mode);
  assert.strictEqual(model.advanceStoryClinic(x,{type:'archive'}),x);
 }
});
test('D17眼涩并非表格作业；图未就绪时如实记缺口，不强加舌脉，仍按两段自述结案',()=>{
 const id='story-liu-shuyu',s=askAll(fixture(id),id);
 assert.equal(s.draft.storyProgress.read.length,3);
 let x=model.advanceStoryClinic(s,{type:'observeStory',marked:false});
 assert.equal(x.route,'diagnose');assert.equal(x.draft.storyProgress.observation,'unknown');
 assert.equal(x.draft.storyProgress.pulseSegments,undefined);
 for(const index of [1,2])x=model.advanceStoryClinic(x,{type:'evidence',index});
 x=model.advanceStoryClinic(x,{type:'verify'});x=model.advanceStoryClinic(x,{type:'archive'});
 assert.equal(x.visits.at(-1).caseId,id);assert.match(x.visits.at(-1).note,/恢复近看又涩/);
});

test('原证据内容不被新版文本冒充，老档仍按同一位置继续',async()=>{
 const {STORY_CASES,recordedStoryCase}=await import('../qa/test-build/story-clinic.js');
 for(const id of ['story-liu-shuyu','story-shen-yanlan']){
  const now=storyCase(id),old=STORY_CASES.find(c=>c.id===id);
  assert.deepEqual(now.evidenceAccepted,old.evidenceAccepted);
  const q=old.questions[1];
  const clues=[{id:'story-note-1',kind:'问询',title:q.answer,detail:q.note}];
  assert.equal(recordedStoryCase(now,clues),old);
  assert.equal(recordedStoryCase(now,[]),now);
  assert.equal(recordedStoryCase(now,[{...clues[0],detail:now.questions[1].note}]),now);
 }
});

test('D10 纪鸿生真实保留双声源资料：不能把隔帘声当目击，比对后回读而不伪造诊断',()=>{
 for(const name of ['ji-self.mp3','ji-witness.mp3']){
  const f=fs.readFileSync('public/assets/game/story-observation/'+name);
  assert.ok(f.length>15000&&f.subarray(0,3).toString()==='ID3');
 }
 const id='story-ji-hongsheng',s=askAll(fixture(id),id);
 let x=model.advanceStoryClinic(s,{type:'reviewStoryAudio',mode:'captions'});
 assert.equal(x.route,'diagnose');assert.match(x.draft.clues.find(c=>c.id==='story-audio-review').detail,/本人回忆与同屋/);
 x=model.advanceStoryClinic(x,{type:'evidence',index:0});
 assert.strictEqual(model.advanceStoryClinic(x,{type:'archive'}),x);
 x=model.advanceStoryClinic(x,{type:'evidence',index:2});x=model.advanceStoryClinic(x,{type:'archive'});
 assert.equal(x.visits.at(-1).caseId,id);assert.match(x.visits.at(-1).note,/隔帘声/);
 assert.equal(x.visits.at(-1).storyProgress.pulseSegments,undefined);
});

test('D17 眼部热点用对应图归档，旧局部坐标仍指向旧画像',async()=>{
 const {storyActiveObserveAsset,storyPortraitAsset,observationAssetById,isStoryEyeIllustration,storySceneFeature,newObservation,patientObservationKey}=await import('../qa/test-build/observation.js');
 const id='story-liu-shuyu',asset=storyActiveObserveAsset(id),old=storyPortraitAsset(id);
 assert.ok(isStoryEyeIllustration(asset.id));assert.notEqual(asset.id,old.id);
 assert.equal(observationAssetById(id,old.id).file,old.file);
 const f=fs.readFileSync('public/assets/game/'+asset.file);
 assert.equal(f.subarray(8,12).toString(),'WEBP');assert.equal(asset.ratio,3/2);
 const box=asset.regions[0].box;
 assert.match(storySceneFeature(asset,box,'other'),/合上双眼/);
 assert.equal(storySceneFeature(asset,{x:0,y:0,w:.08,h:.07},'other'),undefined);
 let g=askAll(fixture(id),id),key=patientObservationKey(g.draft.id,'face');
 const mark={id:'test-eye',box,part:'other',feature:asset.sceneFeature,assetId:asset.id,source:'patient',status:'review',createdAt:1730000000000};
 g={...g,observationSessions:{...g.observationSessions,[key]:{...newObservation(asset),marks:[mark]}}};
 g=model.advanceStoryClinic(g,{type:'observeStory',marked:false});
 assert.equal(g.draft.storyProgress.observation,'marked');
 assert.equal(g.route,'diagnose');
 for(const index of [1,2])g=model.advanceStoryClinic(g,{type:'evidence',index});
 g=model.advanceStoryClinic(g,{type:'verify'});
 g=model.advanceStoryClinic(g,{type:'archive'});
 const readback=model.restoreSave(JSON.stringify(g)).visits.at(-1);
 assert.equal(readback.caseId,id);
 assert.equal(readback.observationMarks[0].assetId,asset.id);
 assert.match(readback.observationMarks[0].feature,/合上双眼/);
 assert.equal(readback.storyProgress.pulseSegments,undefined);
});
