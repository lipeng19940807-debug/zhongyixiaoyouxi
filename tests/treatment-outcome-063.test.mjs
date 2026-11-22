import {test} from 'node:test';
import assert from 'node:assert/strict';
import {directTreatmentSummary} from '../src/game/treatment-result.ts';
const report={caseRevision:'test',sources:[],eight:[],pattern:true,method:true,evidence:true,missing:[],formula:true,dose:true,doseIssues:[],matched:true,summary:''};
const visit={caseId:'clinic-qinghe',route:'formula',clues:[],clinicalReport:report};
const goals=[{label:'食欲'},{label:'活动耐受'}];
test('治疗分支的症状尺度与起效、恢复日独立于病程核对日',()=>{
 const result=directTreatmentSummary(visit,'recovered',goals);
 assert.match(result.title,/有效/);assert.match(result.result,/食欲、活动耐受改善 100%/);assert.match(result.result,/第 3 个游戏日见效，8 个游戏日完全恢复/);
 const food=directTreatmentSummary({...visit,caseId:'clinic-food'},'recovered',[{label:'脘腹胀满'}]);
 assert.match(food.result,/第 1 个游戏日见效，4 个游戏日完全恢复/);
});
test('部分和无效的原因逐项来自报告，旧案不虚构结果',()=>{
 const broken={...visit,clinicalReport:{...report,missing:['pulse'],pattern:false,method:false,formula:false,dose:false,doseIssues:['剂量超限']}};
 const partial=directTreatmentSummary(broken,'partial',goals);
 assert.match(partial.result,/改善 35%.*本方案无法完全恢复/);
 for(const issue of ['可靠脉象','证候判断','治法','方剂','剂量超限'])assert.ok(partial.evidence.includes(issue));
 const failed=directTreatmentSummary(broken,'uncertain',goals);
 assert.match(failed.result,/改善 0%.*本方案无法恢复/);
 assert.match(directTreatmentSummary({...visit,clinicalReport:undefined},'missing',[]).result,/没有可追溯/);
});
test('已核对的留观、适当留观与针灸不包装为药物疗效',()=>{
 const archived=directTreatmentSummary({...visit,route:'observe',casePlan:{partial:true},followupRecord:{observationClosed:true,comparisons:[]}},'observation',[]);
 assert.match(archived.title,/部分症状已改善.*无需用药/);assert.match(archived.result,/经量尚无新记录/);
 assert.match(directTreatmentSummary({...visit,route:'observe'},'observe',[]).title,/未用药 · 记录已归档/);
 assert.match(directTreatmentSummary({...visit,route:'observe'},'observe',[]).result,/未进行药物治疗，不计算药物疗效/);
 assert.match(directTreatmentSummary({...visit,route:'needle'},'needle',[]).result,/未建立症状数值/);
});
