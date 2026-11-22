import test from 'node:test';
import assert from 'node:assert/strict';
import * as o from '../qa/test-build/observation.js';
import * as t from '../qa/test-build/observation-targets.js';
import * as m from '../qa/test-build/model.js';
import {CLINICAL_CASES,clinicalCase} from '../qa/test-build/clinical.js';
const asset=o.clinicalTongue('clinic-wind'),list=t.observationTargets('clinic-wind',asset);
function pending(part='coat',feature='苔薄白',id='mark-'+part,b){const target=list.targets.find(x=>x.part===part);return {id,assetId:asset.id,source:'patient',part,feature,status:'uncertain',createdAt:1,box:b??target.regions[0]};}
const confirm=(s,p)=>t.confirmObservation({...s,pending:p},asset,list);
test('顾小川目标为舌苔、舌质；数量按本例文字生成，不把正常特征当异常',()=>{
 assert.equal(list.targets.length,2);assert.deepEqual(list.targets.map(x=>x.part),['coat','body']);assert.ok(list.targets[0].accepted.includes('苔薄白'));assert.ok(list.targets[1].accepted.includes('舌色淡红'));
 assert.equal(t.observationTargets('clinic-food',o.clinicalTongue('clinic-food')).targets.length,1);
 assert.equal(t.observationTargets('clinic-yin',o.clinicalTongue('clinic-yin')).targets.length,3);
});
test('所有教材初诊/复诊清单只绑定当前图和本案事实，旧图不静默受评判',()=>{
 for(const c of [...CLINICAL_CASES,...CLINICAL_CASES.map(c=>clinicalCase('follow-'+c.id+'-1-improved'))])for(const a of [o.clinicalTongue(c.id),o.patientAsset(c.info.portrait)]){
  const l=t.observationTargets(c.id,a);assert.ok(l,c.id);assert.equal(l.assetId,a.id);assert.equal(l.factText,c.facts.find(f=>f.id===l.factId).title);assert.ok(l.targets.every(target=>target.accepted.every(f=>o.FEATURES[target.part].includes(f))),c.id);
 }
 const old=o.observationAssetById('clinic-wind','clinical-tongue-clinic-wind-20261101-v1');assert.equal(t.observationTargets('clinic-wind',old),undefined);
 assert.equal(t.observationTargets('xiaoman',o.XIAOMAN_TONGUE),undefined);
});
test('圈选未确认为1/0，描述不符仍为1/0，改正才成1/1',()=>{
 let s={...o.newObservation(asset),pending:pending('coat','苔少')};assert.deepEqual([t.observationProgress(s,list).selected,t.observationProgress(s,list).confirmed],[1,0]);
 s=t.confirmObservation(s,asset,list);assert.equal(s.marks[0].status,'review');assert.equal(t.evaluateObservation(s.marks[0],list).result,'description');assert.equal(t.observationProgress(s,list).confirmed,0);
 s=confirm(s,{...s.marks[0],feature:'苔薄白'});assert.equal(t.observationProgress(s,list).confirmed,1);assert.equal(s.marks[0].status,'matched');assert.equal(s.marks.length,1);
});
test('位置不对或全图大圈不涨圈选与确认，不能用正确描述掩盖位置错误',()=>{
 for(const b of [{x:0,y:0,w:.1,h:.1},{x:0,y:0,w:1,h:1}]){
  const s=confirm(o.newObservation(asset),pending('coat','苔薄白','bad',b));assert.equal(t.evaluateObservation(s.marks[0],list).result,'position');assert.equal(t.observationProgress(s,list).selected,0);assert.equal(t.observationProgress(s,list).confirmed,0);
 }
});
test('暂不确定保留原话和位置，不冒充正常或确认',()=>{
 const s=confirm(o.newObservation(asset),pending('coat','暂不确定'));const p=t.observationProgress(s,list);assert.equal(p.selected,1);assert.equal(p.confirmed,0);assert.equal(s.marks[0].feature,'暂不确定');assert.equal(t.evaluateObservation(s.marks[0],list).result,'uncertain');
});
test('重复圈同一目标及改变描述不刷数量；错误新描述撤销旧确认',()=>{
 let s=confirm(o.newObservation(asset),pending());s=confirm(s,pending('coat','苔较薄','another'));assert.equal(t.observationProgress(s,list).selected,1);assert.equal(t.observationProgress(s,list).confirmed,1);assert.equal(s.marks.length,1);
 s=confirm(s,pending('coat','苔少','wrong'));assert.equal(t.observationProgress(s,list).confirmed,0);assert.equal(s.marks.length,1);
});
test('两个不同目标才完成；编辑立即撤销当前确认，取消编辑恢复',()=>{
 let s=confirm(o.newObservation(asset),pending());s=confirm(s,pending('body','舌色淡红'));assert.equal(t.observationProgress(s,list).complete,true);
 const saved=structuredClone(s);s={...s,pending:{...s.marks[0],feature:'苔少'}};assert.equal(t.observationProgress(s,list).complete,false);assert.equal(t.observationProgress(s,list).confirmed,1);
 s=o.undoObservation(s);assert.deepEqual(s.marks,saved.marks);assert.equal(t.observationProgress(s,list).complete,true);
});
test('保存修改、删除与撤销都恢复对应计数，不复用另一视图的目标',()=>{
 let s=confirm(o.newObservation(asset),pending());s=confirm(s,pending('body','舌色淡红'));
 s=o.removeObservation(s,'mark-coat');assert.equal(t.observationProgress(s,list).confirmed,1);s=o.undoObservation(s);assert.equal(t.observationProgress(s,list).confirmed,2);
 s=confirm(s,pending('coat','苔少'));assert.equal(t.observationProgress(s,list).confirmed,1);s=o.undoObservation(s);assert.equal(t.observationProgress(s,list).confirmed,2);
 assert.equal(t.observationProgress(s,t.observationTargets('clinic-blood',o.clinicalTongue('clinic-blood'))).confirmed,0);
});
test('旧pending/旧matched标记不追补新版本确认，显式重新确认才点亮',()=>{
 let s=o.saveObservation({...o.newObservation(asset),pending:pending()},asset);assert.equal(s.marks[0].status,'pending');assert.equal(t.observationProgress(s,list).selected,1);assert.equal(t.observationProgress(s,list).confirmed,0);
 s.marks[0].status='matched';assert.equal(t.observationProgress(s,list).confirmed,0);s=confirm(s,s.marks[0]);assert.equal(t.observationProgress(s,list).confirmed,1);
});
test('新目标判定不能把其他图片/患者的标记计为当前确认',()=>{
 let s=confirm(o.newObservation(asset),pending());const other=o.clinicalTongue('clinic-blood');
 assert.equal(t.observationProgress(s,t.observationTargets('clinic-blood',other)).confirmed,0);
 assert.throws(()=>t.confirmObservation({...s,pending:{...s.marks[0],assetId:other.id}},asset,list),/来源/);
});
test('保存新结果和未完编辑后刷新恢复；历史病案不补造目标版本',()=>{
 let g=m.startCase({...m.createGame(),day:6,period:2,xp:80},'clinic-wind'),s=confirm(o.newObservation(asset),pending());s={...s,pending:pending('body','舌色淡红')};
 g.observationSessions={['patient-tongue:'+g.draft.id]:s};const raw=JSON.stringify(g),r=m.restoreSave(raw);assert.ok(r);assert.deepEqual(r.observationSessions,g.observationSessions);assert.equal(JSON.stringify(g),raw);assert.equal(t.observationProgress(r.observationSessions['patient-tongue:'+g.draft.id],list).confirmed,1);
 assert.equal(o.validMark({...s.marks[0],targetVersion:123}),false);assert.equal(o.validObservation({...s,lastCheckedId:123}),false);
});
test('教学与自由标记保持隔离，确认不修改资源或凭空加入病例',()=>{
 const teaching=t.observationTargets('clinic-wind',o.STUDY_FACE);assert.ok(teaching.targets.length);const g=m.createGame(),before=JSON.stringify(g);
 t.confirmObservation({...o.newObservation(asset),pending:pending()},asset,list);assert.equal(JSON.stringify(g),before);
 const free=o.patientAsset('patient-yuning.jpg'),mark={...pending(),assetId:free.id,part:'lips',feature:'唇色偏淡'};
 const s=t.confirmObservation({...o.newObservation(free),pending:mark},free,undefined);assert.equal(s.marks[0].status,'pending');assert.equal(t.observationProgress(s,undefined).total,null);
});
