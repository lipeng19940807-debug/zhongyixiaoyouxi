import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DIRECT_RESULT_NOTICE,directTreatmentFeedback,directTreatmentSummary,treatmentOutcome} from '../src/game/treatment-result.ts';
const visit=()=>({id:'v1',caseId:'clinic-qinghe',route:'formula',clues:[],clinicalReport:{eight:[],pattern:true,method:true,evidence:true,missing:[],formula:true,dose:true,doseIssues:[],matched:true}});
test('即时结果提示明确无需等待或复诊，并界定游戏疗效',()=>{
 assert.match(DIRECT_RESULT_NOTICE,/无需等待游戏日或再次复诊/);
 assert.match(DIRECT_RESULT_NOTICE,/病例脚本推演，不代表现实疗效/);
 for(const state of ['recovered','partial','uncertain','needle','observe','missing']){
  assert.doesNotMatch(treatmentOutcome(state).detail,/仍需复诊|按约定复诊|由复诊记录/);
 }
 const source=readFileSync(new URL('../src/game/DirectTreatmentResult.tsx',import.meta.url),'utf8');
 assert.match(source,/instant-result-notice/);
 assert.match(source,/查看完整复盘/);
});
test('反馈来自封存报告，逐项显示缺口且纯读取',()=>{
 const v=visit();v.clinicalReport.missing=['pulse'];v.clinicalReport.evidence=false;
 v.clinicalReport.eight=[{axis:'strength',choice:'实',correct:false}];
 v.clinicalReport.pattern=false;v.clinicalReport.method=false;v.clinicalReport.formula=false;v.clinicalReport.dose=false;v.clinicalReport.doseIssues=['缺少主药'];
 const before=structuredClone(v),text=directTreatmentFeedback(v).join('；');
 assert.match(text,/可靠脉象/);assert.match(text,/虚实（本次选实）/);assert.match(text,/证候判断/);assert.match(text,/治法不对应/);assert.match(text,/方剂不对应/);assert.match(text,/缺少主药/);
 assert.deepEqual(v,before);
 assert.equal(directTreatmentFeedback(visit()).length,0);
});
test('观察与针灸不伪造药物疗效；旧案不补写结果',()=>{
 const v=visit();v.route='observe';v.clinicalReport.casePlan=true;v.clinicalReport.pattern=false;v.clinicalReport.method=false;v.clinicalReport.formula=null;v.clinicalReport.dose=null;
 assert.deepEqual(directTreatmentFeedback(v),[]);
 assert.match(directTreatmentSummary(v,'observe',[]).result,/不计算药物疗效/);
 v.route='needle';assert.match(directTreatmentSummary(v,'needle',[]).result,/不补写疗效/);
 delete v.clinicalReport;v.route='formula';assert.match(directTreatmentSummary(v,'missing',[]).result,/无法确定/);
 assert.match(directTreatmentFeedback(v)[0],/不补写/);
});
