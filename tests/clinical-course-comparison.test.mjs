import test from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../qa/test-build/model.js';
import {clinicalCase} from '../qa/test-build/clinical.js';
import {clinicalCourseComparison} from '../qa/test-build/clinical-guidance.js';

test('病程对照需知识和成长点，仅在正式辨证出现',()=>{
 const game=model.startCase({...model.createGame(),xp:80},'clinic-qinghe');
 game.route='diagnose';
 const learned={...game,nodes:['病程对照']};
 assert.equal(clinicalCourseComparison(learned),undefined);
 assert.equal(clinicalCourseComparison({...game,allocations:['diagnosis']}),undefined);
 const allocated=model.allocateGrowth(learned,'diagnosis');
 assert.deepEqual(clinicalCourseComparison(allocated),{course:undefined,accompanying:[]});
 assert.equal(clinicalCourseComparison({...allocated,route:'visit'}),undefined);
 assert.equal(clinicalCourseComparison({...allocated,practice:'book'}),undefined);
});

test('病程对照区分 0、5、10 分原话，刷新后不改问询与选择',()=>{
 const clinical=clinicalCase('clinic-qinghe');
 const started=model.startPlayableCase({...model.createGame(),xp:80,nodes:['病程对照'],allocations:['diagnosis']},clinical.id);
 for(const [choice,expected] of [['A','歇一会儿会稍微好一点。'],['B',undefined],['C',clinical.info.questions[0].answer]]){
  let game=model.answerScoredInquiry(started,0,'A');
  game=model.answerScoredInquiry(model.nextScoredQuestion(game),1,choice);
  game=model.answerScoredInquiry(model.nextScoredQuestion(game),2,'A');
  game=model.navigate(game,'diagnose');
  const before=JSON.stringify(game);
  const result=clinicalCourseComparison(game);
  assert.equal(result.course?.clue.title,expected);
  assert.equal(result.course?.partial,choice==='B'?undefined:choice==='A');
  assert.deepEqual(result.accompanying.map(fact=>fact.id),['digest']);
  assert.equal(JSON.stringify(game),before);
  assert.deepEqual(clinicalCourseComparison(model.restoreSave(before)),result);
 }
});

test('病程对照只能展示本次实际采得且经匹配的线索',()=>{
 const clinical=clinicalCase('clinic-qinghe'),course=clinical.info.questions[0].clue;
 let game=model.startPlayableCase({...model.createGame(),xp:80,nodes:['病程对照'],allocations:['diagnosis']},clinical.id);
 game=model.answerScoredInquiry(game,0,'C');
 game=model.answerScoredInquiry(model.nextScoredQuestion(game),1,'B');
 game=model.answerScoredInquiry(model.nextScoredQuestion(game),2,'A');
 game=model.navigate(model.addClue(game,course),'diagnose');
 assert.deepEqual(clinicalCourseComparison(game),{course:undefined,accompanying:[]});
 const legacy=model.startCase({...model.createGame(),xp:80,nodes:['病程对照'],allocations:['diagnosis']},clinical.id);
 const spoofed=model.addClue(legacy,{...course,title:'并非本次患者记录'});
 assert.equal(clinicalCourseComparison({...spoofed,route:'diagnose'}).course,undefined);
 const collected=model.navigate(model.ask(legacy,'course'),'diagnose');
 assert.equal(clinicalCourseComparison(collected).course.clue.title,course.title);
 const foreign={...collected,draft:{...collected.draft,caseId:'clinic-wind'}};
 assert.equal(clinicalCourseComparison(foreign).course,undefined);
});
