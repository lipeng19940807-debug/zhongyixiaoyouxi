const {chromium}=require('../../node_modules/@playwright/test');
const A=require('node:assert/strict'),F=require('node:fs'),P=require('node:path');
const url='http://127.0.0.1:5385/';
const cases=require('../../src/game/story-clinic-data.json');
const zero=require('./old-53-day4.json');
const locator=(p,id)=>p.locator('[data-game-screen="'+id+'"]');
const tap=(p,x)=>p.getByRole('button',{name:x,exact:typeof x==='string'}).last().tap();
const save=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('qinghe-clinic-v1')));
async function shift(p){
 await locator(p,'closeDay').waitFor();
 const skip=p.getByRole('button',{name:'今天先略过'});
 if(await skip.isVisible())await skip.tap();
 await tap(p,/确认结束营业/);await locator(p,'home').waitFor();
}
(async()=>{
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--mute-audio']});
 try{
 for(const [width,height] of [[390,844],[320,640]]){
  const ctx=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p=await ctx.newPage();p.setDefaultTimeout(6500);
  const errors=[],off=[];p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))off.push(r.url())});
  await p.addInitScript(v=>{if(!localStorage.getItem('qa-seeded')){localStorage.setItem('qa-seeded','true');localStorage.setItem('qinghe-clinic-v1',JSON.stringify(v));}},zero);
  await p.goto(url);
  await locator(p,'home').waitFor();
  A.equal((await save(p)).visits.length,7);
  await tap(p,/结束今日营业/);await shift(p);
  A.equal((await save(p)).day,5);
  for(let day=5;day<=16;day++){
   const waiting=cases.filter(c=>c.day===day);
   await tap(p,/人候诊，去接诊/);
   await locator(p,'queue').waitFor();A.equal(await p.locator('.patient-row').count(),waiting.length);
   for(let ci=0;ci<waiting.length;ci++){
    const c=waiting[ci];
    if(ci===0)await p.getByRole('button',{name:new RegExp(c.name+' · 初诊')}).tap();
    await locator(p,'storyClinic').waitFor();
    A.equal(await p.locator('[data-story-case]').getAttribute('data-story-case'),c.id);
    await p.waitForFunction(()=>document.querySelector('.story-clinic img')?.naturalWidth>0);
    const s=p.locator('.story-clinic');
    if(c.urgent){
     A.equal(await s.getByRole('button',{name:c.questions[0].prompt,exact:true}).count(),0);
     const alert=s.getByRole('button',{name:'暂停问诊，立即求援'});
     const box=await alert.boundingBox();A.ok(box&&box.y+box.height<height);
     await alert.tap();A.equal(await s.getByRole('button',{name:'确认收到交接回执'}).isDisabled(),true);
     await tap(p,c.handoff.at(-1).label);await tap(p,'确认收到交接回执');
    }else{
     A.equal(await s.getByRole('button',{name:c.options[c.accepted],exact:true}).isDisabled(),true);
     for(const [qi,q] of c.questions.entries()){
      await s.getByRole('button',{name:q.prompt,exact:true}).press('Enter');
      if(day===5&&ci===0&&qi===0){
       A.equal((await save(p)).draft.storyProgress.read[0],0);
       await tap(p,'操作设置');await locator(p,'settings').waitFor();await tap(p,'保存并返回');
       await locator(p,'storyClinic').waitFor();await p.reload();await locator(p,'storyClinic').waitFor();
       A.equal(await s.getByText('「'+q.answer+'」',{exact:true}).count(),1);
       await p.screenshot({path:P.join(__dirname,'mobile-'+width+'-story.png')});
      }
     }
     if(c.evidence){
      if(Array.isArray(c.evidenceAccepted)){for(const i of c.evidenceAccepted)await tap(p,c.evidence[i].label);await tap(p,'核对这两条');}
      else await tap(p,c.evidence[c.evidenceAccepted].label);
     }
     if(day===5&&ci===0){await tap(p,c.options[(c.accepted+1)%3]);A.equal(await s.getByText(c.wrong[(c.accepted+1)%3],{exact:true}).count(),1);}
     await tap(p,c.options[c.accepted]);
    }
    await locator(p,'settlement').waitFor();
    A.equal((await save(p)).visits.at(-1).caseId,c.id);
    A.equal(await s.getByRole('heading',{name:c.urgent?'已求援并收到交接回执':'当诊反馈 · 已归档'}).count(),1);
    A.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    if(c.urgent)await p.screenshot({path:P.join(__dirname,'mobile-'+width+'-triage-d'+day+'.png')});
    if(ci+1<waiting.length)await tap(p,'接待下一位 · '+waiting[ci+1].name);
   }
   console.log(width+'×'+height+' day '+day+' passed');
   if(day<16){await tap(p,'结束今日营业');await shift(p);}
  }
  const end=await save(p);A.equal(end.day,16);A.equal(end.visits.length,29);A.deepEqual(end.visits.slice(0,7),zero.visits);A.equal(end.careTimeline.appointments.length,0);A.deepEqual(errors,[]);A.deepEqual(off,[]);
  console.log(width+'×'+height+'：真test.53七病案原样，12天22人/UI、2急症、设置刷新、安全验收通过。');
  await ctx.close();
 }
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const p=await ctx.newPage();p.setDefaultTimeout(6500);await p.goto(url);
 await locator(p,'title').waitFor();await tap(p,'开一家新医馆');await locator(p,'saves').waitFor();
 await p.getByRole('button',{name:/新建医馆/}).tap();await tap(p,'开馆');await locator(p,'comic').waitFor();
 await tap(p,'开始接诊');await locator(p,'visit').waitFor();
 const fresh=await save(p);A.equal(fresh.day,1);A.equal(fresh.draft.caseId,'clinic-qinghe');A.equal(fresh.visits.length,0);
 console.log('干净新档生产UI：原开场、D1沈青禾，不提前出现扩展。');
 await ctx.close();
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
