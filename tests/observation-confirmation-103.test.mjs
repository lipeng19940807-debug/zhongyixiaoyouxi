import test from 'node:test';
import assert from 'node:assert/strict';
import * as o from '../qa/test-build/observation.js';
import * as t from '../qa/test-build/observation-targets.js';
import * as m from '../qa/test-build/model.js';
import {clinicalCase} from '../qa/test-build/clinical.js';
const caseId='clinic-qiblood',asset=o.patientAsset(clinicalCase(caseId).info.portrait),list=t.observationTargets(caseId,asset);
const make=(target=list.targets[0],id=target.id,time=1)=>({id,assetId:asset.id,source:asset.source,part:target.part,feature:target.accepted[0],box:target.regions[0],status:'uncertain',createdAt:time});
const checked=(all=false)=>list.targets.slice(0,all?undefined:1).reduce((s,target)=>t.confirmObservation({...s,pending:make(target)},asset,list,true),o.newObservation(asset));
const legacy=(s,feature='')=>({...s,lastCheckedId:undefined,pending:{...make(list.targets[0],s.marks[0].id,2),feature}});
function game(s){let g=m.startCase(m.createGame(),'clinic-qinghe');g.draft.caseId=caseId;g.selectedCase=caseId;g.route='observe';g.activeObservation=o.patientObservationKey(g.draft.id,'face');return m.recordDiagnosticObservation(g,asset,list,s);}
test('TCM103: repeat ordinary circles and preferred-part selection are exact no-ops on confirmed target',()=>{
 const s=checked(),before=JSON.stringify(s),target=list.targets[0];
 for(const box of target.regions){const result=t.draftObservation(s,asset,list,box,target.part);assert.equal(result.session,s);assert.equal(result.confirmed.id,s.marks[0].id);}
 assert.equal(JSON.stringify(s),before);assert.equal(t.observationProgress(s,list).confirmed,1);
 assert.equal(t.draftObservation(s,asset,list,target.regions[0]).session,s);
});
test('TCM103: genuine new target preserves original and unrelated pending is retained by repeats; undo remains explicit',()=>{
 const s=checked(),next=t.draftObservation(s,asset,list,list.targets[1].regions[0],list.targets[1].part).session;
 assert.deepEqual(next.marks,s.marks);assert.notEqual(next.pending.id,s.marks[0].id);assert.equal(t.observationProgress(next,list).confirmed,1);
 assert.equal(t.draftObservation(next,asset,list,list.targets[0].regions[0],list.targets[0].part).session,next);
 const undone=o.undoObservation(next);assert.deepEqual(undone.marks,s.marks);assert.equal(undone.pending,undefined);
 assert.equal(o.undoObservation(undone).marks.length,0);
});
test('TCM103: invalid fallback circle, including uncertain description, never deletes confirmed distinct ID',()=>{
 const s=checked();
 for(const feature of ['暂不确定',list.targets[0].accepted[0]]){
  const p={...make(list.targets[0],'new-invalid',3),box:{x:0,y:0,w:.01,h:.01},feature};
  const next=t.confirmObservation({...s,pending:p},asset,list,true);
  assert.deepEqual(next.marks.find(mark=>mark.id===s.marks[0].id),s.marks[0]);assert.equal(t.observationProgress(next,list).confirmed,1);
 }
});
test('TCM103: only empty newer same-image same-ID automatic pending is recovered',()=>{
 const s=checked(),broken=legacy(s),fixed=t.repairConfirmedPending(broken,list);
 assert.equal(fixed.pending,undefined);assert.deepEqual(fixed.marks,s.marks);assert.deepEqual(fixed.history,s.history);
 for(const patch of [{feature:'面色红赤'},{createdAt:1},{createdAt:0},{id:'unrelated'},{assetId:'another'},{targetId:list.targets[0].id},{targetVersion:list.version},{box:{x:0,y:0,w:.01,h:.01}}]){
  const keep={...broken,pending:{...broken.pending,...patch}};assert.equal(t.repairConfirmedPending(keep,list),keep,JSON.stringify(patch));
 }
 const removed={...broken,marks:[]};assert.equal(t.repairConfirmedPending(removed,list),removed);
});
test('TCM103: selected legacy gesture input remains but cannot overwrite original; explicit original edit retains established behavior',()=>{
 const s=checked(),selected=legacy(s,'面色红赤');assert.equal(t.repairConfirmedPending(selected,list),selected);
 assert.throws(()=>t.confirmObservation(selected,asset,list,true),/取消本次编辑/);assert.equal(selected.pending.feature,'面色红赤');assert.deepEqual(selected.marks,s.marks);assert.equal(t.observationProgress(selected,list).confirmed,1);
 const cancelled=o.undoObservation(selected);assert.equal(t.observationProgress(cancelled,list).confirmed,1);
 const edit={...s,pending:{...s.marks[0],targetId:undefined,targetVersion:undefined,feature:'面色红赤'}};
 assert.equal(t.automaticConfirmedPending(edit,list),undefined);assert.equal(t.confirmObservation(edit,asset,list,true).marks[0].feature,'面色红赤');
});
test('TCM103: restore unfinished draft repairs current evidence and actual clue, preserves first/history and persists idempotently',()=>{
 let g=game(checked(true));const key=g.activeObservation,original=structuredClone(g),first=structuredClone(g.draft.diagnosticRun.observations.face.first);
 g=m.recordDiagnosticObservation(g,asset,list,legacy(g.observationSessions[key]));g.draft.diagnosticRun.observations.face.current.complexion=false;g.draft.clues=g.draft.clues.filter(c=>c.id!=='observe');
 const raw=JSON.stringify(g);assert.equal(m.observationConfirmationRepairNeeded(raw),true);
 const restored=m.restoreSave(raw);assert.ok(restored);assert.equal(restored.observationSessions[key].pending,undefined);assert.deepEqual(restored.draft.diagnosticRun.observations.face.first,first);assert.equal(restored.draft.diagnosticRun.observations.face.current.complexion,true);assert.equal(restored.draft.clues.some(c=>c.id==='observe'),true);
 assert.deepEqual(restored.observationSessions[key].marks,original.observationSessions[key].marks);assert.deepEqual(restored.observationSessions[key].history,original.observationSessions[key].history);
 const data=new Map([[m.SAVE_KEY,raw]]),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 m.saveGame(storage,restored,raw);assert.equal(m.observationConfirmationRepairNeeded(data.get(m.SAVE_KEY)),false);assert.equal(m.restoreSave(data.get(m.SAVE_KEY)).observationSessions[key].pending,undefined);
});
test('TCM103: parked drafts repair, submitted-only sessions and deleted original never resurrect',()=>{
 const g=game(checked()),key=g.activeObservation;g.observationSessions[key]=legacy(g.observationSessions[key]);
 const parked={...g,parkedDrafts:{[caseId]:g.draft},draft:undefined};assert.equal(m.repairObservationConfirmations(parked).observationSessions[key].pending,undefined);
 const archived={...g,draft:undefined};assert.equal(m.repairObservationConfirmations(archived),archived);
 const deleted={...g,observationSessions:{[key]:{...g.observationSessions[key],marks:[]}}};assert.equal(m.repairObservationConfirmations(deleted),deleted);
});
test('TCM103: central close and preview cannot replace confirmed source with selected legacy gesture',()=>{
 const g=game(checked(true)),key=g.activeObservation,s=legacy(g.observationSessions[key],'面色红赤'),raw=JSON.stringify(s);
 const selected=m.recordDiagnosticObservation(g,asset,list,s),closed=m.recordDiagnosticObservation(selected,asset,list,s,true);
 assert.equal(JSON.stringify(s),raw);assert.equal(selected.observationSessions[key].pending.feature,'面色红赤');
 assert.deepEqual(closed.observationSessions[key].marks,g.observationSessions[key].marks);assert.deepEqual(closed.observationSessions[key].pending,s.pending);
 assert.equal(closed.draft.diagnosticRun.observations.face.current.complexion,true);for(const [id,value] of Object.entries(g.draft.diagnosticRun.observations.face.first))assert.equal(closed.draft.diagnosticRun.observations.face.first[id],value);
 assert.equal(closed.draft.clues.some(c=>c.id==='observe'),true);
});
test('TCM103: recovery write refusal retains previous raw and retry commits only recovered progress',()=>{
 const g=game(checked(true)),key=g.activeObservation;g.observationSessions[key]=legacy(g.observationSessions[key]);const raw=JSON.stringify(g),fixed=m.restoreSave(raw),data=new Map([[m.SAVE_KEY,raw]]);
 let denied=true;const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(denied)throw Error('quota');data.set(k,v);}};
 assert.throws(()=>m.saveGame(storage,fixed,raw));assert.equal(data.get(m.SAVE_KEY),raw);denied=false;m.saveGame(storage,fixed,raw);
 assert.equal(m.restoreSave(data.get(m.SAVE_KEY)).observationSessions[key].pending,undefined);assert.deepEqual(m.restoreSave(data.get(m.SAVE_KEY)).observationSessions[key].marks,g.observationSessions[key].marks);
});
