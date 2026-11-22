import test from 'node:test';
import assert from 'node:assert/strict';
import {settlementReasoning,directTreatmentSummary} from '../qa/test-build/treatment-result.js';
import {requiredInquiryFacts} from '../qa/test-build/qinghe-inquiry.js';
const TOTAL=requiredInquiryFacts('story-zhou-lan',true).length;

// The sheet keeps three facts apart: why the script graded the plan, how complete this
// visit's own evidence was, and what stayed open. The score never rewrites the verdict.
const score=(total)=>({version:3,caseRevision:'20261121-unified-v1',items:[],total,matched:true});
function visit(overrides={}){
 const caseId='story-zhou-lan';
 return {
  id:'visit-test',caseId,day:5,route:'formula',clues:[{id:'chief',kind:'自述',title:'一早进花圃就打喷嚏',detail:''}],
  clinicalReport:{
   caseRevision:'20261121-unified-v1',sources:['diagnostics'],
   eight:['location','temperature','strength','yinYang'].map((axis)=>({axis,choice:'表',accepted:['表'],correct:true,basis:[]}),TOTAL),
   pattern:true,method:true,evidence:true,missing:[],formula:true,dose:true,doseIssues:[],matched:true,summary:'',
  },
  simulation:{version:2,qualitative:true,kind:'formula',grade:100,improvement:null,onsetDays:null,recoveryDays:null,outcome:'partial',symptoms:[],missing:[],reason:'本次方剂、配伍和剂量均符合本病例处方规则'},
  care:{basis:[],unresolved:[],fee:{choice:'standard',standard:48,paid:48}},
  settlementReport:score(100),
  ...overrides,
 };
}

test('依据齐全时明确说这不是碰巧',()=>{
 const r=settlementReasoning(visit(),TOTAL);
 assert.equal(r.evidence.tone,'solid');
 assert.equal(r.evidence.collected,r.evidence.total);
 assert.match(r.evidence.detail,/不是碰巧/);
 assert.deepEqual(r.uncertainty,[]);
});

test('方案对但资料没采全：疗效判定不变，只标出把握不足',()=>{
 const r=settlementReasoning(visit({clinicalReport:{...visit().clinicalReport,missing:['tongue','observe']}}),TOTAL);
 assert.equal(r.evidence.tone,'thin');
 assert.equal(r.evidence.total-r.evidence.collected,2);
 assert.match(r.evidence.label,/2 项资料没采到/);
 assert.match(r.verdict.title,/相符/);
 assert.ok(r.uncertainty.some(item=>item.includes('舌象')&&item.includes('人物观察')));
 assert.match(r.verdict.rule,/四诊和辨证得分另计/);
});

test('结论对但八纲有偏差：提示这次更像按经验押对',()=>{
 const base=visit().clinicalReport;
 const eight=base.eight.map((axis,index)=>index===0?{...axis,correct:false,choice:'里'}:axis);
 const r=settlementReasoning(visit({clinicalReport:{...base,eight}}),TOTAL);
 assert.equal(r.evidence.tone,'lucky');
 assert.match(r.evidence.detail,/开对了/);
 assert.ok(r.uncertainty.some(item=>item.includes('表里')&&item.includes('里')));
});

test('方案不对应时不会因为高分变成有效',()=>{
 const r=settlementReasoning(visit({
  clinicalReport:{...visit().clinicalReport,matched:false,formula:false},
  simulation:{...visit().simulation,grade:0,reason:'所选方剂不在本病例的可接受处方内'},
  settlementReport:score(100),
 }),TOTAL);
 assert.equal(r.evidence.tone,'thin');
 assert.match(r.verdict.title,/未与本例规则对应/);
 assert.match(r.evidence.detail,/不会把它变成有效/);
});

test('同一方案下分数不同，结案标题与三段说明保持一致',()=>{
 const high=visit({settlementReport:score(100)});
 const low=visit({settlementReport:score(62.5)});
 const title=(v)=>directTreatmentSummary(v,'partial',[]).title;
 assert.equal(title(high),title(low));
 assert.deepEqual(settlementReasoning(high,TOTAL),settlementReasoning(low,TOTAL));
});

test('旧病例缺少评分时也能说明依据缺口，不编造评分',()=>{
 const r=settlementReasoning(visit({settlementReport:undefined}),requiredInquiryFacts('story-zhou-lan',false).length);
 assert.ok(r);
 assert.equal(r.evidence.total,requiredInquiryFacts('story-zhou-lan',false).length);
});
