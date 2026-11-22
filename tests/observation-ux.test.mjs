import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clinicalCase} from '../qa/test-build/clinical.js';
import {patientAsset,clinicalTongue,newObservation} from '../qa/test-build/observation.js';
import {observationTargets,draftObservation,confirmObservation,observationPositionIssue} from '../qa/test-build/observation-targets.js';

test('重叠目标：已确认面色后，未传 preferred 轻点或圈选神情/唇部优先命中未确认目标',()=>{
 // 沈青禾：complexion 包含 spirit
 const qAsset=patientAsset(clinicalCase('clinic-qinghe').info.portrait);
 const qList=observationTargets('clinic-qinghe',qAsset);
 const faceTarget=qList.targets.find(t=>t.part==='complexion');
 const spiritTarget=qList.targets.find(t=>t.part==='spirit');
 let s=draftObservation(newObservation(qAsset),qAsset,qList,faceTarget.regions[0]).session;
 s=confirmObservation({...s,pending:{...s.pending,feature:faceTarget.accepted[0]}},qAsset,qList,true);

 // 轻点/圈选在眼周（同时位于面色框内）应直接命中 spirit，不被面色拦截
 const rEye=spiritTarget.regions[0];
 const eyeTap={x:rEye.x+rEye.w/2-.055,y:rEye.y+rEye.h/2-.045,w:.11,h:.09};
 const eyeDraft=draftObservation(s,qAsset,qList,eyeTap);
 assert.equal(eyeDraft.confirmed,undefined);
 assert.equal(eyeDraft.session.pending?.part,'spirit');

 // 重复点击纯脸颊处（仅包含 complexion）仍返回已确认提示
 const cheekTap={x:faceTarget.regions[0].x+.02,y:faceTarget.regions[0].y+faceTarget.regions[0].h-.05,w:.06,h:.04};
 const cheekRepeat=draftObservation(s,qAsset,qList,cheekTap);
 assert.equal(cheekRepeat.confirmed?.part,'complexion');
 assert.equal(cheekRepeat.session,s);

 // 程书宁：complexion 包含 lips
 const bAsset=patientAsset(clinicalCase('clinic-qiblood').info.portrait);
 const bList=observationTargets('clinic-qiblood',bAsset);
 const bFace=bList.targets.find(t=>t.part==='complexion');
 const bLips=bList.targets.find(t=>t.part==='lips');
 let sb=draftObservation(newObservation(bAsset),bAsset,bList,bFace.regions[0]).session;
 sb=confirmObservation({...sb,pending:{...sb.pending,feature:bFace.accepted[0]}},bAsset,bList,true);
 const lipDraft=draftObservation(sb,bAsset,bList,bLips.regions[0]);
 assert.equal(lipDraft.session.pending?.part,'lips');
});

test('真实患者图开启实时位置问题检测且不改变旧版 geometry 契约',()=>{
 const asset=patientAsset(clinicalCase('clinic-qinghe').info.portrait);
 const list=observationTargets('clinic-qinghe',asset);
 assert.equal(list.geometry,undefined);

 const markBase=(box,part='complexion')=>({id:'m1',assetId:asset.id,source:'patient',part,feature:'',status:'uncertain',createdAt:1,box});
 assert.equal(observationPositionIssue(markBase({x:.2,y:.2,w:.55,h:.55}),list),'large');
 assert.equal(observationPositionIssue(markBase({x:.02,y:.02,w:.12,h:.10},'other'),list),'offset');
 assert.equal(observationPositionIssue(markBase({x:.2,y:.2,w:.55,h:.55},'other'),list),'large');
 assert.equal(observationPositionIssue(markBase(list.targets[0].regions[0]),list),undefined);

 const tAsset=clinicalTongue('clinic-qinghe');
 const tList=observationTargets('clinic-qinghe',tAsset);
 assert.equal(tList.geometry,undefined);
 assert.equal(observationPositionIssue({id:'t1',assetId:tAsset.id,source:'patient',part:'coat',feature:'',status:'uncertain',createdAt:1,box:{x:.1,y:.1,w:.6,h:.5}},tList),'large');
});

test('望诊常驻部位快捷条始终放出且观察帮助仅提供位置指引、不剧透结果',()=>{
 const observe=readFileSync('src/game/ObservationGame.tsx','utf8');
 assert.match(observe,/data-testid="observe-part-bar"/);
 assert.match(observe,/const PART_LOCATIONS:/);
 assert.match(observe,/observe-help-locate/);
 assert.doesNotMatch(observe,/本例文字记录|引用文字参考/);
 const helpSection=observe.slice(observe.indexOf("sheet==='help'"));
 assert.ok(helpSection.length>0);
 assert.doesNotMatch(helpSection,/fact\.title|sceneText/);
});
