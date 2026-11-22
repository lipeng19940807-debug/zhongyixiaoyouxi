import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as m from '../qa/test-build/model.js';
import {coursePreview,processCareEvents} from '../qa/test-build/care-progress.js';
import {clinicalCase,AXES} from '../qa/test-build/clinical.js';
function complete(id='clinic-qinghe',change){
 let g=m.createGame();delete g.learning;g=m.startCase(g,'clinic-qinghe');g.period=4;g.day=38;g.cash=1000;
 const c=clinicalCase(id);g.draft.caseId=id;g.draft.id='preview-'+id;g.selectedCase=id;
 g.draft.clues=[{id:'chief',kind:'自述',title:c.info.quote,detail:'本次原始主诉'}];
 for(const fact of c.facts)g=m.addClue(g,fact);
 g.draft.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};
 g=m.chooseFormula(g,c.rules[0].formula);if(change)g=change(g);
 return m.commitVisit(m.buyPrescriptionShortage(g,'preview-stock'));
}
function preview(g){return coursePreview(g,g.visits.at(-1));}
test('即时推演只读封存10日分支，不推进时间、发奖、写信或改分',()=>{
 const g=complete(),before=structuredClone(g),p=preview(g);
 assert.equal(p.state,'recovered');assert.equal(p.days,10);
 assert.equal(p.goals.length,2);assert.ok(p.goals.every(x=>!x.confirmed));
 assert.match(p.explanation,/不代表已经恢复/);assert.equal(p.message,undefined);
 assert.deepEqual(g,before);assert.deepEqual(preview(g),p);
});
test('部分改善14日只展示待核对目标，不伪称好转',()=>{
 const p=preview(complete('clinic-blood'));
 assert.equal(p.state,'partial');assert.equal(p.days,14);
 assert.ok(p.goals.every(x=>x.after.includes('尚待核对')));
 assert.match(p.explanation,/不承诺全部恢复/);
});
test('缺依据、高分、克数越界不能被显示为恢复',()=>{
 const g=complete('clinic-qizhi',g=>{g.draft.clues=g.draft.clues.filter(f=>f.id!=='pulse');return g;});
 const p=preview(g);assert.notEqual(p.state,'recovered');assert.equal(p.days,14);
 assert.equal(p.links[0].ok,false);assert.match(p.title,/不能判定恢复/);
 const dose=preview(complete('clinic-qizhi',g=>m.setHerbGrams(g,'chenpi',0)));
 assert.notEqual(dose.state,'recovered');assert.equal(dose.links.find(x=>x.label==='方剂与克数').ok,false);assert.ok(dose.doseIssues.length);
});
test('方剂不匹配进入不确定分支，不捏造时间疗效轨迹',()=>{
 const p=preview(complete('clinic-qinghe',g=>m.chooseFormula(g,'C')));
 assert.equal(p.state,'uncertain');assert.match(p.title,/不能判断好转/);assert.equal(p.links.find(x=>x.label==='方剂与克数').ok,false);
 assert.ok(p.goals.every(x=>!x.confirmed&&x.after.includes('尚待核对')));
});
test('旧案缺封存模型不补建，历史评分、原方和日期完整保留',()=>{
 const g=complete();g.careTimeline.courses=[];const before=JSON.stringify(g),p=preview(g);
 assert.equal(p.state,'missing');assert.equal(p.days,null);assert.deepEqual(p.goals,[]);
 assert.equal(JSON.stringify(g),before);
});
test('后来来信和原先推演分离，读展示不处理事件',()=>{
 const g=complete();processCareEvents(g,48);const before=structuredClone(g),p=preview(g);
 assert.equal(p.message.kind,'recovered');assert.equal(p.days,10);
 assert.ok(p.goals.every(x=>!x.confirmed));assert.deepEqual(g,before);
});
test('封存reviewDay即使有差异也原样读取，不用新规则回算历史',()=>{
 const g=complete();g.careTimeline.courses[0].reviewDay+=3;
 assert.equal(preview(g).days,13);
});
test('观察安排不归因为药物，观察归档不生成恢复承诺',()=>{
 const g=complete();const v=g.visits.at(-1);v.route='observe';
 let p=preview(g);assert.equal(p.state,'observe');assert.match(p.explanation,/不能.*归因/);
 v.followupRecord={verified:true,expected:'improved',chosen:'improved',observationClosed:true,comparisons:[{label:'待核对项目',before:'原记录',after:'下一周期核对'}]};
 p=preview(g);assert.equal(p.state,'observation');assert.match(p.goals[0].after,/下一周期/);assert.equal(p.goals[0].confirmed,true);
});
test('加减页结构回归：评估位于同一滚动卷面，底部没有固定评估',()=>{
 const src=readFileSync(new URL('../src/game/TreatmentPlan.tsx',import.meta.url),'utf8');
 const scroll=src.indexOf('className="plan-scroll care-scroll"');
 const evaluation=src.indexOf('aria-label="实时配伍评估"');
 const footer=src.indexOf('className="care-board-footer plan-confirm"');
 assert.ok(scroll<evaluation&&evaluation<footer);assert.ok(!src.includes('className="care-scroll dose-list"'));
 assert.ok(src.includes('<Dialog.Content'));assert.ok(src.includes('确认方案 · 查看推演'));
 const css=readFileSync(new URL('../src/treatment-redesign.css',import.meta.url),'utf8');
 assert.match(css,/min-width:44px;min-height:44px/);
});
