const {chromium}=require('../../node_modules/@playwright/test');const A=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try{
 for(const size of [[390,844],[320,640]]){
  const p=await b.newPage({viewport:{width:size[0],height:size[1]},hasTouch:true,isMobile:true});p.setDefaultTimeout(7000);
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(v=>localStorage.setItem('qinghe-clinic-v1',JSON.stringify(v)),require('./old-53-day4.json'));
  await p.goto('http://127.0.0.1:5385/');
  await p.locator('.room-books').tap();await p.getByRole('button',{name:'名医故事',exact:true}).tap();
  const cards=p.locator('.doctor-comic-card');
  A.equal(await cards.count(),7);
  await p.getByRole('button',{name:'阅读李可漫画'}).tap();
  await p.getByTestId('comic-page-image').waitFor();
  A.equal(await p.getByTestId('comic-page-position').innerText(),'1 / 12');
  const next=p.getByRole('button',{name:'下一页'});
  await next.tap();
  A.equal(await p.getByTestId('comic-page-position').innerText(),'2 / 12');
  await p.waitForFunction(()=>document.querySelector('[data-testid="comic-page-image"]')?.naturalWidth>0);
  await p.getByRole('button',{name:'上一页'}).tap();
  A.equal(await p.getByTestId('comic-page-position').innerText(),'1 / 12');
  await p.getByRole('button',{name:'返回名医故事目录'}).tap();A.equal(await cards.count(),7);
  A.deepEqual(errors,[]);
  console.log(size.join('×')+'：7个故事入口，李可原12页页码1→2→1及返回通过。');
  await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
