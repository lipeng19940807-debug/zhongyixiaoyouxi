import {chromium} from 'playwright';

const base = 'http://127.0.0.1:5401/';
const browser = await chromium.launch({executablePath: '/Users/lipeng1/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell', args: ['--autoplay-policy=no-user-gesture-required']});
const page = await browser.newPage({viewport: {width: 430, height: 932}});
const media = [];
const errors = [];
page.on('request', r => {
  const u = r.url();
  if (/\.(mp3|wav)(\?|$)/.test(u)) media.push(u);
});
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));

await page.goto(base, {waitUntil: 'networkidle'});
await page.waitForTimeout(800);
console.log('TITLE1:', (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 300));

// Start new game
const start = page.getByRole('button', {name: /开一家新医馆|继续经营/});
if (await start.count()) await start.first().click();
await page.waitForTimeout(1200);
console.log('AFTER_START:', (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 300));

// Open settings via gear
const gear = page.locator('button[aria-label="操作设置"], .title-settings');
if (await gear.count()) await gear.first().click();
else console.log('NO GEAR');
await page.waitForTimeout(600);
const body2 = await page.locator('body').innerText();
console.log('SETTINGS_SCREEN:', body2.replace(/\n+/g, ' | ').slice(0, 400));

const soundSwitch = page.locator('[role="switch"][aria-label="背景音乐与操作音效"]');
console.log('SOUND_SWITCH count:', await soundSwitch.count(), 'checked:', await soundSwitch.count() ? await soundSwitch.first().getAttribute('aria-checked') : 'n/a');

// Toggle it on
if (await soundSwitch.count()) {
  await soundSwitch.first().click();
  await page.waitForTimeout(2500);
  console.log('AFTER_TOGGLE checked:', await soundSwitch.first().getAttribute('aria-checked'));
}
const state = await page.evaluate(() => {
  const C = window.AudioContext || window.webkitAudioContext;
  return {hasAudioContext: !!C, sampleRate: C ? new C().sampleRate : null};
});
console.log('AUDIOCONTEXT:', JSON.stringify(state));
console.log('MEDIA_REQUESTS:', media.length, media.slice(0, 20));
console.log('ERRORS:', errors.slice(0, 10));
await page.screenshot({path: '/tmp/tcm-settings.png'});
await browser.close();
