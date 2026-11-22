const {chromium}=require('../../node_modules/@playwright/test');
const A=require('node:assert/strict'),F=require('node:fs'),P=require('node:path');
const url='http://127.0.0.1:5388/';
const cases=require('../../src/game/story-clinic-data.json'),legacy=process.env.QA_FROM_LEGACY==='1',zero=legacy?require('./legacy-55-feedback.json'):require('../story-expansion/old-53-day4.json');
const start=legacy?17:5;
const loc=(p,id)=>p.locator('[data-game-screen="'+id+'"]');
const tap=(p,x)=>p.getByRole('button',{name:x,exact:typeof x==='string'}).last().tap();
const save=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('qinghe-clinic-v1')));
async function shift(p){
 await loc(p,'closeDay').waitFor();
 const skip=p.getByRole('button',{name:'今天先略过'});
 if(await skip.isVisible())await skip.tap();
 await tap(p,/确认结束营业/);await loc(p,'home').waitFor();
}
const output=(p,file)=>p.screenshot({path:P.join(__dirname,file)});
const rounds=(p,i)=>p.getByTestId('qinghe-inquiry-option-'+'ABC'[i]);
(async()=>{
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--mute-audio']});
 try{
  for(const [W,H,touch] of [[390,844,true],[320,640,true],[852,393,true]].filter(([w])=>!process.env.QA_WIDTH||w===Number(process.env.QA_WIDTH))){
   const ctx=await b.newContext({viewport:{width:W,height:H},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
   const p=await ctx.newPage();p.setDefaultTimeout(8000);
   const errors=[];p.on('pageerror',e=>errors.push(String(e)));
   await p.goto(url);
   await loc(p,'title').waitFor();await tap(p,'开一家新医馆');
   await tap(p,/新建医馆/);await tap(p,'开馆');await tap(p,'开始接诊');
   await loc(p,'visit').waitFor();
   A.equal((await save(p)).draft.caseId,'clinic-qinghe');
   A.equal(await p.locator('[data-shared-clinic-frame="consultation"]').count(),1);
   A.equal(await p.locator('[data-shared-inquiry-round]').count(),1);
   await p.waitForFunction(()=>document.querySelector('.consult-portrait img')?.naturalWidth>0);
   if(W===390)await output(p,'original-w390.png');
   await rounds(p,0).tap();await p.getByTestId('qinghe-inquiry-outcome').waitFor();
   await tap(p,/下一轮/);
   console.log(W+'×'+H+' 初始原案、公共问诊框、下一轮通过');
   await ctx.close();

   const previous=await b.newContext({viewport:{width:W,height:H},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
   const q=await previous.newPage();q.setDefaultTimeout(8000);
   const failures=[],off=[];q.on('pageerror',e=>failures.push(String(e)));q.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))off.push(r.url());});
   await q.addInitScript(v=>{if(!localStorage.getItem('qa-seeded')){localStorage.setItem('qa-seeded','true');localStorage.setItem('qinghe-clinic-v1',JSON.stringify(v));}},zero);
   await q.goto(url);await loc(q,'home').waitFor();
   if(!legacy){await tap(q,/结束今日营业/);await shift(q);}
   const stop=process.env.QA_LAST?+process.env.QA_LAST:cases.at(-1).day;
   for(let day=start;day<=stop;day++){
    const waiting=cases.filter(c=>c.day===day);
    await tap(q,/人候诊，去接诊/);await loc(q,'queue').waitFor();
    A.equal(await q.locator('.patient-row').count(),waiting.length);
    for(let ci=0;ci<waiting.length;ci++){
     const c=waiting[ci];
     if(ci===0)await tap(q,new RegExp(c.name+' · 初诊'));
     await loc(q,'visit').waitFor();
     A.equal((await save(q)).draft.caseId,c.id);
     A.equal(await q.locator('[data-shared-clinic-frame="consultation"]').count(),1);
     await q.waitForFunction(()=>document.querySelector('.consult-portrait img')?.naturalWidth>0);
     if(c.urgent){
      const alert=q.getByRole('button',{name:/暂停问诊，立即求援/});
      A.equal(await q.locator('[data-shared-inquiry-round]').count(),0);
      const box=await alert.boundingBox();A.ok(box&&box.y+box.height<H,'urgent CTA must be visible on first screen '+JSON.stringify(box));
      if(W===852&&day===8)await output(q,'urgent-w852.png');
      await alert.tap();
      A.equal(await q.getByRole('button',{name:'确认收到交接回执'}).isDisabled(),true);
      await tap(q,c.handoff.at(-1).label);await tap(q,'确认收到交接回执');
     }else{
      if(W===390&&day===17&&ci===0)await output(q,'day17-visit-w390.png');
      for(let i=0;i<c.questions.length;i++){
       await rounds(q,i%3).tap();await q.getByTestId('qinghe-inquiry-outcome').waitFor();
       if(day===5&&ci===0&&i===0){
        await tap(q,'操作设置');await loc(q,'settings').waitFor();await tap(q,'保存并返回');await loc(q,'visit').waitFor();
        await q.getByRole('button',{name:'查看本次病案'}).tap();await loc(q,'evidence').waitFor();
        await tap(q,'返回接诊');await loc(q,'visit').waitFor();
        await q.reload();await loc(q,'visit').waitFor();
        A.equal((await save(q)).draft.storyProgress.read[0],0);
        A.equal(await q.getByTestId('qinghe-inquiry-outcome').count(),1);
       }
       await tap(q,i===c.questions.length-1?'下一步 · 核对依据':/下一轮/);
      }
      await loc(q,'diagnose').waitFor();
      A.equal(await q.locator('[data-shared-clinic-frame="decision"]').count(),1);
      if(c.evidence){
       if(Array.isArray(c.evidenceAccepted)){for(const i of c.evidenceAccepted)await tap(q,c.evidence[i].label);await tap(q,'核对这两条');}
       else await tap(q,c.evidence[c.evidenceAccepted].label);
      }
      await tap(q,'下一步 · 本次方案');await loc(q,'adjust').waitFor();
      A.equal(await q.locator('[data-shared-clinic-frame="plan"]').count(),1);
      if(day===5&&ci===0){await tap(q,c.options[(c.accepted+1)%3]);A.equal(await q.getByRole('button',{name:'确认方案 · 查看结果'}).isDisabled(),true);}
      await tap(q,c.options[c.accepted]);
      A.equal(await loc(q,'adjust').count(),1);
      A.equal((await save(q)).draft.storyProgress.confirmed,undefined);
      await tap(q,'确认方案 · 查看结果');
     }
     await loc(q,'settlement').waitFor();
     A.equal(await q.locator('[data-shared-clinic-frame="result"]').count(),1);
     const v=(await save(q)).visits.at(-1);A.equal(v.caseId,c.id);
     if(day===20&&ci===waiting.length-1){await q.getByRole('dialog',{name:'感谢你来医馆坐坐'}).waitFor();await q.keyboard.press('Escape');}

     A.equal(await q.getByRole('heading',{name:c.urgent?'已求援并收到交接回执':'当诊反馈 · 已归档'}).count(),1);
     A.equal(await q.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
     if(day===5&&ci===0){
      if(W===390)await output(q,'result-w390.png');
      await tap(q,'查看病案');await loc(q,'record').waitFor();await tap(q,'返回上一页');await loc(q,'settlement').waitFor();
     }
     if(ci+1<waiting.length)await tap(q,'接待下一位 · '+waiting[ci+1].name);
    }
    console.log(W+'×'+H+' 第'+day+'日共'+waiting.length+'案走通');
    if(day<stop){await tap(q,'结束今日营业');await shift(q);}
   }
   const end=await save(q);
   A.equal(end.day,stop);A.equal(end.visits.length,zero.visits.length+cases.filter(c=>c.day>=start&&c.day<=stop).length);
   A.deepEqual(end.visits.slice(0,zero.visits.length),zero.visits);A.equal(end.careTimeline.appointments.length,0);
   A.deepEqual(errors,[]);A.deepEqual(failures,[]);A.deepEqual(off,[]);
   await previous.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
