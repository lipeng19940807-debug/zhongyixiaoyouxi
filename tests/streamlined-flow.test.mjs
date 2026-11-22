import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {CLINICAL_CASES,AXES,PATTERNS} from '../qa/test-build/clinical.js';
import {clinicalTongue,newObservation,patientAsset} from '../qa/test-build/observation.js';
import {observationTargets} from '../qa/test-build/observation-targets.js';
import {diagnosisFeedback} from '../qa/test-build/clinical-guidance.js';
const c=CLINICAL_CASES[0];
function diagnosed(){let g=m.startCase(m.createGame(),c.id);for(const f of c.facts)g=m.addClue(g,f);g.draft.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};g.draft.guess=PATTERNS.findIndex(p=>p.id===c.patterns[0]);g.draft.support=c.requiredFacts;return g;}
test('主线只有诊察、辨证、方案结案；人物、舌象完成后不回到问诊',()=>{
 let g=m.startCase(m.createGame(),c.id);assert.equal(g.draft.dispensingRequired,undefined);assert.equal(m.visitTask(g).route,'visit');
 for(const q of c.info.questions)g=m.ask(g,q.id);
 assert.match(m.visitTask(g).label,/观察患者/);g=m.addClue(g,c.facts.find(f=>f.id==='observe'));
 assert.match(m.visitTask(g).label,/看舌象/);g=m.addClue(g,c.facts.find(f=>f.id==='tongue'));
 assert.equal(m.visitTask(g).route,'pulseReady');g=m.addClue(g,c.facts.find(f=>f.id==='pulse'));
 assert.equal(m.visitTask(g).route,'diagnose');g=diagnosed();assert.equal(m.visitTask(g).route,'adjust');
 g=m.chooseFormula(g,'B');assert.equal(m.visitTask(g).route,'adjust');assert.equal(m.visitTask(g).step,2);
});
test('取消抓药与医嘱门槛，确认克数即可结案；不伪造沟通或煎药记录',()=>{
 const g=m.chooseFormula(diagnosed(),'B'),stock=structuredClone(g.stock),cash=g.cash,done=m.commitVisit(g);
 assert.equal(done.visits.length,1);assert.equal(done.visits[0].correct,true);assert.equal(done.visits[0].dispensing,undefined);assert.deepEqual(done.visits[0].care.conversations,[]);
 assert.equal(done.cash,cash+40);assert.equal(done.stock.renshen,stock.renshen-9);assert.equal(done.route,'settlement');assert.equal(m.commitVisit(done).visits.length,1);
});
test('旧称药中、煎药中、沟通页升级回当前主线；原进度和原始档不被删除',()=>{
 let g=m.openDispensing(m.chooseFormula(diagnosed(),'B'));g=m.changeDispensing(g,{type:'measure',grams:3});
 for(const route of ['dispense','communicate','route']){g.route=route;const raw=JSON.stringify(g),r=m.restoreSave(raw);assert.ok(r);assert.equal(r.route,'adjust');assert.equal(r.draft.dispensing.grams,3);assert.equal(JSON.stringify(g),raw);assert.equal(m.commitVisit(r).visits[0].dispensing,undefined);}
});
test('旧称药草稿改方后可直接结案，无需重新完成已移除小游戏',()=>{
 let g=m.openDispensing(m.chooseFormula(diagnosed(),'B'));g=m.setHerbGrams(g,'renshen',10);g.draft.dispensingRequired=true;
 const done=m.commitVisit(g);assert.equal(done.visits[0].recipe.renshen,10);assert.equal(done.visits[0].dispensing,undefined);assert.ok(m.restoreSave(JSON.stringify(done)));
});
test('即时反馈同一选择可从不符变为符合，改选不产生奖励、不替玩家填答案',()=>{
 const g=diagnosed(),d=g.draft.clinical,raw=JSON.stringify(g);let f=diagnosisFeedback(c.id,{...d,eight:{...d.eight,location:'表'}},g.draft.clues);assert.equal(f.axes.location.status,'review');
 f=diagnosisFeedback(c.id,d,g.draft.clues);assert.equal(f.axes.location.status,'correct');assert.equal(f.pattern,'correct');assert.equal(f.method,'correct');assert.ok(f.axes.location.basis.length);assert.equal(JSON.stringify(g),raw);
});
test('缺失或伪造事实时即时反馈不冒充正确；保留有出处的多解',()=>{
 for(const caseData of CLINICAL_CASES){const d={eight:Object.fromEntries(AXES.map(a=>[a.id,caseData.eight[a.id][0]])),pattern:caseData.patterns[0],method:caseData.methods[0]};
  const missing=diagnosisFeedback(caseData.id,d,caseData.facts.map(f=>({...f,title:'未观察到的猜测'})));assert.equal(missing.pattern,'waiting');assert.equal(missing.axes.strength.status,'waiting');
  for(const axis of AXES)for(const choice of caseData.eight[axis.id]){const f=diagnosisFeedback(caseData.id,{...d,eight:{...d.eight,[axis.id]:choice}},caseData.facts);assert.equal(f.axes[axis.id].status,'correct',caseData.id+choice);}
 }
});
test('未选路线、缺药、未完成针灸仍不可提前结案，减免与奖励规则保留',()=>{
 let g=diagnosed();assert.throws(()=>m.commitVisit(g),/安排/);g=m.chooseFormula(g,'B');g.stock.renshen=0;assert.throws(()=>m.commitVisit(g),/库存/);
 g=m.buyPrescriptionShortage(g,'test-streamlined-stock');const done=m.commitVisit(m.setVisitFee(g,'waived'));assert.equal(done.visits[0].income,0);assert.equal(done.visits[0].rewards.insight,10);
 g=diagnosed();g.draft.route='needle';g.draft.targets=['A','B','C'];assert.throws(()=>m.commitVisit(g),/尚未完成/);
});

function saveExam(g,asset){
 const targets=observationTargets(g.draft.caseId,asset);
 return m.recordDiagnosticObservation(g,asset,targets,newObservation(asset),true);
}
test('新版首诊必须经过两张观察和脉诊收录，低分只保留缺口',()=>{
 let g=m.startCase(m.useGuidedExams(m.useDirectResults(m.createGame())),c.id,true);
 assert.equal(m.visitTask(g).route,'visit');
 g=m.ask(g,'meal-baseline');
 const bypass=m.useGuidedExams(m.navigate(g,'diagnose'));
 assert.equal(bypass.route,'observe');
 assert.equal(bypass.activeObservation,'patient:'+g.draft.id);
 assert.throws(()=>m.commitVisit(g),/先完成本次诊察/);
 g=saveExam(bypass,patientAsset(c.info.portrait));
 assert.equal(m.guidedExamTask(g).view,'tongue');
 g=saveExam(g,clinicalTongue(c.id));
 assert.equal(m.visitTask(g).route,'pulseReady');
 g=m.finishDiagnosticPulse(g,0);
 assert.equal(m.visitTask(g).route,'pulseResult');
 assert.equal(m.restoreSave(JSON.stringify(g)).draft.pulseResultRecorded,false);
 assert.equal(m.useGuidedExams(m.navigate(g,'adjust')).route,'pulseResult');
 g=m.recordGuidedPulseResult(g);
 assert.equal(g.route,'diagnose');
 assert.equal(g.draft.pulseResultRecorded,true);
 assert.equal(g.draft.clues.some(clue=>clue.id==='pulse'),false);
 assert.throws(()=>m.chooseCasePlanObservation(g),/八纲四组/);
 g=m.recordClinicalDecision(g,{...g.draft.clinical,eight:{location:'待辨',temperature:'待辨',strength:'待辨',yinYang:'待辨'}});
 assert.equal(m.chooseCasePlanObservation(g).route,'adjust');
});
test('新版恢复在诊旧档时留住问答、判断和已有检查，补第一个缺的环节',()=>{
 let old=m.startCase(m.createGame(),c.id,true);
 old=m.ask(old,'meal-baseline');
 old=saveExam(old,patientAsset(c.info.portrait));
 old=m.finishDiagnosticPulse(old,8);
 old.draft.clinical.pattern=c.patterns[0];
 old=m.navigate(old,'diagnose');
 const restored=m.restoreSave(JSON.stringify(old));
 const upgraded=m.useGuidedExams(restored);
 assert.equal(upgraded.route,'observe');
 assert.equal(upgraded.activeObservation,'patient-tongue:'+old.draft.id);
 assert.deepEqual(upgraded.draft,restored.draft);
 const completed=saveExam(upgraded,clinicalTongue(c.id));
 assert.equal(m.visitTask(completed).route,'diagnose');
 assert.equal(completed.draft.diagnosticRun.pulse.latest.hits,8);
});

test('八纲即时反馈区分缺据待辨、缺据暂缓判断和有据符合本例',()=>{
 const decision={eight:{location:'里',temperature:'待辨',strength:'实'},pattern:'',method:''};
 const missing=diagnosisFeedback(c.id,decision,[]);
 assert.equal(missing.axes.location.status,'waiting');
 assert.equal(missing.axes.temperature.status,'deferred');
 assert.equal(missing.axes.yinYang.status,'unselected');
 const recorded=diagnosisFeedback(c.id,decision,c.facts);
 assert.equal(recorded.axes.location.status,'correct');
 assert.equal(recorded.axes.temperature.status,'review');
 const food=CLINICAL_CASES.find(caseData=>caseData.id==='clinic-food');
 assert.equal(diagnosisFeedback(food.id,decision,food.facts).axes.temperature.status,'correct');
 assert.equal(recorded.axes.strength.status,'review');
});
