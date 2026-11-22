import { chromium } from 'playwright';
const exe='/Users/lipeng1/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const [VW,VH]=(process.env.VIEWPORT||'390x844').split('x').map(Number);
const ASK_MEAL=process.env.ASK_MEAL==='1';
const WRONG=process.env.WRONG_FORMULA==='1';
const LARGE=process.env.LARGE==='1';
const VIDEO=process.env.VIDEO==='1';
const label=process.env.LABEL||(ASK_MEAL?'positive':'mixed');
const out='/Users/lipeng1/Desktop/中医练习生/项目文档/评审/证据-诊脉成果-20261111';
const browser=await chromium.launch({executablePath:exe});
const ctx=await browser.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:2,isMobile:true,hasTouch:true,...(VIDEO?{recordVideo:{dir:out+'/video',size:{width:VW,height:VH}}}:{}),userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
const page=await ctx.newPage();
const video=VIDEO?page.video():null;
page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE ERROR:',m.text().slice(0,300));});
page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url());});
page.on('pageerror',e=>console.log('PAGEERROR:',e.message));
await page.goto('http://127.0.0.1:5219/',{waitUntil:'networkidle'});
let n=0;
async function snap(name,max=3000){n++;const f=`${out}/${label}-${String(n).padStart(2,'0')}-${name}.png`;await page.screenshot({path:f});console.log(`\n===== ${label} ${n} ${name} =====`);console.log((await page.locator('body').innerText()).slice(0,max));console.log('BUTTONS:',JSON.stringify(await page.locator('button').allInnerTexts()));return f;}
async function click(t,opts={}){const loc=page.getByRole('button',{name:t,exact:opts.exact??false});const c=await loc.count();if(!c)throw new Error('not found '+t);await loc.nth(opts.n??0).click();await page.waitForTimeout(opts.wait??550);}
async function spam(ms){const end=Date.now()+ms;let rounds=0;while(Date.now()<end){const pads=await page.locator('.paper-pad').count();if(!pads){await page.waitForTimeout(150);continue;}for(let k=0;k<pads;k++){const pad=page.locator('.paper-pad').nth(k);if(await pad.isVisible().catch(()=>false))await pad.click({force:true,timeout:800}).catch(()=>{});}rounds++;await page.waitForTimeout(90);}console.log('spam',rounds);}
function save(){return page.evaluate(()=>{try{return JSON.parse(localStorage.getItem('qinghe-clinic-v1')||'null')}catch{return null}});}
if(LARGE){await page.getByRole('button',{name:/设置/}).first().click();await page.waitForTimeout(400);await click('130%');await click('保存并返回');await page.waitForTimeout(400);}
await click('开一家新医馆');await click('新建医馆');await click('开馆');await click('开始接诊');
await click('从什么时候开始，怎样出现的？');await click('怕冷发热、出汗和体力怎么样？');await click('还有哪些不适，之前是否处理过？');
if(ASK_MEAL){await click('补问饭后变化');await page.waitForTimeout(400);await click('饭后什么时候开始胀？打嗝前后有什么变化？');await page.waitForTimeout(500);}
await click('下一步：观察患者并记录所见');
await click('使用部位列表圈选');await click('面色');await click('面色少华');await click('确认这处观察');
await click('继续观察剩余 1 处');await click('使用部位列表圈选');await click('神情');await click('神疲');await click('确认这处观察');
await click('核对记录 · 准备舌象');await click('确认收好 · 前往舌象');
await click('使用部位列表圈选');await click('舌苔');await click('苔薄白');await click('确认这处观察');
await click('继续观察剩余 1 处');await click('使用部位列表圈选');await click('舌质');await click('舌色偏淡');await click('确认这处观察');
await click('核对记录 · 准备切脉');await click('确认收好 · 前往切脉');
await click('开始采样');await click('知道了，开始采样');await spam(12000);await page.waitForTimeout(700);
await snap('pulse-result');
const beforeReload=await save();
await page.reload({waitUntil:'networkidle'});await page.waitForTimeout(500);
await snap('pulse-result-reload');
await page.evaluate(()=>{const el=document.querySelector('.pulse-result-scroll');if(el)el.scrollTop=el.scrollHeight;});await page.waitForTimeout(300);await snap('pulse-result-bottom');
const afterReload=await save();
console.log('reload same cash/visits/virtue?',beforeReload?.cash===afterReload?.cash,beforeReload?.visits?.length===afterReload?.visits?.length,beforeReload?.learning?.virtue===afterReload?.learning?.virtue);
await click('记入病历');
await snap('diagnosis-after-record');
// eight principles
await click('里',{exact:true});await click('下一组 · 寒热');await click('寒热不显',{exact:true});await click('下一组 · 虚实');await click('虚',{exact:true});await click('下一组 · 阴阳');await click('阴证',{exact:true});await click('下一步 · 证候与治法');
await click('脾胃气虚');await snap('pattern-after-select');await click('益气健脾');await click('下一步 · 选方与克数');
if(WRONG){await click('异功散');}else{await click('四君子汤');}
await click('选此方 · 去加减');
if(WRONG){await click('恢复基础方').catch(()=>{});}
await snap('formula');
await click('确认方案 · 查看推演');await page.waitForTimeout(700);
await snap('treatment-result');
await page.evaluate(()=>{const el=document.querySelector('.treatment-scroll');if(el)el.scrollTop=el.scrollHeight;});await page.waitForTimeout(350);await snap('treatment-result-bottom');
const atResult=await save();
// read-only reopen must keep rewards
await page.reload({waitUntil:'networkidle'});await page.waitForTimeout(500);
await snap('treatment-result-reload');
const afterResultReload=await save();
console.log('result reload same cash/visits/virtue?',atResult?.cash===afterResultReload?.cash,atResult?.visits?.length===afterResultReload?.visits?.length,atResult?.learning?.virtue===afterResultReload?.learning?.virtue);
await click('查看病历');await snap('record-from-treatment');
// return to settlement via the record action, then inspect the detailed review
await click('查看评分、病程与复诊');await snap('settlement-detail');
await page.reload({waitUntil:'networkidle'});await page.waitForTimeout(500);await snap('treatment-result-again');
const beforeNext=await save();
await click(await page.getByRole('button',{name:/安排下一时段|接待下一位|回诊所/}).first().innerText());await page.waitForTimeout(700);await snap('after-next');
const afterNext=await save();
console.log('next same cash/visits/virtue?',beforeNext?.cash===afterNext?.cash,beforeNext?.visits?.length===afterNext?.visits?.length,beforeNext?.learning?.virtue===afterNext?.learning?.virtue);
await ctx.close();
if(video){await video.saveAs(`${out}/${label}-flow.webm`);console.log('VIDEO',`${out}/${label}-flow.webm`);}
await browser.close();
