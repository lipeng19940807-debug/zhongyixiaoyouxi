import test from 'node:test';
import assert from 'node:assert/strict';
import * as o from '../qa/test-build/observation.js';
import * as t from '../qa/test-build/observation-targets.js';
import {clinicalCase} from '../qa/test-build/clinical.js';
const asset=o.STUDY_FACE,list=t.observationTargets('clinic-qinghe',asset);
const oldVersion='study-check-20261102-v1:study-face-v2';
const eye=list.targets.find(x=>x.part==='eyes');
const wide={x:.386,y:.28,w:.261,h:.16},narrow={x:.475,y:.45,w:.025,h:.14};
const mark=(part,box,feature='眼下色暗',extras={})=>({id:'mark-'+part,part,box,feature,assetId:asset.id,source:'study',status:'review',createdAt:1,...extras});

test('截图双眼圈旧中心法误拒，新教学规则识别实际椭圆覆盖',()=>{
 assert.equal(t.targetPosition(eye,wide),false);
 assert.equal(t.targetAtBox(list,wide)?.part,'eyes');
 assert.equal(t.evaluateObservation(mark('eyes',wide),list).result,'matched');
 assert.equal(t.observationPositionIssue(mark('eyes',wide),list),undefined);
});

test('单侧点击、正常唇圈及头发仍可定位，双眼只计一处',()=>{
 for(const target of list.targets){
  const region=target.regions[0],box={x:region.x+region.w/2-.055,y:region.y+region.h/2-.045,w:.11,h:.09};
  assert.equal(t.targetAtBox(list,box)?.part,target.part,target.part);
 }
 let session={...o.newObservation(asset),pending:mark('eyes',wide)};
 session=t.confirmObservation(session,asset,list,true);
 assert.equal(t.observationProgress(session,list).selected,1);
 assert.equal(t.observationProgress(session,list).confirmed,1);
 assert.equal(session.marks[0].targetVersion,list.version);
});

test('窄笔迹、过大和真实离靶分别拒绝，椭圆外角不虚构覆盖',()=>{
 const lips=list.targets.find(x=>x.part==='lips');
 assert.equal(t.targetPosition(lips,narrow),true);
 assert.equal(t.targetAtBox(list,narrow),undefined);
 assert.equal(t.observationPositionIssue(mark('lips',narrow,'唇色偏淡'),list),'narrow');
 assert.equal(t.observationPositionIssue(mark('eyes',{x:.1,y:.1,w:.8,h:.8}),list),'large');
 assert.equal(t.observationPositionIssue(mark('eyes',{x:.1,y:.1,w:.11,h:.09}),list),'offset');
 assert.equal(t.targetAtBox(list,{x:.405,y:.27,w:.09,h:.055}),undefined);
});

test('旧教学确认与错误描述继续旧几何，既不重判也不解锁',()=>{
 const oldGood=mark('lips',narrow,'唇色偏淡',{targetVersion:oldVersion,targetId:'lips',status:'matched'});
 const oldWrong=mark('lips',narrow,'唇色偏红',{targetVersion:oldVersion,targetId:'lips'});
 assert.equal(t.evaluateObservation(oldGood,list).result,'matched');
 assert.equal(t.observationProgress({...o.newObservation(asset),marks:[oldGood]},list).confirmed,1);
 const before={...o.newObservation(asset),marks:[oldWrong]};
 assert.equal(t.lockedObservationDescriptions(before,list).length,1);
 assert.throws(()=>t.preserveLockedDescriptions(before,{...before,marks:[]},list),/不能重新修改/);
 assert.throws(()=>t.confirmObservation({...before,pending:{...oldWrong,feature:'唇色偏淡'}},asset,list,true),/已记录/);
 // A new-version duplicate must not bypass the old-version locked target.
 const duplicate={...oldWrong,id:'new-copy',targetVersion:list.version};
 assert.throws(()=>t.preserveLockedDescriptions(before,{...before,marks:[oldWrong,duplicate]},list),/不能重新修改/);
 const oldWide=mark('eyes',wide,'眼下色暗',{targetVersion:oldVersion,targetId:'eyes'});
 assert.equal(t.evaluateObservation(oldWide,list).result,'position');
});

test('旧位置错误显式重圈后才按新版确认，其他记录完整保留',()=>{
 const oldEye=mark('eyes',wide,'眼下色暗',{targetVersion:oldVersion,targetId:'eyes'});
 const hairTarget=list.targets.find(x=>x.part==='hair'),r=hairTarget.regions[0];
 const hair=mark('hair',r,hairTarget.accepted[0],{id:'hair-saved',targetVersion:oldVersion,targetId:'hair',status:'matched'});
 const before={...o.newObservation(asset),marks:[oldEye,hair]};
 const after=t.confirmObservation({...before,pending:{...oldEye,targetVersion:undefined,targetId:undefined}},asset,list,true);
 assert.equal(after.marks.find(x=>x.id===oldEye.id).status,'matched');
 assert.deepEqual(after.marks.find(x=>x.id==='hair-saved'),hair);
 assert.deepEqual(after.history.at(-1),before.marks);
 const undone=o.undoObservation(after);
 assert.deepEqual(undone.marks,before.marks);
 assert.equal(t.observationProgress(undone,list).confirmed,1);
 assert.deepEqual(undone.marks.find(x=>x.id==='hair-saved'),hair);
});

test('几何变更限定教学人物，患者与教学舌图版本及判定不变',()=>{
 for(const a of [o.STUDY_TONGUE,o.patientAsset(clinicalCase('clinic-qinghe').info.portrait),o.clinicalTongue('clinic-qinghe')]){
  const config=t.observationTargets('clinic-qinghe',a);
  assert.equal(config.geometry,undefined);assert.equal(config.legacyVersions,undefined);
  for(const target of config.targets)for(const box of [target.regions[0],wide,narrow,{x:0,y:0,w:1,h:1}]){
   const old=t.targetPosition(target,box);
   assert.equal(t.targetPosition(target,box,config.geometry),old);
  }
 }
});
