import test from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../qa/test-build/model.js';
import {closePeriodFromReview} from '../qa/test-build/period-review.js';
import {dayFourQueue} from '../qa/day4-guidance/create-fixture.mjs';

const restore=game=>{
  const result=model.restoreSave(JSON.stringify(game));
  assert.ok(result);
  return result;
};

test('第 4 天三个入门病例结案后，70 / 80 时提示，研读新一节同日开放两人',()=>{
  const g=dayFourQueue();
  const legacy=structuredClone(g);
  delete legacy.studyReminderResolvedDay;
  legacy.dailyQueue={day:4,ids:[]};
  for(const fixture of [g,restore(legacy)]){
    assert.equal(fixture.day,4);
    assert.equal(fixture.xp,70);
    assert.deepEqual(model.availableCases(fixture),[]);
    assert.deepEqual(model.emptyClinicStudyPrompt(fixture),{threshold:80,missing:10});
    assert.ok(model.shouldRemindStudy(model.navigate(fixture,'closeDay')));
    const lesson=model.unlockReading(fixture,'neijing',1);
    const result=model.completeRead(lesson,model.getBook('neijing').units[1].correct);
    assert.equal(result.day,4);
    assert.equal(result.xp,120);
    assert.deepEqual(model.availableCases(result).map(c=>c.id),['clinic-food','clinic-qiblood']);
    assert.equal(model.emptyClinicStudyPrompt(result),undefined);
    assert.equal(model.shouldRemindStudy(model.navigate(result,'closeDay')),false);
    assert.equal(JSON.stringify(fixture.visits),JSON.stringify(g.visits));
  }
});

test('跳过当天研读提示不会提前扣费或进天，返回与刷新同日不会再提醒',()=>{
  const g=model.navigate(dayFourQueue(),'closeDay');
  const skipped=model.skipStudyReminder(g);
  assert.deepEqual(skipped,{...g,studyReminderResolvedDay:4});
  const reopened=model.navigate(restore(model.navigate(skipped,'queue')),'closeDay');
  assert.equal(model.shouldRemindStudy(reopened),false);
  assert.deepEqual(model.emptyClinicStudyPrompt(reopened),{threshold:80,missing:10});
  const next=closePeriodFromReview(reopened,{route:'closeDay',day:4,period:4,targetDay:5});
  assert.equal(next.day,5);
  assert.equal(next.xp,70);
  assert.equal(next.cash,reopened.cash-model.dailyOperatingCharge(reopened));
  assert.ok(model.shouldRemindStudy(model.navigate(next,'closeDay')));
});
