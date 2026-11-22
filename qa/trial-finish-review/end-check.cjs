const {chromium}=require('../../node_modules/@playwright/test');const A=require('node:assert/strict'),F=require('node:fs'),P=require('node:path');
const url='http://127.0.0.1:5387/';
const loc=(p,id)=>p.locator('[data-game-screen="'+id+'"]');
const tap=(p,x)=>p.getByRole('button',{name:x,exact:typeof x==='string'}).last().tap();
const read=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('qinghe-clinic-v1')));
const msg='感谢你来医馆坐坐';
async function setup(p,v){
 await p.addInitScript(s=>{
  if(s&&!localStorage.getItem('qa-seeded')){localStorage.setItem('qa-seeded','1');localStorage.setItem('qinghe-clinic-v1',JSON.stringify(s));}
  const put=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,val){
   if(window.__blockFinal&&key==='qinghe-clinic-v1'&&JSON.parse(val).trialPromptShown)throw new DOMException('QA limited write','QuotaExceededError');
   return put.call(this,key,val);
  };
 },v);
}
(async()=>{const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try{
for(const [W,H] of [[390,844],[320,640],[852,393]]){
 const c=await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const p=await c.newPage();p.setDefaultTimeout(8500);
 await setup(p,null);await p.goto(url);await loc(p,'title').waitFor();
 A.equal(await p.getByTestId('trial-opening-notice').innerText(),'当前为试玩版，后续内容开发中');
 const startup=await p.getByTestId('trial-opening-notice').boundingBox();A.ok(startup.y+startup.height<H);
 if(W===390)await p.screenshot({path:P.join(__dirname,'trial-cold-w390.png')});
 await c.close();

 const ctx=await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const q=await ctx.newPage();q.setDefaultTimeout(8500);
 const errors=[],off=[];q.on('pageerror',e=>errors.push(String(e)));q.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))off.push(r.url());});
 await setup(q,require('../story-unification/pre-final.json'));await q.goto(url);
 await tap(q,/人候诊，去接诊/);await tap(q,/崔云桥 · 初诊/);
 await tap(q,/暂停问诊，立即求援/);await tap(q,'仍不确定的事');
 await q.evaluate(()=>{window.__blockFinal=true;});
 await tap(q,'确认收到交接回执');
 await q.getByRole('dialog',{name:'保存还没有完成'}).waitFor();
 A.equal((await read(q)).visits.length,28);
 A.equal((await read(q)).trialPromptShown,undefined);
 A.equal(await q.getByRole('dialog',{name:msg}).count(),0);
 await q.evaluate(()=>{window.__blockFinal=false;});await tap(q,'重试保存');await loc(q,'settlement').waitFor();
 const first=await read(q);A.equal(first.visits.length,29);A.equal(first.day,16);A.equal(first.trialPromptShown,true);
 const dialog=q.getByRole('dialog',{name:msg});await dialog.waitFor();
 A.ok(await dialog.getByText(/TapTap 搜索《中医练习生》/).isVisible());
 A.equal(await dialog.locator('textarea,input,a').count(),0);
 if(W===390){await q.waitForTimeout(450);await q.screenshot({path:P.join(__dirname,'trial-review-w390.png')});}
 await tap(q,'返回医馆');await loc(q,'home').waitFor();
 A.equal(await dialog.count(),0);
 await q.reload();await loc(q,'trialEnd').waitFor();
 A.equal(await dialog.count(),0);
 A.equal(await q.getByRole('heading',{name:'试玩已结束'}).count(),1);
 A.equal((await read(q)).day,16);
 if(W===320)await q.screenshot({path:P.join(__dirname,'trial-end-w320.png')});
 await tap(q,'查看 TapTap 评价说明');await dialog.waitFor();
 A.equal(await (await read(q)).trialFeedback,undefined);
 await q.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
 await tap(q,'回看病案');await loc(q,'records').waitFor();
 await q.getByRole('button',{name:/崔云桥 · 初诊/}).tap();await loc(q,'record').waitFor();
 await tap(q,'返回上一页');await loc(q,'records').waitFor();
 const direct=(await read(q));A.equal(direct.visits.length,29);A.equal(direct.day,16);A.deepEqual(errors,[]);A.deepEqual(off,[]);
 await ctx.close();

 const old=await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const r=await old.newPage();r.setDefaultTimeout(8500);await setup(r,require('../story-unification/legacy-full-test54.json'));await r.goto(url);
 await loc(r,'trialEnd').waitFor();
 A.equal(await r.getByText('第16日 · 试玩范围').count(),1);A.equal(await r.getByRole('dialog',{name:msg}).count(),0);
 A.equal((await read(r)).visits.length,29);
 await tap(r,'去书房研读');await loc(r,'library').waitFor();
 await old.close();
 console.log(W+'×'+H+'：冷启只一界面、末案写档故障不早结、重试只弹一次、刷新不重复、评价说明可重开，无框无链接、回看、真旧满档D17不进入空日。');
}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
