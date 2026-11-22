import { chromium } from 'playwright';
const exe='/Users/lipeng1/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const [VW,VH]=(process.env.VIEWPORT||'390x844').split('x').map(Number);
const tag=process.env.TAG||'pulse';
const browser=await chromium.launch({executablePath:exe});
const ctx=await browser.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
const page=await ctx.newPage();
page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE ERROR:',m.text().slice(0,300));});
page.on('pageerror',e=>console.log('PAGEERROR:',e.message));
await page.goto('http://127.0.0.1:5219/',{waitUntil:'networkidle'});
const out='/Users/lipeng1/Desktop/中医练习生/项目文档/评审/证据-诊脉成果-20261111';
let n=0;
async function snap(name){n++;const f=`${out}/${tag}-${String(n).padStart(2,'0')}-${name}.png`;await page.screenshot({path:f});console.log(`\n===== ${tag} ${n} ${name} =====\n`+(await page.locator('body').innerText()).slice(0,1800));console.log('BUTTONS',JSON.stringify(await page.locator('button').allInnerTexts()));}
async function click(t,opts={}){const loc=page.getByRole('button',{name:t,exact:opts.exact??false});const c=await loc.count();if(!c)throw new Error('not found '+t);await loc.nth(opts.n??0).click();await page.waitForTimeout(opts.wait??500);}
async function spam(ms){const end=Date.now()+ms;while(Date.now()<end){const pads=await page.locator('.paper-pad').count();if(!pads){await page.waitForTimeout(120);continue;}for(let k=0;k<pads;k++){const pad=page.locator('.paper-pad').nth(k);if(await pad.isVisible().catch(()=>false))await pad.click({force:true,timeout:700}).catch(()=>{});}await page.waitForTimeout(80);}}
function save(){return page.evaluate(()=>JSON.parse(localStorage.getItem('qinghe-clinic-v1')||'null'));}
await click('开一家新医馆');await click('新建医馆');await click('开馆');await click('开始接诊');
await click('从什么时候开始，怎样出现的？');await click('怕冷发热、出汗和体力怎么样？');await click('还有哪些不适，之前是否处理过？');
await click('补问饭后变化');await page.waitForTimeout(300);await click('饭后什么时候开始胀？打嗝前后有什么变化？');
await click('下一步：观察患者并记录所见');
await click('使用部位列表圈选');await click('面色');await click('面色少华');await click('确认这处观察');
await click('继续观察剩余 1 处');await click('使用部位列表圈选');await click('神情');await click('神疲');await click('确认这处观察');
await click('核对记录 · 准备舌象');await click('确认收好 · 前往舌象');
await click('使用部位列表圈选');await click('舌苔');await click('苔薄白');await click('确认这处观察');
await click('继续观察剩余 1 处');await click('使用部位列表圈选');await click('舌质');await click('舌色偏淡');await click('确认这处观察');
await click('核对记录 · 准备切脉');await click('确认收好 · 前往切脉');
await click('开始采样');await click('知道了，开始采样');await spam(12000);await page.waitForTimeout(600);
await snap('result');
await page.evaluate(()=>{const el=document.querySelector('.pulse-result-scroll');if(el)el.scrollTop=el.scrollHeight;});await page.waitForTimeout(300);await snap('result-bottom');
// Return to visit, then reopen the result from the same draft by reloading at the saved route.
await click('重新诊脉');await page.waitForTimeout(500);await snap('retry-pulse');
console.log('retry has pulse pads',await page.locator('.paper-pad').count());
await spam(12000);await page.waitForTimeout(600);await snap('retry-result');
await click('返回本次接诊');await snap('back-to-visit');
const backSave=await save();console.log('back route/draft',backSave?.route,!!backSave?.draft,'pulseCompleted',backSave?.draft?.pulseCompleted,'visits',backSave?.visits?.length);
await page.getByText('检查与回听（可选）').click();await page.waitForTimeout(300);
await click('切诊已完成 · 查看采样记录');await page.waitForTimeout(300);await click('查看已完成的采样');await snap('reopen-result');
// Double activation must not duplicate the pulse clue or create a visit.
await page.evaluate(()=>{const button=[...document.querySelectorAll('button')].find(b=>b.textContent?.includes('记入病历'));button?.click();button?.click();});
await page.waitForTimeout(700);await snap('after-double-record');
const afterRecord=await save();
console.log('after record route',afterRecord?.route,'visits',afterRecord?.visits?.length,'pulse clues',afterRecord?.draft?.clues?.filter(c=>c.id==='pulse').length);
await page.reload({waitUntil:'networkidle'});await page.waitForTimeout(500);await snap('diagnosis-reload');
const reopened=await save();console.log('reload route',reopened?.route,'visits',reopened?.visits?.length,'pulse clues',reopened?.draft?.clues?.filter(c=>c.id==='pulse').length);
await browser.close();
