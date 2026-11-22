import { chromium } from 'playwright';
const exe='/Users/lipeng1/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const [VW,VH]=(process.env.VIEWPORT||'390x844').split('x').map(Number);
const browser=await chromium.launch({executablePath:exe});
const ctx=await browser.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
const page=await ctx.newPage();
page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE ERROR:',m.text().slice(0,300));});
page.on('pageerror',e=>console.log('PAGEERROR:',e.message));
await page.goto('http://127.0.0.1:5219/',{waitUntil:'networkidle'});
const out='/Users/lipeng1/Desktop/中医练习生/项目文档/评审/证据-诊脉成果-20261111';
let n=0;
async function snap(label,max=2600){n++;const file=`${out}/${String(n).padStart(2,'0')}-${label}.png`;await page.screenshot({path:file});console.log(`\n===== ${n} ${label} =====`);console.log((await page.locator('body').innerText()).slice(0,max));console.log('BUTTONS:',JSON.stringify(await page.locator('button').allInnerTexts()));return file;}
async function click(t,opts={}){const loc=page.getByRole('button',{name:t,exact:opts.exact??false});const c=await loc.count();console.log('click',JSON.stringify(t),'count',c);if(!c)throw new Error('not found '+t);await loc.nth(opts.n??0).click();await page.waitForTimeout(opts.wait??600);}
async function spam(ms){const end=Date.now()+ms;let rounds=0;while(Date.now()<end){const pads=await page.locator('.paper-pad').count();if(!pads){await page.waitForTimeout(200);continue;}for(let k=0;k<pads;k++){const pad=page.locator('.paper-pad').nth(k);if(await pad.isVisible().catch(()=>false))await pad.click({force:true,timeout:800}).catch(()=>{});}rounds++;await page.waitForTimeout(100);}console.log('spam rounds',rounds);}
await click('开一家新医馆');await click('新建医馆');await click('开馆');await click('开始接诊');
await click('从什么时候开始，怎样出现的？');await click('怕冷发热、出汗和体力怎么样？');await click('还有哪些不适，之前是否处理过？');
await click('下一步：观察患者并记录所见');
await click('使用部位列表圈选');await click('面色');await click('面色少华');await click('确认这处观察');
await click('继续观察剩余 1 处');await click('使用部位列表圈选');await click('神情');await click('神疲');await click('确认这处观察');
await click('核对记录 · 准备舌象');await click('确认收好 · 前往舌象');
await click('使用部位列表圈选');await click('舌苔');await click('苔薄白');await click('确认这处观察');
await click('继续观察剩余 1 处');await click('使用部位列表圈选');await click('舌质');await click('舌色偏淡');await click('确认这处观察');
await click('核对记录 · 准备切脉');await click('确认收好 · 前往切脉');
await click('开始采样');await click('知道了，开始采样');await spam(12500);
await page.waitForTimeout(800);
await snap('pulse-result-390');
await browser.close();
