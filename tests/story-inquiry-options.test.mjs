import test from 'node:test';
import assert from 'node:assert/strict';
import {STORY_CASES} from '../qa/test-build/story-clinic.js';
import {storyQuestionOptions,storyExamFor,storyExamChoice} from '../qa/test-build/story-exam-pilot.js';

// A rendered option the player can tap must be a question this patient can answer.
// The old fallback filled two of three slots with "先按我刚才的印象写结论，可以吗？"
// which trained players to spot a careless sentence instead of choosing what to ask.
const CARELESS=/先按我刚才|直接填成已确认|不用问了吧|其他细节就不用|只能这样吧|随便记一下/;

test('全部故事病例每题都是真实问句，不再出现明显草率的凑数选项',()=>{
 let rounds=0;
 for(const c of STORY_CASES){
  for(let index=0;index<c.questions.length;index++){
   const options=storyQuestionOptions(c,index);
   assert.equal(options.length,3,c.id);
   assert.equal(new Set(options.map(o=>o.question)).size,3,`${c.id}#${index+1} 问法重复`);
   for(const option of options){
    assert.match(option.question,/？$/,`${c.id}#${index+1} 不是问句：${option.question}`);
    assert.doesNotMatch(option.question,CARELESS,`${c.id}#${index+1} 仍有草率选项`);
   }
   rounds++;
  }
 }
 assert.ok(rounds>=80,`故事病例轮数异常：${rounds}`);
});

test('无专属问法表的病例，三个方向来自它自己的问题，不借用别人的病史',()=>{
 const c=STORY_CASES.find(item=>item.questions.length>=3&&!storyExamFor(item.id));
 assert.ok(c,'需要至少一位无专属问法表的病例');
 const prompts=new Set(c.questions.map(q=>q.prompt));
 for(let index=0;index<c.questions.length;index++){
  for(const option of storyQuestionOptions(c,index))assert.ok(prompts.has(option.question),`${c.id} 借用了别处问句：${option.question}`);
 }
});

test('选项带上各自原话，选错方向时不会把本题答案安到别的问法上',()=>{
 for(const c of STORY_CASES){
  for(let index=0;index<c.questions.length;index++){
   const options=storyQuestionOptions(c,index);
   // 有专属问法表的病例由 storyExamChoice 提供备选原话；其余由本例问题提供。
   const sourceOf=(choice)=>{
    if(choice===index%3)return {answer:c.questions[index].answer};
    const spec=storyExamFor(c.id);
    if(spec)return storyExamChoice(c.id,index,choice);
    return {answer:options[choice].answer};
   };
   assert.equal(options[index%3]?.question,storyExamChoice(c.id,index,index%3)?.question??c.questions[index].prompt,c.id);
   for(const choice of [0,1,2]){
    assert.ok(sourceOf(choice)?.answer,`${c.id}#${index+1}/${choice} 没有可读的回答`);
   }
  }
 }
});
