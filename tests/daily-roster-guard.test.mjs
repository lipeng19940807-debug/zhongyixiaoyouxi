import fs from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as m from '../qa/test-build/model.js';
import {closePeriodFromReview} from '../qa/test-build/period-review.js';
import {careAdvanceTarget} from '../qa/test-build/care-progress.js';
const repro=JSON.parse(fs.readFileSync('qa/daily-roster/pre-fix-repro.json','utf8'));
const restore=g=>{const restored=m.restoreSave(JSON.stringify(g));assert.ok(restored);return restored;};
const getIds=g=>m.availableCases(g).map(c=>c.id);
function close(g){
 const at=m.navigate(g,'closeDay');
 return closePeriodFromReview(at,{route:'closeDay',day:at.day,period:at.period,targetDay:careAdvanceTarget(at),prepaidTarget:at.careTimeline?.pendingAdvance?.targetDay});
}
test('原 .86 的截图状态 9/10：保留八笔当日结案及第九位草稿，拒绝原候补且不改旧史和钱',()=>{
 assert.deepEqual(repro.exact,{day:20,capacity:{limit:10,finished:8,admitted:1,slots:1},waiting:['story-su-yunzhi','story-lu-qian'],draft:'story-su-yunzhi'});
 const old=restore(repro.fixture);
 assert.deepEqual(m.dailyClinicCapacity(old),{limit:2,finished:8,admitted:1,slots:0});
 assert.deepEqual(getIds(old),['story-su-yunzhi']);
 assert.throws(()=>m.startPlayableCase(old,'story-lu-qian'),/尚未到本次来访时段/);
 const parked=restore(m.parkVisit(old));
 assert.deepEqual(getIds(parked),['story-su-yunzhi']);
 assert.deepEqual(m.startPlayableCase(parked,'story-su-yunzhi').draft,old.draft);
 const ended=restore(close(old));
 assert.equal(ended.day,20);assert.equal(ended.period,old.period);assert.equal(ended.route,'trialEnd');assert.equal(ended.trialReviewPromptDay,20);
 assert.ok(m.trialFinished(ended));assert.ok(!m.trialComplete(ended));
 assert.deepEqual(ended.visits,old.visits);assert.equal(ended.cash,old.cash);assert.equal(ended.xp,old.xp);assert.deepEqual(ended.ledger,old.ledger);
 assert.deepEqual(ended.parkedDrafts['story-su-yunzhi'],old.draft);
 assert.deepEqual(getIds(ended),[]);
 const su=m.startTrialMakeup(ended,'story-su-yunzhi');
 assert.deepEqual(su.draft,old.draft);
 assert.deepEqual(getIds(restore(su)),['story-su-yunzhi']);
 assert.throws(()=>m.startPlayableCase(su,'story-lu-qian'),/尚未到本次来访时段/);
 assert.ok(m.trialMakeupCases(ended).some(c=>c.id==='story-lu-qian'));
});
test('旧版已经结了完整九案也原样保账，结果页没有第十例',()=>{
 const old=restore(repro.afterNine);
 assert.equal(repro.afterNineCapacity.finished,9);assert.equal(old.visits.filter(v=>v.day===20).length,9);
 assert.deepEqual(getIds(old),[]);
 const done=restore(close(old));assert.equal(done.route,'trialEnd');assert.equal(done.day,20);
 assert.deepEqual(done.visits,old.visits);assert.deepEqual(done.ledger,old.ledger);
 assert.equal(done.cash,old.cash);assert.equal(done.xp,old.xp);assert.deepEqual(done.learning,old.learning);
 assert.equal(m.startTrialMakeup(done,'story-su-yunzhi'),done);
});
test('末日两位额满后结案、结果/退出/刷新/回医馆只有结束或总结，补接仅由总结主动选一位',()=>{
 const old=restore(repro.fixture), base=restore({...old,visits:old.visits.filter(v=>v.day!==20),draft:null,dailyQueue:undefined,route:'queue'});
 assert.equal(m.dailyClinicCapacity(base).limit,2);
 const expected=['story-ding-guanhai','story-tian-maizhi'];
 assert.deepEqual(getIds(base),expected);
 const started=m.startPlayableCase(base,expected[0]);
 assert.deepEqual(getIds(restore(m.parkVisit(started))),expected);
 assert.throws(()=>m.startPlayableCase(started,'story-lu-qian'),/尚未到本次来访时段/);
 // Use known successfully committed visit snapshots only to isolate intake after settlement.
 const committed=restore({...started,draft:null,route:'settlement',visits:[...base.visits,...old.visits.filter(v=>v.day===20).slice(0,2)]});
 assert.equal(m.dailyClinicCapacity(committed).slots,0);
 for(const r of ['settlement','queue','home','closeDay'])assert.deepEqual(getIds(restore(m.navigate(committed,r))),[]);
 const ended=restore(close(committed));
 assert.equal(m.navigate(ended,'queue').route,'trialEnd');assert.equal(close(ended).day,20);
 const picked=restore(m.startTrialMakeup(ended,'story-liang-jianping'));
 assert.deepEqual(getIds(picked),['story-liang-jianping']);
 let after=m.advanceStoryClinic(picked,{type:'help'});after=m.advanceStoryClinic(after,{type:'handoff',index:2});after=restore(m.advanceStoryClinic(after,{type:'receipt'}));
 assert.equal(after.visits.length,ended.visits.length+1);assert.equal(after.day,20);assert.equal(after.trialMakeupCase,undefined);
 assert.equal(after.trialReviewPromptDay,ended.trialReviewPromptDay);assert.deepEqual(getIds(after),[]);
 assert.equal(m.startTrialMakeup(after,'story-lu-qian'),after,'结案页不能直接触发下一位补接');
 assert.equal(m.startTrialMakeup(m.navigate(after,'trialEnd'),'story-lu-qian').draft.caseId,'story-lu-qian');
});
test('常规日期名额从作者日程推导（D5 双人、D8 单人），旧稿可续但无隐形全时补位',()=>{
 const p=restore(repro.fixture);
 const early=p.visits.filter(v=>v.day<20);
 for(const [day,expected,ids] of [[5,2,['story-zhou-lan','story-lin-xiaokui']],[8,1,['story-liang-jianping']],[11,1,['story-bai-weiyang']]]){
  const d=restore({...p,day,period:day,visits:early,draft:null,dailyQueue:undefined,route:'queue'});
  if(!m.ACTIVE_STORY_CASES.some(c=>c.day===day))continue;
  assert.equal(m.dailyClinicCapacity(d).limit,expected);
  assert.deepEqual(getIds(restore(m.startPlayableCase(d,ids[0]))),ids);
 }
});
test('设置与医馆按钮调用同一归档确认，不在设置页直接新建',()=>{
 const src=fs.readFileSync('src/Prototype.tsx','utf8');
 assert.match(src,/data-testid="clinic-save-new" onClick=\{confirmNewClinic\}/);
 assert.match(src,/title="重新开局"[^\n]+onClick=\{confirmNewClinic\}/);
 const helper=src.slice(src.indexOf(' function confirmNewClinic()'),src.indexOf(' function confirmRestoreImported'));
 assert.match(helper,/confirm\('开一家新医馆'/);assert.match(helper,/archiveLocalSave\(localStorage,raw\);startNewClinic\(\)/);
 assert.match(helper,/archiveSaveInDatabase\(raw\)\.then\(startNewClinic\)\.catch/);
 assert.match(helper,/归档未成功，旧医馆已保留/);
 assert.match(helper,/catch\{archiveFailed\(\);return;\}/);
 assert.match(helper,/if\(hadSave\|\|brokenRef.current\)\{archiveFailed\(\);return;\}/);
 assert.match(helper,/createGame\(\),settings:s.settings/);
});
