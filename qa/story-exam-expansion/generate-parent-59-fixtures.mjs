import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as m from '../../../story-exam-pilot-candidate-20261121/qa/test-build/model.js';
import {storyCase,STORY_CASES} from '../../../story-exam-pilot-candidate-20261121/qa/test-build/story-clinic.js';
import {storyExamFor} from '../../../story-exam-pilot-candidate-20261121/qa/test-build/story-exam-pilot.js';
const r='qa/story-exam-expansion', old='qa/story-expansion/old-day5.json';
let g=m.restoreSave(fs.readFileSync(old,'utf8'));
assert.ok(g);
for(const c of STORY_CASES.filter(c=>c.day<=9)){
 while(g.day<c.day){const next=m.closePeriod(g);assert.equal(next.day,g.day+1);g=next;}
 let s=m.startPlayableCase(g,c.id);
 const a=action=>s=m.advanceStoryClinic(s,action);
 if(c.urgent){a({type:'help'});a({type:'handoff',index:0});a({type:'receipt'});}
 else {
  for(let i=0;i<c.questions.length;i++){
   a({type:'answer',index:i,choice:i%3});
   if(c.id==='story-zhou-lan'&&i===0){
    assert.equal(s.route,'visit');assert.deepEqual(s.draft.storyProgress.read,[0]); assert.ok(m.validateSave(s));
    fs.writeFileSync(r+'/parent59-zhou-ask.json',JSON.stringify(s));
   }
   a({type:'next'});
  }
  if(storyExamFor(c.id)){
   a({type:'observeStory',marked:false});s=m.finishDiagnosticPulse(m.navigate(s,'pulse'),0);a({type:'recordStoryPulse'});
  }
  if(c.evidence){
   for(const i of [].concat(c.evidenceAccepted))a({type:'evidence',index:i});
   if(c.evidenceMode==='pair')a({type:'verify'});
  }
  a({type:'next'});
  if(c.id==='story-zhao-wenyuan'){
   assert.equal(s.route,'adjust');assert.ok(m.validateSave(s));
   fs.writeFileSync(r+'/parent59-zhao-plan.json',JSON.stringify(s));
  }
  a({type:'decision',index:c.accepted});a({type:'submit'});
 }
 assert.equal(s.route,'settlement');
 g=s;
 if(c.id==='story-zhao-wenyuan')break;
}
