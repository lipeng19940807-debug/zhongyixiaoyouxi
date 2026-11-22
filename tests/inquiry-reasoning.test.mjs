import test from 'node:test';
import assert from 'node:assert/strict';
import {scoredInquiryRounds,scoredInquiryOutcome} from '../qa/test-build/qinghe-inquiry.js';
import {UNIFIED_CLINICAL_SEEDS} from '../qa/test-build/unified-clinical-cases.js';

// Every patient's three options stay individually reasonable; the score reflects
// how much the round's fact was actually filled in, not how polite or long it looks.
const ALL_CASES=[...UNIFIED_CLINICAL_SEEDS.map(seed=>seed.id),'clinic-qinghe','clinic-wind','clinic-blood','clinic-food','clinic-qiblood','clinic-yin','clinic-stiff'];
// A bare "you said X, right?" option is answerable without thinking, so it would
// train players to pick the confirmable sentence instead of a clinically useful one.
const CONFIRM=/^(您|你).{0,24}(吗|吧)[？?]?$|刚才说|您说的|你是说/;
const BLAME=/错误|不对|不专业|问得不好|不该问|白问/;

function roundsFor(caseId){
 const rounds=scoredInquiryRounds(caseId);
 assert.ok(rounds,caseId+' 缺少问诊配置');
 assert.equal(rounds.length,3,caseId+' 应有三轮');
 return rounds;
}

test('全部患者三轮均有完整、可回答的三选一，且分值档唯一',()=>{
 for(const caseId of ALL_CASES){
  for(const [index,round] of roundsFor(caseId).entries()){
   const id=`${caseId}#${index+1}`;
   assert.equal(round.options.length,3,id);
   assert.deepEqual(round.options.map(o=>o.key),['A','B','C'],id);
   assert.deepEqual(round.options.map(o=>o.points).sort((a,b)=>a-b),[0,5,10],id);
   assert.equal(new Set(round.options.map(o=>o.question)).size,3,id+' 存在重复问法');
   for(const option of round.options){
    assert.ok(option.question.trim().length>=4,`${id}/${option.key} 问句过短`);
    assert.ok(option.feedback.trim(),`${id}/${option.key} 缺少反馈`);
    // Any option a player can tap must produce a spoken answer, never silence.
    const outcome=scoredInquiryOutcome(caseId,index,option.key);
    assert.ok(outcome?.answer?.trim(),`${id}/${option.key} 没有回答`);
   }
  }
 }
});

test('没有一眼可筛掉的确认句或明显不当的追问',()=>{
 for(const caseId of ALL_CASES){
  for(const [index,round] of roundsFor(caseId).entries()){
   for(const option of round.options){
    assert.doesNotMatch(option.question,CONFIRM,`${caseId}#${index+1}/${option.key} 是确认句`);
    assert.doesNotMatch(option.feedback,BLAME,`${caseId}#${index+1}/${option.key} 反馈指责玩家`);
   }
  }
 }
});

test('满分问法不靠长度取胜，得分档不随字数排列',()=>{
 let completeLongest=0,total=0;
 for(const caseId of ALL_CASES){
  for(const round of roundsFor(caseId)){
   const len=new Map(round.options.map(o=>[o.points,o.question.length]));
   const values=[...len.values()];
   // A player should not be able to learn "pick the longest sentence".
   assert.ok(Math.max(...values)/Math.min(...values)<=2.5,`${caseId} 长度提示过强`);
   total++;
   if(len.get(10)===Math.max(...values))completeLongest++;
  }
 }
 assert.ok(completeLongest/total<0.6,`满分问法在 ${completeLongest}/${total} 轮中都是最长句`);
});

test('未补到新线索的选项如实说明，不冒充已获得本例依据',()=>{
 for(const caseId of ALL_CASES){
  for(const [index,round] of roundsFor(caseId).entries()){
   const repeat=round.options.find(o=>o.points===0);
   const outcome=scoredInquiryOutcome(caseId,index,repeat.key);
   assert.equal(outcome.clue,undefined,`${caseId}#${index+1} 零分项不应写入线索`);
   assert.match(outcome.feedback,/仍需|仍未|还需|仍然|尚|待核对|没有可核对|不能确认|不能确定|说不准/,`${caseId}#${index+1} 未说明缺口`);
  }
 }
});

test('主线与后续病例问法不重复堆同一句',()=>{
 const seen=new Map();
 for(const caseId of ALL_CASES){
  for(const round of roundsFor(caseId)){
   for(const option of round.options){
    const key=option.question.replace(/\s/g,'');
    assert.ok(!seen.has(key),`"${option.question}" 同时出现在 ${seen.get(key)} 与 ${caseId}`);
    seen.set(key,caseId);
   }
  }
 }
});

test('零分追问之后，下一轮不把“没留意”当成已知信息',()=>{
 // The prompt line shows the last informative answer; a non-answer must fall back.
 const NO_FINDING=/没留意|说不准|记不清|说不清|不详|未留意|没比较过|没问过|没注意/;
 for(const caseId of ALL_CASES){
  const rounds=roundsFor(caseId);
  for(let index=0;index<rounds.length-1;index++){
   const repeat=rounds[index].options.find(o=>o.points===0);
   const outcome=scoredInquiryOutcome(caseId,index,repeat.key);
   assert.ok(NO_FINDING.test(outcome.answer),`${caseId}#${index+1} 零分回答应表达未知`);
   assert.equal(outcome.clue,undefined,`${caseId}#${index+1} 零分回答不应充当已知信息`);
  }
 }
});
