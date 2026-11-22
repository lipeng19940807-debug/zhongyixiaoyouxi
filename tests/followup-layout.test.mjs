import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('src/game/FollowupReview.tsx');
const css=read('src/followup-review.css');

test('复诊只有连续纸面和一个滚动面，不再把阅读内容压到人物或书页背景上',()=>{
 assert.match(source,/className="followup-review followup-paper-screen"/);
 assert.equal((source.match(/className="followup-paper"/g)??[]).length,1);
 assert.match(source,/className="followup-avatar" src=\{ART\+c\.info\.portrait\}/);
 assert.doesNotMatch(source,/followup-portrait|comparison-book|comparison-columns|learning-paper|room-title/);
 assert.equal((css.match(/overflow-y:\s*auto/g)??[]).length,1);
 assert.doesNotMatch(css,/url\(|background-attachment|position:\s*(?:absolute|fixed)/);
 assert.match(css,/\.followup-paper\{[^}]*background:#fbf3e2/);
 assert.match(css,/\.followup-header\{[^}]*background:#245b4c/);
});

test('阅读顺序是逐项比较、当前问询、判断，问诊计数与问题在同一区',()=>{
 const comparison=source.indexOf('className="followup-section followup-comparison"');
 const inquiry=source.indexOf('className="followup-section followup-inquiry"');
 const judgment=source.indexOf('className="followup-section followup-judgment"');
 assert.ok(comparison>=0&&comparison<inquiry&&inquiry<judgment);
 const inquiryMarkup=source.slice(inquiry,judgment);
 assert.match(inquiryMarkup,/<InquiryMeter progress=\{progress\}\/>/);
 assert.match(inquiryMarkup,/<InquiryChoices key=\{d\.id\} game=\{game\} progress=\{progress\} update=\{onChange\}\/>/);
 assert.match(css,/\.inquiry-meter\{position:static/);
});

test('每项上次和本次成对呈现，保留上轮复诊的真实after作为这轮before',()=>{
 assert.match(source,/before:previousCase\?\.revisit\?\.comparisons\.find\(old=>old\.label===item\.label\)\?\.after\?\?item\.before/);
 assert.match(source,/comparisons\.map\(item=><article className="followup-comparison-item" key=\{item\.label\}>/);
 assert.match(source,/<h3>\{item\.label\}<\/h3>\s*<div className="followup-comparison-pair">/);
 assert.match(source,/className="followup-before"><small>上次<\/small><p>\{item\.before\}<\/p>/);
 assert.match(source,/className="followup-current"><small>本次<\/small><p>\{item\.after\}<\/p>/);
 assert.match(css,/\.followup-comparison-pair\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
 assert.match(css,/@media\(max-width:350px\)[\s\S]*?\.followup-comparison-pair\{grid-template-columns:minmax\(0,1fr\)/);
});

test('旧评分、首次错误与漏采只折叠，不删除、改分或当成新的当前事实',()=>{
 const start=source.indexOf('previous?.diagnosticRun&&<details className="followup-prior-record"');
 const end=source.indexOf('</details>',start);
 assert.ok(start>=0&&end>start);
 const history=source.slice(start,end);
 assert.doesNotMatch(history,/\bopen(?:=|\s|>)/);
 assert.match(history,/previous\.settlementReport\?\.total\?\?'未评分'/);
 assert.match(history,/pulseSamplingResult\(previous\.diagnosticRun\.pulse\.latest\.hits\)\.score/);
 assert.match(history,/previous\.diagnosticRun\.pulse\.latest\.hits\}\/9 段/);
 assert.match(history,/filter\(m=>m\.status!=='matched'\)/);
 assert.match(history,/m\.feature\|\|'暂不确定'/);
 assert.match(history,/本次调整另计，上次得分保留/);
 assert.match(history,/不用把上次的选择改成标准答案/);
 assert.doesNotMatch(source,/previous\.(?:settlementReport|diagnosticRun|clinical|observationMarks)\s*=/);
});

test('唐晚晴初诊判断和已问出的三日记录仍保留，不自动记录问答',()=>{
 assert.match(source,/const recheck=d\.caseId===DIGEST_RECHECK_CASE/);
 assert.match(source,/progress\.questions\.find\(q=>q\.id==='digest'&&q\.recorded\)/);
 assert.match(source,/recheck&&prior&&<aside className="followup-recheck-note"/);
 assert.match(source,/recheck&&diary&&<section className="followup-diary"><h3>三天饭后记录<\/h3><p>\{diary\.answer\}<\/p>/);
 assert.doesNotMatch(source,/\b(?:ask|addClue|finishDiagnosticPulse|commitVisit|saveGame)\s*\(/);
});

test('三种判断仍只写followupOutcome，继续门禁和三个原导航不变',()=>{
 assert.match(source,/const select=\(choice:FollowupOutcome\)=>onChange\(g=>\(\{\.\.\.g,draft:\{\.\.\.g\.draft!,followupOutcome:choice\}\}\)\)/);
 assert.match(source,/\[\['improved','有好转'\],\['unchanged','未见明显变化'\],\['uncertain','仍需核实'\]\]/);
 assert.match(source,/aria-pressed=\{d\.followupOutcome===id\}/);
 assert.match(source,/disabled=\{!recorded\|\|!d\.followupOutcome\} onClick=\{\(\)=>onRoute\(visitTask\(game\)\.route\)\}/);
 assert.match(source,/onRoute\('record',\{selectedRecord:d\.previousVisitId\?\?null\}\)/);
 assert.match(source,/onRoute\('observe'\)/);
 assert.match(source,/onRoute\('pulseReady'\)/);
 assert.match(source,/onRoute\('home'\)/);
});

test('复诊样式严格局限本页，大字折行、判断纵排，按钮触区至少44px',()=>{
 const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
 for(const [,raw,body] of rules){
  const selectors=raw.replace(/\/\*[\s\S]*?\*\//g,'').trim().split(',');
  for(const selector of selectors)assert.match(selector.trim(),/^\.clinic-app \.followup-(?:paper-screen|review\.followup-paper-screen)/);
  for(const [,height] of body.matchAll(/min-height:(\d+)px/g))assert.ok(Number(height)>=44);
 }
 assert.match(css,/font-size:calc\(14px \* var\(--game-font-scale,1\)\)/);
 assert.match(css,/\.followup-outcomes\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
 assert.match(css,/overflow-wrap:anywhere/);
 assert.doesNotMatch(css,/white-space:nowrap|text-overflow:ellipsis/);
});
