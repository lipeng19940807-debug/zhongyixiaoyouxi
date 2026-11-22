import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import * as m from '../qa/test-build/model.js';
import {storyCase,storyEvidenceDirect,STORY_CASES,storyUsesSources} from '../qa/test-build/story-clinic.js';
import {storyActiveObserveAsset,storySceneFeature,newObservation,patientObservationKey} from '../qa/test-build/observation.js';
// 针灸暂停期间下线的病例不可接诊；数据仍由数据测试与开关测试覆盖。
const IDs=['lu-qian','fang-baizhou','wen-jingli','tian-maizhi'].map(x=>'story-'+x).filter(id=>m.ACTIVE_STORY_CASES.some(c=>c.id===id));
const fixture=id=>m.restoreSave(fs.readFileSync('qa/story-exam-pilot/pre-'+id+'.json','utf8'));
function asked(id){
 let g=m.startPlayableCase(fixture(id),id);
 for(let i=0;i<storyCase(id).questions.length;i++){
  g=m.advanceStoryClinic(g,{type:'answer',index:i,choice:i%3});
  g=m.advanceStoryClinic(g,{type:'next'});
 }
 return g;
}
for(const id of IDs)test(id+' 保留时间与旧接受位置、按相应实际路径走向单次当诊回执',()=>{
 const old=STORY_CASES.find(x=>x.id===id),c=storyCase(id);
 assert.deepEqual(c.evidenceAccepted,old.evidenceAccepted);assert.equal(c.day,old.day);
 assert.equal(c.portrait,old.portrait);
 let g=asked(id);
 assert.equal(g.route,storyEvidenceDirect(id)?'diagnose':'observe');
 if(storyUsesSources(id)){
  assert.deepEqual(c.sourceCards.map(x=>x.questionIndex),[0,2]);
  g=m.advanceStoryClinic(g,{type:'reviewStorySources'});
  assert.equal(g.draft.storyProgress.sourceReview,true);
 }else if(!storyEvidenceDirect(id)){
  const a=storyActiveObserveAsset(id),box=a.regions[0].box;
  assert.match(storySceneFeature(a,box,'other'),/看不见他说的那行字|不能读出当天时间/);
  assert.ok(a.file.endsWith(id.slice(6)+'.webp'));
  const key=patientObservationKey(g.draft.id,'face'),mark={id:'watch-test',box,part:'other',feature:a.sceneFeature,assetId:a.id,source:'patient',status:'review',createdAt:0};
  g={...g,observationSessions:{...g.observationSessions,[key]:{...newObservation(a),marks:[mark]}}};
  g=m.advanceStoryClinic(g,{type:'observeStory',marked:false});
  assert.equal(g.draft.storyProgress.observation,'marked');
 }else{
  // A real prior stage remains valid, and old unfinished observation can explicitly retain the gap.
  const prior=m.restoreSave(JSON.stringify({...g,route:'observe',draft:{...g.draft,storyProgress:{...g.draft.storyProgress,stage:'observe'}}}));
  assert.equal(prior.route,'observe');assert.deepEqual(prior.draft.clues,g.draft.clues);
  assert.equal(m.advanceStoryClinic(prior,{type:'observeStory',marked:false}).route,'diagnose');
 }
 assert.equal(g.route,'diagnose');assert.equal(g.draft.storyProgress.pulseSegments,undefined);
 g=m.restoreSave(JSON.stringify(g));
 if(Array.isArray(c.evidenceAccepted)){
  const incorrect=c.evidence.findIndex((_,i)=>!c.evidenceAccepted.includes(i));
  g=m.advanceStoryClinic(g,{type:'evidence',index:incorrect});
  g=m.advanceStoryClinic(g,{type:'evidence',index:c.evidenceAccepted[0]});
  g=m.advanceStoryClinic(g,{type:'verify'});assert.equal(m.advanceStoryClinic(g,{type:'archive'}),g);
  g=m.advanceStoryClinic(g,{type:'evidence',index:incorrect});
  g=m.advanceStoryClinic(g,{type:'evidence',index:c.evidenceAccepted[1]});
  g=m.advanceStoryClinic(g,{type:'verify'});
 }else{
  g=m.advanceStoryClinic(g,{type:'evidence',index:(c.evidenceAccepted+1)%3});
  assert.equal(m.advanceStoryClinic(g,{type:'archive'}),g);
  g=m.advanceStoryClinic(g,{type:'evidence',index:c.evidenceAccepted});
 }
 g=m.advanceStoryClinic(g,{type:'archive'});
 const r=m.restoreSave(JSON.stringify(g)).visits.at(-1);
 assert.equal(r.caseId,id);assert.equal(r.note,c.feedback);assert.equal(r.storyProgress.pulseSegments,undefined);
 assert.ok(!r.clues.some(x=>/tongue|pulse/.test(x.id)));
 if(!storyEvidenceDirect(id)&&!storyUsesSources(id))assert.equal(r.observationMarks[0].feature,storyActiveObserveAsset(id).sceneFeature);
 assert.equal(m.advanceStoryClinic(g,{type:'archive'}),g);
});
