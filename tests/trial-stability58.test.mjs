import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as m from '../qa/test-build/model.js';
import {EXPANDED_HERBS} from '../qa/test-build/content.js';
import {advanceCareSegment} from '../qa/test-build/care-progress.js';
const path='qa/dream-portrait-reader/';
const read=(name)=>JSON.parse(fs.readFileSync(path+name+'.json','utf8'));
const list=(g)=>m.availableCases(g).map(c=>c.id);
const archival='follow-clinic-yin-1-improved';
const v1='story-zhou-lan';
const restore=(g)=>m.restoreSave(JSON.stringify(g));
const withExpandedStock=(draft)=>({...draft,recipe:{...Object.fromEntries(EXPANDED_HERBS.map(([id])=>[id,0])),...draft.recipe}});

test('现实旧版引擎产生的叶晚舟复诊与周岚初诊一起迁移：停止复诊，保留两个草稿数据',()=>{
 for(const name of ['legacy-ye-active','legacy-ye-parked']){
  const raw=read(name),s=restore(raw);assert.ok(s);
  const d=raw.draft??raw.parkedDrafts[archival];
  assert.deepEqual(s.parkedDrafts[archival],withExpandedStock(d));
  assert.deepEqual(s.parkedDrafts[v1],withExpandedStock(raw.parkedDrafts[v1]));
  assert.equal(s.draft,null);assert.equal(s.route,'queue');
  assert.deepEqual(s.visits,raw.visits);
  assert.deepEqual(s.careTimeline.appointments,raw.careTimeline.appointments);
  assert.ok(list(s).includes(v1));assert.ok(!list(s).includes(archival));
  assert.throws(()=>m.startPlayableCase(s,archival),/尚未到本次来访时段/);
  const reopened=m.startPlayableCase(s,v1);assert.deepEqual(reopened.draft.storyProgress.read,[0]);assert.equal(reopened.visits.length,7);
  const next=m.closePeriod(s);assert.equal(next.day,s.day+1);assert.deepEqual(next.careTimeline.appointments,raw.careTimeline.appointments);
  const multiday=structuredClone(s);advanceCareSegment(multiday,18);assert.equal(multiday.day,18);assert.deepEqual(multiday.careTimeline.appointments,raw.careTimeline.appointments);assert.deepEqual(multiday.careTimeline.messages,raw.careTimeline.messages);
 }
});

test('D5与D20积压情形：同日开诊无答/半途、存档恢复和多次暂存不补位不改序',()=>{
 const source=JSON.parse(fs.readFileSync('qa/story-expansion/old-53-day4.json','utf8'));
 for(const day of [5,6,20]){
  const s=restore({...source,day,period:day,route:'queue'});
  const before=list(s);assert.equal(before.length,2);
  let open=m.startPlayableCase(s,before[0]);assert.deepEqual(list(open),before);
  let half=m.advanceStoryClinic(open,{type:'answer',index:0,choice:0});
  for(let rep=0;rep<2;rep++){
   const parked=restore(m.parkVisit(half));
   assert.equal(parked.day,day);assert.deepEqual(list(parked),before);assert.equal(parked.visits.length,source.visits.length);
   half=m.startPlayableCase(parked,before[0]);assert.deepEqual(half.draft.storyProgress.read,[0]);assert.deepEqual(list(half),before);
  }
 }
});

test('旧来信页面与医馆改善旧停留页安全回退，但不删除流水、预约、病案',()=>{
 const s=read('legacy-ye-parked');
 for(const [from,to] of [['patientMail','records'],['careDiary','records'],['upgrade','ledger']]){
  const g=restore({...s,route:from});assert.ok(g);assert.equal(g.route,to);
  assert.deepEqual(g.careTimeline,s.careTimeline);assert.deepEqual(g.ledger,s.ledger);assert.deepEqual(g.visits,s.visits);
  assert.equal(m.navigate(g,from).route,to);
 }
});
