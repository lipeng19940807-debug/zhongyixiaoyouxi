const {chromium}=require('../../node_modules/@playwright/test'),A=require('node:assert/strict'),P=require('node:path');
const seed=require('../story-expansion/old-53-day4.json'), names=['李可','孙思邈','张仲景','岳美中','承淡安','皇甫谧','程莘农'];
const url=process.argv[2]||'http://127.0.0.1:5393/';
const tap=(p,n)=>p.getByRole('button',{name:n,exact:true}).first().tap();
const pageAt=(p,pos)=>p.getByTestId('comic-page-position').filter({hasText:new RegExp('^'+pos+' / 12$')}).waitFor();
const ready=(p,pos)=>p.locator('[data-testid=comic-page-image][data-comic-page="'+(pos-1)+'"]').evaluate(async im=>{await im.decode();return im.naturalWidth>0;});
async function swipe(cdp,x,y,dx,dy){
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
 for(let i=1;i<=7;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/7,y:y+dy*i/7,id:1}]});}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{
 for(const [W,H] of [[320,640],[390,844],[430,932],[852,393]]){
  const cx=await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p=await cx.newPage();p.setDefaultTimeout(14000);
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(v=>{if(!localStorage.getItem('qa-sample')){localStorage.setItem('qa-sample','1');localStorage.setItem('qinghe-clinic-v1',JSON.stringify({...v,route:'home'}));}},seed);
  await p.goto(url);if(W===852)await tap(p,'研习');else await p.locator('.room-books').tap();await tap(p,'名医故事');
  let n=0;
  for(const name of (W===320?names:['张仲景','孙思邈'])){
   await tap(p,'阅读'+name+'漫画');await pageAt(p,1);A.ok(await ready(p,1));
   A.equal(await p.getByRole('button',{name:/放大/}).count(),0);
   for(let j=1;j<=(W===320?12:4);j++){
    await pageAt(p,j);A.ok(await ready(p,j));
    const dims=await p.locator('[data-testid=comic-page-image]').evaluate(i=>{
     const z=i.getBoundingClientRect(),b=document.querySelector('.comic-fixed-navigation').getBoundingClientRect();
     const v=getComputedStyle(i);const h=Math.min(z.height,z.width*i.naturalHeight/i.naturalWidth);return {top:z.top,h,navY:b.top,navBottom:b.bottom,fit:v.objectFit,screen:innerHeight};
    });A.ok(dims.fit==='contain'&&dims.top>=0&&dims.top+dims.h<=dims.navY+1&&dims.navBottom<=dims.screen+1,JSON.stringify(dims));
    if(W===320&&name==='张仲景'&&j===4)await p.screenshot({path:P.join(__dirname,'zhang-page4-fit-w320.png')});
    if(j<(W===320?12:4))await tap(p,'下一页');
    n++;
   }
   if(W===390&&name==='张仲景'){
    const cdp=await cx.newCDPSession(p);await swipe(cdp,280,220,-142,5);await pageAt(p,5);A.ok(await ready(p,5));
    await swipe(cdp,170,220,114,0);await pageAt(p,4);A.ok(await ready(p,4));
    await swipe(cdp,180,250,10,-118);await pageAt(p,4);
   }
   await tap(p,'返回名医故事目录');
  }
  A.deepEqual(errors,[]);console.log(W+'×'+H+' '+n+'页真解码、原图contain、导航可见；张仲景/孙思邈可打开。');
  await cx.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
