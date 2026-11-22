const {chromium}=require('../../node_modules/@playwright/test');const A=require('node:assert/strict');
const seed=require('../trial-day20/legacy-55-feedback.json');
const url=process.argv[2]||'http://127.0.0.1:5388/';
const clinicId='tcm-legacy-day20-learning-qa';
const shelf='tcm-doctor-comic-reading-v1:clinic:'+clinicId;
const li='li-ke-novel-comic12-v1';
const tap=(p,n)=>p.getByRole('button',{name:n,exact:typeof n==='string'}).first().tap();
const screen=(p,name)=>p.locator('[data-game-screen="'+name+'"]');
const read=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('qinghe-clinic-v1')));
const chapter=p=>p.getByTestId('comic-page-position').innerText();
const waitChapter=(p,i)=>p.getByTestId('comic-page-position').filter({hasText:new RegExp('^'+i+' / 12$')}).waitFor();
const issue=p=>p.waitForFunction(()=>{const img=document.querySelector('[data-testid="comic-page-image"]');return img?.complete&&img?.naturalWidth>0;});
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{
 for(const [W,H] of [[320,640],[390,844],[852,393]]){
  const cx=await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p=await cx.newPage();p.setDefaultTimeout(8500);
  const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(({shelf,seed,clinicId,li})=>{
   if(localStorage.getItem('qa-seeded'))return;localStorage.setItem('qa-seeded','1');
   localStorage.setItem('qinghe-clinic-v1',JSON.stringify({...seed,comicClinicId:clinicId}));
   localStorage.setItem(shelf,JSON.stringify({version:1,stories:{[li]:{page:2,visited:[0,1,2],choices:{},collected:false,seconds:15}}}));
  },{shelf,seed,clinicId,li});
  await p.goto(url);await screen(p,'home').waitFor();
  if(W===852)await tap(p,'研习');else await p.locator('.room-books').tap();await screen(p,'library').waitFor();
  A.equal((await read(p)).day,17);
  A.deepEqual((await read(p)).readUnits,seed.readUnits);
  A.deepEqual((await read(p)).learning,seed.learning);
  A.equal(await p.getByText('共 10 册 · 30 节').count(),1);
  await tap(p,'全部书目');A.equal(await p.getByRole('dialog').count(),1);
  await p.keyboard.press('Escape');await p.getByRole('dialog').waitFor({state:'hidden'});
  await tap(p,'名医故事');await screen(p,'masters').waitFor();
  const names=['李可','孙思邈','张仲景','岳美中','承淡安','皇甫谧','程莘农'];
  A.equal(await p.locator('.doctor-comic-card').count(),names.length);
  let total=0;
  for(const n of (W===320?names:['李可'])){
   await tap(p,'阅读'+n+'漫画');await issue(p);
   A.equal(await chapter(p),n==='李可'?'3 / 12':'1 / 12');
   if(W===320){
    if(n==='李可'){await tap(p,'上一页');await waitChapter(p,2);await issue(p);await tap(p,'上一页');await waitChapter(p,1);await issue(p);}
    const seen=new Set();
    for(let i=1;i<=12;i++){
     A.equal(await chapter(p),i+' / 12');await issue(p);
     seen.add(await p.getByTestId('comic-page-image').getAttribute('src'));
     if(i<12){await tap(p,'下一页');await waitChapter(p,i+1);}
    }
    A.equal(seen.size,12);total+=12;
   }
   await tap(p,'返回名医故事目录');
  }
  const saved=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),shelf);
  A.ok(saved.stories[li].visited.includes(2));
  await p.reload();await screen(p,'masters').waitFor();await tap(p,'阅读李可漫画');await issue(p);
  A.equal(await chapter(p),W===320?'12 / 12':'3 / 12');
  await tap(p,'返回名医故事目录');
  await tap(p,'返回医馆');await screen(p,'home').waitFor();
  if(W===852)await tap(p,'研习');else await p.locator('.room-books').tap();await screen(p,'library').waitFor();
  await tap(p,'返回医馆');await screen(p,'home').waitFor();
  A.deepEqual((await read(p)).readUnits,seed.readUnits);A.deepEqual(errs,[]);
  console.log(W+'×'+H+'：已完成书卷与感悟保留；书房、梦境、7篇入口；李可页签刷新持续'+(total?'；'+total+'页全解码':'；李可当前页解码'));
  await cx.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
