import test from 'node:test';
import assert from 'node:assert/strict';
import {clinicalCase,AXES} from '../qa/test-build/clinical.js';
import {clinicalGuidance,diagnosisFeedback} from '../qa/test-build/clinical-guidance.js';

const decision=(axis,value)=>({eight:value?{[axis]:value}:{},pattern:'',method:''});

test('八纲缺证仍按病例独立判对错，不提前开放精确推荐',()=>{
 const c=clinicalCase('clinic-wind');
 const clues=c.facts.filter(f=>f.id==='digest');
 for(const [choice,expected] of [['寒','correct'],['热','review']]){
  const chosen=decision('temperature',choice),before=JSON.stringify(chosen);
  const f=diagnosisFeedback(c.id,chosen,clues);
  assert.equal(f.axes.temperature.judgment,expected);
  assert.equal(f.axes.temperature.status,'waiting');
  assert.equal(clinicalGuidance(c.id,clues).axes.temperature.ready,false);
  assert.deepEqual(clinicalGuidance(c.id,clues).axes.temperature.choices,[]);
  assert.equal(JSON.stringify(chosen),before);
  assert.deepEqual(f.axes.temperature.basis,[c.facts.find(x=>x.id==='digest').title]);
 }
});

test('八纲待辨明确未作判断，足据与缺据都不假判正确；未选择不判题',()=>{
 const c=clinicalCase('clinic-qinghe');
 for(const clues of [[],c.facts]){
  assert.equal(diagnosisFeedback(c.id,decision('temperature','待辨'),clues).axes.temperature.judgment,'deferred');
  assert.equal(diagnosisFeedback(c.id,decision('temperature'),clues).axes.temperature.judgment,'unselected');
 }
});

test('足据与缺据的多解均接受，反馈函数无写入副作用',()=>{
 const c=clinicalCase('clinic-wind');
 for(const clues of [[],c.facts])for(const value of c.eight.strength){
  const f=diagnosisFeedback(c.id,decision('strength',value),clues);
  assert.equal(f.axes.strength.judgment,'correct');
 }
 for(const a of AXES){
  const accepted=c.eight[a.id].find(v=>v!=='待辨');
  assert.equal(diagnosisFeedback(c.id,decision(a.id,accepted),c.facts).axes[a.id].status,'correct');
  assert.equal(diagnosisFeedback(c.id,decision(a.id,accepted),c.facts).axes[a.id].judgment,'correct');
 }
});

test('旧草稿缺判断字段不补填，伪造线索不解锁推荐或构成已采依据',()=>{
 const c=clinicalCase('clinic-wind'),old={eight:{temperature:'热'},pattern:'',method:''};
 const before=JSON.stringify(old),fake=c.facts.map(f=>({...f,title:'伪造'}));
 const f=diagnosisFeedback(c.id,old,fake);
 assert.equal(f.axes.temperature.judgment,'review');
 assert.equal(f.axes.location.judgment,'unselected');
 assert.equal(f.axes.temperature.status,'waiting');
 assert.deepEqual(f.axes.temperature.basis,[]);
 assert.deepEqual(clinicalGuidance(c.id,fake).axes.temperature.choices,[]);
 assert.equal(JSON.stringify(old),before);
});
