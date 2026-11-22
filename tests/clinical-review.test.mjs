import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AXES,CLINICAL_CASES,DIGEST_RECHECK_CASE,clinicalCase,assessClinical} from '../qa/test-build/clinical.js';
import * as model from '../qa/test-build/model.js';
import {clinicalReview,beginReviewPractice,chooseReviewPractice,reviewPracticeFeedback} from '../qa/test-build/clinical-review.js';

function visitFor(id='clinic-qinghe',missing=[]){
 const c=clinicalCase(id),clues=structuredClone(c.facts.filter(f=>!missing.includes(f.id)));
 const clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};
 const formula=c.rules[0]?.formula??'',recipe={...model.emptyStock(),...(formula?model.getFormula(formula).recipe:{})},route=formula?'formula':'observe';
 return {id:'review:'+id,caseId:id,day:1,clues,clinical,clinicalReport:assessClinical(id,clinical,clues,clues.map(f=>f.id),route,formula,recipe),guess:0,correct:true,route,formula,recipe,targets:[],shots:[],income:40,cost:0,xp:45,note:'封存原文'};
}
function deepFreeze(value){if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))deepFreeze(child);}return value;}

test('全部初诊及多种复诊显示各自封存的四组答案，不套用上一位病例',()=>{
 const ids=[...CLINICAL_CASES.flatMap(c=>[c.id,...[1,2,3].flatMap(round=>['improved','unchanged'].map(outcome=>'follow-'+c.id+'-'+round+'-'+outcome))]),DIGEST_RECHECK_CASE];
 for(const id of ids){const visit=visitFor(id),before=JSON.stringify(visit),review=clinicalReview(visit);
  assert.equal(review.axes.length,4);assert.equal(review.sameRevision,true);
  for(const axis of review.axes){assert.deepEqual(axis.accepted,clinicalCase(id).eight[axis.axis]);assert.equal(axis.evidence,'complete');}
  assert.equal(JSON.stringify(visit),before);
 }
});
test('八纲错项直接给对应参考，并保留原判断',()=>{
 const visit=visitFor('clinic-stiff');visit.clinicalReport.eight.forEach(axis=>{axis.choice=AXES.find(a=>a.id===axis.axis).choices.find(c=>!axis.accepted.includes(c));axis.correct=false;});
 const review=clinicalReview(visit);assert.equal(review.differences,4);
 for(const axis of review.axes){assert.equal(axis.matches,false);assert.ok(axis.accepted.length);assert.equal(axis.choice,visit.clinicalReport.eight.find(a=>a.axis===axis.axis).choice);}
});
test('允许多解：表虚病例的虚和虚实夹杂都能核对，不强行唯一答案',()=>{
 const review=clinicalReview(visitFor('clinic-wind')),axis=review.axes.find(a=>a.axis==='strength');
 assert.deepEqual(axis.accepted,['虚','虚实夹杂']);
 for(const choice of axis.accepted)assert.equal(reviewPracticeFeedback(axis,choice).matches,true);
 assert.equal(reviewPracticeFeedback(axis,'实').matches,false);
 assert.match(reviewPracticeFeedback(axis,'实').text,/虚 \/ 虚实夹杂/);
});
test('缺脉象仍展示编写参考，但缺口如实标注，练习不补证据',()=>{
 const visit=visitFor('clinic-qinghe',['pulse']),before=JSON.stringify(visit),review=clinicalReview(visit);
 const strength=review.axes.find(a=>a.axis==='strength');
 assert.deepEqual(strength.accepted,['虚']);assert.equal(strength.evidence,'incomplete');assert.ok(strength.missing.includes('切脉资料'));
 assert.equal(strength.basis.includes('脉虚弱。'),false);
 assert.match(reviewPracticeFeedback(strength,'虚').text,/原案资料仍有缺口/);
 assert.equal(JSON.stringify(visit),before);
});
test('伪造同ID文字、错误来源、仅报告有而原案没有的依据不可补入',()=>{
 for(const change of [v=>v.clues.find(f=>f.id==='pulse').title='我觉得脉是正常的',v=>v.clues.find(f=>f.id==='pulse').kind='自述',v=>v.clues=v.clues.filter(f=>f.id!=='pulse')]){
  const visit=visitFor();change(visit);const strength=clinicalReview(visit).axes.find(a=>a.axis==='strength');
  assert.equal(strength.evidence,'incomplete');assert.equal(strength.basis.includes('脉虚弱。'),false);
 }
});
test('未封存于report的当前线索，不可反过来填补历史依据',()=>{
 const visit=visitFor(),axis=visit.clinicalReport.eight.find(a=>a.axis==='strength');axis.basis=[];
 const review=clinicalReview(visit).axes.find(a=>a.axis==='strength');assert.equal(review.evidence,'incomplete');assert.deepEqual(review.basis,[]);
});
test('旧版只读封存参考而非当前定义，不为旧案补算',()=>{
 const visit=visitFor();visit.clinicalReport.caseRevision='old-sealed-version';visit.clinicalReport.eight.find(a=>a.axis==='temperature').accepted=['待辨'];
 const before=JSON.stringify(visit),review=clinicalReview(visit),temperature=review.axes.find(a=>a.axis==='temperature');
 assert.equal(review.sameRevision,false);assert.deepEqual(temperature.accepted,['待辨']);assert.equal(temperature.evidence,'archived');assert.deepEqual(temperature.missing,[]);
 assert.match(reviewPracticeFeedback(temperature,'待辨').text,/不按新版重判旧案/);assert.equal(JSON.stringify(visit),before);
});
test('当前病例已不存在时也可查看封存参考，不猜新依据',()=>{
 const visit=visitFor();visit.caseId='archived-only-case';const before=JSON.stringify(visit),review=clinicalReview(visit);
 assert.equal(review.sameRevision,false);assert.deepEqual(review.axes[0].accepted,['里']);assert.equal(JSON.stringify(visit),before);
});
test('无临床报告的旧案不生成答案、得分或可练习参考',()=>{
 const visit=visitFor();delete visit.clinicalReport;const before=JSON.stringify(visit);assert.equal(clinicalReview(visit),undefined);assert.equal(JSON.stringify(visit),before);
});
test('缺参考及非法参考不以当前病例答案偷偷填补',()=>{
 const visit=visitFor();visit.clinicalReport.eight.forEach(a=>{a.accepted=['不存在的答案'];});const review=clinicalReview(visit);
 assert.equal(review.hasReference,false);assert.equal(review.differences,0);
 for(const axis of review.axes){assert.deepEqual(axis.accepted,[]);assert.match(reviewPracticeFeedback(axis,'待辨').text,/没有保存本项参考/);}
});
test('实际结案后反复练习、关闭重开都不改记录、得分、库存、奖励和复诊安排',()=>{
 let game=model.createGame();delete game.learning;game=model.startCase(game,'clinic-qinghe');const c=clinicalCase('clinic-qinghe');
 for(const fact of c.facts)game=model.addClue(game,fact);
 game.draft.clinical={eight:{location:'表',temperature:'热',strength:'实',yinYang:'阳证'},pattern:c.patterns[0],method:c.methods[0]};
 game=model.chooseFormula(game,'B');game=model.buyPrescriptionShortage(game,'review-test-stock');game=model.commitVisit(game);
 const before=JSON.stringify(game);deepFreeze(game);const review=clinicalReview(game.visits.at(-1));
 for(let open=0;open<3;open++){
  let state=beginReviewPractice(review.axes);const original=structuredClone(state);
  for(let repeat=0;repeat<4;repeat++)for(const axis of review.axes){const prior=state;state=chooseReviewPractice(state,axis.axis,axis.accepted[0]);assert.notEqual(prior,state);assert.equal(reviewPracticeFeedback(axis,state.choices[axis.axis]).matches,true);}
  assert.equal(original.choices.location,'表');assert.equal(beginReviewPractice(review.axes).choices.location,'表');
 }
 assert.equal(JSON.stringify(game),before);assert.equal(game.visits.length,1);
});
test('练习拒绝未知选项且不会就地改传入状态',()=>{
 const state=deepFreeze(beginReviewPractice(clinicalReview(visitFor()).axes));assert.equal(chooseReviewPractice(state,'location','外太空'),state);
 const next=chooseReviewPractice(state,'location','表');assert.equal(state.choices.location,'里');assert.equal(next.choices.location,'表');assert.deepEqual(next.touched,['location']);
});
test('UI复练只有Visit入参和组件状态，两个真实复盘入口共用同一组件',()=>{
 const component=readFileSync(new URL('../src/game/ClinicalReview.tsx',import.meta.url),'utf8');
 assert.match(component,/key=\{visit.id\}/);assert.match(component,/练习不改原记录、原得分/);assert.match(component,/role="status"/);
 assert.doesNotMatch(component,/\b(?:localStorage|saveGame|commitVisit|scheduleFollowup|recordClinicalDecision)\b/);
 assert.match(readFileSync(new URL('../src/game/SettlementScene.tsx',import.meta.url),'utf8'),/<ClinicalReview visit=\{v\}/);
 assert.match(readFileSync(new URL('../src/game/ClinicalDiagnosis.tsx',import.meta.url),'utf8'),/<ClinicalReview visit=\{visit\}/);
});
