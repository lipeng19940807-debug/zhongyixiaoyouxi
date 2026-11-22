import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newLearning,learningChange,cumulativeVirtue,validLearning} from '../qa/test-build/learning.js';
import {storyAccess,storyEntrance} from '../qa/test-build/doctor-story-access.js';
import {DOCTOR_COMICS} from '../qa/test-build/doctor-comics.js';
import {emptyProgress} from '../qa/test-build/comic-progress.js';
import {createGame,restoreSave,validateSave} from '../qa/test-build/model.js';
import {comicRewardId} from '../qa/test-build/comic-reading.js';

test('七位使用已验旧画面与逐位阈值，拒未达标，入场不消费',()=>{
 const ids=DOCTOR_COMICS.map(c=>c.id);
 assert.deepEqual(ids.map(id=>storyEntrance(id).threshold),[2,3,5,7,9,12,15]);
 for(const id of ids){
  const spec=storyEntrance(id);
  assert.ok(fs.existsSync('public/assets/game/'+spec.portrait));
  const game={...createGame(),learning:{...newLearning(),virtue:spec.threshold-1}};
  assert.equal(storyAccess(game,id,emptyProgress()).open,false);
  game.learning.virtue++;
  const before=structuredClone(game);
  assert.equal(storyAccess(game,id,emptyProgress()).open,true);
  assert.deepEqual(game,before);
 }
});
test('现有真实正常试玩路径累计量 D1→D4 为3、7、12、17，后面35人结案不被门槛阻挡',()=>{
 const load=f=>restoreSave(fs.readFileSync(f,'utf8'));
 const g=load('qa/story-expansion/old-day5.json');
 const day=[1,2,3,4].map(d=>g.visits.filter(v=>v.day<=d).reduce((s,v)=>s+(v.rewards?.virtue??0),0));
 assert.deepEqual(day,[3,7,12,17]);
 assert.deepEqual(day.map(virtue=>DOCTOR_COMICS.filter(c=>storyAccess({learning:{...newLearning(),virtue},visits:[]},c.id,emptyProgress()).open).length),[2,4,6,7]);
 assert.ok(DOCTOR_COMICS.every(c=>storyAccess(g,c.id,emptyProgress()).open));
 assert.ok(validateSave(g));
});
test('已有已读/中途阅读不回锁；旧课花费和日志滚动不冲掉累计门槛',()=>{
 const id=DOCTOR_COMICS.at(-1).id, g=createGame();
 assert.equal(storyAccess(g,id,{...emptyProgress(),page:4,visited:[0,1,2,3,4]}).open,true);
 assert.equal(storyAccess(g,id,emptyProgress()).open,false);
 g.learning.claimed.push(comicRewardId(id));
 assert.equal(storyAccess(g,id,emptyProgress()).completed,true);
 const e=(id,amount,currency='virtue')=>learningChange(g,{id,amount,currency,title:'验收',source:'migration',ref:id});
 e('gained',17);e('spent',-9);
 assert.equal(g.learning.virtue,8);assert.equal(cumulativeVirtue(g),17);
 for(let i=0;i<135;i++)e('insight-'+i,1,'insight');
 assert.ok(!g.learning.entries.some(x=>x.currency==='virtue'));assert.equal(cumulativeVirtue(g),17);
 assert.ok(validLearning(g.learning));
 delete g.learning.lifetimeVirtue;
 assert.equal(cumulativeVirtue(g),8);
});
