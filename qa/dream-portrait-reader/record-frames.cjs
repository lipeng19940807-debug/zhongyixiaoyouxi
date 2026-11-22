const FS=require('node:fs');
const {chromium}=require('../../node_modules/@playwright/test');
const base='http://127.0.0.1:5393/',old='http://127.0.0.1:5385/';
const dir='/tmp/tcm-test58-evidence';
const d=require('../story-expansion/old-53-day4.json'), y=require('./legacy-ye-parked.json');
const tap=(p,n)=>p.getByRole('button',{name:n,exact:typeof n==='string'}).first().tap();
const delay=(p,ms)=>p.waitForTimeout(ms);
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{
 async function clip(name,seed,url,use){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p=await c.newPage();p.setDefaultTimeout(12000);
  await p.addInitScript(v=>localStorage.setItem('qinghe-clinic-v1',JSON.stringify(v)),seed);await p.goto(url);
  const out=dir+'/capture-'+name;FS.mkdirSync(out,{recursive:true});
  let playing=true,num=0;
  const grab=(async()=>{while(playing){const start=Date.now();await p.screenshot({path:out+'/'+String(++num).padStart(4,'0')+'.jpg',type:'jpeg',quality:88});await new Promise(r=>setTimeout(r,Math.max(0,125-(Date.now()-start))));}})();
  try{await use(p);}finally{playing=false;await grab;await c.close();}
 }
 const chapter=(p,page)=>p.locator('[data-comic-page="'+(page-1)+'"]').evaluate(async i=>i.decode());
 await clip('comic',{...d,route:'masters'},base,async p=>{
  await delay(p,600);await tap(p,'阅读张仲景漫画');await chapter(p,1);await delay(p,1000);
  for(let i=2;i<=4;i++){await tap(p,'下一页');await chapter(p,i);await delay(p,i===4?2100:450);}
  await tap(p,'下一页');await chapter(p,5);await delay(p,650);await tap(p,'上一页');await chapter(p,4);await delay(p,1450);
 });
 await clip('queue-before',y,old,async p=>{await p.getByRole('button',{name:/叶晚舟 · 复诊/}).waitFor();await delay(p,2700);});
 await clip('queue-after',y,base,async p=>{
  await p.getByRole('button',{name:/周岚 · 初诊/}).waitFor();await delay(p,1800);
  await tap(p,/周岚 · 初诊/);await p.getByTestId('qinghe-inquiry-outcome').waitFor();await delay(p,1300);
  await tap(p,'返回上一页');await delay(p,1300);
 });
 await clip('ledger',{...d,route:'ledger'},base,async p=>{await p.getByRole('button',{name:/医馆改善.*功能待解锁/}).waitFor();await delay(p,2650);});
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
