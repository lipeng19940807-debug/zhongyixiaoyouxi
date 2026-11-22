import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, openDream, changeDream, startLesson, finishDream, saveGame, restoreSave, SAVE_KEY } from '../qa/test-build/model.js';
import { nextDreamRound, recordDreamAttempt, recordDreamNeedleBeat } from '../qa/test-build/dream.js';
import { ensureLearning } from '../qa/test-build/learning.js';
import { DREAM_ACUPOINT_CHOICES, DREAM_NEEDLE_POINT, DREAM_ACUPOINT_XP, hasDreamAcupointReward, identifyDreamAcupoint } from '../qa/test-build/dream-acupoint.js';

const current = game => game.dreamSessions[game.activeDreamId];
const ready = game => changeDream(game, session => ({ ...session, phase: 'ready' }));
const trial = () => ready(openDream(createGame(), 'needle'));
const choose = (game, point = 'st36') => identifyDreamAcupoint(game, game.activeDreamId, point);
const shots = [{ x: 50, y: 48, error: 0 }, { x: 50, y: 48, error: 1 }, { x: 50, y: 48, error: 2 }];
const finishTiming = game => changeDream(game, session => recordDreamAttempt({
  ...session, phase: 'active', needle: { ...session.needle, reason: true, shots },
}));

test('错选、预览、非当前会话和暂停中的点选都不写入经验', () => {
  const preview = openDream(createGame(), 'needle');
  assert.equal(choose(preview), preview);
  const game = ready(preview);
  assert.equal(choose(game, 'hand'), game);
  assert.equal(choose(game, 'foot'), game);
  assert.equal(identifyDreamAcupoint(game, 'other-lesson', 'st36'), game);
  const paused = changeDream(game, session => ({ ...session, paused: true }));
  assert.equal(choose(paused), paused);
  assert.equal(current(game).needle.identified, false);
  assert.equal(hasDreamAcupointReward(game), false);
});

test('首次正确在同一份更新写入识点状态、学习账和医术经验', () => {
  const game = trial();
  const next = choose(game);
  assert.equal(current(game).needle.identified, false);
  assert.equal(current(next).needle.identified, true);
  assert.equal(current(next).needle.reason, false);
  assert.deepEqual(current(next).needle.shots, []);
  assert.equal(next.xp, game.xp + DREAM_ACUPOINT_XP);
  assert.equal(next.cash, game.cash);
  assert.deepEqual(next.stock, game.stock);
  assert.equal(hasDreamAcupointReward(next), true);
  assert.equal(next.learning.entries[0].title, '认穴 · 足三里');
  assert.equal(next.learning.entries[0].amount, DREAM_ACUPOINT_XP);
});

test('连续点选、读回和另一场练习按同一穴位只发一次经验', () => {
  const next = choose(trial());
  assert.equal(choose(next), next);
  const restored = restoreSave(JSON.stringify(next));
  assert.equal(choose(restored), restored);
  const review = ready(openDream(restored, 'needle', 'review'));
  const repeated = choose(review);
  assert.equal(current(repeated).needle.identified, true);
  assert.equal(repeated.xp, next.xp);
  assert.deepEqual(repeated.transactions, next.transactions);
  assert.deepEqual(repeated.learning.entries, next.learning.entries);
});

test('存档拒写时已提交进度保持原样，重试只提交一次识点与经验', () => {
  const game = trial();
  const oldRaw = JSON.stringify(game);
  const values = new Map([[SAVE_KEY, oldRaw]]);
  let refuseWrite = true;
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      if (refuseWrite && key === SAVE_KEY) throw new Error('存储拒写');
      values.set(key, value);
    },
  };

  const pending = choose(game);
  assert.throws(() => saveGame(storage, pending, oldRaw), /存储拒写/);
  const unchanged = restoreSave(storage.getItem(SAVE_KEY));
  assert.equal(unchanged.xp, game.xp);
  assert.equal(current(unchanged).needle.identified, false);
  assert.equal(hasDreamAcupointReward(unchanged), false);
  refuseWrite = false;
  saveGame(storage, pending, oldRaw);
  const saved = restoreSave(storage.getItem(SAVE_KEY));
  assert.equal(saved.xp, game.xp + DREAM_ACUPOINT_XP);
  assert.equal(current(saved).needle.identified, true);
  assert.equal(choose(saved), saved);
});

test('旧版时机进度或已完课不重置，旧版只看过图谱仍可识点', () => {
  const checkedChart = changeDream(trial(), session => ({ ...session, needle: { ...session.needle, identified: true } }));
  assert.equal(hasDreamAcupointReward(checkedChart), false);
  assert.equal(choose(checkedChart).xp, checkedChart.xp + DREAM_ACUPOINT_XP);

  const oldTiming = changeDream(checkedChart, session => ({
    ...session, phase: 'active', needle: { ...session.needle, reason: true, shots: [shots[0]] },
  }));
  const restored = restoreSave(JSON.stringify(oldTiming));
  assert.equal(current(restored).paused, true);
  const resumed = changeDream(restored, session => ({ ...session, paused: false }));
  assert.equal(choose(resumed), resumed);
  assert.deepEqual(current(resumed).needle.shots, [shots[0]]);

  const completed = changeDream(resumed, session => ({ ...session, phase: 'done' }));
  assert.equal(choose(completed), completed);
});

test('旧未记早晚的进度可续玩，新拍按足三里坐标及真实方向单独封存', () => {
  assert.equal(DREAM_ACUPOINT_CHOICES.find(point => point.id === 'st36'), DREAM_NEEDLE_POINT);
  const early = { x:DREAM_NEEDLE_POINT.x, y:DREAM_NEEDLE_POINT.y, error:15, timing:{ signedTimingMs:-600,direction:'early',grade:'稍早' } };
  const late = { ...early, timing:{ signedTimingMs:600,direction:'late',grade:'稍晚' } };
  let game = changeDream(choose(trial()), session => ({
    ...session, phase:'active', needle:{ ...session.needle, reason:true, shots:[shots[0]] },
  }));
  game = restoreSave(JSON.stringify(game));
  assert.equal(current(game).paused,true);
  assert.throws(() => changeDream(game,session => recordDreamNeedleBeat(session,1,early)),/本拍还没记入/);
  game = changeDream(game,session => ({ ...session,paused:false }));
  game = changeDream(game,session => recordDreamNeedleBeat(session,1,early));
  assert.throws(() => changeDream(game,session => recordDreamNeedleBeat(session,1,early)),/本拍还没记入/);
  game = changeDream(game,session => recordDreamNeedleBeat(session,2,late));
  game = changeDream(game,recordDreamAttempt);
  const restored = restoreSave(JSON.stringify(game));
  assert.deepEqual(current(restored).attempts[0].shots,[shots[0],early,late]);
  assert.equal(current(restored).attempts[0].shots[0].timing,undefined);
  assert.deepEqual(current(changeDream(restored,nextDreamRound)).needle.shots,[]);
});

test('练习落点拒写后保留当前拍，重试读回方向且不重复发经验', () => {
  const game = changeDream(choose(trial()),session => ({
    ...session,phase:'active',needle:{ ...session.needle,reason:true },
  }));
  const shot = { x:DREAM_NEEDLE_POINT.x,y:DREAM_NEEDLE_POINT.y,error:0,timing:{ signedTimingMs:0,direction:'center',grade:'正好' } };
  const raw = JSON.stringify(game);
  const values = new Map([[SAVE_KEY,raw]]);
  let refuseWrite = true;
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key,value) => {
      if (refuseWrite && key === SAVE_KEY) throw new Error('存储拒写');
      values.set(key,value);
    },
  };
  const pending = changeDream(game,session => recordDreamNeedleBeat(session,0,shot));
  assert.throws(() => saveGame(storage,pending,raw),/存储拒写/);
  assert.deepEqual(current(restoreSave(storage.getItem(SAVE_KEY))).needle.shots,[]);
  refuseWrite = false;
  saveGame(storage,pending,raw);
  const saved = restoreSave(storage.getItem(SAVE_KEY));
  assert.deepEqual(current(saved).needle.shots,[shot]);
  assert.equal(saved.xp,game.xp);
  assert.deepEqual(saved.stock,game.stock);
  assert.deepEqual(saved.transactions,game.transactions);
});

test('旧档没有学习账时先保留一次性认穴经验，迁移后不会补发', () => {
  const game = trial();
  delete game.learning;
  const next = choose(game);
  assert.equal(next.xp, game.xp + DREAM_ACUPOINT_XP);
  const migrated = ensureLearning(restoreSave(JSON.stringify(next)));
  assert.equal(choose(migrated), migrated);
  assert.equal(migrated.xp, next.xp);
});

test('正式课结束的八十经验和认穴十经验各自结算一次', () => {
  const game = createGame();
  game.learning.virtue = 2;
  const opened = ready(openDream(startLesson(game, 'cheng'), 'needle', 'visit'));
  const guided = finishTiming(choose(opened));
  const independent = changeDream(guided, nextDreamRound);
  const completed = finishDream(finishTiming(choose(independent)));
  assert.equal(completed.xp, game.xp + DREAM_ACUPOINT_XP + 80);
  assert.equal(completed.lessons.length, 1);
  assert.equal(finishDream(completed).xp, completed.xp);
});
