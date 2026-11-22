import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('src/game/TreatmentPlan.tsx');
const artSource=read('src/game/CareScene.tsx');
const css=read('src/treatment-redesign.css');
const scope='.clinic-app .care-scene .formula-select-board ';
// Static contract tests, not browser-layout assertions. Actual viewport QA remains required.
const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([,selector,body])=>({
 selector:selector.replace(/\/\*[\s\S]*?\*\//g,'').trim(),
 declarations:Object.fromEntries(body.split(';').filter(Boolean).map(value=>{
  const colon=value.indexOf(':');return [value.slice(0,colon).trim(),value.slice(colon+1).trim()];
 })),
}));
const rule=(suffix,index=0)=>{
 const found=rules.filter(r=>r.selector===scope+suffix)[index];
 assert.ok(found,'Missing selector: '+suffix);return found.declarations;
};

test('选方卡明确分为药图、可折行文案和选择状态三列',()=>{
 assert.match(source,/formula-candidate formula-option /);
 assert.match(source,/<FormulaArt id=\{option\.id\} recipe=\{option\.recipe\}\/>\s*<span className="formula-option-copy">[\s\S]*?<span className="formula-option-state"/);
 assert.equal(rule('.formula-option').display,'grid');
 assert.equal(rule('.formula-option')['grid-template-columns'],'64px minmax(0,1fr) 24px');
 assert.equal(rule('.formula-option-copy')['min-width'],'0');
 assert.equal(rule('.formula-option-state').width,'24px');
 assert.equal(rule('.formula-option-state>svg').width,'24px');
});

test('推荐与待比较只依据原医学门禁，徽签放文案区而非状态列',()=>{
 assert.match(source,/rec=recommended\.includes\(option\.id\),compare=tentative\.includes\(option\.id\)/);
 const meta=source.match(/<span className="formula-option-meta">([\s\S]*?)<small>/)?.[1];
 assert.ok(meta);
 assert.match(meta,/rec\?<em className="formula-option-badge">推荐<\/em>:compare\?<em className="formula-option-badge comparison">待比较<\/em>:null/);
 const state=source.match(/<span className="formula-option-state"[^>]*>([\s\S]*?)<\/span>/)?.[1];
 assert.ok(state);assert.doesNotMatch(state,/<em|推荐|待比较/);
 assert.match(source,/aria-pressed=\{picked\} onClick=\{\(\)=>update\(s=>chooseFormula\(s,option\.id,true\)\)\}/);
});

test('选方药图使用独立语义类，不继承调克数药图尺寸',()=>{
 const formula=artSource.slice(artSource.indexOf('export function FormulaArt'));
 assert.match(formula,/className="formula-option-art"/);
 assert.match(formula,/<MaterialArt id=\{h\} className="formula-option-herb" decorative/);
 assert.doesNotMatch(formula,/<HerbArt|care-herb-art|care-formula-art/);
 const doseRules=rules.filter(r=>r.selector.includes('.care-herb-art'));
 assert.equal(doseRules.length,2,'Default and narrow dose-art rules both remain scoped');
 for(const r of doseRules)assert.match(r.selector,/\.formula-adjust-board \.dose-list \.care-herb-select>\.care-herb-art$/);
});

test('三味药图尺寸真实容纳于64px图槽，无负边距或裁切补丁',()=>{
 const art=rule('.formula-option-art'),herb=rule('.formula-option-herb');
 assert.equal(art['grid-template-columns'],'repeat(2,30px)');
 assert.equal(art['grid-template-rows'],'repeat(2,28px)');
 const width=Number.parseFloat(herb.width),height=Number.parseFloat(herb.height),gap=Number.parseFloat(art.gap);
 assert.ok(width*2+gap<=Number.parseFloat(art.width));
 assert.ok(height*2+gap<=Number.parseFloat(art.height));
 assert.equal(rule('.formula-option-herb:nth-child(3)')['grid-column'],'1 / -1');
 assert.equal(herb.margin,'0');
 assert.equal(herb['object-fit'],'contain');
 assert.equal(rule('.formula-option-herb>img')['object-fit'],'contain');
 for(const r of rules.filter(r=>r.selector.includes('.formula-option'))){
  for(const [key,value] of Object.entries(r.declarations)){
   if(key.startsWith('margin'))assert.doesNotMatch(value,/-\d/);
   if(key.startsWith('overflow'))assert.notEqual(value,'hidden');
  }
 }
});

test('一味与两味图组仍在自身槽内居中，绝不复活旧69px溢出布局',()=>{
 const art=rule('.formula-option-art'),single=rule('.formula-option-herb:only-child');
 assert.ok(Number.parseFloat(single.width)<=Number.parseFloat(art.width));
 assert.ok(Number.parseFloat(single.height)<=Number.parseFloat(art.height));
 assert.equal(single['grid-column'],'1 / -1');
 assert.equal(single['grid-row'],'1 / -1');
 assert.equal(rule('.formula-option-art[data-herb-count="2"]>.formula-option-herb')['grid-row'],'1 / -1');
 assert.match(artSource,/data-herb-count=\{herbs\.length\}/);
});

test('320/390/430窄屏与130%大字保留可折行文字槽，不用省略号遮住方名',()=>{
 const normal=rule('.formula-option'),narrow=rule('.formula-option',1);
 for(const viewport of [320,390,430]){
  const card=viewport<=350?narrow:normal,boardPadding=viewport<=350?12:16;
  const horizontalPadding=Number.parseFloat(card.padding.split(' ')[1]);
  const textWidth=viewport-2*boardPadding-4-2*horizontalPadding-64-24-2*Number.parseFloat(card.gap);
  for(const scale of [1,1.3])assert.ok(textWidth>(viewport<=350?19:21)*scale*3,`${viewport}px/${scale}: ${textWidth}px text slot`);
 }
 const name=rule('.formula-option-name');
 assert.match(name['font-size'],/var\(--game-font-scale,1\)/);
 assert.match(rule('.formula-option-name',1)['font-size'],/var\(--game-font-scale,1\)/);
 assert.equal(name['white-space'],'normal');
 assert.equal(name['overflow-wrap'],'anywhere');
 assert.equal(rule('.formula-option-meta')['flex-wrap'],'wrap');
 assert.equal(rule('.formula-option-meta>small')['min-width'],'0');
 assert.doesNotMatch(css,/text-overflow:\s*ellipsis/);
});

test('DEV复现可以指定真实病例，灵动岛与宿主胶囊叠加，不写玩家存档',()=>{
 const fixture=read('src/qa/CareScenes.tsx'),safe=read('src/qa/SafePreview.tsx');
 assert.match(fixture,/query\.get\('case'\)/);
 assert.match(fixture,/requestedCaseFixture\(\)\?\?fixture\(\)/);
 assert.match(fixture,/if\(import\.meta\.env\.DEV\)createRoot/);
 assert.doesNotMatch(fixture,/localStorage\s*\.\s*(?:getItem|setItem|removeItem|clear)\s*\(|saveGame\s*\(/);
 assert.match(safe,/host=query\.get\('host'\)==='1'/);
 assert.match(safe,/tapHost:host/);
 assert.match(safe,/profile==='island'\?59/);
});

test('处方板取消结案纸张 max-width/auto 居中限制，铺满画布不缩窄',()=>{
 const board=rules.find(r=>r.selector==='.clinic-app .care-scene .care-board.treatment-paper');
 assert.ok(board);
 assert.equal(board.declarations.width,'100%');
 assert.equal(board.declarations['max-width'],'none');
 assert.equal(board.declarations.margin,'0');
 const herbSpan=rules.find(r=>r.selector==='.clinic-app .care-scene .care-board.treatment-paper .care-herb-select>span');
 assert.equal(herbSpan?.declarations['min-width'],'0');
});
