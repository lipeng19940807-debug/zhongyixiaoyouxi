import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,startCase} from '../qa/test-build/model.js';
import {clinicalCase,AXES} from '../qa/test-build/clinical.js';
import {treatmentFormulaGuidance,recommendedFormulas} from '../qa/test-build/treatment-evaluation.js';

function draftFor(id='clinic-qinghe'){
 const c=clinicalCase(id),base=startCase(createGame(),'clinic-qinghe').draft;
 return {...base,caseId:id,route:null,clues:structuredClone(c.facts),diagnosticRun:undefined,
  clinical:{eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]}};
}

test('已正确提交证治的casePlan首例足据时直接推荐且不自动选方',()=>{
 const d=draftFor();d.casePlan={version:1};const before=JSON.stringify(d),f=treatmentFormulaGuidance(d);
 assert.ok(d.casePlan);
 assert.equal(f.status,'recommended');assert.deepEqual(f.formulas,['B']);
 assert.deepEqual(f.missing,[]);assert.equal(JSON.stringify(d),before);
});

test('缺舌象仅显示条件性证治参考，不提升原严格推荐门槛',()=>{
 const d=draftFor();d.clues=d.clues.filter(f=>f.id!=='tongue');
 const f=treatmentFormulaGuidance(d);
 assert.equal(f.status,'conditional');assert.deepEqual(f.formulas,['B']);assert.deepEqual(f.missing,['tongue']);
 assert.ok(f.basis.every(f=>f.id!=='tongue'));assert.deepEqual(recommendedFormulas(d.caseId,d.clues),[]);
});

test('三轮旧qingheInquiry兼容，不能误要未设的associated问题',()=>{
 const d=draftFor();d.qingheInquiry={version:1,answers:['A','C','B']};delete d.scoredInquiry;
 d.clues=d.clues.filter(f=>f.id!=='associated');
 const f=treatmentFormulaGuidance(d);assert.equal(f.status,'recommended');assert.deepEqual(f.missing,[]);
 d.clues=d.clues.filter(f=>f.id!=='tongue');assert.deepEqual(treatmentFormulaGuidance(d).missing,['tongue']);
});

test('错误证候、错误治法、不对应治法、未提交均不产生推荐',()=>{
 for(const change of [{pattern:'blood'},{method:'补血调血'},{pattern:''},{method:''},{pattern:'uncertain',method:'补充询查，暂缓用药'}]){
  const d=draftFor();Object.assign(d.clinical,change);
  assert.equal(treatmentFormulaGuidance(d).status,'none');assert.deepEqual(treatmentFormulaGuidance(d).formulas,[]);
 }
});

test('观察、针灸和已好转病例不会出现用药推荐',()=>{
 for(const route of ['observe','needle']){const d=draftFor();d.route=route;assert.equal(treatmentFormulaGuidance(d).status,'none');}
 const d=draftFor('follow-clinic-qinghe-1-improved');
 assert.equal(treatmentFormulaGuidance(d).status,'none');
});

test('多解来自病例现有规则，伪造事实不能冒充足据',()=>{
 const d=draftFor('clinic-qizhi');
 assert.deepEqual(treatmentFormulaGuidance(d).formulas,['yigong','B']);
 d.clues=d.clues.map(f=>({...f,title:'伪造'}));
 const f=treatmentFormulaGuidance(d);assert.equal(f.status,'conditional');assert.equal(f.basis.length,0);assert.ok(f.missing.length>0);
});

test('正常升级恢复五类正式键，保留漫画翻页和单次诊疗代码',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 for(const file of ['src/game/model.ts','src/game/PulseGame.tsx','src/game/comic-progress.ts','src/game/arrival-cue.ts','src/h5/safe-area-policy.ts'])assert.doesNotMatch(read(file),/qa-comic-test46-20261119:/);
 assert.match(read('src/game/model.ts'),/SAVE_KEY='qinghe-clinic-v1'/);
 assert.match(read('src/game/comic-progress.ts'),/COMIC_PROGRESS_KEY='tcm-doctor-comic-reading-v1'/);
});
