import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ACUPUNCTURE_ENABLED} from '../qa/test-build/content.js';
import * as m from '../qa/test-build/model.js';
import {AXES,clinicalCase} from '../qa/test-build/clinical.js';
import {firstVisitLesson} from '../qa/test-build/first-visit-lesson.js';

test('v0.3.0 针药并举：总开关开启，35位来访者含10位纯针灸病例',()=>{
 assert.equal(ACUPUNCTURE_ENABLED,true);
 assert.equal(m.ACTIVE_STORY_CASES.length,28);
 assert.equal(m.TRIAL_PATIENT_COUNT,35);
 assert.equal(m.ACTIVE_STORY_CASES.filter(c=>m.isNeedleOnlyCase(c.id)).length,10);
 for(const id of ['story-lu-qian','story-bai-weiyang','story-wen-ling']){
  assert.equal(m.isNeedleOnlyCase(id),true);
 }
});

test('停留在沈青禾针灸选穴页的旧存档调用 leaveClinicalNeedle 可安全回到选方页',()=>{
 const c=clinicalCase('clinic-qinghe');
 let g=m.startCase(m.createGame(),'clinic-qinghe');
 for(const q of c.info.questions)g=m.ask(g,q.id);
 for(const clue of c.facts.filter(f=>['observe','tongue','pulse'].includes(f.id)))g=m.addClue(g,clue);
 g=m.recordClinicalDecision(g,{
  eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),
  pattern:c.patterns[0],
  method:c.methods[0],
 });
 g=m.finishClinicalDiagnosis(g);
 const needle=m.startClinicalNeedle(g);
 assert.equal(needle.route,'needleSelect');
 assert.ok(needle.draft.clinicalNeedleId);

 const back=m.leaveClinicalNeedle(needle);
 assert.equal(back.route,'adjust');
 assert.equal(back.draft.clinicalNeedleId,undefined);
 assert.equal(back.draft.route,null);
 assert.equal(back.draft.clinical.pattern,c.patterns[0]);
 assert.equal(firstVisitLesson(back)?.step,7);
 assert.equal(firstVisitLesson(back)?.id,'plan-select');
});

test('前端UI层均通过 ACUPUNCTURE_ENABLED 开关隐藏针灸入口与展示',()=>{
 const proto=readFileSync('src/Prototype.tsx','utf8');
 const plan=readFileSync('src/game/TreatmentPlan.tsx','utf8');
 const pharmacy=readFileSync('src/game/PharmacyRoom.tsx','utf8');
 const growth=readFileSync('src/game/GrowthScene.tsx','utf8');
 const study=readFileSync('src/game/StudyRoom.tsx','utf8');
 assert.match(proto,/ACUPUNCTURE_ENABLED/);
 assert.match(plan,/ACUPUNCTURE_ENABLED\s*&&\s*onNeedle\s*&&\s*onNeedleInquiry/);
 assert.match(pharmacy,/ACUPUNCTURE_ENABLED\s*\?\s*MATERIALS\s*:\s*MATERIALS\.filter/);
 assert.match(growth,/ACUPUNCTURE_ENABLED\s*\?\s*GROWTH\s*:\s*GROWTH\.filter/);
 assert.match(study,/ACUPUNCTURE_ENABLED\s*\?\s*BOOKS\s*:\s*BOOKS\.filter/);
});
