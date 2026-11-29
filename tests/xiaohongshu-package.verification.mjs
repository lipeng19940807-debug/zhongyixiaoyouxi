import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { chromium, webkit } from '@playwright/test';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const version = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8')).version;
const ZIP = resolve(ROOT, '../releases/xiaohongshu-20261128', `tcm-trainee-xiaohongshu-${version}.zip`);
const MAIN = 'qinghe-clinic-v1';
const BACKUP = `${MAIN}-backup`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; base-uri 'none'; object-src 'none'";
const output = await mkdtemp(join(tmpdir(), 'tcm-xhs-test-'));
execFileSync('unzip', ['-q', ZIP, '-d', output]);
const server = createServer(async (req, res) => {
 const path = new URL(req.url, 'http://localhost').pathname;
 if (!path.startsWith('/nested/tool/')) { res.writeHead(404).end(); return; }
 const relative = decodeURIComponent(path.slice('/nested/tool/'.length)) || 'index.html';
 try {
  const file = resolve(output, relative);
  if (!file.startsWith(output + sep)) { res.writeHead(404).end(); return; }
  const asset = await readFile(file);
  res.writeHead(200, { 'Content-Type': MIME[extname(relative)] ?? 'application/octet-stream', 'Content-Security-Policy': CSP });
  res.end(asset);
 } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const TOOL_URL = `http://127.0.0.1:${server.address().port}/nested/tool/`;

async function prepare(browser, options = {}) {
 const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
 const records = new Map(options.records);
 const state = { failRead: false, dropPrimary: false, failAfterWrite: false, browserStorageAccesses: 0, writes: 0 };
 const failures = [];
 const page = await context.newPage();
 page.setDefaultTimeout(8_000);
 page.on('pageerror', error => { failures.push(error.message); if (process.env.XHS_TEST_DEBUG) console.error(error.stack); });
 page.on('response', response => { if (!response.ok()) failures.push(`${response.status()}: ${response.url()}`); });
 page.on('console', message => { if (message.type() === 'error') { failures.push(message.text()); if (process.env.XHS_TEST_DEBUG) console.error(message.text()); } });
 await context.route('**/*', async route => {
  if (route.request().url().startsWith(TOOL_URL)) await route.continue();
  else { failures.push(`external request: ${route.request().url()}`); await route.abort(); }
 });
 await context.exposeBinding('deviceBridge', (_, method, args) => {
  if (method === 'forbidden') { state.browserStorageAccesses += 1; throw Error('browser storage disabled'); }
  if (method === 'getStorage') {
   if (state.failRead && args.key === MAIN) throw Error('host denied read');
   return { errMsg: 'getStorage:ok', data: records.get(args.key) ?? '' };
  }
  if (method === 'setStorage') {
   state.writes += 1;
   if (state.dropPrimary && args.key === MAIN) return { errMsg: 'setStorage:ok' };
   assert.doesNotThrow(() => JSON.parse(args.data));
   records.set(args.key, args.data);
   if (state.failAfterWrite && args.key === MAIN) throw Error('host response interrupted');
   return { errMsg: 'setStorage:ok' };
  }
  if (method === 'getStorageInfo') return { errMsg: 'getStorageInfo:ok', keys: Array.from(records.keys()) };
  if (method === 'removeStorage') { records.delete(args.key); return { errMsg: 'removeStorage:ok' }; }
  throw Error(method);
 });
 await context.addInitScript(({ legacy, version }) => {
  for (const capability of ['localStorage', 'indexedDB', 'sessionStorage']) {
   Object.defineProperty(window, capability, { configurable: true, get: () => { void deviceBridge('forbidden', {}).catch(() => {}); throw new Error('unavailable'); } });
  }
  if (legacy) {
   for (const property of ['ResizeObserver', 'structuredClone', 'visualViewport', 'requestIdleCallback']) Object.defineProperty(window, property, { configurable: true, writable: true, value: undefined });
   for (const [object, names] of [[Object, ['hasOwn','fromEntries']], [Array.prototype, ['at','flatMap']], [window.crypto, ['randomUUID']]]) {
    for (const name of names) Object.defineProperty(object, name, { configurable: true, writable: true, value: undefined });
   }
  }
  if (version === undefined) return;
  const miniTool = {
   getWindowInfo: async () => ({ errMsg: 'getWindowInfo:ok', windowWidth: 390, windowHeight: 844, safeArea: { top: 40 }, menuButtons: { capsule: { width: 87, bottom: 70 } } }),
  };
  for (const method of ['getStorage', 'setStorage', 'getStorageInfo', 'removeStorage']) miniTool[method] = args => deviceBridge(method, args);
  window.xhs = { launchOptions: { miniToolEnv: { buildVersion: version } }, miniTool };
 }, { legacy: options.legacy, version: 'version' in options ? options.version : 9550000 });
 return { page, context, records, state, failures };
}

function screen(page, route) {
 return page.locator(`[data-game-screen="${route}"]`).waitFor({ timeout: 8_000 });
}
async function openClinic(page) {
 await page.getByRole('button', { name: '开一家新医馆', exact: true }).click();
 await screen(page, 'saves');
 await page.getByTestId('clinic-save-new').click();
 await page.getByRole('button', { name: '开馆', exact: true }).click();
 await screen(page, 'comic');
}
async function visibleImages(page) {
 assert.ok(await page.locator('img:visible').count());
 await page.waitForFunction(() => Array.from(document.images).filter(image => image.getBoundingClientRect().width > 0 && image.loading !== 'lazy').every(image => image.complete && image.naturalWidth > 0));
}

for (const [name, engine, legacy] of [['Chromium legacy API simulation', chromium, true], ['WebKit', webkit, false]]) {
 test(`${name} starts, opens a clinic and reloads a verified first-visit checkpoint`, async () => {
  const browser = await engine.launch();
  try {
   const { page, context, records, state, failures } = await prepare(browser, { legacy });
   await page.goto(TOOL_URL);
   try { await screen(page, 'title'); } catch (error) { throw Error(`${await page.locator('body').innerText()}\n${failures.join('\n')}`, { cause: error }); }
   await visibleImages(page);
   await page.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue('--ui-safe-top').trim() === '76px');
   const frame = await page.locator('.game-safe-frame').boundingBox();
   assert.ok(frame && frame.height > 600 && frame.y >= 76);
   const blocked = await page.locator('h1').evaluate(element => ['contextmenu','selectstart','dragstart'].every(name => !element.dispatchEvent(new Event(name, { bubbles: true, cancelable: true }))));
   assert.equal(blocked, true);
   await openClinic(page);
   const first = JSON.parse(records.get(MAIN));
   assert.equal(first.route, 'comic');
   assert.equal(first.cash, 144);
   await page.getByRole('button', { name: '开始接诊', exact: true }).click();
   await page.waitForFunction(() => !['comic', 'title'].includes(document.querySelector('[data-game-screen]').dataset.gameScreen));
   await visibleImages(page);
   const raw = records.get(MAIN);
   const checkpoint = JSON.parse(raw);
   assert.equal(checkpoint.draft.caseId, 'clinic-qinghe');
   assert.equal(JSON.parse(records.get(BACKUP)).revision, first.revision);
   await page.reload();
   await page.waitForFunction(() => !['comic', 'title'].includes(document.querySelector('[data-game-screen]')?.dataset.gameScreen ?? 'title'));
   assert.equal(JSON.parse(records.get(MAIN)).draft.caseId, 'clinic-qinghe');
   assert.equal(JSON.parse(records.get(MAIN)).cash, 144);
   assert.equal(state.browserStorageAccesses, 0);
   assert.deepEqual(failures, []);
   await context.close();
  } finally { await browser.close(); }
 });
}

test('failed read blocks startup, silent drops preserve checkpoints and verified retries continue', async () => {
 const browser = await chromium.launch();
 try {
  const { page, records, state, failures } = await prepare(browser);
  state.failRead = true;
  await page.goto(TOOL_URL);
  await page.getByRole('button', { name: '重试', exact: true }).waitFor();
  assert.equal(state.writes, 0);
  state.failRead = false;
  await page.getByRole('button', { name: '重试', exact: true }).click();
  await openClinic(page);
  const first = records.get(MAIN);
  state.dropPrimary = true;
  await page.getByRole('button', { name: '开始接诊', exact: true }).click();
  await page.getByRole('heading', { name: '保存还没有完成' }).waitFor();
  assert.equal(records.get(MAIN), first);
  assert.equal(records.get(BACKUP), first);
  const pending = JSON.parse(await page.getByRole('textbox', { name: '医馆存档文本' }).inputValue());
  assert.equal(pending.draft.caseId, 'clinic-qinghe');
  state.dropPrimary = false;
  state.failAfterWrite = true;
  await page.getByRole('button', { name: '重试保存' }).click();
  await page.getByRole('heading', { name: '保存还没有完成' }).waitFor({ state: 'hidden' });
  assert.equal(JSON.parse(records.get(MAIN)).draft.caseId, 'clinic-qinghe');
  assert.equal(state.browserStorageAccesses, 0);
  assert.deepEqual(failures, []);
 } finally { await browser.close(); }
});

test('a high-progress H5 checkpoint imported as text retains the clinic and draft', async () => {
 const olderSave = await readFile(join(ROOT, 'qa/legacy-pulse70/tcm69-old-pulse-running.json'), 'utf8');
 const original = JSON.parse(olderSave);
 assert.ok(original.visits.length >= 20);
 const browser = await chromium.launch();
 try {
  const { page, records, state, failures } = await prepare(browser);
  await page.goto(TOOL_URL);
  await screen(page, 'title');
  await page.getByRole('button', { name: /设置/ }).click();
  await screen(page, 'settings');
  await page.getByRole('button', { name: '导入存档' }).click();
  await page.getByRole('textbox', { name: '粘贴医馆存档' }).fill(olderSave);
  await page.getByRole('button', { name: '校验存档' }).click();
  await page.getByRole('button', { name: '载入这份记录' }).click();
  await page.waitForFunction(() => document.querySelector('[data-game-screen]')?.getAttribute('data-game-screen') !== 'settings');
  const restored = JSON.parse(records.get(MAIN));
  for (const field of ['day', 'cash', 'xp']) assert.equal(restored[field], original[field]);
  for (const [material, amount] of Object.entries(original.stock)) assert.equal(restored.stock[material], amount);
  for (const [material, amount] of Object.entries(restored.stock)) if (!(material in original.stock)) assert.equal(amount, 0);
  assert.equal(restored.visits.length, original.visits.length);
  assert.equal(restored.draft.caseId, original.draft.caseId);
  await page.reload();
  await page.locator('[data-game-screen]').waitFor();
  assert.equal(JSON.parse(records.get(MAIN)).cash, original.cash);
  assert.equal(state.browserStorageAccesses, 0);
  assert.deepEqual(failures, []);
 } finally { await browser.close(); }
});

test('simultaneous touch lanes clear on cancellation and lift', async () => {
 const fixture = JSON.parse(await readFile(join(ROOT, 'qa/legacy-pulse70/original-qinghe-pulse.json'), 'utf8'));
 fixture.route = 'pulseReady';
 fixture.draft.pulseElapsed = 1;
 fixture.draft.pulseDifficulty = 'full';
 const browser = await chromium.launch();
 try {
  const { page, context, failures } = await prepare(browser, { records: [[MAIN, JSON.stringify(fixture)]] });
  await page.goto(TOOL_URL);
  await screen(page, 'pulseReady');
  await page.getByRole('button', { name: '继续采样', exact: true }).click();
  await screen(page, 'pulse');
  const pad = page.locator('.paper-pad');
  assert.equal(await pad.count(), 3);
  for (const i of [0, 1]) assert.equal(await pad.nth(i).evaluate(node => getComputedStyle(node).touchAction), 'none');
  const devtools = await context.newCDPSession(page);
  const touches = await Promise.all([0, 1].map(async i => {
   const box = await pad.nth(i).boundingBox();
   return { id: i + 1, x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
  }));
  await devtools.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touches });
  await page.waitForFunction(() => document.querySelectorAll('.paper-pad.pressed').length === 2);
  await devtools.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await page.waitForFunction(() => document.querySelectorAll('.paper-pad.pressed').length === 0);
  await devtools.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touches[0]] });
  await page.waitForFunction(() => document.querySelectorAll('.paper-pad.pressed').length === 1);
  await devtools.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => document.querySelectorAll('.paper-pad.pressed').length === 0);
  await page.getByRole('button', { name: '暂停切脉' }).click();
  await screen(page, 'pause');
  assert.deepEqual(failures, []);
 } finally { await browser.close(); }
});

test('images inside the atlas load in the clinic inventory', async () => {
 const fixture = JSON.parse(await readFile(join(ROOT, 'qa/legacy-pulse70/original-qinghe-pulse.json'), 'utf8'));
 fixture.route = 'inventory';
 const browser = await chromium.launch();
 try {
  const { page, failures } = await prepare(browser, { records: [[MAIN, JSON.stringify(fixture)]] });
  await page.goto(TOOL_URL);
  await screen(page, 'inventory');
  await page.getByRole('button', { name: '下一层药柜' }).click();
  await page.locator('.herb-drawers').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.images].some(img => img.src.startsWith('data:image/') && img.complete && img.naturalWidth > 40));
  const references = await page.evaluate(() => ({
   inventory: Object.keys(window.tcmImageAtlas).filter(name => name.startsWith('inventory/')).length,
   comic: Object.keys(window.tcmImageAtlas).filter(name => name.includes('-comic12/page-')).length,
   observation: Object.keys(window.tcmImageAtlas).filter(name => name.startsWith('observation-v2/')).length,
  }));
  assert.ok(references.inventory > 60 && references.comic > 75 && references.observation > 70);
  assert.deepEqual(failures, []);
 } finally { await browser.close(); }
});

test('unknown and outdated hosts show the appropriate startup state without any browser storage', async () => {
 const browser = await chromium.launch();
 try {
  for (const [version, message] of [[undefined, '请在小红书 App 内打开'], [9458000, '请将小红书更新到 9.46.0']]) {
   const { page, context, state } = await prepare(browser, { version });
   await page.goto(TOOL_URL);
   await page.getByText(message, { exact: false }).waitFor();
   assert.equal(state.writes, 0);
   assert.equal(state.browserStorageAccesses, 0);
   await context.close();
  }
 } finally { await browser.close(); }
});

test.after(async () => {
 await new Promise(done => server.close(done));
 await rm(output, { recursive: true, force: true });
});
