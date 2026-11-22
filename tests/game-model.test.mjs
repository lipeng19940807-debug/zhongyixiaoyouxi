import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
// Historical workflow saves must retain their original cases and grading.
const legacyGame=()=>{const g=m.createGame();delete g.contentEdition;delete g.learning;g.selectedCase='yuning';g.day=2;return g;};
// Unit fixtures may target a later historical patient. Temporarily mark earlier
// candidates complete to construct that patient's draft; queue rules have separate tests.
function startFixture(g,id){if(m.availableCases(g).some(c=>c.id===id))return m.startCase(g,id);const copy=structuredClone(g);const fillers=[];for(const c of m.availableCases(copy)){if(c.id===id)break;if(copy.draft?.caseId===c.id||copy.parkedDrafts?.[c.id])continue;const marker={id:'fixture-'+c.id,caseId:c.id,day:0};copy.visits.push(marker);fillers.push(marker.id);if(m.availableCases(copy).some(x=>x.id===id))break;}const n=m.startCase(copy,id);n.visits=n.visits.filter(v=>!fillers.includes(v.id));return n;}
const recipe={...m.emptyStock(),baishao:15,zhigancao:15};
function prepare(g=legacyGame(),id='yuning',route='formula'){
 g=startFixture(g,id);g=m.ask(g,'when');g=m.ask(g,'change');g.draft.guess=1;g.draft.support=[g.draft.clues[1].id];g.draft.explanations=['reason'];g.draft.route=route;
 if(route==='formula'){g=m.chooseFormula(g,m.getCase(id).formula);g.draft.explanations=['reason'];}
 return g;
}
test('开馆现金和采购账一致，初始材料可完成两次方药',()=>{const g=legacyGame();assert.equal(g.cash,144);assert.equal(g.ledger.reduce((a,b)=>a+b.amount,0),144);assert.ok(m.canAffordRecipe(g,recipe));});
test('方药只消费库存，诊金全额入现金；同次结算不重复发奖',()=>{let g=prepare();g=m.commitVisit(g);assert.equal(g.cash,184);assert.equal(g.xp,45);assert.equal(g.stock.baishao,15);assert.equal(g.stock.zhigancao,6);assert.equal(g.stock.needle,3);assert.equal(g.stock.renshen,18);const again=m.commitVisit(g);assert.equal(again.cash,184);assert.equal(again.visits.length,1);assert.equal(again.xp,45);});
test('两次初诊、每日营业与购书收支一致',()=>{let g=m.commitVisit(prepare());g=m.commitVisit(prepare(g,'xiaoman'));assert.equal(g.cash,224);assert.equal(g.xp,90);assert.equal(m.level(g),2);g=m.closePeriod(g,1);assert.equal(g.cash,220);assert.equal(g.day,3);g=m.purchaseBook(g,'shanghan');assert.equal(g.cash,140);g=m.purchaseBook(g,'shanghan');assert.equal(g.cash,140);assert.equal(g.books.length,1);});
test('不足余额购买失败，不修改原状态',()=>{const g=legacyGame();g.cash=0;assert.throws(()=>m.purchaseBook(g,'jiayi'),/还差/);assert.equal(g.cash,0);assert.deepEqual(g.books,[]);});
test('针灸按落点消费一次，接诊提交不再扣材料',()=>{let g=prepare(legacyGame(),'zhou','needle');g.draft.targets=['A','C','D'];for(const target of g.draft.targets){const shot={id:'shot-'+target,target,error:2,grade:'精准'};g=m.recordShot(g,shot);g=m.recordShot(g,shot);}assert.equal(g.stock.needle,0);assert.equal(g.draft.shots.length,3);g=m.commitVisit(g);assert.equal(g.stock.needle,0);assert.equal(g.cash,184);assert.equal(g.visits[0].cost,6);});
test('针灸误选与操作精准分别计，不靠命中覆盖依据',()=>{let g=prepare(legacyGame(),'zhou','needle');g.draft.targets=['A','B','E'];for(const target of g.draft.targets)g=m.recordShot(g,{id:'shot-'+target,target,error:0,grade:'精准'});g=m.commitVisit(g);assert.equal(g.visits[0].correct,false);assert.equal(g.xp,30);});
test('研习中的针灸不消费临床库存、不发诊断奖励',()=>{let g=legacyGame();g.practice='lesson';g.practiceTargets=['A','C','D'];g=m.recordShot(g,{id:'practice-A',target:'A',error:0,grade:'精准'});assert.equal(g.stock.needle,3);assert.equal(g.cash,144);assert.equal(g.xp,0);assert.equal(g.practiceShots.length,1);});
test('预览不扣次数，正式拜师才扣；重复确认复用原课',()=>{let g=legacyGame();assert.equal(m.monthlyAvailable(g),true);g=m.navigate(g,'master');assert.equal(m.monthlyAvailable(g),true);g=m.startLesson(g,'cheng');const id=g.lesson.id;assert.equal(m.monthlyAvailable(g),false);g=m.startLesson(g,'cheng');assert.equal(g.lesson.id,id);assert.equal(Object.keys(g.masterUses).length,1);});
test('旧课跨月可续，新月机会保持1次，不随完成旧课消耗',()=>{let g=m.startLesson(legacyGame(),'cheng');g.day=31;assert.equal(m.month(g),2);assert.equal(m.monthlyAvailable(g),true);g.lesson.practiced=true;g=m.completeLesson(g);assert.equal(m.monthlyAvailable(g),true);assert.equal(g.lessons.length,1);g.practice='review';g=m.completeLesson(g);assert.equal(g.lessons.length,1);assert.equal(g.xp,0);});
test('研读必须先拥有，重复读不重复开放节点或经验',()=>{let g=legacyGame();assert.throws(()=>m.completeRead(g,0),/试读/);g.cash=100;g=m.purchaseBook(g,'shanghan');g=m.completeRead(g,0);g=m.completeRead(g,0);assert.deepEqual(g.readUnits,['shanghan-0']);assert.equal(g.nodes.length,1);assert.equal(g.xp,0);});
test('升级不扣钱、累计经验不扣减，重复同一分配不消耗两点',()=>{let g=legacyGame();g.xp=210;g.nodes=['病程对照'];assert.equal(m.level(g),3);assert.equal(m.availableGrowth(g),2);g=m.allocateGrowth(g,'diagnosis',0);g=m.allocateGrowth(g,'diagnosis',0);assert.equal(g.allocations.length,1);assert.equal(g.cash,144);assert.equal(g.xp,210);});
test('采购确认ID幂等，数量校验和库存现金原子变化',()=>{let g=legacyGame();g=m.buyStock(g,'needle',3,'stock-1');g=m.buyStock(g,'needle',3,'stock-1');assert.equal(g.cash,138);assert.equal(g.stock.needle,6);assert.throws(()=>m.buyStock(g,'baishao',0,'bad'));assert.throws(()=>m.buyStock(g,'baishao',5000,'bad'));assert.throws(()=>m.buyStock(g,'renshen',1000,'expensive'));});
test('同一日确认幂等，草稿保留',()=>{let g=legacyGame();g.cash=100;g.day=26;g=m.startCase(g,'yuning');const id=g.draft.id;g=m.closePeriod(g,1);const cash=g.cash;g=m.closePeriod(g,1);assert.equal(g.cash,cash);assert.equal(g.day,27);assert.equal(m.monthlyAvailable(g),true);assert.equal(g.draft.id,id);});
test('历史流程病例完成后进入教材病例，不再生成重复周叔任务',()=>{let g=legacyGame();for(const id of ['yuning','xiaoman','zhou','yuning-follow','zhou-follow']){while(!m.availableCases(g).some(c=>c.id===id))g=m.closePeriod(g);g=m.commitVisit(prepare(g,id,'observe'));}g=m.closePeriod(g);const cases=m.availableCases(g);assert.equal(cases[0].id,'clinic-qinghe');assert.ok(cases.every(c=>c.id.startsWith('clinic-')));g=m.startCase(g,cases[0].id);assert.equal(g.draft.caseId,'clinic-qinghe');assert.ok(g.draft.clinical);assert.equal(g.visits.length,5);});
test('存档损坏不会解析成成功，运行中恢复到安全暂停',()=>{assert.equal(m.restoreSave('{broken'),null);const g=startFixture(legacyGame(),'zhou');g.route='needle';const restored=m.restoreSave(JSON.stringify(g));assert.equal(restored.route,'pause');assert.equal(restored.returnTo,'needleSelect');const before=g.cash;assert.equal(restored.cash,before);});
test('存储失败抛出，主存档保持旧版，可用相同数据重试',()=>{const old=legacyGame();let raw=JSON.stringify(old);const backup=new Map();const storage={getItem:k=>k===m.SAVE_KEY?raw:backup.get(k)??null,setItem:(k,v)=>{if(k===m.SAVE_KEY)throw new Error('quota');backup.set(k,v);}};const next=m.startCase(old,'yuning');assert.throws(()=>m.saveGame(storage,next),/quota/);assert.equal(JSON.parse(raw).draft,null);});

test('跨月浏览另一导师后，继续旧课仍回到原老师且不扣新月机会',()=>{let g=m.startLesson(legacyGame(),'cheng');const id=g.lesson.id;g.day=31;g.selectedMaster='yue';g.practice='none';g=m.startLesson(g,'yue');assert.equal(g.lesson.id,id);assert.equal(g.selectedMaster,'cheng');assert.equal(g.practice,'lesson');assert.equal(m.monthlyAvailable(g),true);});

test('旧馆一次性领取资金补助，不重复发放且保留原始记录',()=>{const g=legacyGame();g.cash=1;g.ledger.find(x=>x.id==='opening').amount=60;const next=m.grantOpeningSupport(g);assert.equal(next.cash,101);assert.equal(g.cash,1);assert.equal(next.ledger[0].amount,100);assert.equal(m.grantOpeningSupport(next).cash,101);assert.equal(m.grantOpeningSupport(legacyGame()).cash,144);});

test('暂存后能接另一位，恢复保留问题、克数及针灸已消费数量',()=>{
 let g=prepare();g.draft.recipe.baishao=17;const first=structuredClone(g.draft);
 g=m.parkVisit(g);assert.equal(g.draft,null);assert.equal(g.route,'queue');
 g=m.startCase(g,'xiaoman');assert.equal(g.draft.caseId,'xiaoman');g=m.ask(g,'when');
 const second=structuredClone(g.draft);g=m.startCase(g,'yuning');assert.deepEqual(g.draft,first);
 g=m.startCase(g,'xiaoman');assert.deepEqual(g.draft,second);assert.equal(g.route,'visit');
 const r=m.restoreSave(JSON.stringify(g));assert.ok(r);assert.deepEqual(r.parkedDrafts.yuning,first);
});
test('接诊任务从问诊推进到结案，下一位不会重新打开已结案患者',()=>{
 let g=m.startCase(legacyGame(),'yuning');assert.equal(m.visitTask(g).step,0);
 g=m.ask(g,'when');g=m.ask(g,'change');assert.equal(m.visitTask(g).route,'diagnose');
 g.draft.guess=1;g.draft.support=[g.draft.clues[1].id];assert.equal(m.visitTask(g).route,'adjust');
 g.draft.route='observe';assert.equal(m.visitTask(g).route,'adjust');
 g=m.recordCareConversation(g,'reason');g=m.commitVisit(g);
 assert.equal(g.draft,null);assert.equal(m.availableCases(g)[0].id,'xiaoman');
 g=m.startCase(g,'xiaoman');assert.equal(g.draft.caseId,'xiaoman');
 g=m.closePeriod(g);g=m.startCase(g,'zhou');assert.equal(g.draft.caseId,'zhou');
 g=m.startCase(g,'xiaoman');assert.equal(g.draft.caseId,'xiaoman');assert.equal(g.visits.length,1);
});
test('针灸续诊回到剩余操作，不再回到对话或重复扣耗材',()=>{
 let g=prepare(legacyGame(),'zhou','needle');g.draft.targets=['A','C','D'];
 g=m.recordShot(g,{id:'one',target:'A',error:1,grade:'精准'});const stock=g.stock.needle;
 g=m.parkVisit(g);g=m.startCase(g,'xiaoman');g=m.startCase(g,'zhou');
 assert.equal(g.route,'needle');assert.equal(g.draft.shots.length,1);assert.equal(g.stock.needle,stock);
});
test('重复旧草稿已结案时恢复清理活动任务，不重复收款',()=>{
 let g=prepare();const old=g.draft;g=m.commitVisit(g);g.draft=old;const r=m.restoreSave(JSON.stringify(g));
 assert.equal(r.draft,null);assert.equal(r.route,'home');assert.equal(r.cash,g.cash);
});

test('已结束的切脉跨刷新、暂存换人保留，未采样维度不被补齐',()=>{
 let g=m.startCase(legacyGame(),'yuning');g.draft.pulseCompleted=true;g.draft.pulseElapsed=9;g.draft.pulseHits=0;g.draft.pulseSampleIds=[];
 g=m.parkVisit(g);g=m.startCase(g,'xiaoman');g=m.startCase(g,'yuning');
 const r=m.restoreSave(JSON.stringify(g));assert.equal(r.draft.pulseCompleted,true);assert.equal(r.draft.pulseHits,0);assert.deepEqual(r.draft.pulseSampleIds,[]);assert.equal(r.draft.clues.some(x=>x.id==='pulse'),false);
});
test('旧结果页保留已结束状态，旧未开始草稿不伪造成完成',()=>{
 let g=startFixture(legacyGame(),'zhou');assert.equal(m.restoreSave(JSON.stringify(g)).draft.pulseCompleted,undefined);
 g.route='pulseResult';g.draft.pulseHits=2;const r=m.restoreSave(JSON.stringify(g));assert.equal(r.draft.pulseCompleted,true);assert.equal(r.draft.pulseHits,2);
});
