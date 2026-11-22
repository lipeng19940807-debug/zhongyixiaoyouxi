import test from 'node:test';
import assert from 'node:assert/strict';
import {careAdvanceTarget} from '../qa/test-build/care-progress.js';
import {closePeriodFromReview} from '../qa/test-build/period-review.js';
import {
 createGame, getBook, emptyStock, purchaseBook, unlockReading, completeRead, navigate,
 shouldRemindStudy, skipStudyReminder, restoreSave, validateSave, saveGame, SAVE_KEY, BACKUP_KEY,
} from '../qa/test-build/model.js';

function afterVisit() {
 const g = createGame();
 g.route = 'closeDay';
 g.learning.insight = 10;
 g.visits.push({id:'visit-clinic-qinghe',caseId:'clinic-qinghe',day:g.day,clues:[],guess:0,correct:true,route:'observe',formula:'',recipe:emptyStock(),targets:[],shots:[],income:0,cost:0,xp:0,note:''});
 return g;
}

function close(g) {
 return closePeriodFromReview(g, {route:'closeDay',day:g.day,period:g.period,targetDay:careAdvanceTarget(g)});
}

test('无当日结案不会提醒，略过可在同日续档且结束营业仍需独立确认', () => {
 const fresh = navigate(createGame(), 'closeDay');
 assert.equal(shouldRemindStudy(fresh), false);
 const ready = afterVisit();
 assert.equal(shouldRemindStudy(navigate(ready, 'library')), false);
 assert.equal(shouldRemindStudy(ready), true);
 assert.equal(ready.studyReminderResolvedDay, undefined);
 const skipped = skipStudyReminder(ready);
 assert.equal(skipped.day, ready.day);
 assert.equal(skipped.cash, ready.cash);
 assert.deepEqual(skipped.ledger, ready.ledger);
 assert.deepEqual(skipped.visits, ready.visits);
 assert.strictEqual(skipStudyReminder(skipped), skipped);
 const reopened = restoreSave(JSON.stringify(skipped));
 assert.equal(shouldRemindStudy(reopened), false);
 const tomorrow = close(reopened);
 assert.equal(tomorrow.day, ready.day+1);
 assert.equal(tomorrow.cash, ready.cash-4);
 assert.equal(shouldRemindStudy(navigate(tomorrow, 'closeDay')), false);
 const afterTomorrowVisit = {...tomorrow, route:'closeDay', visits:[...tomorrow.visits, {...tomorrow.visits[0],id:'visit-clinic-wind', caseId:'clinic-wind', day:tomorrow.day}]};
 assert.equal(shouldRemindStudy(afterTomorrowVisit), true);
});

test('购书、解锁和错题均不足，正确提交和正确复习都可结束当天提醒', () => {
 const purchased = purchaseBook(afterVisit(), 'neijing');
 assert.equal(shouldRemindStudy(navigate(purchased, 'closeDay')), true);
 const unlocked = unlockReading(purchased, 'neijing', 0);
 assert.equal(shouldRemindStudy(navigate(unlocked, 'closeDay')), true);
 const chapter = getBook('neijing').units[0];
 assert.throws(() => completeRead(unlocked, (chapter.correct+1)%chapter.options.length), /再想一想/);
 assert.equal(shouldRemindStudy(navigate(unlocked, 'closeDay')), true);
 const read = completeRead(unlocked, chapter.correct);
 assert.equal(shouldRemindStudy(navigate(read, 'closeDay')), false);
 assert.equal(read.day, unlocked.day);
 assert.equal(read.cash, unlocked.cash);
 const older = {...read, studyReminderResolvedDay:undefined};
 assert.equal(shouldRemindStudy(navigate(older, 'closeDay')), false);
 const tomorrow = {...read, day:read.day+1, route:'read'};
 const reviewed = completeRead(tomorrow, chapter.correct);
 assert.equal(reviewed.studyReminderResolvedDay, tomorrow.day);
 assert.equal(reviewed.xp, tomorrow.xp);
 assert.deepEqual(reviewed.learning, tomorrow.learning);
});

test('拒写时略过可重试，损坏的可选提醒标记不影响病案恢复', () => {
 const original = afterVisit();
 const raw = JSON.stringify(original);
 const data = new Map([[SAVE_KEY, raw]]);
 let blocked = true;
 const storage = {
  getItem: key => data.get(key) ?? null,
  setItem(key, value) {
   if (blocked && key===SAVE_KEY) throw new Error('拒写');
   data.set(key,value);
  },
 };
 const skipped = skipStudyReminder(original);
 assert.throws(() => saveGame(storage, skipped, raw), /拒写/);
 assert.equal(data.get(SAVE_KEY), raw);
 assert.equal(data.get(BACKUP_KEY), raw);
 assert.equal(shouldRemindStudy(restoreSave(data.get(SAVE_KEY))), true);
 blocked = false;
 saveGame(storage, skipped, raw);
 assert.equal(shouldRemindStudy(restoreSave(data.get(SAVE_KEY))), false);
 for (const unusableDay of [null,0,'1',original.day+1]) {
  const invalid = {...original,studyReminderResolvedDay:unusableDay};
  assert.equal(validateSave(invalid), false);
  const restored = restoreSave(JSON.stringify(invalid));
  assert.deepEqual(restored.visits,original.visits);
  assert.equal(shouldRemindStudy(restored),true);
 }
});
