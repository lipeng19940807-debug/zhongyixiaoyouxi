import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
const legacyGame=()=>{const g=m.createGame();delete g.learning;return g;};
import * as d from '../qa/test-build/dream.js';
const attempt=(s,round)=>({...s,round,phase:'active',needle:{identified:true,reason:true,shots:[{x:50,y:48,error:0},{x:54,y:48,error:4},{x:48,y:48,error:2}]}});
test('免费试练和示范不占访师，不消耗库存/钱/经验，不开领悟',()=>{
 const g=legacyGame();let n=m.openDream(g,'needle','trial');const id=n.activeDreamId;
 n=m.changeDream(n,s=>d.recordDreamAttempt(attempt(s,'guided')));n=m.changeDream(n,d.nextDreamRound);n=m.changeDream(n,s=>d.recordDreamAttempt(attempt(s,'independent')));n=m.finishDream(n);
 assert.equal(n.cash,g.cash);assert.equal(n.xp,g.xp);assert.deepEqual(n.stock,g.stock);assert.deepEqual(n.masterUses,{});assert.deepEqual(n.nodes,[]);assert.equal(n.lessons.length,0);assert.equal(n.dreamSessions[id].phase,'done');
});
test('一场访师扣一次月度机会，跨月续学保留新月机会，只记录一次领悟',()=>{
 let g=m.openDream(m.startLesson(legacyGame(),'cheng'),'needle','visit');const id=g.lesson.id;
 assert.equal(m.monthlyAvailable(g),false);g=m.changeDream(g,s=>d.recordDreamAttempt(attempt(s,'guided')));g.day=31;
 g=m.openDream(g,'needle','visit');assert.equal(g.dreamSessions[id].attempts.length,1);assert.equal(m.monthlyAvailable(g),true);
 g=m.changeDream(g,d.nextDreamRound);g=m.changeDream(g,s=>d.recordDreamAttempt(attempt(s,'independent')));g=m.finishDream(g);
 assert.equal(g.lessons.length,1);assert.ok(g.nodes.includes(d.SKILLS.needle.insight));assert.equal(g.xp,0);assert.equal(m.monthlyAvailable(g),true);assert.deepEqual(m.finishDream(g).nodes,g.nodes);
});
test('复习不能完成另一场未结束的正式访师，重新进入保留正式进度',()=>{
 let g=m.openDream(m.startLesson(legacyGame(),'cheng'),'needle','visit');const id=g.lesson.id;
 g=m.changeDream(g,s=>d.recordDreamAttempt(attempt(s,'guided')));g=m.openDream(g,'needle','review');g=m.changeDream(g,s=>d.recordDreamAttempt(attempt(s,'guided')));g=m.changeDream(g,d.nextDreamRound);g=m.changeDream(g,s=>d.recordDreamAttempt(attempt(s,'independent')));g=m.finishDream(g);
 assert.equal(g.lesson.id,id);assert.equal(g.lesson.practiced,false);assert.equal(g.lessons.length,0);g=m.openDream(g,'needle','visit');assert.equal(g.dreamSessions[id].attempts.length,1);
});
test('煎药需要先沸后调火，焦锅不能补水继续；真实完成流程才能记录',()=>{
 let b={...d.freshBrew(),stage:'heat',water:54};for(let i=0;i<24;i++)b=d.brewTick(b,.25);assert.equal(b.boiled,true);b.fire=40;
 for(let i=0;i<70;i++)b=d.brewTick(b,.25);assert.equal(b.stable,12);assert.notEqual(b.stage,'burned');
 let burned={...d.freshBrew(),stage:'heat',water:50,heat:98,fire:100};for(let i=0;i<30;i++)burned=d.brewTick(burned,.25);assert.equal(burned.stage,'burned');burned.water=60;assert.equal(d.brewTick(burned,.5).stage,'burned');
 const s=d.newDream('trial','zhang','decoction','trial');assert.throws(()=>d.recordDreamAttempt(s),/先完成/);
});
test('脉诊片段只存玩家自己的ID，示范和空采样不能直接完成学习',()=>{
 const g=m.openDream(legacyGame(),'pulse','trial');assert.throws(()=>m.finishDream(g),/完成跟做/);
 const s=g.dreamSessions[g.activeDreamId];s.pulse.elapsed=9;assert.throws(()=>d.recordDreamAttempt(s),/亲手采到/);s.pulse.ids=[1,5];const done=d.recordDreamAttempt(s);assert.deepEqual(done.attempts[0].sampleIds,[1,5]);assert.equal(done.attempts[0].layer,'浅');assert.equal(g.draft,null);
});
test('刷新保留水位火力/落点/片段并暂停，旧存档不重置',()=>{
 let g=m.openDream(legacyGame(),'decoction','trial');g=m.changeDream(g,s=>({...s,phase:'active',brew:{...s.brew,stage:'heat',water:54,heat:45,fire:40,stable:3}}));
 const r=m.restoreSave(JSON.stringify(g));assert.ok(r);const s=r.dreamSessions[r.activeDreamId];assert.equal(s.paused,true);assert.equal(s.brew.water,54);assert.equal(s.brew.stable,3);assert.equal(r.cash,144);
 const old=legacyGame();assert.deepEqual(m.restoreSave(JSON.stringify(old)),old);
});


test('不能从旧课程结课入口绕过新访师独立尝试',()=>{
 let g=m.openDream(m.startLesson(legacyGame(),'cheng'),'needle','visit');g.lesson.practiced=true;
 assert.throws(()=>m.completeLesson(g),/跟做与独立尝试/);assert.equal(g.lessons.length,0);
});


test('复习保留原名医身份，不把其他针灸名医替换成承淡安',()=>{
 const g=m.openDream(legacyGame(),'needle','review','huangfu');const s=g.dreamSessions[g.activeDreamId];assert.equal(s.masterId,'huangfu');assert.equal(s.mode,'review');assert.equal(g.selectedMaster,'huangfu');
});
