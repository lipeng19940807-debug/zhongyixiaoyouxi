import test from 'node:test';
import assert from 'node:assert/strict';
import * as o from '../qa/test-build/observation.js';
import * as t from '../qa/test-build/observation-targets.js';
import {captureObservation,effectiveClues} from '../qa/test-build/diagnostic-play.js';
import {clinicalCase} from '../qa/test-build/clinical.js';

test('错误描述一经确认保持原记录，其他目标可继续，缺口不计为已确认',()=>{
 const caseId='clinic-wind',asset=o.clinicalTongue(caseId),list=t.observationTargets(caseId,asset);
 const mark=(part,feature,id)=>({id,assetId:asset.id,source:'patient',part,feature,status:'uncertain',createdAt:1,box:list.targets.find(x=>x.part===part).regions[0]});
 const first=t.confirmObservation({...o.newObservation(asset),pending:mark('coat','苔少','wrong')},asset,list,true);
 assert.equal(t.lockedObservationDescriptions(first,list).length,1);
 assert.throws(()=>t.confirmObservation({...first,pending:{...first.marks[0],feature:'苔薄白'}},asset,list,true),/已记录/);
 assert.throws(()=>t.preserveLockedDescriptions(first,o.removeObservation(first,'wrong'),list),/已记录/);
 assert.throws(()=>t.preserveLockedDescriptions(first,o.undoObservation(first),list),/已记录/);
 assert.throws(()=>t.preserveLockedDescriptions(first,{...first,pending:mark('coat','苔薄白','new')},list),/已记录/);
 const next=t.confirmObservation({...first,pending:mark('body','舌色淡红','body')},asset,list,true);
 t.preserveLockedDescriptions(first,next,list);
 assert.equal(next.marks.find(x=>x.id==='wrong').feature,'苔少');
 assert.equal(t.observationProgress(next,list).confirmed,1);
 const run=captureObservation(undefined,asset,list,next,true);
 assert.equal(run.observations.tongue.first.coat,false);
 assert.equal(run.observations.tongue.current.coat,false);
 const clue=clinicalCase(caseId).facts.find(item=>item.id==='tongue');
 assert.equal(effectiveClues(caseId,[clue],run).length,0);
 const recovered=JSON.parse(JSON.stringify(next));
 assert.equal(t.lockedObservationDescriptions(recovered,list).length,1);
});

test('位置错误和暂不确定仍可重新圈选或描述',()=>{
 const caseId='clinic-wind',asset=o.clinicalTongue(caseId),list=t.observationTargets(caseId,asset);
 const mark={id:'mark',assetId:asset.id,source:'patient',part:'coat',feature:'苔薄白',status:'uncertain',createdAt:1,box:{x:0,y:0,w:.1,h:.1}};
 const s=t.confirmObservation({...o.newObservation(asset),pending:mark},asset,list,true);
 assert.equal(t.evaluateObservation(s.marks[0],list).result,'position');
 assert.equal(t.lockedObservationDescriptions(s,list).length,0);
 const fixed=t.confirmObservation({...s,pending:{...mark,box:list.targets[0].regions[0]}},asset,list,true);
 assert.equal(t.observationProgress(fixed,list).confirmed,1);
});
