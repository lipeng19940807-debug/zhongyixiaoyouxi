import type { CaseInfo, Clue } from './content.js';
export const LISTEN_TAGS=['自述重点','想再问清','暂不确定'] as const;
export type ListenTag=typeof LISTEN_TAGS[number];
export type ListenMark={id:string;clip:'quote'|'concern';assetId:string;start:number;end:number;tag:ListenTag;quote:string;source:'narration';};
export type ListenState={assetId?:string;clip:'quote'|'concern';position:number;range:[number,number];pending:ListenTag|'';marks:ListenMark[];editingId?:string;silent:boolean};
export type InquiryTurn={id:string;question:string;answer:string;kind:'question'|'concern';clueId?:string};
export type InquiryState={current:string;turns:InquiryTurn[]};
export const emptyListen=():ListenState=>({clip:'quote',position:0,range:[0,1],pending:'',marks:[],silent:true});
export const clipKey=(caseId:string,clip:string)=>(caseId.startsWith('routine-')?'routine':caseId)+'-'+clip;
// Versioned voices keep historical timestamp marks tied to their original recording.
export const currentClipKey=(caseId:string,clip:string)=>clipKey(caseId,clip)==='xiaoman-quote'?'xiaoman-quote-qwen-v2':clipKey(caseId,clip);
export const listeningAssetId=(state:ListenState,caseId:string)=>state.assetId??state.marks.find(m=>m.id===state.editingId&&m.clip===state.clip)?.assetId??currentClipKey(caseId,state.clip);
const matchesClip=(id:string,caseId:string,clip:string)=>id===clipKey(caseId,clip)||id===currentClipKey(caseId,clip)||(clipKey(caseId,clip)==='xiaoman-quote'&&id==='xiaoman-quote-qwen-v1');
export function normalizedRange(start:number,end:number):[number,number]{const a=Math.max(0,Math.min(.98,Number.isFinite(start)?start:0)),b=Math.max(a+.02,Math.min(1,Number.isFinite(end)?end:1));return [a,b];}
export function saveListenMark(state:ListenState,c:CaseInfo,quote:string,duration:number):ListenState{
 if(!LISTEN_TAGS.includes(state.pending as ListenTag)||!Number.isFinite(duration)||duration<=0)throw Error('先选好片段与标记描述。');
 const [a,b]=normalizedRange(...state.range),assetId=listeningAssetId(state,c.id),start=Math.round(a*duration*100)/100,end=Math.round(b*duration*100)/100;
 const id=state.editingId??(assetId+':'+start+':'+end+':'+state.pending);
 const mark:ListenMark={id,clip:state.clip,assetId,start,end,tag:state.pending as ListenTag,quote,source:'narration'};
 return {...state,assetId,pending:'',editingId:undefined,marks:[...state.marks.filter(m=>m.id!==id),mark].slice(-24)};
}
export function validListen(v:unknown,caseId?:string):v is ListenState{
 const s=v as ListenState;return !!s&&['quote','concern'].includes(s.clip)&&(s.assetId===undefined||(typeof s.assetId==='string'&&(!caseId||matchesClip(s.assetId,caseId,s.clip))))&&Number.isFinite(s.position)&&s.position>=0&&s.position<=1&&Array.isArray(s.range)&&s.range.length===2&&s.range.every(n=>Number.isFinite(n)&&n>=0&&n<=1)&&s.range[0]<s.range[1]&&['',...LISTEN_TAGS].includes(s.pending)&&typeof s.silent==='boolean'&&Array.isArray(s.marks)&&s.marks.length<=24&&s.marks.every(m=>m&&typeof m.id==='string'&&typeof m.assetId==='string'&&['quote','concern'].includes(m.clip)&&LISTEN_TAGS.includes(m.tag)&&typeof m.quote==='string'&&m.source==='narration'&&(!caseId||matchesClip(m.assetId,caseId,m.clip))&&Number.isFinite(m.start)&&Number.isFinite(m.end)&&m.start>=0&&m.end>m.start);
}
export function validInquiry(v:unknown):v is InquiryState{const s=v as InquiryState;return !!s&&typeof s.current==='string'&&Array.isArray(s.turns)&&s.turns.length<=10&&s.turns.every(t=>t&&typeof t.id==='string'&&typeof t.question==='string'&&typeof t.answer==='string'&&['question','concern'].includes(t.kind));}
export function nextQuestions(c:CaseInfo,asked:string[]){return c.questions.filter(q=>!asked.includes(q.id));}

export function inquiryProgress(c:CaseInfo,clues:readonly Clue[],optionalId?:string){
 const questions=c.questions.filter(q=>q.clue.kind==='问询').map(q=>({
  ...q,
  recorded:clues.some(clue=>clue.kind==='问询'&&clue.id===q.clue.id&&clue.title===q.clue.title),
  optional:q.id===optionalId,
 }));
 const total=new Set(questions.map(q=>q.clue.id)).size;
 const collected=new Set(questions.filter(q=>q.recorded).map(q=>q.clue.id)).size;
 const remaining=questions.filter(q=>!q.recorded);
 return {questions,total,collected,requiredRemaining:remaining.filter(q=>!q.optional).length,optionalRemaining:remaining.filter(q=>q.optional).length};
}

// Legacy visits use their own real question and answer, including old patients and follow-ups.
// The current choose handler only accepts this source question id.
export function inquiryOptions(_caseId:string,question:CaseInfo['questions'][number]){
 return [{id:question.id,text:question.question,hint:undefined}];
}
