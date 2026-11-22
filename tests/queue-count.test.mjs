import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as m from '../qa/test-build/model.js';
const candidate='qa/queue-count/old-d20-draft-and-parked.json';
const ids=g=>m.availableCases(g).map(c=>c.id);
test('复现旧存档D20的3位继续接诊及4/4配额，退出、重开、换人不加号不丢数据',()=>{
 const original=m.restoreSave(fs.readFileSync(candidate,'utf8')), trio=['story-zhou-lan','story-lin-xiaokui','story-chen-ahe'];
 assert.equal(original.day,20);assert.equal(original.draft.caseId,trio[2]);assert.deepEqual(ids(original),trio);
 assert.equal(m.availableCases(original).filter(c=>c.id!==original.draft.caseId).length,2,'旧badge原式可实际复现2');
 assert.deepEqual(m.dailyClinicCapacity(original),{limit:4,finished:1,admitted:3,slots:0});
 assert.ok(!ids(original).includes('story-xu-zhao'),'已结案不混入');
 const back=m.restoreSave(JSON.stringify(m.parkVisit(original)));
 assert.deepEqual(ids(back),trio);assert.deepEqual(m.dailyClinicCapacity(back),m.dailyClinicCapacity(original));
 const revised=m.restoreSave(JSON.stringify(m.startPlayableCase(back,trio[2])));
 assert.deepEqual(revised.draft.storyProgress,original.draft.storyProgress);
 assert.deepEqual(ids(revised),trio);assert.deepEqual(revised.visits,original.visits);
});
test('新档首次候诊不会因开始或暂存被重复生成，完成后待处理为零',()=>{
 let g=m.useSingleVisitResults(m.createGame());
 assert.deepEqual(ids(g),['clinic-qinghe']);
 const caseId=ids(g)[0];
 g=m.startPlayableCase(g,caseId);assert.deepEqual(ids(g),[caseId]);
 g=m.parkVisit(g);assert.deepEqual(ids(g),[caseId]);
 const ended=m.restoreSave(fs.readFileSync('qa/trial-day20/pre-final.json','utf8'));
 const last=m.availableCases(ended);
 assert.ok(last.every(c=>m.ACTIVE_STORY_CASES.some(a=>a.id===c.id)));
 assert.deepEqual(ids(ended),last.map(c=>c.id));
});
test('首页与候诊列表共享同一份 remaining，入口数不排除已开始对象；额度属于另一指标',()=>{
 const main=fs.readFileSync('src/Prototype.tsx','utf8'),home=fs.readFileSync('src/game/ClinicHome.tsx','utf8');
 assert.match(main,/remaining=availableCases\(g\)/);
 assert.match(main,/<ClinicHome game=\{g\} queue=\{remaining\}/);
 assert.match(main,/待接诊和未完成 · \{remaining.length\} 人/);
 assert.match(main,/remaining.map\(\(p,i\)/);
 assert.match(home,/waitingCount=queue.length/);
 assert.match(home,/候诊簿 · \{waitingCount\}人/);
});

test('周岚新版可一次确认归档，不打开旧三选页；旧证据门槛、急症和防重复仍在',()=>{
 const g=m.restoreSave(fs.readFileSync(candidate,'utf8')),selected=m.startPlayableCase(g,'story-zhou-lan');
 assert.strictEqual(m.advanceStoryClinic(selected,{type:'archive'}),selected);
 let state=selected;
 const send=action=>state=m.advanceStoryClinic(state,action);
 for(let i=0;i<4;i++){
  if(!state.draft.storyProgress.read.includes(i))send({type:'answer',index:i,choice:i%3});
  send({type:'next'});
 }
 assert.equal(state.route,'observe');send({type:'observeStory',marked:false});
 assert.equal(state.draft.storyProgress.pulseSegments,undefined);
 assert.equal(state.route,'diagnose');
 const revision=state;send({type:'archive'});assert.equal(state.route,'settlement');
 assert.equal(state.visits.length,revision.visits.length+1);assert.equal(state.visits.at(-1).caseId,'story-zhou-lan');
 assert.strictEqual(m.advanceStoryClinic(state,{type:'archive'}),state);
 assert.deepEqual(ids(state),['story-lin-xiaokui','story-chen-ahe']);
 const oldPlan=m.restoreSave(fs.readFileSync('qa/story-exam-expansion/parent59-zhao-plan.json','utf8'));
 assert.equal(oldPlan.route,'adjust');assert.equal(m.advanceStoryClinic(oldPlan,{type:'archive'}).visits.at(-1).caseId,'story-zhao-wenyuan');
});

test('D5两例以专属局部替代半身像，旧观察坐标仍可读，缺舌脉不会伪造结论',async()=>{
 const {storyActiveObserveAsset,storyPortraitAsset,observationAssetById,storySceneFeature}=await import('../qa/test-build/observation.js');
 const {storyCase,storyNoPulseRequired}=await import('../qa/test-build/story-clinic.js');
 for(const id of ['story-zhou-lan','story-lin-xiaokui']){
  const current=storyActiveObserveAsset(id),historic=storyPortraitAsset(id);
  assert.notEqual(current.id,historic.id);assert.deepEqual(observationAssetById(id,historic.id),historic);
  assert.ok(current.label.includes('虚构病例插画')&&fs.existsSync('public/assets/game/'+current.file));
  assert.ok(storySceneFeature(current,current.regions[0].box,'other'));
  assert.ok(storyNoPulseRequired(id));
 }
 const all=storyCase('story-lin-xiaokui').questions.map(q=>q.prompt+' '+q.answer).join(' ');
 assert.match(all,/食指/);assert.match(all,/歇下来/);assert.doesNotMatch(all,/店长|分享|授权|截图/);
});
