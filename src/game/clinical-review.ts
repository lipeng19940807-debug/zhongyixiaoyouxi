import {AXES,clinicalCase,type Axis,type EightPrinciples} from './clinical.js';
import {guidanceFactLabel} from './clinical-guidance.js';
import type {Visit} from './model.js';

export type ReviewAxis={
 axis:Axis; name:string; choice:string; accepted:string[]; basis:string[];
 missing:string[]; evidence:'complete'|'incomplete'|'archived';
 matches:boolean; hasReference:boolean;
};
export type ReviewPractice={axis:Axis;choices:Partial<EightPrinciples>;touched:Axis[]};

/** Read-only projection of the sealed report. Never reassess or rewrite a visit. */
export function clinicalReview(visit:Visit){
 const report=visit.clinicalReport;
 if(!report)return undefined;
 const current=clinicalCase(visit.caseId),sameRevision=current?.revision===report.caseRevision;
 const axes:ReviewAxis[]=AXES.map(axis=>{
  const saved=report.eight.find(item=>item.axis===axis.id);
  const accepted=[...new Set(saved?.accepted.filter(value=>axis.choices.includes(value))??[])];
  // A report reference is not proof that the player collected the corresponding fact.
  // Only display evidence already present both in the report and in the sealed visit.
  const basis=[...new Set((saved?.basis??[]).filter(title=>visit.clues.some(clue=>clue.title===title&&(
   !sameRevision||current!.facts.some(fact=>fact.id===clue.id&&fact.kind===clue.kind&&fact.title===title&&current!.axisBasis[axis.id].includes(fact.id))
  ))))];
  const missing=sameRevision?current!.axisBasis[axis.id].filter(id=>!current!.facts.some(fact=>fact.id===id&&basis.includes(fact.title)&&visit.clues.some(clue=>clue.id===id&&clue.kind===fact.kind&&clue.title===fact.title))).map(id=>guidanceFactLabel(visit.caseId,id)):[];
  const choice=saved?.choice??visit.clinical?.eight[axis.id]??'未记录';
  return {axis:axis.id,name:axis.name,choice,accepted,basis,missing,
   evidence:!sameRevision?'archived':missing.length||!current!.axisBasis[axis.id].length?'incomplete':'complete',
   matches:accepted.includes(choice),hasReference:accepted.length>0};
 });
 return {axes,sameRevision,revision:report.caseRevision,differences:axes.filter(axis=>axis.hasReference&&!axis.matches).length,
  incomplete:axes.some(axis=>axis.evidence==='incomplete'),hasReference:axes.some(axis=>axis.hasReference)};
}

/** Practice is ephemeral UI state; it has no Game, reward, storage or commit API. */
export function beginReviewPractice(axes:ReviewAxis[]):ReviewPractice{
 return {axis:axes.find(axis=>axis.hasReference&&!axis.matches)?.axis??axes.find(axis=>axis.hasReference)?.axis??'location',
  choices:Object.fromEntries(axes.map(axis=>[axis.axis,axis.choice])),touched:[]};
}
export function chooseReviewPractice(state:ReviewPractice,axis:Axis,value:string):ReviewPractice{
 if(!AXES.find(item=>item.id===axis)?.choices.includes(value))return state;
 return {...state,axis,choices:{...state.choices,[axis]:value},touched:[...new Set([...state.touched,axis])]};
}
export function reviewPracticeFeedback(axis:ReviewAxis,value:string){
 if(!axis.hasReference)return {matches:false,text:'这份旧案没有保存本项参考，先保留你的想法。'};
 const matches=axis.accepted.includes(value),reference=axis.accepted.join(' / ');
 const suffix=axis.evidence==='incomplete'?'原案资料仍有缺口，练习不会补齐依据。':axis.evidence==='archived'?'这里只对照当时封存的参考，不按新版重判旧案。':'可以再看看其他组，不用反复刷分。';
 return {matches,text:(matches?'这次和本例参考一致。':'再看看，本例参考是「'+reference+'」。')+suffix};
}
