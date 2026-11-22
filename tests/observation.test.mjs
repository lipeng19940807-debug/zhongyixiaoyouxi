import test from 'node:test';
import assert from 'node:assert/strict';
import * as o from '../qa/test-build/observation.js';
import * as m from '../qa/test-build/model.js';
// Historical workflow saves must retain their original cases and grading.
const legacyGame=()=>{const g=m.createGame();delete g.contentEdition;delete g.learning;g.selectedCase='yuning';return g;};
const pending=(asset,part,feature,id='one',box)=>({id,assetId:asset.id,source:asset.source,box:box??asset.regions.find(r=>r.part===part).box,part,feature,status:'uncertain',createdAt:1});
const saved=(asset,part,feature)=>o.saveObservation({...o.newObservation(asset),pending:pending(asset,part,feature)},asset);
test('教学位置与描述分别对照；不把眼下色暗当眼袋',()=>{assert.equal(saved(o.STUDY_FACE,'eyes','眼下色暗').marks[0].status,'matched');assert.equal(saved(o.STUDY_FACE,'eyes','眼袋明显').marks[0].status,'review');assert.equal(o.markStatus(o.STUDY_FACE,{x:0,y:0,w:.2,h:.2},'eyes','眼下色暗'),'review');});
test('全图大圈不能一次命中，未知不算正常',()=>{assert.equal(o.markStatus(o.STUDY_TONGUE,{x:0,y:0,w:1,h:1},'crack','裂纹可见'),'review');assert.equal(saved(o.STUDY_FACE,'lips','暂不确定').marks[0].status,'uncertain');});
test('同部位同描述去重，眼下两种描述可分别记录',()=>{let s=saved(o.STUDY_FACE,'eyes','眼下色暗');s=o.saveObservation({...s,pending:pending(o.STUDY_FACE,'eyes','眼下色暗','two')},o.STUDY_FACE);assert.equal(s.marks.length,1);s=o.saveObservation({...s,pending:pending(o.STUDY_FACE,'eyes','眼袋明显','three')},o.STUDY_FACE);assert.equal(s.marks.length,2);});
test('保存编辑、删除、撤销可恢复；取消草稿不丢旧记录',()=>{let s=saved(o.STUDY_TONGUE,'coat','苔较厚');const old=structuredClone(s.marks);s=o.saveObservation({...s,pending:{...s.marks[0],feature:'苔较薄'}},o.STUDY_TONGUE);assert.equal(s.marks[0].feature,'苔较薄');s=o.undoObservation(s);assert.deepEqual(s.marks,old);s=o.removeObservation(s,'one');assert.equal(s.marks.length,0);s=o.undoObservation(s);assert.deepEqual(s.marks,old);s=o.undoObservation({...s,pending:pending(o.STUDY_TONGUE,'crack','裂纹可见')});assert.deepEqual(s.marks,old);});
test('患者标记仅待核对，拒绝教学图跨来源保存',()=>{const a=o.patientAsset('patient-yuning.jpg');assert.equal(saved(a,'eyes','眼下色暗').marks[0].status,'pending');assert.throws(()=>o.saveObservation({...o.newObservation(a),pending:pending(o.STUDY_FACE,'eyes','眼下色暗')},a),/来源/);});
test('归一化圈不越界，异常坐标恢复时过滤',()=>{assert.deepEqual(o.normalizedBox({x:-2,y:3,w:.1,h:.2}),{x:0,y:.8,w:.1,h:.2});const g=m.startCase(legacyGame(),'yuning');g.observationSessions={bad:{...o.newObservation(o.STUDY_FACE),pending:{...pending(o.STUDY_FACE,'lips','唇色偏淡'),box:{x:NaN,y:0,w:1,h:1}}}};assert.deepEqual(m.restoreSave(JSON.stringify(g)).observationSessions,{});});
test('刷新保留标记和未保存编辑，原存档不要求新字段',()=>{const g=m.startCase(legacyGame(),'yuning');assert.ok(m.restoreSave(JSON.stringify(g)));g.observationSessions={'study:face':{...saved(o.STUDY_FACE,'eyes','眼下色暗'),pending:pending(o.STUDY_FACE,'lips','唇色偏淡','draft')}};const r=m.restoreSave(JSON.stringify(g));assert.equal(r.observationSessions['study:face'].marks.length,1);assert.equal(r.observationSessions['study:face'].pending.id,'draft');assert.equal(r.cash,g.cash);assert.equal(r.xp,g.xp);});
test('接诊快照只保留当前患者标记，教学不作诊断依据或赠经验',()=>{let g=m.startCase(legacyGame(),'yuning');const a=o.patientAsset('patient-yuning.jpg');g.observationSessions={['patient:'+g.draft.id]:saved(a,'lips','唇色偏淡'),'study:tongue':saved(o.STUDY_TONGUE,'coat','苔较厚')};g=m.ask(g,'when');g=m.addClue(g,m.getCase('yuning').observation);g.draft.guess=0;g.draft.support=['chief'];g.draft.route='observe';g.draft.explanations=['reason'];const before=g.xp;g=m.commitVisit(g);assert.equal(g.visits[0].observationMarks.length,1);assert.equal(g.visits[0].observationMarks[0].source,'patient');assert.equal(g.visits[0].clues.some(c=>c.title.includes('苔较厚')),false);assert.equal(g.xp-before,g.visits[0].xp);});
test('人物与舌象分别保存并一起进入病案，教学标记不混入',()=>{let g=m.startCase({...legacyGame(),day:2,period:2},'xiaoman');const face=o.patientAsset('patient-xiaoman.jpg'),tongue=o.XIAOMAN_TONGUE;g.observationSessions={['patient:'+g.draft.id]:saved(face,'lips','唇色偏淡'),['patient-tongue:'+g.draft.id]:saved(tongue,'coat','苔较厚'),'study:tongue':saved(o.STUDY_TONGUE,'edge','边缘齿痕')};g=m.ask(m.ask(g,'when'),'change');g.draft.guess=1;g.draft.support=['timing'];g.draft.route='observe';g.draft.explanations=['reason'];g=m.commitVisit(g);assert.deepEqual(g.visits[0].observationMarks.map(x=>x.assetId),[face.id,tongue.id]);assert.equal(g.visits[0].observationMarks[1].status,'pending');});

test('舌象换版不改写旧圈选的原图，正常图使用独立版本ID',()=>{
 const current=o.clinicalTongue('clinic-wind'),oldId='clinical-tongue-clinic-wind-20261101-v1';
 assert.ok(current.id.endsWith('-pink-thin-moist-v2'));
 assert.equal(current.file,'observation-v2/observe-tongue-pink-thin-moist-v2.webp');
 const old=o.observationAssetById('clinic-wind',oldId);
 assert.equal(old.id,oldId);assert.equal(old.file,'observe/clinical-tongue-thin-pale-v1.png');
 assert.equal(o.observationAssetById('clinic-wind',current.id).file,current.file);
 assert.equal(o.observationAssetById('clinic-food',oldId),undefined);
 assert.equal(o.observationAssetById('clinic-wind','unknown-image'),undefined);
});
test('旧人物图按原ID回看，PNG压缩只换同内容衍生文件',()=>{
 assert.equal(o.observationAssetById('clinic-wind','patient-patient-zhou.jpg-v1').file,'patient-zhou.jpg');
 const id='patient-light3d/patient-xiaochuan-v1.png-v1',a=o.observationAssetById('clinic-wind',id);
 assert.equal(a.id,id);assert.equal(a.file,'light3d/patient-xiaochuan-v1.webp');
 assert.equal(o.observationAssetById('clinic-wind','patient-../../elsewhere-v1'),undefined);
});
test('刷新保留旧舌象会话与未保存圈，不迁移坐标到新图',()=>{
 let g=m.startCase({...m.createGame(),day:3,period:3},'clinic-wind');const asset=o.observationAssetById('clinic-wind','clinical-tongue-clinic-wind-20261101-v1');
 const key='patient-tongue:'+g.draft.id;g.observationSessions={[key]:{...saved(asset,'coat','苔较薄'),pending:pending(asset,'fluid','舌面润泽','unfinished')}};
 const restored=m.restoreSave(JSON.stringify(g)).observationSessions[key];
 assert.equal(restored.assetId,asset.id);assert.deepEqual(restored.pending,g.observationSessions[key].pending);assert.deepEqual(restored.marks,g.observationSessions[key].marks);
 assert.notEqual(o.clinicalTongue('clinic-wind').id,restored.assetId);
});
