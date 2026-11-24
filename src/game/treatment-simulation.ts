import {GAME_COURSE_SCALE} from './treatment-result.js';
import {clinicalCase,clinicalNeedleRule,needleTechniqueMatches,FOLLOWUP_GOALS} from './clinical.js';
import {prescriptionFit,recordedFacts,type DiagnosisScore} from './treatment-evaluation.js';
import type {Visit} from './model.js';
import {requiredInquiryFacts,scoredInquiryOf} from './qinghe-inquiry.js';
import {unifiedClinicalSeed} from './unified-clinical-cases.js';

export type NeedleTier='clear'|'relaxed'|'limited';
export type TreatmentSimulation={version:1|2|3;qualitative?:true;needleTier?:NeedleTier;kind:'formula'|'observe'|'needle';grade:0|35|65|85|100|null;improvement:number|null;onsetDays:number|null;recoveryDays:number|null;outcome:'recovered'|'partial'|'uncertain'|'observe'|'needle';symptoms:string[];missing:string[];reason:string};

/** Qualitative needle outcome. No day count or percentage: this is a teaching simulation. */
export function needleTierOf(v:Pick<Visit,'caseId'|'clinicalReport'>):NeedleTier|undefined{
 const expected=clinicalNeedleRule(v.caseId)?.points,picked=v.clinicalReport?.needle?.points;
 if(!expected?.length||!picked)return;
 const matches=expected.filter(id=>picked.some(point=>point.id===id)).length;
 const all=expected.every(id=>picked.some(point=>point.id===id));
 if(all&&needleTechniqueMatches(v.caseId,v.clinicalReport?.needle?.technique))return 'clear';
 return matches*2>=expected.length?'relaxed':'limited';
}
export function needleTierText(tier:NeedleTier|undefined,caseId:string,matched=0,total=0):string{
 const c=clinicalCase(caseId),strength=c?.eight.strength[0]??'虚实待辨';
 if(tier==='clear')return `选穴全中，手法与本例「${strength}」相合；本例目标达成。`;
 if(tier==='relaxed')return `选穴对应 ${matched}/${total}，本次处置有改善方向；手法另记。`;
 if(tier==='limited')return `选穴对应 ${matched}/${total}，本次处置偏离本例参考，收效有限。`;
 return '选穴与模拟手法已保存。';
}
const fullyRecoverable=['clinic-qinghe','clinic-wind','clinic-food','clinic-qizhi','clinic-stiff'];
/** Authored game result only, sealed once at settlement. No historical reassessment. */
export function simulateTreatment(v:Visit,score:DiagnosisScore|undefined):TreatmentSimulation|undefined{
 const c=clinicalCase(v.caseId);if(!c||!score||score.version!==3||score.total===null)return;
 const root=c.revisit?.rootCaseId??c.id,scale=GAME_COURSE_SCALE[root];
 const unified=unifiedClinicalSeed(root);
 if(!scale&&!unified)return;
 const goals=FOLLOWUP_GOALS[root];
 const base={version:2 as const,symptoms:goals?[goals[0],goals[2]]:[],missing:[] as string[]};
 if(v.route==='observe')return {...base,kind:'observe',grade:null,improvement:null,onsetDays:null,recoveryDays:null,outcome:'observe',reason:v.followupRecord?.observationClosed?'变化已核对，观察病案已归档':'观察目标已保存，本次未计算药物疗效'};
 if(v.route==='needle'){
  const tier=needleTierOf(v),expected=clinicalNeedleRule(c.id)?.points??[],picked=v.clinicalReport?.needle?.points??[];
  const matches=expected.filter(id=>picked.some(point=>point.id===id)).length;
  return {...base,version:3,kind:'needle',grade:null,improvement:null,onsetDays:null,recoveryDays:null,outcome:'needle',needleTier:tier,reason:needleTierText(tier,v.caseId,matches,expected.length)};
 }
 if(v.route!=='formula')return;
 const r=v.clinicalReport!,parts=prescriptionFit(v);
 const recorded=recordedFacts(v.caseId,v.clues,v.diagnosticRun);
 const strictMissing=requiredInquiryFacts(v.caseId,!!scoredInquiryOf(v)).filter(id=>!recorded.some(fact=>fact.id===id));
 const missing=[...new Set([...r.missing,...strictMissing])];
 let grade:0|35|65|85|100;
 let reason:string;
 if(parts.direction===0||!parts.requiredPresent||parts.doseRatio<.5){
  grade=0;
  reason=parts.direction===0?'所选方剂不在本病例的可接受处方内':!parts.requiredPresent?'本次处方缺少必要药味':'多数药味克数未在本关范围';
 }else{
  grade=parts.extra?35:parts.doseRatio===1?100:parts.doseRatio>=.85?85:parts.doseRatio>=.65?65:35;
  reason=parts.extra?'加入了本病例未接受的药味，改善幅度有限':grade===100?'本次方剂、配伍和剂量均符合本病例处方规则':'本次方剂与药味组合对应，部分剂量未在本关范围，按实际处方分级推演';
 }
 if(!scale)return {...base,missing,qualitative:true,kind:'formula',grade,improvement:null,onsetDays:null,recoveryDays:null,outcome:grade>0?'partial':'uncertain',reason};
 const cap=fullyRecoverable.includes(root)?100:scale.partialImprovement;
 if(cap<100&&grade>0)reason+='；本病例脚本最高改善 '+cap+'%';
 const improvement=Math.round(grade*cap/10)/10;
 const onsetDays=grade===0?null:grade===100?scale.onset:scale.partialOnset+({85:1,65:2,35:3}[grade]??0);
 const recoveryDays=improvement===100?scale.recovery:null;
 return {...base,missing,kind:'formula',grade,improvement,onsetDays,recoveryDays,outcome:improvement===100?'recovered':improvement>0?'partial':'uncertain',reason};
}
export function validTreatmentSimulation(value:unknown):value is TreatmentSimulation{
 const s=value as TreatmentSimulation;
 if(!s||![1,2,3].includes(s.version)||!['formula','observe','needle'].includes(s.kind)||!Array.isArray(s.symptoms)||s.symptoms.length>10||!s.symptoms.every(x=>typeof x==='string')||!Array.isArray(s.missing)||!s.missing.every(x=>typeof x==='string')||typeof s.reason!=='string')return false;
 const day=(n:unknown)=>n===null||typeof n==='number'&&Number.isSafeInteger(n)&&n>=1&&n<=100;
 if(!day(s.onsetDays)||!day(s.recoveryDays))return false;
 if(s.kind==='needle'){
  const basic=s.grade===null&&s.improvement===null&&s.onsetDays===null&&s.recoveryDays===null&&s.outcome==='needle';
  if(s.version===3)return basic&&['clear','relaxed','limited'].includes(s.needleTier!);
  return basic&&s.needleTier===undefined;
 }
 if(s.needleTier!==undefined)return false;
 if(s.qualitative!==undefined)return s.qualitative===true&&s.version===2&&s.kind==='formula'
  &&[0,35,65,85,100].includes(s.grade!)&&s.improvement===null&&s.onsetDays===null&&s.recoveryDays===null
  &&s.outcome===(s.grade===0?'uncertain':'partial');
 if(s.kind!=='formula')return s.grade===null&&s.improvement===null&&s.onsetDays===null&&s.recoveryDays===null&&s.outcome===s.kind;
 return [0,35,65,85,100].includes(s.grade!)&&typeof s.improvement==='number'&&Number.isFinite(s.improvement)&&s.improvement>=0&&s.improvement<=100&&
  (s.improvement===0?s.grade===0&&s.outcome==='uncertain'&&s.onsetDays===null&&s.recoveryDays===null:s.grade!==0&&s.onsetDays!==null&&
   (s.improvement===100?s.grade===100&&s.outcome==='recovered'&&s.recoveryDays!==null:s.outcome==='partial'&&s.recoveryDays===null));
}
