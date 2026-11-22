import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as o from '../qa/test-build/observation.js';
import * as t from '../qa/test-build/observation-targets.js';
import * as m from '../qa/test-build/model.js';
import {CLINICAL_CASES,clinicalCase} from '../qa/test-build/clinical.js';
import {FACE_PICTURES,TONGUE_PICTURES} from '../qa/test-build/clinical-art.js';
const oldId='patient-light3d/patient-zhixia-v1.webp-v1';
const mark={id:'old-mark',assetId:oldId,source:'patient',part:'complexion',feature:'面色偏淡',status:'matched',targetVersion:'old-v1',targetId:'complexion',createdAt:1,box:{x:.38,y:.28,w:.20,h:.18}};
const oldSession={assetId:oldId,marks:[mark],pending:{...mark,id:'pending',part:'lips',feature:'暂不确定'},history:[[],[mark]],lastCheckedId:mark.id};
const newAsset=o.patientAsset(clinicalCase('clinic-blood').info.portrait);
test('8位患者初诊、好转与未改善复诊使用对应图片，原病例事实不改写',()=>{
 assert.equal(Object.keys(FACE_PICTURES).length,8);assert.equal(Object.keys(TONGUE_PICTURES).length,5);
 for(const c of CLINICAL_CASES){const root=c.id,improved=clinicalCase('follow-'+root+'-1-improved'),unchanged=clinicalCase('follow-'+root+'-1-unchanged');
  assert.equal(c.info.portrait,FACE_PICTURES[root].initial.file);assert.equal(improved.info.portrait,FACE_PICTURES[root].follow.file);assert.equal(unchanged.info.portrait,c.info.portrait);assert.notEqual(improved.info.portrait,c.info.portrait);
  assert.equal(o.clinicalTongue(improved.id).file,TONGUE_PICTURES['pink-thin-moist'].file);assert.equal(o.clinicalTongue(unchanged.id).file,o.clinicalTongue(root).file);
  for(const p of [c,improved,unchanged])for(const asset of [o.patientAsset(p.info.portrait),o.clinicalTongue(p.id)]){assert.equal(asset.verifiedArt,true);const list=t.observationTargets(p.id,asset);assert.ok(list);assert.equal(list.factText,p.facts.find(f=>f.id===list.factId).title);assert.ok(list.targets.every(x=>asset.regions.some(r=>r.part===x.part)));}
 }
 assert.equal(clinicalCase('clinic-blood').facts.find(f=>f.id==='observe').title,'面色、唇色偏淡。');
 assert.equal(o.clinicalTongue('clinic-blood').file,TONGUE_PICTURES['pale-thin'].file);
 assert.equal(o.clinicalTongue('clinic-qizhi').file,TONGUE_PICTURES['pale-white'].file);
 assert.equal(o.clinicalTongue('clinic-yin').file,TONGUE_PICTURES['red-scarce-dry'].file);
});
test('21张运行资源与保留原图均存在，使用真实WebP并绑定审核过的范围',()=>{
 const specs=[...Object.values(FACE_PICTURES).flatMap(x=>Object.values(x)),...Object.values(TONGUE_PICTURES)];
 for(const s of specs){const bytes=readFileSync(new URL('../public/assets/game/'+s.file,import.meta.url));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert.ok(bytes.length>10000);assert.equal(s.reviewed,true);assert.ok(s.regions.every(r=>r.box.x+r.box.w<=1&&r.box.y+r.box.h<=1));const png=readFileSync(new URL('../art-source/observation-v2/'+s.file.split('/').at(-1).replace('.webp','.png'),import.meta.url));assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');}
});
test('原版人物与两版舌图按旧ID保留原文件，不按新图评分或跨病例加载新脸',()=>{
 assert.equal(o.observationAssetById('clinic-blood',oldId).file,'light3d/patient-zhixia-v1.webp');assert.equal(t.observationTargets('clinic-blood',o.observationAssetById('clinic-blood',oldId)),undefined);
 for(const suffix of ['20261101-v1','20261101-v1-pink-v1']){const id='clinical-tongue-clinic-wind-'+suffix,a=o.observationAssetById('clinic-wind',id);assert.ok(a);assert.equal(a.id,id);assert.ok(!a.file.includes('observation-v2'));assert.equal(t.observationTargets('clinic-wind',a),undefined);}
 assert.equal(o.observationAssetById('clinic-wind',newAsset.id),undefined);
});
test('旧会话升级完整保留标记、未确认编辑与撤销链，新画面从空坐标开始且迁移幂等',()=>{
 const key='patient:visit-clinic-blood',sessions={[key]:structuredClone(oldSession),'study:face':o.newObservation(o.STUDY_FACE)},raw=JSON.stringify(sessions),after=o.upgradeObservationArtwork(sessions,key,newAsset);
 assert.equal(JSON.stringify(sessions),raw);assert.deepEqual(o.observationArtArchives(after,key),[oldSession]);assert.deepEqual(after[key],o.newObservation(newAsset));assert.equal(o.upgradeObservationArtwork(after,key,newAsset),after);assert.deepEqual(after['study:face'],sessions['study:face']);
 const collision={...sessions,['archive:'+key+':'+oldId]:{...oldSession,pending:undefined}};const next=o.upgradeObservationArtwork(collision,key,newAsset);assert.equal(o.observationArtArchives(next,key).length,2);assert.deepEqual(next['archive:'+key+':'+oldId],collision['archive:'+key+':'+oldId]);
});
test('升级仅改变观察会话；原资源、活动任务与暂存患者不变，保存失败仍保留旧主档',()=>{
 let g=m.startCase(m.createGame(),'clinic-qinghe');const key='patient:'+g.draft.id;g.observationSessions={[key]:structuredClone(oldSession)};const before=structuredClone(g),n={...g,observationSessions:o.upgradeObservationArtwork(g.observationSessions,key,newAsset)};const restored=m.restoreSave(JSON.stringify(n));assert.ok(restored);for(const k of ['cash','stock','xp','learning','draft','parkedDrafts','careTimeline','visits'])assert.deepEqual(restored[k],before[k],k);assert.deepEqual(restored.observationSessions,n.observationSessions);
 const raw=JSON.stringify(g),data=new Map([[m.SAVE_KEY,raw]]),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(k===m.SAVE_KEY){const e=new Error('quota');e.name='QuotaExceededError';throw e;}data.set(k,v);}};assert.throws(()=>m.saveGame(store,n,raw),/quota/);assert.equal(data.get(m.SAVE_KEY),raw);assert.deepEqual(m.restoreSave(data.get(m.BACKUP_KEY)).observationSessions,before.observationSessions);
});
test('本次记录收集新旧两套原图标记，旧未确认编辑保持不确定，不混入别人或教学',()=>{
 const key='patient:visit-clinic-blood',after=o.upgradeObservationArtwork({[key]:oldSession},key,newAsset),current={...mark,id:'new-mark',assetId:newAsset.id,targetVersion:'current'};after[key].marks=[current];after['patient:someone-else']=oldSession;after['study:face']=oldSession;
 const marks=o.patientObservationMarks(after,'visit-clinic-blood');assert.equal(marks.length,3);assert.ok(marks.some(x=>x.assetId===oldId&&x.id==='old-mark'));assert.equal(marks.find(x=>x.id==='pending').status,'uncertain');assert.ok(marks.some(x=>x.assetId===newAsset.id));
});
test('所有正确部位描述均可显式确认，包括苔白和神情自然；未审核图片不评分',()=>{
 for(const c of [...CLINICAL_CASES,...CLINICAL_CASES.map(c=>clinicalCase('follow-'+c.id+'-1-improved'))])for(const a of [o.patientAsset(c.info.portrait),o.clinicalTongue(c.id)]){
  const list=t.observationTargets(c.id,a);let s=o.newObservation(a);for(const target of list.targets)for(const feature of target.accepted){s=t.confirmObservation({...s,pending:{id:target.id,assetId:a.id,source:'patient',part:target.part,box:target.regions[0],feature,status:'uncertain',createdAt:1}},a,list);}assert.equal(t.observationProgress(s,list).complete,true,c.id+' '+a.view);assert.equal(t.observationTargets(c.id,{...a,verifiedArt:false}),undefined);
 }
});
test('人物教学新图独立换版并保留旧教学原图，旧教学标记不再被新清单评分',()=>{
 const old=o.observationAssetById('clinic-blood','study-face-v1');assert.equal(old.file,'observe/face-study.png');assert.equal(o.STUDY_FACE.id,'study-face-v2');assert.equal(t.observationTargets('clinic-blood',old),undefined);
 assert.equal(t.observationTargets('clinic-blood',o.STUDY_FACE).targets.length,3);assert.ok(o.STUDY_FACE.regions.every(r=>r.features.length));assert.equal(o.STUDY_TONGUE.id,'study-tongue-v1');
 const oldMark={...mark,assetId:old.id,source:'study',part:'lips',feature:'唇色偏淡'},session={assetId:old.id,marks:[oldMark],history:[]},sessions=o.upgradeObservationArtwork({'study:face':session},'study:face',o.STUDY_FACE);assert.deepEqual(o.observationArtArchives(sessions,'study:face'),[session]);assert.equal(sessions['study:face'].assetId,o.STUDY_FACE.id);assert.equal(o.patientObservationMarks(sessions,'study:face').length,0);
});
