const {chromium}=require('../../node_modules/@playwright/test');const fs=require('node:fs');
(async()=>{const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try{
 const output=[];
 for(const kind of ['original','extension']){
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  p.setDefaultTimeout(7500);
  if(kind==='extension')await p.addInitScript(row=>localStorage.setItem('qinghe-clinic-v1',row),fs.readFileSync('qa/story-expansion/old-53-day5.json','utf8'));
  await p.goto('http://127.0.0.1:5385/');
  const tap=async n=>p.getByRole('button',{name:n,exact:typeof n==='string'}).last().tap();
  if(kind==='original'){await tap('开一家新医馆');await tap(/新建医馆/);await tap('开馆');await tap('开始接诊');}
  else{await tap(/人候诊，去接诊/);await tap(/周岚 · 初诊/);}
  await p.locator('[data-game-screen="'+(kind==='original'?'visit':'storyClinic')+'"]').waitFor();
  await p.screenshot({path:'qa/story-expansion/interaction-audit-'+kind+'.png'});
  output.push({kind,interaction:await p.locator('[data-game-screen]').evaluate(x=>({route:x.dataset.gameScreen,heading:[...x.querySelectorAll('h1,h2,h3')].map(z=>z.textContent),controls:[...x.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>({text:b.textContent,disabled:b.disabled})).slice(0,18),root:x.querySelector('.consultation,.story-clinic')?.className}))});
  await p.close();
 }
 fs.writeFileSync('qa/story-expansion/interaction-audit.json',JSON.stringify(output,null,2));console.log(output);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
