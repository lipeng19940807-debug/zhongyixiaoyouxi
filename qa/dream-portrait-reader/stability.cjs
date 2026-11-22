const {chromium}=require('../../node_modules/@playwright/test'),A=require('node:assert/strict'),P=require('node:path');
const z=require('../story-expansion/old-53-day4.json'), y=require('./legacy-ye-parked.json');
const current='http://127.0.0.1:5393/',old='http://127.0.0.1:5385/';
const screen=(p,k)=>p.locator('[data-game-screen="'+k+'"]');
const tap=(p,n)=>p.getByRole('button',{name:n,exact:typeof n==='string'}).first().tap();
const roster=p=>p.locator('.patient-row strong').allTextContents();
const read=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('qinghe-clinic-v1')));
const none=async p=>A.doesNotMatch(await screen(p,await p.locator('[data-game-screen]').first().getAttribute('data-game-screen')).innerText(),/患者来信|患者恢复来信|待复诊|旧预约存档|复诊单|已停止自动到诊/);
const shot=(p,name)=>p.screenshot({path:P.join(__dirname,name)});
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{
 let contexts=[];
 async function open(st,url=current,w=390,h=844){const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1});contexts.push(c);const p=await c.newPage();p.setDefaultTimeout(8500);await p.addInitScript(v=>{if(!localStorage.getItem('qa-seeded')){localStorage.setItem('qa-seeded','1');localStorage.setItem('qinghe-clinic-v1',JSON.stringify(v));}},st);return p;}
 const prev=await open(y,old);await prev.goto(old);await screen(prev,'queue').waitFor();
 A.ok((await roster(prev)).some(n=>n.includes('叶晚舟')&&n.includes('复诊')));await shot(prev,'before-d6-ye-followup.png');
 const q=await open(y);await q.goto(current);await screen(q,'queue').waitFor();
 A.ok((await roster(q)).some(n=>n.includes('周岚')&&n.includes('初诊')));A.ok(!(await roster(q)).some(n=>n.includes('叶晚舟')));await shot(q,'after-d6-keeps-zhou-hide-ye.png');
 await tap(q,/周岚 · 初诊/);await q.getByTestId('qinghe-inquiry-outcome').waitFor();
 A.deepEqual((await read(q)).draft.storyProgress.read,[0]);
 A.deepEqual((await read(q)).parkedDrafts['follow-clinic-yin-1-improved'],y.parkedDrafts['follow-clinic-yin-1-improved']);
 await tap(q,'返回上一页');await screen(q,'queue').waitFor();await tap(q,'返回上一页');await screen(q,'home').waitFor();await tap(q,/第1月6日/);await screen(q,'closeDay').waitFor();await none(q);
 await tap(q,/确认结束营业/);await screen(q,'home').waitFor();A.equal((await read(q)).day,7);A.deepEqual((await read(q)).careTimeline.appointments,y.careTimeline.appointments);
 await tap(q,'历史病案');await screen(q,'records').waitFor();A.ok((await roster(q)).some(n=>n.includes('叶晚舟')));
 await tap(q,/叶晚舟 · 初诊/);await screen(q,'record').waitFor();await none(q);
 console.log('真实test.57引擎生成的混合旧草稿: 当前包隐藏叶复诊，保留周初诊与进度、旧预约与完成病案，当天可推进。');
 for(const day of [5,6,20]){
  const p=await open({...z,day,period:day,route:'queue',dailyQueue:undefined});await p.goto(current);await screen(p,'queue').waitFor();
  const first=await roster(p);A.equal(first.length,2);
  await p.locator('.patient-row').first().tap();await tap(p,'返回上一页');await screen(p,'queue').waitFor();
  const core=s=>s.replace(/·\s*初诊.*/,'').trim();
  A.deepEqual((await roster(p)).map(core),first.map(core));
  await p.reload();await screen(p,'queue').waitFor();A.deepEqual((await roster(p)).map(core),first.map(core));
  A.equal((await read(p)).day,day);A.equal((await read(p)).visits.length,7);
  if(day===20)await shot(p,'after-d20-roster-stable.png');
  console.log('D'+day+'开诊立即退，无新患者/无换序，刷新保持。');
 }
 const g=await open({...z,route:'ledger'});await g.goto(current);await screen(g,'ledger').waitFor();
 A.equal(await g.getByRole('button',{name:/医馆改善.*功能待解锁/}).isDisabled(),true);A.equal(await g.getByRole('button',{name:'库存采购'}).count(),0);await shot(g,'ledger-no-purchase-improvement-locked.png');
 const h=await open({...z,route:'inventory'});await h.goto(current);await screen(h,'inventory').waitFor();
 await h.locator('.herb-drawer').first().tap();A.equal(await h.getByRole('button',{name:'进入采购'}).count(),0);await h.getByRole('button',{name:/回药柜/}).tap();
 console.log('金币账本保留，库存采购入口与药柜通用购买去掉，改善为真实 disabled。');
 for(const c of contexts)await c.close();
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
