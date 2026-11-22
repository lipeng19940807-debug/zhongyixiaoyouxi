const {chromium}=require('../../node_modules/@playwright/test'),A=require('node:assert/strict'),P=require('node:path');
const cases=require('../../src/game/story-clinic-data.json'),url='http://127.0.0.1:5394/';
const candidates=['story-xu-zhao','story-lin-xiaokui','story-meng-lu','story-shen-yanlan'];
const loc=(p,k)=>p.locator('[data-game-screen="'+k+'"]');
const tap=(p,n)=>p.getByRole('button',{name:n,exact:typeof n==='string'}).last().tap();
const model=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('qinghe-clinic-v1')));
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{
 await Promise.all(candidates.filter(c=>!process.env.CASE_ONLY||c===process.env.CASE_ONLY).map(async (id)=>{
  const [W,H]=id==='story-lin-xiaokui'?[320,640]:id==='story-shen-yanlan'?[430,932]:[390,844];
  const seed=require('./pre-'+id+'.json'),c=cases.find(x=>x.id===id),ctx=await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p=await ctx.newPage();p.setDefaultTimeout(18000);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(v=>{if(!localStorage.getItem('qa-exam-seeded')){localStorage.setItem('qa-exam-seeded','1');localStorage.setItem('qinghe-clinic-v1',JSON.stringify(v));}},seed);
  await p.goto(url);await tap(p,new RegExp(c.name+' · 初诊'));await loc(p,'visit').waitFor();
  for(let i=0;i<c.questions.length;i++){
   const options=p.locator('.qinghe-inquiry-options button'),heading=await p.locator('#qinghe-round-title').textContent(),titles=await options.allTextContents();
   A.equal(titles.length,3);A.ok(titles.every(x=>!x.includes('先不核对')&&!x.includes('直接填成已确认')&&x.slice(1)!==heading));
   if(id==='story-xu-zhao'&&i===1){
    await p.screenshot({path:P.join(__dirname,'xu-natural-questions.png')});
    await options.nth(0).tap();await p.getByTestId('qinghe-inquiry-outcome').waitFor();
    const answer=await p.locator('.qinghe-inquiry-reply p').textContent();A.notEqual(answer,c.questions[i].answer);
    A.deepEqual((await model(p)).draft.storyProgress.partial,[1]);await p.reload();
    await tap(p,'再补问一句');await p.getByText(c.questions[i].answer,{exact:true}).waitFor();
   }else await options.nth(i%3).tap();
   await tap(p,i===c.questions.length-1?'下一步 · 观察患者':/下一轮/);
  }
  await loc(p,'observe').waitFor();
  A.ok(await p.getByTestId('story-observation-sources').isVisible());
  await p.getByText('舌象未采集',{exact:true}).waitFor();
  await p.waitForFunction(()=>document.querySelector('.observe-plane img')?.naturalWidth>0);
  const stage=p.locator('.observe-stage'),box=await stage.boundingBox();
  const target=await stage.evaluate(el=>{const r=el.getBoundingClientRect();return [0.82,0.74,0.68,0.60,0.55,0.46].find(y=>{const actual=document.elementFromPoint(r.left+r.width*.51,r.top+r.height*y);return actual?.closest('.observe-stage')===el&&!actual?.closest('button');});});
  A.ok(target,'visible interactive canvas');
  await stage.tap({position:{x:Math.floor(box.width*.51),y:Math.floor(box.height*target)}});
  await tap(p,'暂不确定');await tap(p,'确认这处观察');
  await p.getByRole('button',{name:'记录所见 · 准备切脉',exact:true}).waitFor();
  if(id==='story-xu-zhao'){
   await p.reload();await loc(p,'observe').waitFor();
   await p.getByRole('button',{name:'记录所见 · 准备切脉',exact:true}).waitFor();
   await p.screenshot({path:P.join(__dirname,'xu-real-observe.png')});
  }
  await tap(p,'记录所见 · 准备切脉');
  await loc(p,'pulseReady').waitFor();A.equal((await model(p)).draft.storyProgress.observation,'marked');
  if(!seed.settings.pulseAssist)await p.getByRole('switch',{name:/稳定观察/}).tap();
  await tap(p,'开始采样');await loc(p,'pulse').waitFor();
  const start=p.getByRole('button',{name:'知道了，开始采样',exact:true});
  if(await start.isVisible())await start.tap();
  await p.locator('.pulse-score[data-countdown=false]').waitFor();
  if(id==='story-xu-zhao')await p.screenshot({path:P.join(__dirname,'xu-real-pulse-runtime.png')});
  const seen=new Set(),limit=Date.now()+6600;
  while(Date.now()<limit&&await loc(p,'pulse').count()){
   const find=await p.locator('.paper-note').evaluateAll(ns=>ns.filter(x=>Math.abs(parseFloat(x.style.top)-75)<6).map(x=>[x.dataset.noteId,x.parentElement.className.match(/lane-([0-2])/)[1]]));
   for(const [note,lane] of find)if(!seen.has(note)){
    seen.add(note);const pad=p.locator('.paper-pad.lane-'+lane);
    if(await pad.isVisible())await pad.tap();
   }
   await p.waitForTimeout(36);
  }
  await p.getByTestId('story-pulse-result').waitFor();
  const sampled=(await model(p)).draft.storyProgress.pulseSegments;
  A.ok(Number.isInteger(sampled)&&sampled>=1&&sampled<=9,id+' result '+sampled);
  A.equal(await p.locator('[data-dimension]').count(),0);
  await p.getByText(/本例没有可核对的脉象/).waitFor();
  if(id==='story-xu-zhao')await p.screenshot({path:P.join(__dirname,'xu-pulse-no-unsupported-evidence.png')});
  await tap(p,'记下缺口 · 核对依据');await loc(p,'diagnose').waitFor();
  if(c.evidence){
   for(const i of [].concat(c.evidenceAccepted))await tap(p,c.evidence[i].label);
   if(c.evidenceMode==='pair')await tap(p,'核对这两条');
  }
  await tap(p,'下一步 · 本次方案');await loc(p,'adjust').waitFor();
  await tap(p,c.options[c.accepted]);await tap(p,'确认方案 · 查看结果');
  await loc(p,'settlement').waitFor();const v=(await model(p)).visits.at(-1);
  A.equal(v.caseId,id);A.equal(v.directResult,true);A.equal(v.formula,'');A.equal(v.storyProgress.pulseSegments,sampled);
  A.ok(v.observationMarks.length>=1);A.ok(!v.clues.some(x=>x.id==='pulse'));A.deepEqual(errors,[]);
  console.log(c.name+' '+W+'×'+H+' 真问答→圈选→脉台触控('+sampled+'/9)→缺口→判断→结案');
  await ctx.close();
 })).catch(e=>{console.error(e);throw e;});
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
