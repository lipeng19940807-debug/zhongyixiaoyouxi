import {clinicalCase} from './clinical.js';
import {planQuestions} from './three-patient-plan.js';
import {PATIENT_INQUIRY_ROUNDS} from './patient-inquiry-content.js';
import {unifiedInquiryRounds} from './unified-clinical-cases.js';

export type InquiryOption = 'A' | 'B' | 'C';
export type ScoredInquiry = {version:1; answers:InquiryOption[]; awaitingNext?:true};
type Question = {factId:string; title:string; options:readonly {key:InquiryOption; question:string; points:0|5|10; answer?:string; feedback:string}[]};
export type InquiryRecord = {caseId:string; qingheInquiry?:ScoredInquiry; scoredInquiry?:ScoredInquiry};

export const QINGHE_CASE = 'clinic-qinghe';
export const QINGHE_INQUIRY_ROUNDS:Question[] = [
 {factId:'digest',title:'饮食排便',options:[
  {key:'A',question:'吃一点就不想吃，饭后肚子和排便呢？',points:10,feedback:'饭量、饭后感受、便质和饮水情况，为理解胃纳变化补充了依据。'},
  {key:'B',question:'这阵子大便和平时相比，有什么变化？',points:5,answer:'比平时稀一些。',feedback:'已记下便质变化；饭量、饭后感受和饮水仍待了解。'},
  {key:'C',question:'每顿饭的时间和以前相比有什么变化？',points:0,answer:'吃饭时间有没有变化，我没留意。',feedback:'用餐规律值得了解，但本次尚无明确记录；已有吃得少的自述，饭后感受与排便还需核对。'},
 ]},
 {factId:'course',title:'起病经过',options:[
  {key:'A',question:'这阵子乏力，休息之后感觉有什么变化？',points:5,answer:'歇一会儿会稍微好一点。',feedback:'已记下休息后稍轻；开始时间和出现经过仍待核对。'},
  {key:'B',question:'开始乏力前，花店的工作有什么变化？',points:0,answer:'那阵子店里工作变没变，我还说不准。',feedback:'工作背景可以继续了解，这次还不能确认与乏力的关系；已有近一个月乏力，出现经过及缓解因素仍需核对。'},
  {key:'C',question:'乏力是怎么开始、变化的？',points:10,feedback:'病程、出现经过与休息后的变化，有助于比较新起不适和逐渐出现的乏力。'},
 ]},
 {factId:'general',title:'全身感受',options:[
  {key:'A',question:'忙的时候和闲下来，乏力有什么不同？',points:0,answer:'忙和闲下来有什么差别，我还没留意。',feedback:'活动量与乏力的关系值得记录，目前还说不准；已有没力气的主诉，四肢、说话及寒热感受仍需了解。'},
  {key:'B',question:'近来四肢和说话有多大劲儿，冷不冷、热不热？',points:10,feedback:'四肢、说话与寒热情况，补充了食欲变化之外的全身状态。'},
  {key:'C',question:'这阵子说话时，和以往相比有多大劲儿？',points:5,answer:'没什么劲儿，不太愿意大声说话。',feedback:'已记下说话没劲；四肢乏力与寒热感受仍待核对。'},
 ]},
];

const caseRounds:Readonly<Partial<Record<string,readonly Question[]>>> = PATIENT_INQUIRY_ROUNDS;
export function scoredInquiryRounds(caseId:string){
 if(caseId===QINGHE_CASE)return QINGHE_INQUIRY_ROUNDS;
 return Object.hasOwn(caseRounds,caseId)?caseRounds[caseId]:unifiedInquiryRounds(caseId);
}
export function requiredInquiryFacts(caseId:string,scored:boolean){
 const c=clinicalCase(caseId);
 const rounds=scored?scoredInquiryRounds(caseId):undefined;
 return rounds&&c?[...rounds.map(round=>round.factId),...c.requiredFacts.filter(id=>['observe','tongue','pulse'].includes(id))]:c?.requiredFacts??[];
}
export const scoredInquiryOf=(record:InquiryRecord)=>record.scoredInquiry??record.qingheInquiry;
export const inquiryTurnId=(caseId:string,index:number)=>(caseId===QINGHE_CASE?'qinghe-inquiry-':'scored-inquiry-')+index;

export function scoredInquiryOutcome(caseId:string,index:number,key:InquiryOption){
 const round=scoredInquiryRounds(caseId)?.[index];
 const option=round?.options.find(item=>item.key===key);
 if(!round||!option)return;
 const original=planQuestions(caseId).find(q=>q.id===round.factId);
 if(!original)return;
 const answer=option.points===10?original.answer:option.answer!;
 const prefix=caseId===QINGHE_CASE?'qinghe-ask-partial-':'scored-ask-partial-';
 const clue=option.points===10?original.clue:option.points===5?{
  id:prefix+round.factId,kind:'问询' as const,title:answer,
  detail:'本次问询只问出部分情况，暂未取得这一项的完整线索。',
 }:undefined;
 return {question:option.question,key,answer,clue,points:option.points,feedback:option.feedback};
}

export const scoredInquiryMaxScore=QINGHE_INQUIRY_ROUNDS.length*10;
export function scoredInquiryScore(caseId:string,inquiry:ScoredInquiry){
 return inquiry.answers.reduce((sum,key,index)=>sum+(scoredInquiryOutcome(caseId,index,key)?.points??0),0);
}
export const qingheInquiryScore=(inquiry:ScoredInquiry)=>scoredInquiryScore(QINGHE_CASE,inquiry);
export function scoredInquiryComplete(inquiry:ScoredInquiry){
 return inquiry.answers.length===QINGHE_INQUIRY_ROUNDS.length;
}
export function validScoredInquiry(value:unknown,caseId:string,complete=false):value is ScoredInquiry{
 const inquiry=value as ScoredInquiry;
 return !!scoredInquiryRounds(caseId)&&inquiry?.version===1&&Array.isArray(inquiry.answers)
  &&inquiry.answers.length<=QINGHE_INQUIRY_ROUNDS.length
  &&Array.from(inquiry.answers).every(key=>key==='A'||key==='B'||key==='C')
  &&(inquiry.awaitingNext===undefined||inquiry.awaitingNext===true&&inquiry.answers.length>0)
  &&(!complete||scoredInquiryComplete(inquiry));
}
