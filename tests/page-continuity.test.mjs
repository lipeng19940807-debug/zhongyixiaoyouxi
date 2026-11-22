import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const css=read('src/page-continuity.css'),prototype=read('src/Prototype.tsx');
const rules=[...css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([,selector,body])=>({selector:selector.trim(),body}));
const lookup=selector=>{const found=rules.find(rule=>rule.selector.split(',\n').includes(selector));assert.ok(found,'Missing selector: '+selector);return found.body;};
const paperScreens=['adjust','settlement','revisit','visit','diagnose','queue','settings','growth','saves','records','record','book','closeDay','ledger'];
const paperGroup='.clinic-app.clinic-app:is('+paperScreens.map(screen=>'[data-game-screen='+screen+']').join(',')+')';
// These assert source contracts only, not rendered safe-area or viewport QA.
test('三间房只在视口根层铺场景，背景不随内部阅读内容重复',()=>{
 for(const [screen,room] of [['masters','dream-lobby'],['library','study-room'],['inventory','pharmacy-room']]){
  const root=lookup(`.clinic-app[data-game-screen=${screen}]::before`);
  for(const declaration of ['display:block','position:absolute','inset:0','z-index:-1','pointer-events:none','background-image:var(--scenic-image)','background-size:cover','background-repeat:no-repeat'])assert.ok(root.includes(declaration),screen+': '+declaration);
  const body=lookup(`.clinic-app[data-game-screen=${screen}] .${room}`);
  for(const declaration of ['background:transparent','min-height:0','height:100%','overflow-y:auto'])assert.ok(body.includes(declaration));
  assert.match(lookup(`.clinic-app[data-game-screen=${screen}] .${room}>.${room}-scene`),/display:none/);
 }
 assert.match(read('src/prototype.css'),/\.clinic-app\{[^}]*isolation:isolate/);
});
test('纸面流程根背景贯穿物理安全区，不再显示旧房间伪元素',()=>{
 const group=paperGroup;
 assert.match(lookup(group),/background:linear-gradient\(to bottom,#245b4c 0,#245b4c var\(--ui-safe-top,0px\),#fbf3e2 var\(--ui-safe-top,0px\),#fbf3e2 100%\)/);
 assert.match(lookup(group+'::before'),/display:none/);
 assert.match(lookup(group+'::after'),/display:none/);
 assert.match(lookup(group+' .game-header'),/background:#245b4c/);
});
test('连续背景样式接入生产入口且只影响指定页面，不写存档或重定义安全区',()=>{
 assert.equal((prototype.match(/import '\.\/page-continuity\.css';/g)??[]).length,1);
 assert.match(prototype,/data-game-screen=\{route\}/);
 assert.match(prototype,/const CSS_ART=new URL\(ART,document\.baseURI\)\.href/);
 assert.match(prototype,/'--scenic-image':`url\("\$\{CSS_ART\}/);
 for(const rule of rules)assert.match(rule.selector,/^\.clinic-app(?:\[data-game-screen=|\.clinic-app:is\()/);
 assert.doesNotMatch(css,/!important|background-attachment|--ui-safe-top\s*:|--game-top\s*:|url\(/);
});

test('首页和案头研读根场景与本页图片一致，隐藏内部重复图片',()=>{
 for(const screen of ['home','read']){
  const root=lookup(`.clinic-app[data-game-screen=${screen}]::before`);
  for(const declaration of ['display:block','position:absolute','inset:0','z-index:-1','pointer-events:none','background-image:var(--scenic-image)','background-size:cover'])assert.ok(root.includes(declaration));
 }
 assert.match(lookup('.clinic-app[data-game-screen=home] .trainee-room'),/display:none/);
 assert.match(lookup('.clinic-app[data-game-screen=read] .reading-desk'),/background:transparent;min-height:0;height:100%;overflow-y:auto/);
 assert.match(lookup('.clinic-app[data-game-screen=read] .reading-desk>.study-room-scene'),/display:none/);
 assert.match(prototype,/route==='home'\?'clinic-interior\.webp'/);
 assert.match(prototype,/\['library','read','growth','book','closeDay','ledger'\]\.includes\(route\)\?'study-room-v2\.webp'/);
});
test('全部纸面页标题与图标保持浅色对比，特异性高于旧场景样式',()=>{
 assert.match(lookup(paperGroup+' .game-header'),/background:#245b4c/);
 assert.match(lookup(paperGroup+' .game-header h1'),/color:#fff3d6/);
 assert.match(lookup(paperGroup+' .game-header>.icon-button'),/color:#fff3d6;background:#ffffff12;border-color:#bad0b755/);
 const luminance=hex=>{const rgb=hex.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);return rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722;};
 assert.ok((luminance('fff3d6')+.05)/(luminance('245b4c')+.05)>=4.5,'Header text contrast at least 4.5:1');
 assert.ok(paperGroup.startsWith('.clinic-app.clinic-app:is('));
});
test('成长页移除68px重复窗景，仅保留固定标题和可伸缩正文两行',()=>{
 assert.match(lookup('.clinic-app[data-game-screen=growth] .growth-scene'),/grid-template-rows:auto minmax\(0,1fr\);background:#fbf3e2/);
 assert.match(lookup('.clinic-app[data-game-screen=growth] .growth-window'),/display:none/);
 assert.match(lookup('.clinic-app[data-game-screen=growth] .growth-header'),/background:#245b4c;border:0;box-shadow:none;color:#fff3d6;min-height:60px/);
 assert.match(lookup('.clinic-app[data-game-screen=growth] .growth-header h1'),/color:#fff3d6/);
 assert.match(lookup('.clinic-app[data-game-screen=growth] .growth-icon-button'),/color:#fff3d6;background:#ffffff12;border-color:#bad0b755/);
});

test('首发不再挂载旧来信或复诊页面，保留历史病案入口',()=>{
 assert.doesNotMatch(prototype,/case 'careDiary'|case 'patientMail'|<CareDiary |<PatientMail /);
 assert.match(read('src/game/ClinicHome.tsx'),/onRoute\('records'\).*历史病案/);
 assert.match(read('src/game/model.ts'),/\['careDiary','patientMail'\]\.includes\(g.route\)\)g.route='records'/);
});
