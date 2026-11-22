import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nextRequiredInquiry,optionalMealGuidance} from '../src/game/inquiry-flow.ts';
const q=[{id:'first',recorded:false,optional:false},{id:'extra',recorded:false,optional:true},{id:'second',recorded:false,optional:false}];
test('问答保存后直接进入下一必问，不跨入可选题',()=>{assert.equal(nextRequiredInquiry(q),'first');assert.equal(nextRequiredInquiry(q,'first'),'second');assert.equal(nextRequiredInquiry(q.map(x=>({...x,recorded:x.id!=='extra'}))),undefined);});
test('刷新从未保存必问继续，不重复已经记录的问答',()=>{assert.equal(nextRequiredInquiry(q.map(x=>({...x,recorded:x.id==='first'}))),'second');});
test('失败保存不推进；提前收起保留缺口小结且观察帮助不透出结果',()=>{const inquiry=readFileSync('src/game/InquiryChoices.tsx','utf8'),observe=readFileSync('src/game/ObservationGame.tsx','utf8');assert.ok(inquiry.indexOf('if(!update(g=>ask(g,id)))return;')<inquiry.indexOf('setDirection(nextRequiredInquiry(questions,id))'));assert.match(observe,/提前收起/);assert.match(observe,/确认收好 · 前往/);assert.doesNotMatch(observe,/本例文字记录|引用文字参考/);assert.doesNotMatch(observe,/canKeep&&<button className="observe-primary"/);});

test('饭后追问的影响在跳过前说明，已补问或必问题不误告为可跳过',()=>{
 const optional=[{id:'digest',recorded:false,optional:true}];
 assert.match(optionalMealGuidance(optional),/可跳过/);
 assert.match(optionalMealGuidance(optional),/多个方向/);
 assert.match(optionalMealGuidance(optional),/游戏推演.*仍待核对/);
 assert.match(optionalMealGuidance(optional),/辨证页补问/);
 assert.match(optionalMealGuidance(optional),/其他四诊/);
 assert.equal(optionalMealGuidance([{...optional[0],recorded:true}]),undefined);
 assert.equal(optionalMealGuidance([{...optional[0],optional:false}]),undefined);
 assert.equal(optionalMealGuidance([{id:'concern',recorded:false,optional:true}]),undefined);
 const source=readFileSync('src/game/InquiryChoices.tsx','utf8');
 assert.ok(source.indexOf('className="inquiry-optional-guidance"')<source.indexOf('className="inquiry-optional"'));
 assert.match(source,/aria-describedby=\{mealGuidance/);
});
test('全局重试保存后已答题不会挡住剩余必问或伪报问诊结束',()=>{
 const source=readFileSync('src/game/InquiryChoices.tsx','utf8');
 assert.match(source,/questions\.find\(q=>q\.id===direction&&!q\.recorded\)\?\?questions\.find\(q=>q\.id===nextRequiredInquiry\(questions\)\)/);
 assert.match(source,/d\.inquiry\?\.current\?\?lastAnswer/);
});
