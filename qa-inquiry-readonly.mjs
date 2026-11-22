import { chromium } from 'playwright';
const exe='/Users/lipeng1/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe});
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
const page=await ctx.newPage();
await page.goto('http://127.0.0.1:5219/',{waitUntil:'networkidle'});
const out='/Users/lipeng1/Desktop/中医练习生/项目文档/评审/证据-问诊只读-20261111';
let n=0;
async function snap(name){n++;const f=`${out}/${String(n).padStart(2,'0')}-${name}.png`;await page.screenshot({path:f});console.log(`\n===== ${n} ${name} =====\n`+(await page.locator('body').innerText()).slice(0,2200));console.log('BUTTONS',JSON.stringify(await page.locator('button').allInnerTexts()));}
async function click(t,opts={}){const loc=page.getByRole('button',{name:t,exact:opts.exact??false});if(!await loc.count())throw new Error('not found '+t);await loc.nth(opts.n??0).click();await page.waitForTimeout(opts.wait??600);}
await click('开一家新医馆');await click('新建医馆');await click('开馆');await click('开始接诊');
await snap('initial');
await click('能只说说现在有多不舒服吗？');
await snap('wrong-option');
await click('从什么时候开始，怎样出现的？');
await snap('correct-option');
await browser.close();
