import {storyExamFor} from './story-exam-pilot.js';
import {STORY_CASES,storyCase,storyInfo,newStoryProgress,stepStory,storyComplete,continueStoryProgress,storyTask,storyClues,recordedStoryCase,storyReauthored,storyNoPulseRequired,validStoryProgress,type StoryAction,type StoryProgress} from './story-clinic.js';
import {COMIC_EXPERIENCE,comicRewardId,validateComicCompletion,type ComicCompletion} from './comic-reading.js';
import {simulateTreatment,validTreatmentSimulation,type TreatmentSimulation} from './treatment-simulation.js';
import {isIneffectiveTreatment} from './treatment-result.js';
import {QINGHE_CASE,inquiryTurnId,requiredInquiryFacts,scoredInquiryComplete,scoredInquiryOf,scoredInquiryOutcome,scoredInquiryRounds,validScoredInquiry,type InquiryOption,type ScoredInquiry} from './qinghe-inquiry.js';
import {applyPlanEvidence,planComparisons,planEvidence,planQuestions,planTargets,threePlan,validCasePlan,type CasePlan,type PlanTarget} from './three-patient-plan.js';
import {pulseSamplingResult} from './pulse.js';
import {validNeedleTimingReading} from './needle-timing.js';
import {newDiagnosticRun,captureDecision,captureObservation,capturePulse,effectiveClues,validDiagnosticRun,type DiagnosticRun} from './diagnostic-play.js';
import {observationProgress,observationTargets,repairConfirmedPending,automaticConfirmedPending,type ObservationTargets} from './observation-targets.js';
import type {ObserveAsset} from './observation.js';
import {newCareTimeline,buildCourse,RECOVERY_ROOTS,advanceCareSegment,validCareTimeline,type CareTimeline} from './care-progress.js';
import {scoreDiagnosis,type DiagnosisScore} from './treatment-evaluation.js';
import {freshDispensing,dispensingAction,dispensingComplete,sameDispensingRecipe,validDispensing,type Dispensing,type DispensingAction} from './dispensing.js';
import {newLearning,ensureLearning,learningChange,validLearning,readingUnlocked,readInsightCost,lessonVirtueCost,cumulativeVirtue,type LearningState} from './learning.js';
import {clinicBrand,facilityCapacityBonus,facilityDef,facilityDiscountFactor,facilityFeeBonus,facilityInsightBonus,facilityRequirement} from './clinic-facilities.js';
import {AXES,CLINICAL_CASES,clinicalCase,clinicalNeedleBasis,clinicalNeedleRule,clinicalNeedleSelectionMatches,expectedNeedleTechnique,mealComparison,completeDecision,validDecision,validClinicalReport,assessClinical,supportsFollowupObservation,patternById,type ClinicalDecision,type ClinicalReport,type ClinicalNeedleReport,type FollowupOutcome} from './clinical.js';
import type {NeedleTechnique} from './acupoint-guide.js';
import { validListen, validInquiry, type ListenState, type InquiryState } from './dialogue.js';
import { validObservation, observationAssetById, patientObservationMarks, patientObservationKey, type ObservationSession, type ObservationMark } from './observation.js';
import { newDream, validDream, SKILLS, type DreamSkill, type DreamSession } from './dream.js';
import { LEGACY_KEY_PREFIX } from './save-keys.js';
import { ACUPUNCTURE_ENABLED, BOOKS, CASES, EXPANDED_HERBS, FORMULAS, MATERIALS, HERB_IDS, MASTERS, ROUTE_TITLES, CARE_ACTIONS, SUN_CARE_SCENE, careProfile, routineCase, type CareAction, type Clue, type HerbId, type MaterialId, type Stock } from './content.js';
export type { Stock } from './content.js';
export type LegacyStock={A:number;B:number;C:number;needle:number};
export const emptyStock=():Stock=>Object.fromEntries(MATERIALS.map(m=>[m.id,0])) as Stock;
export const getMaterial=(id:MaterialId)=>MATERIALS.find(m=>m.id===id)!;
export const getFormula=(id:string)=>FORMULAS.find(f=>f.id===id)??FORMULAS[0];
export const formulaName=(id:string)=>getFormula(id).name;
export const prescriptionName=(id:string,r:Stock)=>formulaName(id)+(HERB_IDS.some(herb=>(r[herb]??0) !== (getFormula(id).recipe[herb]??0))?'（加减）':'');
export const recipeWeight=(r:Stock)=>HERB_IDS.reduce((sum,id)=>sum+(r[id]??0),0);
export const recipeSummary=(r:Stock)=>HERB_IDS.filter(id=>r[id]>0).map(id=>getMaterial(id).name+' '+r[id]+'g').join(' · ');
export const purchaseCost=(id:MaterialId,qty:number,g?:Pick<Game,'facilities'|'assistant'>)=>{
 const base=Math.ceil(qty*getMaterial(id).price/getMaterial(id).packSize);
 if(!g)return base;
 let discounted=Math.max(1,Math.round(base*facilityDiscountFactor(g.facilities)));
 if(g.assistant==='库存提醒'&&discounted>1)discounted-=1;
 return discounted;
};
export function legacyStockToGrams(old:LegacyStock):Stock{return {...emptyStock(),baishao:15*old.A,zhigancao:15*old.B+6*old.C,renshen:9*old.A,baizhu:9*old.A,fuling:9*old.A,danggui:9*old.C,chuanxiong:6*old.C,shudihuang:12*old.C,chenpi:10*old.C,needle:old.needle};}
export type Shot={id:string;target:string;error:number;grade:string;timingMs?:number;signedTimingMs?:number;direction?:'early'|'center'|'late'};
export type FeeChoice='standard'|'half'|'waived';
export type CareConversation={id:CareAction;title:string;doctor:string;patient:string};
export type CareRecord={basis:string[];unresolved:string[];conversations:CareConversation[];fee:{choice:FeeChoice;standard:number;paid:number}};
export type TreatmentUI={step:'select'|'adjust';selectedHerb:HerbId;extras:HerbId[];recipes:Record<string,Stock>;undo?:Stock;lastChange?:string};
export type Draft={storyProgress?:StoryProgress;qingheInquiry?:ScoredInquiry;scoredInquiry?:ScoredInquiry;pulseResultRecorded?:boolean;casePlan?:CasePlan;diagnosticRun?:DiagnosticRun;treatmentUI?:TreatmentUI;dispensingRequired?:boolean;dispensing?:Dispensing;previousVisitId?:string;followupOutcome?:FollowupOutcome;clinical?:ClinicalDecision;clinicalNeedleId?:string;needleTechnique?:NeedleTechnique;pulseDifficulty?:import('./pulse.js').PulseDifficulty;pulseCompleted?:boolean;listeningState?:ListenState;inquiry?:InquiryState;id:string;caseId:string;clues:Clue[];questions:string[];guess:number|null;support:string[];route:'formula'|'needle'|'observe'|null;formula:string;recipe:Stock;migratedDose?:boolean;targets:string[];shots:Shot[];pulseLayer:string;pulseHits:number;pulseElapsed:number;pulseSampleIds?:number[];explanations:string[];careConversations?:CareConversation[];feeChoice?:FeeChoice};
export type FollowupRecord={comparisons?:{label:string;before:string;after:string}[];rootCaseId:string;previousVisitId:string;round:number;expected:'improved'|'unchanged';chosen:FollowupOutcome;verified:boolean;basis:string[];observationClosed?:true};
export type Visit={storyProgress?:StoryProgress;simulation?:TreatmentSimulation;ineffectiveSettlement?:{feeBefore:number;insightBefore:number};unlockedClinicalStage?:2|3;growthBonus?:{fee:number;virtue:number};qingheInquiry?:ScoredInquiry;scoredInquiry?:ScoredInquiry;directResult?:true;casePlan?:CasePlan;diagnosticRun?:DiagnosticRun;period?:number;settlementReport?:DiagnosisScore;dispensing?:Dispensing;rewards?:{insight:number;virtue:number;experience:number};followupRecord?:FollowupRecord;clinical?:ClinicalDecision;clinicalReport?:ClinicalReport;listeningState?:ListenState;inquiry?:InquiryState;observationMarks?:ObservationMark[];id:string;caseId:string;day:number;clues:Clue[];guess:number;correct:boolean;route:string;formula:string;formulaName?:string;recipe:Stock;targets:string[];shots:Shot[];income:number;cost:number;xp:number;note:string;legacyRecipe?:LegacyStock;care?:CareRecord};
export type Ledger={id:string;title:string;amount:number;day:number;kind:string;ref?:string};
export type Lesson={id:string;masterId:string;unit:number;startedMonth:number;practiced:boolean;complete:boolean};
export type Game={trialDayClosed?:true;trialMakeupCase?:string;trialPromptShown?:true;trialFeedback?:string;trialReviewPromptDay?:number;comicLegacyReading?:true;comicClinicId?:string;studyReminderResolvedDay?:number;dailyQueue?:{day:number;ids:string[];limit?:number};guidedExams?:true;singleVisitResults?:true;directResults?:true;careTimeline?:CareTimeline;learning?:LearningState;contentEdition?:2;parkedDrafts?:Record<string,Draft>;observationSessions?:Record<string,ObservationSession>;activeObservation?:string;dreamSessions?:Record<string,DreamSession>;activeDreamId?:string;version:1;inventoryVersion:2;revision:number;route:string;day:number;period:number;cash:number;xp:number;stock:Stock;visits:Visit[];draft:Draft|null;lastVisitId:string|null;ledger:Ledger[];books:string[];readUnits:string[];nodes:string[];allocations:string[];masterUses:Record<string,string>;lesson:Lesson|null;lessons:Lesson[];facilities:string[];assistant:string;settings:{sound:boolean;music:boolean;sfx:boolean;largeText:number;pulseAssist:boolean;needleAssist:boolean;reduceMotion:boolean};selectedCase:string;selectedBook:string;selectedMaster:string;unitIndex:number;selectedRecord:string|null;returnTo:string;practice:'none'|'lesson'|'review'|'book';practiceTargets:string[];practiceShots:Shot[];practiceGuess:number|null;practiceSupport:string[];transactions:string[];lastClosedPeriod:number};
export function createGame():Game{return {careTimeline:newCareTimeline(),learning:newLearning(),contentEdition:2,version:1,inventoryVersion:2,revision:0,route:'title',day:1,period:1,cash:144,xp:0,stock:legacyStockToGrams({A:2,B:1,C:1,needle:3}),visits:[],draft:null,lastVisitId:null,ledger:[{id:'opening',title:'开馆资金',amount:160,day:1,kind:'开馆'},{id:'starter-stock',title:'基础材料采购',amount:-16,day:1,kind:'采购'}],books:[],readUnits:[],nodes:[],allocations:[],masterUses:{},lesson:null,lessons:[],facilities:[],assistant:'接待',settings:{sound:true,music:true,sfx:true,largeText:100,pulseAssist:false,needleAssist:false,reduceMotion:false},selectedCase:'clinic-qinghe',selectedBook:'neijing',selectedMaster:'cheng',unitIndex:0,selectedRecord:null,returnTo:'home',practice:'none',practiceTargets:[],practiceShots:[],practiceGuess:null,practiceSupport:[],transactions:['opening','starter-stock'],lastClosedPeriod:0};}
export const useDirectResults=(g:Game):Game=>g.directResults?g:{...g,directResults:true};
/** Old follow-up drafts remain in the save but are no longer live work. */
const retiredFollowup=(id:string)=>!getCase(id).initial;
export function useSingleVisitResults(g:Game):Game{
 const active=g.draft&&retiredFollowup(g.draft.caseId)?g.draft:null;
 if(g.singleVisitResults&&g.directResults&&!active&&g.route!=='revisit')return g;
 const n:Game={...g,directResults:true,singleVisitResults:true};
 if(!g.singleVisitResults||active)n.dailyQueue=undefined;
 if(active){n.parkedDrafts={...g.parkedDrafts,[active.caseId]:active};n.draft=null;n.practice='none';}
 if(n.route==='revisit'||active&&['visit','observe','listen','ask','pause','pulse','pulseReady','pulseResult','evidence','diagnose','route','formula','adjust','dispense','communicate','needleSelect','needle','needleResult'].includes(n.route))n.route='queue';
 return n;
}
/** Enable the current initial-visit flow without rewriting saved questions or decisions. */
export function useGuidedExams(g:Game):Game{
 const game=g.guidedExams?g:{...g,guidedExams:true as const};
 if(game.practice!=='none'||!guidedDecisionRoutes.includes(game.route))return game;
 const task=guidedExamTask(game);
 if(task)return {...game,...guidedExamNavigation(game,task)};
 if(game.route!=='diagnose'&&requiresEightJudgments(game))return {...game,route:'diagnose'};
 return game;
}
const guidedDecisionRoutes=['diagnose','route','formula','adjust','dispense','communicate','needleSelect','needle','needleResult'];
type GuidedExamTask={step:0;route:'visit'|'observe'|'pulseReady'|'pulseResult';label:string;detail:string;view?:'face'|'tongue'};
export function guideInitialExam(g:Game):boolean{
 const draft=g.draft,c=draft&&clinicalCase(draft.caseId);
 return !!(g.guidedExams&&draft&&c&&!c.revisit&&!draft.storyProgress&&(draft.casePlan||draft.scoredInquiry));
}
function examStep(route:GuidedExamTask['route'],label:string,detail:string,view?:GuidedExamTask['view']):GuidedExamTask{
 return {step:0,route,label,detail,view};
}
export function guidedExamTask(g:Game):GuidedExamTask|undefined{
 if(!guideInitialExam(g))return;
 const d=g.draft!;
 const inquiry=scoredInquiryOf(d);
 if(inquiry){
  if(!scoredInquiryComplete(inquiry))return examStep('visit','完成三轮问诊','选一种问法，听清患者怎么回答。');
 }else if(!planQuestions(d.caseId).some(q=>d.questions.includes(q.id)||d.clues.some(c=>c.id===q.id&&c.title===q.clue.title)))return examStep('visit','先了解患者的情况','听一条患者的原话，再观察。');
 const observed=(view:'face'|'tongue',factId:string)=>{
  const record=d.diagnosticRun?.observations[view];
  return !!(record?.closed||(!record&&d.clues.some(clue=>clue.id===factId&&clinicalCase(d.caseId)?.facts.some(fact=>fact.id===factId&&fact.title===clue.title))));
 };
 if(!observed('face','observe'))return examStep('observe','观察患者','记下人物所见，再看舌象。','face');
 if(!observed('tongue','tongue'))return examStep('observe','看舌象','记下舌象，再为患者切脉。','tongue');
 if(d.pulseResultRecorded===false&&d.pulseCompleted)return examStep('pulseResult','记入诊脉结果','可以保留不确定的采样结果。');
 if(!d.diagnosticRun?.pulse&&!d.pulseCompleted&&!d.clues.some(c=>c.id==='pulse'&&c.title===getCase(d.caseId).pulse.title))return examStep('pulseReady','切脉','完成一轮采样，再收好记录。');
}
function guidedExamNavigation(g:Game,task:GuidedExamTask):Partial<Game>{
 return {route:task.route,returnTo:'home',...(task.view?{activeObservation:patientObservationKey(g.draft!.id,task.view)}:{})};
}

export const month=(g:Game)=>Math.floor((g.day-1)/30)+1;
export const dayInMonth=(g:Game)=>(g.day-1)%30+1;
export function level(g:Game){let l=1,left=g.xp,need=80;while(left>=need){left-=need;l++;need+=40;}return l;}
function experienceForLevel(target:number){let sum=0;for(let n=1;n<target;n++)sum+=80+(n-1)*40;return sum;}
export function nextThreshold(g:Game){return experienceForLevel(level(g)+1);}
export const availableGrowth=(g:Game)=>level(g)-1-g.allocations.length;
export const monthlyAvailable=(g:Game)=>!g.masterUses[String(month(g))];
export function isUnifiedConsultationCase(id:string):boolean {
 const story=storyCase(id);
 return !!(story&&!story.urgent&&clinicalCase(id));
}
export const getCase=(id:string)=>{const story=storyCase(id);return clinicalCase(id)?.info??(story?storyInfo(story):id.startsWith('routine-')?routineCase(Math.max(1,parseInt(id.slice(8),10)||1)):CASES.find(c=>c.id===id)??CASES[0]);};
function activeCaseInfo(g:Game,id:string){
 const draft=g.draft?.caseId===id?g.draft:g.parkedDrafts?.[id];
 const story=draft?.storyProgress?storyCase(id):undefined;
 return story?storyInfo(story):getCase(id);
}
export const getBook=(id:string)=>BOOKS.find(b=>b.id===id)??BOOKS[0];
export const getMaster=(id:string)=>MASTERS.find(m=>m.id===id)??MASTERS[1];
export const unlockedMaster=(g:Game,id:string)=>{const m=getMaster(id);return level(g)>=m.minLevel&&(!m.book||g.books.includes(m.book))&&(id!=='chengn'||(g.lessons.filter(l=>l.masterId==='cheng').length>=2&&(g.contentEdition===2?g.nodes.some(node=>node.startsWith('基础选点组合')||node.startsWith('针灸入门')):g.visits.some(v=>v.caseId==='zhou-follow'&&v.route==='needle'))));};
export const completedCase=(g:Game,id:string)=>g.visits.some(v=>v.caseId===id);
const RETIRED_INITIAL='clinic-qizhi';
const CLINICAL_ROTATION=CLINICAL_CASES.filter(c=>c.id!==RETIRED_INITIAL);
const INTRO_CASES=CLINICAL_ROTATION.filter(c=>c.stage===1);
export const isNeedleOnlyCase=(id:string)=>{const c=clinicalCase(id);return !!c&&c.rules.length===0&&!!clinicalNeedleRule(id);};
export const ACTIVE_STORY_CASES=ACUPUNCTURE_ENABLED?STORY_CASES:STORY_CASES.filter(c=>!isNeedleOnlyCase(c.id));
const LEGACY_TRIAL_LAST_DAY=16;
export const TRIAL_LAST_DAY=20;
export const TRIAL_PATIENT_COUNT=CLINICAL_ROTATION.length+ACTIVE_STORY_CASES.length;
export const isTrialCampaign=(g:Game)=>g.contentEdition===2&&g.singleVisitResults===true;
export const trialDay=(g:Game)=>isTrialCampaign(g)?Math.min(TRIAL_LAST_DAY,g.day):g.day;
const trialIds=[...CLINICAL_ROTATION.map(c=>c.id),...ACTIVE_STORY_CASES.map(c=>c.id)];
const legacyTrialIds=[...CLINICAL_ROTATION.map(c=>c.id),...ACTIVE_STORY_CASES.filter(c=>c.day<=LEGACY_TRIAL_LAST_DAY).map(c=>c.id)];
const completedLegacyTrial=(g:Game)=>isTrialCampaign(g)&&legacyTrialIds.every(id=>completedCase(g,id));
export const trialCompletedCount=(g:Game)=>trialIds.filter(id=>completedCase(g,id)).length;
export const trialComplete=(g:Game)=>isTrialCampaign(g)&&trialCompletedCount(g)===TRIAL_PATIENT_COUNT;
export const trialAtLastDay=(g:Game)=>isTrialCampaign(g)&&g.day>=TRIAL_LAST_DAY;
const BEFORE_STAGE_THREE=CLINICAL_ROTATION.filter(c=>c.stage<3);
const OLD_STAGE_THREE_TOTAL=CLINICAL_CASES.filter(c=>c.stage<3).length;
const completedClinicalCases=(g:Game)=>new Set(g.visits
 .filter(v=>v.clinicalReport&&!v.followupRecord&&CLINICAL_CASES.some(c=>c.id===v.caseId)).map(v=>v.caseId));
function clinicalStageTarget(g:Game){
 const completed=completedClinicalCases(g);
 // Existing completions keep the chapter access earned in the previous rotation.
 if(BEFORE_STAGE_THREE.every(c=>completed.has(c.id))||completed.size>=OLD_STAGE_THREE_TOTAL)return 3;
 return completed.size>=INTRO_CASES.length?2:1;
}
export const clinicalStage=(g:Game)=>g.learning?Math.min(clinicalStageTarget(g),level(g)):clinicalStageTarget(g);
const clinicStageCases=(stage:number)=>CLINICAL_ROTATION.filter(c=>c.stage===stage).map(c=>c.info);
export function clinicalStagePreview(g:Game){
 const stage=clinicalStage(g)+1;
 if(!g.learning||stage>3)return;
 const required=stage===2?INTRO_CASES:BEFORE_STAGE_THREE;
 const completed=completedClinicalCases(g);
 return {stage,cases:clinicStageCases(stage),completed:clinicalStageTarget(g)>=stage?required.length:
  required.filter(c=>completed.has(c.id)).length,total:required.length};
}
export function readingClinicGrowth(g:Game){
 const xp=g.learning?.entries.find(entry=>entry.day===g.day&&entry.id===`read-xp:${g.selectedBook}-${g.unitIndex}`)?.amount??0;
 if(!xp)return;
 const before={...g,xp:g.xp-xp},previous=clinicalStage(before),stage=clinicalStage(g);
 const cases=stage>previous?clinicStageCases(stage):[];
 const addedSlot=clinicalArrivalLimit(g)>clinicalArrivalLimit(before);
 if(!addedSlot&&!cases.length)return;
 const waiting=availableCases(g).filter(c=>!admittedCaseIds(g).has(c.id));
 return {addedSlot,cases,availableToday:waiting.some(c=>cases.some(unlocked=>unlocked.id===c.id)),
  waitingToday:waiting.map(c=>c.name)};
}
export function visitClinicGrowth(g:Game,visit:Visit){
 if(!visit.unlockedClinicalStage||visit.id!==g.lastVisitId||visit.day!==g.day)return;
 const cases=clinicStageCases(visit.unlockedClinicalStage);
 const waiting=new Set(availableCases(g).map(c=>c.id));
 return {cases,waitingToday:cases.filter(c=>waiting.has(c.id))};
}
export const DAILY_OPERATING_COST=4;
/** Keep low-cash trial clinics open without crediting or owing any money. */
export function dailyOperatingCharge(g:Game):number{
 const fee=clinicBrand(g.facilities).operatingCost;
 return g.careTimeline?.pendingAdvance||isTrialCampaign(g)&&g.cash<fee?0:fee;
}
// Old model callers may run a pre-learning save before the application's learning migration.
export const clinicalArrivalLimit=(g:Game)=>(g.learning?(level(g)>=2?2:1):(g.day===1?1:2))+facilityCapacityBonus(g.facilities);
const admittedCaseIds=(g:Game)=>new Set([g.draft?.caseId,...Object.keys(g.parkedDrafts??{})]
 .filter((id):id is string=>!!id&&!completedCase(g,id)&&(!g.singleVisitResults||!retiredFollowup(id))));
const authoredDayCap=(g:Game):number=>{
 const base=clinicalArrivalLimit(g);
 if(!isTrialCampaign(g)||g.day<5||!CLINICAL_ROTATION.every(c=>completedCase(g,c.id)))return base;
 const authored=ACTIVE_STORY_CASES.filter(c=>c.day===g.day).length;
 return g.day>=TRIAL_LAST_DAY?Math.min(base,authored):Math.min(base,authored+facilityCapacityBonus(g.facilities));
};
export const trialFinished=(g:Game)=>trialComplete(g)||!!(trialAtLastDay(g)&&g.trialDayClosed);
export function trialMakeupCases(g:Game){
 if(!trialFinished(g)||trialComplete(g))return [];
 const stage=clinicalStage(g);
 return [...CLINICAL_ROTATION.filter(c=>c.stage<=stage).map(c=>c.id),...(CLINICAL_ROTATION.every(c=>completedCase(g,c.id))?ACTIVE_STORY_CASES.map(c=>c.id):[])]
  .filter(id=>!completedCase(g,id)).map(id=>activeCaseInfo(g,id));
}
export function startTrialMakeup(g:Game,id:string):Game{
 if(!trialFinished(g)||g.route!=='trialEnd'||!trialMakeupCases(g).some(c=>c.id===id))return g;
 return startPlayableCase({...g,trialMakeupCase:id},id);
}
export function dailyClinicCapacity(g:Game){
 const finished=g.visits.filter(v=>v.day===g.day&&(!g.singleVisitResults||!retiredFollowup(v.caseId))).length;
 const admitted=admittedCaseIds(g).size;
 const limit=authoredDayCap(g);
 return {limit,finished,admitted,slots:trialFinished(g)?0:Math.max(0,limit-finished-admitted)};
}
function clinicCases(g:Game,includeNewStage=false){
 if(trialFinished(g)){const selected=g.trialMakeupCase;return selected?trialMakeupCases(g).filter(c=>c.id===selected):[];}
 const stage=clinicalStage(g);
 const admitted=admittedCaseIds(g);
 // Existing in-progress visits are never discarded, even when an older save exceeds today's cap.
 const continuing=[...admitted].map(id=>activeCaseInfo(g,id));
 const follows=followupAppointments(g).filter(a=>a.dueDay<=g.day).map(a=>getCase(a.caseId));
 const old=CASES.filter(c=>!completedCase(g,c.id)&&(!c.parent||admitted.has(c.id)||(!g.directResults&&g.visits.some(v=>v.caseId===c.parent&&!v.directResult&&g.day-v.day>=5))));
 const ready=CLINICAL_ROTATION.filter(c=>c.stage<=stage&&!completedCase(g,c.id)).map(c=>c.info);
 const {limit,slots}=dailyClinicCapacity(g);
 const extended=g.contentEdition===2&&CLINICAL_ROTATION.every(c=>completedCase(g,c.id))?
  ACTIVE_STORY_CASES.filter(c=>c.day<=g.day&&!completedCase(g,c.id)).map(c=>getCase(c.id)):[];
 const candidates=g.contentEdition===2?[...follows,...ready,...extended]:[...follows,...old,...ready];
 let unique=candidates.filter((c,i)=>!admitted.has(c.id)&&(!g.singleVisitResults||c.initial)&&candidates.findIndex(x=>x.id===c.id)===i);
 // Stable, game-day rotation avoids permanently starving arrivals behind overdue visits.
 // The catalog includes completed cases/appointments so completing one cannot reshuffle today's rest.
 if(g.day>2){
  const ids=[...(g.careTimeline?.appointments.map(a=>a.caseId)??followupAppointments(g).map(a=>a.caseId)),...(g.contentEdition===2?[]:CASES.map(c=>c.id)),...CLINICAL_ROTATION.map(c=>c.id)];
  const catalog=[...new Set(ids)],offset=(g.day-2)%catalog.length;
  const rank=(id:string)=>{const i=catalog.indexOf(id);return i<0?catalog.length:(i-offset+catalog.length)%catalog.length;};
  const today=new Set(followupAppointments(g).filter(a=>a.dueDay===g.day).map(a=>a.caseId));
  unique.sort((a,b)=>{
   const x=storyCase(a.id),y=storyCase(b.id);
   if(x&&y)return (isTrialCampaign(g)?Number(y.day===g.day)-Number(x.day===g.day):0)||x.day-y.day;
   if(x||y)return x?1:-1;
   return Number(today.has(b.id))-Number(today.has(a.id))||rank(a.id)-rank(b.id);
  });
 }
 if(g.dailyQueue?.day===g.day){
  const ordered=new Map(unique.map(c=>[c.id,c]));
  const locked=g.dailyQueue.ids.flatMap(id=>{
   const candidate=ordered.get(id);
   if(!candidate)return [];
   ordered.delete(id);
   return [candidate];
  });
  // An upgrade appends to today's list. Preserve already shown patients in order.
  const previous=g.dailyQueue.limit??Math.min(2,g.dailyQueue.ids.length||1);
  const additions=[...ordered.values()].filter(c=>previous<limit||includeNewStage&&c.initial&&clinicalCase(c.id)?.stage===stage||!isTrialCampaign(g)&&g.contentEdition===2&&!!storyCase(c.id));
  unique=[...locked,...additions];
 }
 const offered=[...continuing,...unique.slice(0,slots)];
 if(g.singleVisitResults&&g.dailyQueue?.day===g.day){
  const order=new Map(g.dailyQueue.ids.map((id,i)=>[id,i]));
  // An active or parked draft holds its original cohort position; it is not a new slot.
  return offered.sort((a,b)=>(order.get(a.id)??Number.MAX_SAFE_INTEGER)-(order.get(b.id)??Number.MAX_SAFE_INTEGER));
 }
 return offered.sort((a,b)=>Number(!!g.parkedDrafts?.[a.id])-Number(!!g.parkedDrafts?.[b.id]));
}
export const availableCases=(g:Game)=>clinicCases(g);

/** When an action opens cases, fill remaining slots at the end of the day's existing list. */
function openClinicalStage(before:Game,after:Game){
 const oldStage=clinicalStage(before),stage=clinicalStage(after);
 if(!after.learning||stage<=oldStage||stage!==2&&stage!==3)return;
 const queue=after.dailyQueue;
 if(queue?.day===after.day){
  const admitted=admittedCaseIds(after);
  const additions=clinicCases(after,true).filter(c=>!admitted.has(c.id)&&!queue.ids.includes(c.id));
  if(additions.length)after.dailyQueue={...queue,ids:[...queue.ids,...additions.map(c=>c.id)],limit:authoredDayCap(after)};
 }
 return stage;
}
export function followupAppointments(g:Game):{caseId:string;root:string;name:string;round:number;dueDay:number;previousVisitId:string}[]{
 if(g.singleVisitResults)return [];
 if(g.careTimeline)return g.careTimeline.appointments.filter(a=>['scheduled','due','checked-in'].includes(a.status)&&!completedCase(g,a.caseId)).map(a=>({caseId:a.caseId,root:a.root,name:getCase(a.root).name,round:a.round,dueDay:a.dueDay,previousVisitId:a.visitId}));
 if(g.directResults)return [];
 return CLINICAL_CASES.flatMap(c=>{
  const visits=g.visits.filter(v=>v.caseId===c.id||v.followupRecord?.rootCaseId===c.id);const last=visits.at(-1);
  if(!last||last.directResult||visits.some(v=>v.followupRecord?.verified&&v.followupRecord.expected==='improved'))return [];
  const round=(last.followupRecord?.round??0)+1;if(round>3)return [];
  const improved=(!last.clinicalReport?.needle&&last.clinicalReport?.matched)||last.followupRecord?.expected==='improved';
  return [{caseId:'follow-'+c.id+'-'+round+'-'+(improved?'improved':'unchanged'),root:c.id,name:c.info.name,round,dueDay:last.day+5,previousVisitId:last.id}];
 });
}
export function pendingStage(g:Game){const required=clinicalStageTarget(g);return g.learning&&level(g)<required?{required,label:'先研读或阅读名医故事，提升医术再接进阶病例'}:undefined;}
export function emptyClinicStudyPrompt(g:Game){
 if(trialFinished(g)||g.draft||g.careTimeline?.pendingAdvance||g.visits.some(v=>v.day===g.day))return;
 const stage=pendingStage(g);
 if(!stage||availableCases(g).length)return;
 const threshold=experienceForLevel(stage.required);
 const unlocked={...g,xp:threshold};
 openClinicalStage(g,unlocked);
 if(!availableCases(unlocked).length)return;
 return {threshold,missing:threshold-g.xp};
}
export const recipeCost=(r:Stock)=>Math.ceil(MATERIALS.reduce((sum,m)=>sum+(r[m.id]??0)*m.price*(10/m.packSize),0)/10);
export const validRecipe=(r:Stock)=>!!r&&MATERIALS.every(m=>Number.isSafeInteger(r[m.id])&&r[m.id]>=0)&&r.needle===0&&recipeWeight(r)>0;
export const treatmentRecipe=(draft:Draft):Stock=>draft.route==='formula'?{...draft.recipe}:{...emptyStock(),needle:draft.route==='needle'?draft.shots.length:0};
export const canAffordRecipe=(g:Game,r:Stock)=>validRecipe(r)&&HERB_IDS.every(id=>g.stock[id]>=r[id]);
export const GROWTH_FEE_PERCENT=20;
export const GROWTH_VIRTUE_BONUS=1;
export const standardVisitFee=(d:Draft,medicalLevel=1,facilities:readonly string[]=[])=>{
 const c=getCase(d.caseId),base=d.route==='observe'?20:c.fee??(c.initial?40:20);
 const grown=medicalLevel>=2?base+Math.round(base*GROWTH_FEE_PERCENT/100):base;
 return grown+(d.route==='observe'?0:facilityFeeBonus(facilities));
};
export const visitFee=(d:Draft,medicalLevel=1,facilities:readonly string[]=[])=>{
 const standard=standardVisitFee(d,medicalLevel,facilities);
 return d.feeChoice==='waived'?0:d.feeChoice==='half'?Math.ceil(standard/2):standard;
};
export const feeLabel=(choice:FeeChoice)=>choice==='waived'?'免本次诊金':choice==='half'?'诊金减半':'照常收取';
// Sourced cases automatically use authentic observations from this visit.
// Historical workflow cases keep their original manual-citation semantics.
export function judgmentSupport(d:Draft):string[]{const c=clinicalCase(d.caseId);if(d.casePlan&&!c?.revisit)return planEvidence(d).known.map(f=>f.id);return c?[...new Set(c.facts.filter(f=>effectiveClues(d.caseId,d.clues,d.diagnosticRun).some(x=>x.id===f.id&&x.title===f.title)).map(f=>f.id))]:d.support.filter(id=>effectiveClues(d.caseId,d.clues,d.diagnosticRun).some(f=>f.id===id));}
export const citedBasis=(d:Draft)=>d.casePlan&&!clinicalCase(d.caseId)?.revisit?planEvidence(d).known.map(f=>f.title):d.clues.filter(c=>judgmentSupport(d).includes(c.id)&&(!clinicalCase(d.caseId)||clinicalCase(d.caseId)!.facts.some(f=>f.id===c.id&&f.title===c.title))).map(c=>c.title);
export function canConcludeFollowupWithObservation(g:Game,report?:ClinicalReport):boolean{
 const d=g.draft,c=d&&clinicalCase(d.caseId),follow=c?.revisit;
 if(!d||!c||!follow||d.followupOutcome!=='improved')return false;
 if(!g.visits.some(v=>v.id===d.previousVisitId&&v.id!==d.id&&(v.caseId===follow.rootCaseId||v.followupRecord?.rootCaseId===follow.rootCaseId)))return false;
 const clues=effectiveClues(d.caseId,d.clues,d.diagnosticRun);
 const assessment=report??assessClinical(d.caseId,d.clinical,clues,judgmentSupport(d),'observe',d.formula,d.recipe);
 return supportsFollowupObservation(c,d.followupOutcome,assessment,clues);
}
/** Acknowledged imperfect observations advance the task without manufacturing source facts. */
export function recordDiagnosticObservation(g:Game,asset:ObserveAsset,list:ObservationTargets|undefined,session:ObservationSession,closing=false,reference=false):Game{
 if(!g.draft||g.draft.storyProgress||!clinicalCase(g.draft.caseId)||asset.source!=='patient'||!list)return g;
 if(asset.id!==list.assetId||session.assetId!==asset.id||observationTargets(g.draft.caseId,asset)?.version!==list.version)throw Error('本次观察图与记录不一致。');
 const n=copy(g),d=n.draft!,key=(asset.view==='face'?'patient:':'patient-tongue:')+d.id;
 const snapshot=structuredClone(session);
 const protectedPending=closing&&automaticConfirmedPending(snapshot,list);
 if(closing&&snapshot.pending&&!protectedPending){const p=snapshot.pending;snapshot.marks=[...snapshot.marks.filter(m=>m.id!==p.id),{...p,feature:p.feature||'暂不确定',status:'uncertain'}];snapshot.pending=undefined;}
 const confirmedView=protectedPending?{...snapshot,pending:undefined}:snapshot;
 n.observationSessions={...n.observationSessions,[key]:snapshot};d.diagnosticRun=captureObservation(d.diagnosticRun,asset,list,confirmedView,closing,reference);
 if(d.diagnosticRun.observations[asset.view]?.reference||observationProgress(confirmedView,list).complete){const fact=clinicalCase(d.caseId)!.facts.find(f=>f.id===list.factId);if(fact&&!d.clues.some(f=>f.id===fact.id&&f.title===fact.title))d.clues.push(fact);}else d.clues=d.clues.filter(f=>f.id!==list.factId);
 return n;
}
/** Keep the ordered slot of a missing illustration, with no observation credit. */
export function closeUnavailableObservation(g:Game,view:'face'|'tongue'):Game{
 const d=g.draft;
 if(!d||d.storyProgress||!isUnifiedConsultationCase(d.caseId)||g.route!=='observe')return g;
 const fact=view==='face'?'observe':'tongue';
 const diagnosticRun=structuredClone(d.diagnosticRun??newDiagnosticRun());
 if(diagnosticRun.observations[view]?.closed)return g;
 diagnosticRun.observations[view]={
  assetId:'unavailable:'+d.caseId+':'+view,targetVersion:'unavailable-v1',targets:[fact],
  first:{[fact]:false},current:{[fact]:false},closed:true,
 };
 return {...g,draft:{...d,diagnosticRun,clues:d.clues.filter(clue=>clue.id!==fact)}};
}
/** Restore only an unfinished observation's still-present confirmed source record. */
export function repairObservationConfirmations(g:Game):Game{
 let next=g;
 const drafts=[...(g.draft?[{key:null,draft:g.draft}]:[]),...Object.entries(g.parkedDrafts??{}).map(([key,draft])=>({key,draft}))];
 for(const record of drafts){
  const original=record.draft;
  for(const key of [patientObservationKey(original.id,'face'),patientObservationKey(original.id,'tongue'),'study:face','study:tongue']){
   const before=next.observationSessions?.[key];if(!before?.pending)continue;
   const asset=observationAssetById(original.caseId,before.assetId);if(!asset)continue;
   const list=observationTargets(original.caseId,asset),after=repairConfirmedPending(before,list);
   if(after===before)continue;
   if(next===g)next=copy(g);
   next.observationSessions={...next.observationSessions,[key]:after};
   if(asset.source!=='patient'||!list)continue;
   const draft=record.key===null?next.draft!:next.parkedDrafts![record.key];
   const capture=draft.diagnosticRun?.observations[asset.view];
   if(capture)draft.diagnosticRun=captureObservation(draft.diagnosticRun,asset,list,{...after,lastCheckedId:undefined});
   const fact=clinicalCase(draft.caseId)?.facts.find(fact=>fact.id===list.factId);
   if(fact&&(capture?.reference||observationProgress(after,list).complete)){
    if(!draft.clues.some(clue=>clue.id===fact.id&&clue.title===fact.title))draft.clues.push(fact);
   }
  }
 }
 return next;
}
export function observationConfirmationRepairNeeded(raw:string|null):boolean{
 try{const value=JSON.parse(raw??'null');return validateSave(value)&&repairObservationConfirmations(value)!==value;}catch{return false;}
}
/** Synchronize only the current completed sampling record, never a historical visit. */
export function syncPulseEvidence(g:Game):Game{
 const before=g.draft;if(!before?.pulseCompleted||before.storyProgress)return g;
 const n={...g,draft:structuredClone(before)},d=n.draft!,sample={hits:d.pulseHits,total:9,layer:d.pulseLayer,...(d.pulseSampleIds?.length===d.pulseHits?{ids:[...d.pulseSampleIds]}:{})};
 if(!d.diagnosticRun?.pulse)d.diagnosticRun=capturePulse(d.diagnosticRun,sample);
 const result=pulseSamplingResult(d.pulseHits),fact=getCase(d.caseId).pulse;
 d.clues=d.clues.filter(f=>f.id!=='pulse');if(result.usable)d.clues.push(fact);
 return JSON.stringify(d)===JSON.stringify(before)?g:n;
}
export function finishDiagnosticPulse(g:Game,hits:number):Game{
 if(!g.draft)return g;pulseSamplingResult(hits);const n=copy(g),d=n.draft!;d.pulseHits=hits;d.pulseElapsed=9;d.pulseCompleted=true;
 if(storyExamFor(d.caseId)&&d.storyProgress){
  if(g.route!=='pulse'||d.storyProgress.stage!=='pulse')return g;
  const c=storyCase(d.caseId)!;d.storyProgress=stepStory(c,d.storyProgress,{type:'finishStoryPulse',hits});
  d.pulseResultRecorded=false;n.route='pulseResult';n.revision++;return n;
 }
 if(guideInitialExam(n))d.pulseResultRecorded=false;
 d.diagnosticRun=capturePulse(d.diagnosticRun,{hits,total:9,layer:d.pulseLayer,...(d.pulseSampleIds?.length===hits?{ids:[...d.pulseSampleIds]}:{})});
 return navigate(syncPulseEvidence(n),'pulseResult');
}

export function recordGuidedPulseResult(g:Game):Game{
 if(!guideInitialExam(g)||!g.draft?.pulseCompleted)return g;
 const n=copy(g);
 n.draft!.pulseResultRecorded=true;
 return nextGuidedVisit(n);
}
function nextGuidedVisit(g:Game):Game{
 const exam=guidedExamTask(g);
 return exam?navigate({...g,...guidedExamNavigation(g,exam)},exam.route):navigate(g,'diagnose');
}

export function recordClinicalDecision(g:Game,decision:ClinicalDecision):Game{
 const draft=g.draft;
 if(!draft||!clinicalCase(draft.caseId)||!validDecision(decision))return g;
 const saved=draft.clinical;
 // A saved axis is a submitted answer, including deferred judgments. Preserve
 // the current saved value for old drafts; first-answer history is independent.
 // Only the parent persistence transaction makes this returned state visible.
 let next={...decision,eight:{...decision.eight,...saved?.eight}};
 if(g.guidedExams){
  const pattern=saved?.pattern??'',method=saved?.method??'';
  const canSubmit=g.route==='diagnose'&&g.practice==='none'&&!guidedExamTask(g)
   &&(draft.casePlan&&!requiresEightJudgments(g)||initialEightComplete(draft));
  next={
   ...next,
   pattern:pattern||(canSubmit?decision.pattern:''),
   method:method||(canSubmit&&pattern?decision.method:''),
  };
 }
 if(JSON.stringify(next)===JSON.stringify(saved))return g;
 const n=copy(g),d=n.draft!;
 d.diagnosticRun=captureDecision(d.diagnosticRun,next);
 d.clinical=structuredClone(next);
 const index=getCase(d.caseId).judgments.indexOf(patternById(next.pattern)?.name??'');
 d.guess=index<0?null:index;
 return n;
}
export const initialEightComplete=(d:Draft)=>AXES.every(axis=>axis.choices.includes(d.clinical?.eight[axis.id]??''));
export const requiresEightJudgments=(g:Game)=>!!(g.guidedExams&&g.practice==='none'&&g.draft&&!g.draft.storyProgress&&clinicalCase(g.draft.caseId)?.info.initial&&!initialEightComplete(g.draft));
export const caseDecisionComplete=(d:Draft)=>d.casePlan?!!patternById(d.clinical?.pattern??'')&&!!d.clinical?.method:completeDecision(d.clinical);
export function finishClinicalDiagnosis(g:Game):Game{
 if(guidedExamTask(g))throw Error('请先完成本次诊察。');
 if(requiresEightJudgments(g))throw Error('请先完成八纲四组判断，可选择待辨。');
 const d=g.draft;if(!d||!clinicalCase(d.caseId)||!caseDecisionComplete(d))throw Error(d?.casePlan?'请先完成本次证候与治法。':'请先完成八纲、证候与治法。');
 const n=copy(g);if(guideInitialExam(n)&&n.draft!.route==='observe')n.draft!.route=null;n.draft!.support=judgmentSupport(d);n.draft!.guess=getCase(d.caseId).judgments.indexOf(patternById(d.clinical!.pattern)!.name);n.draft!.clinical!.view={axis:d.clinical!.view?.axis??'yinYang',step:'pattern'};return navigate(n,'adjust');
}

export function unresolvedCare(d:Draft):string[]{
 const medical=clinicalCase(d.caseId);
 if(d.casePlan){if(medical?.revisit)return d.casePlan.partial?['经量待下一周期核对']:d.casePlan.reviewed?.length===2?[]:['本次变化仍待核对'];return planEvidence(d).missing;}
 if(medical)return [...requiredInquiryFacts(d.caseId,!!d.scoredInquiry).filter(id=>!effectiveClues(d.caseId,d.clues,d.diagnosticRun).some(c=>c.id===id)).map(id=>({observe:'人物观察',tongue:'舌象记录',pulse:'切脉资料'}[id]??getCase(d.caseId).questions.find(q=>q.id===id)?.question??id)+'尚未记录'),'本例未载完整过敏史、既往史与必要辅助检查，仍需进一步核实'];
 const missing:string[]=[];
 for(const [id,label] of [['observe','人物观察'],['listen','交谈线索']] as const)if(!d.clues.some(c=>c.id===id))missing.push(label+'尚未记录');
 if(!d.clues.some(c=>c.id==='pulse'))missing.push('切脉尚未形成可比较片段');
 else if(d.pulseHits<4)missing.push('脉率尚待确认');
 missing.push('脉象的律、力、长、宽、流、紧尚未观察');
 const questions=getCase(d.caseId).questions.filter(q=>!d.questions.includes(q.id));
 if(questions.length)missing.push('尚未问到：'+questions.map(q=>q.question.replace(/[？?。]$/,'')).join('、'));
 return missing;
}
export function careConversation(d:Draft,id:CareAction):CareConversation{
 const c=getCase(d.caseId),profile=careProfile(d.caseId),title=CARE_ACTIONS.find(a=>a.id===id)!.title;
 if(id==='reason')return {id,title,doctor:'我目前的理解是“'+(d.clinical?Object.values(d.clinical.eight).join(' · ')+'；'+(patternById(d.clinical.pattern)?.name??'证候待辨')+'；'+d.clinical.method:c.judgments[d.guess??0])+'”。我引用的是：'+citedBasis(d).join('；')+'。这个理解仍需在后续记录中核对。',patient:'我明白你这次是根据哪些记录来想的了。'};
 if(id==='concern')return {id,title,doctor:profile.response,patient:profile.reply};
 if(id==='limits')return {id,title,doctor:'我还不能把这些当成已经查明：'+unresolvedCare(d).join('；')+'。今天还不能保证结果，也不会把没观察到的填成正常。',patient:'知道哪些还没弄清，我也能和你一起继续核对。'};
 return {id,title,doctor:c.followup+'我们用你方便的方式记录，不需要为了凑齐而猜。',patient:profile.followupReply};
}
export function recordCareConversation(g:Game,id:CareAction):Game{
 if(!g.draft||!CARE_ACTIONS.some(a=>a.id===id))return g;
 if(id==='reason'&&(g.draft.guess===null||citedBasis(g.draft).length===0))throw new Error('先形成当前理解，并引用本次的记录。');
 const n=copy(g),d=n.draft!,conversation=careConversation(d,id);
 d.careConversations=[...(d.careConversations??[]).filter(c=>c.id!==id),conversation];
 if(!d.explanations.includes(id))d.explanations.push(id);return n;
}
export function setVisitFee(g:Game,choice:FeeChoice):Game{
 if(!g.draft)return g;
 if(!['standard','half','waived'].includes(choice))throw new Error('请选择本次诊金安排。');
 const n=copy(g);n.draft!.feeChoice=choice;return n;
}
const copy=(g:Game):Game=>structuredClone(g);
function addTransaction(g:Game,id:string,title:string,amount:number,kind:string,ref?:string){if(g.transactions.includes(id))return;g.cash+=amount;g.transactions.push(id);g.ledger.unshift({id,title,amount,kind,day:g.day,ref});}
export function navigate(g:Game,route:string):Game{if(['careDiary','patientMail'].includes(route))route='records';if(route==='upgrade')route='ledger';if(!(route in ROUTE_TITLES))return g;const n=['pulseReady','pulseResult'].includes(g.route)?syncPulseEvidence(g):g;const target=trialFinished(n)&&(route==='closeDay'||route==='queue'&&!n.trialMakeupCase)?'trialEnd':route!=='diagnose'&&guidedDecisionRoutes.includes(route)&&requiresEightJudgments(n)?'diagnose':route;return {...n,route:target,revision:n.revision+1};}
// One forward task at a time. Review pages never become required work again.
export function visitTask(g:Game){
 const d=g.draft;
 if(!d)return {step:0,route:'queue',label:'接待下一位患者',detail:'从候诊名单选择一位来访者。'};
 const story=d.storyProgress&&storyCase(d.caseId);
 if(story)return storyTask(story,d.storyProgress!);
 const med=clinicalCase(d.caseId),exam=guidedExamTask(g),scored=!!d.scoredInquiry;
 if(exam)return exam;
 if(requiresEightJudgments(g))return {step:1,route:'diagnose',label:'完成八纲判断',detail:'四组可以选择待辨，再继续证候与治法。'};
 if(d.casePlan&&!d.clinicalNeedleId){
  if(med?.revisit&&d.casePlan.action!=='adjust')return {step:0,route:'revisit',label:'核对本次变化',detail:'先读患者带回的记录，再决定后续。'};
  if(!d.casePlan.action&&!guideInitialExam(g))return {step:0,route:'visit',label:'从患者原话开始',detail:'只补问能影响本次判断的线索。'};
  if(guideInitialExam(g)&&d.route==='observe')return {step:2,route:'adjust',label:'确认观察计划',detail:'记下这次决定与要观察的表现。'};
  if(!caseDecisionComplete(d))return {step:1,route:'diagnose',label:'根据记录形成判断',detail:'参考已经得到的证据，先提交自己的判断。'};
  return {step:2,route:'adjust',label:'确认本次安排',detail:'依据本次判断选方，或回去补证、先观察。'};
 }
 if(med?.revisit&&!d.followupOutcome)return {step:0,route:'revisit',label:'核对本次变化',detail:'收好本次记录，选择好转、未变或待核实。'};
 if(med&&!scored){
  const missing=med.requiredFacts.filter(id=>!effectiveClues(d.caseId,d.clues,d.diagnosticRun).some(f=>f.id===id&&med.facts.some(source=>source.id===id&&source.title===f.title)));
  const optionalProbe=med.revisit?undefined:mealComparison(med.id)?.evidenceId;
  const question=missing.find(id=>id!==optionalProbe&&!['observe','tongue','pulse'].includes(id));
  if(question)return {step:0,route:'visit',label:'问清本次不适',detail:'回答会显示在问题下方；问完后继续观察人物。'};
  if(missing.includes('observe')&&!d.diagnosticRun?.observations.face?.closed)return {step:0,route:'observe',label:'观察患者并记录所见',detail:'记下整体所见后，接着看舌象。圈选细节可选。'};
  if(missing.includes('tongue')&&!d.diagnosticRun?.observations.tongue?.closed)return {step:0,route:'observe',label:'看舌象并记录所见',detail:'人物观察已完成；记下舌象后进入切脉。'};
  if(missing.includes('pulse')&&!d.diagnosticRun?.pulse)return {step:0,route:'pulseReady',label:'切脉采样',detail:'完成这一轮采样后，直接进入辨证。'};
 }
 if(med){
  if(!completeDecision(d.clinical))return {step:1,route:'diagnose',label:'完成辨证',detail:'逐项选择后立即查看反馈，选好证候与治法后直接进入方案。'};
 }
 if(!scored&&d.clues.length<3)return {step:0,route:'visit',label:'问清本次不适',detail:`再记录${3-d.clues.length}条线索，再进入辨证。`};
 if(!med&&(d.guess===null||!citedBasis(d).length))return {step:1,route:'diagnose',label:'完成辨证',detail:'形成判断并引用本次依据。'};
 if(d.clinicalNeedleId){
  if(clinicalNeedleTargetsReady(d)&&d.shots.length===d.targets.length)return {step:2,route:'needleResult',label:'核对针灸记录',detail:'分开查看选穴依据与本轮点击，再确认结案。'};
  return {step:2,route:'needleSelect',label:'继续针灸研习',detail:'先核对选穴，已保存的点击可接着完成。'};
 }
 if(d.route==='needle'&&d.targets.length!==3)return {step:2,route:'needleSelect',label:'选择针灸目标',detail:'选好目标后完成时机操作。'};
 if(d.route==='needle'&&d.shots.length<d.targets.length)return {step:2,route:'needle',label:'完成针灸操作',detail:`已完成${d.shots.length}/${d.targets.length}个目标。`};
 if(med?.revisit&&canConcludeFollowupWithObservation(g))return {step:2,route:'adjust',label:'确认观察安排',detail:'本次资料支持先观察，确认后将这次复诊归档。'};
 return {step:2,route:'adjust',label:'确认方案并结案',detail:'在同一页选方、调整克数、补齐缺药并结案，无需抓药或医嘱操作。'};
}
export function parkVisit(g:Game):Game{
 if(!g.draft)return navigate(g,'queue');
 const n=copy(g);n.parkedDrafts={...n.parkedDrafts,[n.draft!.caseId]:n.draft!};n.draft=null;n.practice='none';n.route='queue';return n;
}
export const startPlayableCase=(g:Game,id:string)=>startCase(g,id,true,true);
export function startCase(g:Game,id:string,enableCasePlans=false,enableScoredInquiry=false):Game{
 if(completedCase(g,id))return navigate({...g,selectedRecord:g.visits.find(v=>v.caseId===id)!.id},'record');
 const waiting=availableCases(g);
 if(!waiting.some(c=>c.id===id))throw new Error('这位患者尚未到本次来访时段。');
 const limit=authoredDayCap(g);
 const previousQueue=g.dailyQueue?.day===g.day?g.dailyQueue:undefined;
 if(!trialFinished(g)&&(!previousQueue||(previousQueue.limit??Math.min(2,previousQueue.ids.length||1))<limit)){
  const ids=[...new Set([...(previousQueue?.ids??[]),...waiting.map(c=>c.id)])];
  g={...g,dailyQueue:{day:g.day,ids,limit}};
 }
 if(g.draft?.caseId===id){const exam=guidedExamTask(g);return navigate({...g,practice:'none',...(exam?guidedExamNavigation(g,exam):{})},visitTask(g).route);}
 const n=copy(g);n.parkedDrafts={...n.parkedDrafts};
 if(n.draft)n.parkedDrafts[n.draft.caseId]=n.draft;
 n.draft=n.parkedDrafts[id]??null;delete n.parkedDrafts[id];n.selectedCase=id;n.practice='none';
 const story=storyCase(id);
 const unified=isUnifiedConsultationCase(id)&&!!(n.guidedExams||n.draft?.clinical);
 const legacyStory=story&&(!unified||n.draft?.storyProgress);
 if(!n.draft){
  const c=legacyStory?storyInfo(story):getCase(id);
  const medical=legacyStory?undefined:clinicalCase(id);
  const scored=(enableScoredInquiry||unified)&&!legacyStory&&!!scoredInquiryRounds(id);
  n.draft={
   ...(scored?{[id===QINGHE_CASE?'qingheInquiry':'scoredInquiry']:{version:1 as const,answers:[]}}:{}),
   ...(medical?.revisit?{previousVisitId:followupAppointments(g).find(a=>a.caseId===id)?.previousVisitId}:{}),
   ...(medical?{clinical:{eight:{},pattern:'',method:''},diagnosticRun:newDiagnosticRun()}:{}),
   id:'visit-'+id,caseId:id,clues:[{id:'chief',kind:'自述',title:c.quote,detail:'本次来访的原始主诉。'}],
   questions:[],guess:null,support:[],route:null,formula:medical?'':c.formula,recipe:emptyStock(),
   targets:[],shots:[],pulseLayer:'浅',pulseHits:0,pulseElapsed:0,pulseSampleIds:[],explanations:[],
  };
 }
 if(legacyStory)n.draft.storyProgress=continueStoryProgress(story,n.draft.storyProgress??newStoryProgress());
 if(enableCasePlans&&threePlan(id)&&!g.parkedDrafts?.[id]&&!g.visits.some(v=>v.caseId===id)){
  const prior=n.visits.find(v=>v.id===n.draft!.previousVisitId);
  if((getCase(id).initial||prior?.casePlan&&prior.route!=='needle')&&!n.draft!.casePlan)n.draft!.casePlan={version:1,...(prior?.casePlan?.target?{target:prior.casePlan.target}:{})};
 }
 if(n.careTimeline){const a=n.careTimeline.appointments.find(a=>a.caseId===id&&['scheduled','due'].includes(a.status));if(a)a.status='checked-in';}
 const exam=guidedExamTask(n);if(exam)Object.assign(n,guidedExamNavigation(n,exam));else n.route=visitTask(n).route;n.revision++;return n;
}
/** Offer an explicit exit when a prior release saved a story patient within a retired rhythm activity. */
export function retiredStoryPulsePhase(g:Game):'pulseReady'|'pulseResult'|undefined{
 const d=g.draft,p=d?.storyProgress;
 if(g.practice!=='none'||!d||!p||!storyNoPulseRequired(d.caseId))return;
 if(!['pulse','pulseReady','pulseResult'].includes(g.route)&&!(g.route==='pause'&&g.returnTo==='pulseReady'))return;
 if(p.stage==='pulse')return 'pulseReady';
 if(p.stage==='pulseResult')return 'pulseResult';
}
export function continueRetiredStoryPulse(g:Game):Game{
 const phase=retiredStoryPulsePhase(g);if(!phase)return g;
 // Explicit user action: close only this obsolete task. Never synthesize pulse results or settle the visit.
 return advanceStoryClinic({...g,route:phase,returnTo:'queue'},{type:'recordStoryPulse'});
}
/** Additional authored game cases use the same draft, queue and persisted visit log. */
export function advanceStoryClinic(g:Game,action:StoryAction):Game{
 const d=g.draft,c=d&&storyCase(d.caseId),p=d?.storyProgress;
 if(!d||!c||!p||g.route!==storyTask(c,p).route||completedCase(g,c.id))return g;
 const realAction=action.type==='observeStory'?{...action,marked:(g.observationSessions?.[patientObservationKey(d.id,'face')]?.marks.length??0)>0}:action;
 if(realAction.type==='reviewStorySources'&&(!c.sourceCards?.length||c.sourceCards.some(row=>!d.clues.some(clue=>clue.id==='story-note-'+row.questionIndex&&clue.title.trim()))))return g;
 if(realAction.type==='finishStoryPulse')return g; // Only the real timing runtime may finish a sample.
 const result=stepStory(c,p,realAction);
 if(result===p)return g;
 const n=copy(g),clues=storyClues(c,result);
 const originalChief=d.clues.find(clue=>clue.id==='chief');if(originalChief)clues[0]=originalChief;
 // Keep accepted source facts from older authored rounds. Replacing copy is not a correction to a player's record.
 for(let i=1;i<clues.length;i++){
  const match=/^story-note-(\d+)$/.exec(clues[i].id);
  if(!match)continue;
  const index=Number(match[1]);
  if(action.type==='answer'&&action.index===index||action.type==='clarify'&&index===p.round)continue;
  const previously=d.clues.find(x=>x.id===clues[i].id);if(previously)clues[i]=previously;
 }
 if(action.type==='retryStoryPulse'){n.draft!.pulseCompleted=false;n.draft!.pulseElapsed=0;n.draft!.pulseHits=0;n.draft!.pulseSampleIds=[];n.draft!.pulseResultRecorded=false;}
 if(action.type==='recordStoryPulse')n.draft!.pulseResultRecorded=true;
 n.draft!.storyProgress=result;n.draft!.clues=clues;n.route=storyTask(c,result).route;
 if(storyComplete(c,result)){
  const record:Visit={id:d.id,caseId:c.id,day:g.day,period:g.period,directResult:true,storyProgress:result,
   clues,guess:0,correct:true,route:'story',formula:'',recipe:emptyStock(),targets:[],shots:[],
   income:0,cost:0,xp:0,note:c.urgent?'已求援并完成交接，患者结果未知。':c.feedback};
  if(storyExamFor(c.id)&&result.observation==='marked')record.observationMarks=structuredClone(n.observationSessions?.[patientObservationKey(d.id,'face')]?.marks??[]);
  if(storyReauthored(c.id)&&!c.urgent)record.note=recordedStoryCase(c,clues).feedback;
  n.visits.push(record);if(n.trialMakeupCase===c.id)delete n.trialMakeupCase;n.draft=null;n.lastVisitId=record.id;n.selectedRecord=record.id;n.route='settlement';
  if(!trialComplete(g)&&trialComplete(n))n.trialReviewPromptDay=TRIAL_LAST_DAY;
 }
 n.revision++;return n;
}
export function addClue(g:Game,clue:Clue):Game{if(!g.draft)return g;const n=copy(g);if(!n.draft!.clues.some(c=>c.id===clue.id))n.draft!.clues.push(clue);return n;}
export function ask(g:Game,id:string):Game{
 if(!g.draft||scoredInquiryOf(g.draft))return g;const questions=g.draft.casePlan&&!clinicalCase(g.draft.caseId)?.revisit?planQuestions(g.draft.caseId):getCase(g.draft.caseId).questions;const q=questions.find(q=>q.id===id);if(!q)return g;
 const n=addClue(g,q.clue),d=n.draft!;if(!d.questions.includes(id))d.questions.push(id);
 const turns=d.inquiry?.turns??[];d.inquiry={current:id,turns:turns.some(t=>t.id===id)?turns:[...turns,{id,question:q.question,answer:q.answer,kind:'question',clueId:q.clue.id}]};return n;
}
export function answerScoredInquiry(g:Game,index:number,key:InquiryOption):Game{
 const draftBefore=g.draft;
 if(g.route!=='visit'||!draftBefore)return g;
 const inquiry=scoredInquiryOf(draftBefore);
 if(!inquiry||inquiry.awaitingNext||index!==inquiry.answers.length)return g;
 const outcome=scoredInquiryOutcome(draftBefore.caseId,index,key);
 if(!outcome)return g;
 const next=copy(g),draft=next.draft!;
 const progress=scoredInquiryOf(draft)!;
 progress.answers.push(key);
 progress.awaitingNext=true;
 const id=inquiryTurnId(draft.caseId,index);
 const clue=outcome.clue;
 if(clue&&!draft.clues.some(item=>item.id===clue.id))draft.clues.push({...clue});
 if(outcome.points===10&&clue&&!draft.questions.includes(clue.id))draft.questions.push(clue.id);
 draft.inquiry={current:id,turns:[...(draft.inquiry?.turns??[]),{
  id,question:outcome.question,answer:outcome.answer,kind:'question',clueId:outcome.clue?.id,
 }]};
 return next;
}
export function nextScoredQuestion(g:Game):Game{
 const draft=g.draft;
 const inquiry=draft&&scoredInquiryOf(draft);
 if(!inquiry?.awaitingNext||scoredInquiryComplete(inquiry))return g;
 const next=copy(g);
 delete scoredInquiryOf(next.draft!)!.awaitingNext;
 return next;
}
export {answerScoredInquiry as answerQingheInquiry,nextScoredQuestion as nextQingheQuestion};
function casePlanInquiryReady(d:Draft){
 const inquiry=scoredInquiryOf(d);
 return inquiry?scoredInquiryComplete(inquiry):planEvidence(d).known.length>0;
}

export function askConcern(g:Game):Game{
 if(!g.draft)return g;const n=copy(g),d=n.draft!,turns=d.inquiry?.turns??[];
 d.inquiry={current:'concern',turns:turns.some(t=>t.id==='concern')?turns:[...turns,{id:'concern',question:'眼下最让你牵挂的是什么？',answer:careProfile(d.caseId).concern,kind:'concern'}]};return n;
}
export function clinicalNeedleEligibility(d:Draft):string|undefined{
 const rule=clinicalNeedleRule(d.caseId);
 if(!rule)return '本例暂无针灸研习安排。';
 if(isUnifiedConsultationCase(d.caseId))return completeDecision(d.clinical)?undefined:'先完成本次八纲、证候和治法。';
 if(!clinicalNeedleBasis(d.caseId,d.clues))return '先向沈青禾补问饭后变化，记下这次的原话。';
 if(!completeDecision(d.clinical)||d.clinical!.pattern!==rule.pattern||d.clinical!.method!==rule.method)return '先回到辨证，核对证候和对应治法。';
}
export function startClinicalNeedle(g:Game):Game{
 const d=g.draft,rule=d&&clinicalNeedleRule(d.caseId);
 if(!d||!rule||g.practice!=='none'||visitTask(g).step!==2)throw Error('请先完成本次诊察与辨证。');
 if(!d.clinicalNeedleId&&(d.route==='needle'||d.recipe.needle>0))throw Error('这份旧针灸记录可从原来的入口继续。');
 const issue=clinicalNeedleEligibility(d);if(issue)throw Error(issue);
 if(d.clinicalNeedleId===rule.id){
  if(d.needleTechnique)return navigate(g,'needleSelect');
  const n=copy(g);n.draft!.needleTechnique=expectedNeedleTechnique(d.caseId);return navigate(n,'needleSelect');
 }
 const n=copy(g),draft=n.draft!;
 if(draft.route==='formula'&&draft.formula){
  draft.treatmentUI??={step:'select',selectedHerb:'renshen',extras:[],recipes:{}};
  draft.treatmentUI.recipes[draft.formula]={...draft.recipe};
 }
 draft.route='needle';draft.clinicalNeedleId=rule.id;draft.formula='';draft.recipe=emptyStock();draft.targets=[];draft.shots=[];
 draft.needleTechnique=expectedNeedleTechnique(d.caseId);
 return navigate(n,'needleSelect');
}
function clearClinicalNeedle(d:Draft){
 if(!d.clinicalNeedleId)return;
 delete d.clinicalNeedleId;
 d.targets=[];d.shots=[];
}
export function leaveClinicalNeedle(g:Game):Game{
 if(!g.draft?.clinicalNeedleId)return g;
 const n=copy(g),d=n.draft!;clearClinicalNeedle(d);d.route=null;
 if(d.treatmentUI)d.treatmentUI.step='select';
 return navigate(n,'adjust');
}
export function toggleClinicalNeedlePoint(g:Game,id:string):Game{
 const d=g.draft,rule=d&&clinicalNeedleRule(d.caseId);
 if(!d||!rule||d.clinicalNeedleId!==rule.id||d.shots.length||!rule.options.some(point=>point.id===id))throw Error('本轮选穴暂时不能修改。');
 if(!d.targets.includes(id)&&d.targets.length===rule.points.length)throw Error('先移除一个已选穴位。');
 const targets=d.targets.includes(id)?d.targets.filter(point=>point!==id):[...d.targets,id];
 return {...g,draft:{...d,targets}};
}
function validClinicalNeedleShot(visitId:string,target:string,shot:Shot|undefined){
 return !!shot&&shot.id===visitId+'-'+target&&shot.target===target&&Number.isFinite(shot.error)&&shot.error>=0
  &&validNeedleTimingReading(shot)&&shot.timingMs===Math.abs(shot.signedTimingMs);
}
function clinicalNeedleTargetsReady(d:Draft){
 const rule=clinicalNeedleRule(d.caseId);
 if(!rule||d.targets.length!==rule.points.length||new Set(d.targets).size!==d.targets.length)return false;
 return isUnifiedConsultationCase(d.caseId)?d.targets.every(id=>rule.options.some(point=>point.id===id)):clinicalNeedleSelectionMatches(d.targets);
}
function needleReportBasis(d:Pick<Draft,'caseId'|'clues'>):string|undefined{
 return clinicalNeedleBasis(d.caseId,d.clues)?.title??(isUnifiedConsultationCase(d.caseId)?'本次选穴依据待核对':undefined);
}
export function clinicalNeedleBlock(g:Game,finish=false):string|undefined{
 const d=g.draft,rule=d&&clinicalNeedleRule(d.caseId);
 if(!d||!rule||g.practice!=='none'||d.route!=='needle'||d.clinicalNeedleId!==rule.id)return '先选择本次针灸研习安排。';
 const issue=clinicalNeedleEligibility(d);if(issue)return issue;
 if(d.targets.length!==rule.points.length)return rule.points.length===3?'请选齐三穴，再核对本例研习参考。':'请选齐'+rule.points.length+'个穴位，再核对本例研习参考。';
 if(!clinicalNeedleTargetsReady(d))return '这组与本例研习参考不同，可回看依据后调整。';
 if(d.shots.length>d.targets.length||!d.shots.every((shot,index)=>validClinicalNeedleShot(d.id,d.targets[index],shot)))return '本轮记录需要核对，请返回选穴。';
 if(finish&&d.shots.length!==d.targets.length)return d.targets.length===3?'完成本轮三次点击后，再确认结案。':'完成本轮'+d.targets.length+'次点击后，再确认结案。';
 if(g.stock.needle<d.targets.length)return d.targets.length===3?'针灸耗材不足，补齐三份即可继续。':'针灸耗材不足，补齐'+d.targets.length+'份即可继续。';
}
export function startClinicalNeedleTiming(g:Game):Game{
 const issue=clinicalNeedleBlock(g);if(issue)throw Error(issue);
 if(!g.draft!.needleTechnique){
  const n=copy(g);n.draft!.needleTechnique=expectedNeedleTechnique(n.draft!.caseId);g=n;
 }
 return navigate(g,g.draft!.shots.length===g.draft!.targets.length?'needleResult':'needle');
}
function recordClinicalNeedleShot(g:Game,shot:Shot):Game{
 const d=g.draft!,issue=clinicalNeedleBlock(g);
 if(g.route!=='needle'||issue)throw Error(issue??'先进入本轮点击练习。');
 if(d.shots.some(saved=>saved.id===shot.id&&saved.target===shot.target))return g;
 const target=d.targets[d.shots.length];
 if(!target||!validClinicalNeedleShot(d.id,target,shot))throw Error('请点击本轮当前亮起的目标。');
 return {...g,draft:{...d,shots:[...d.shots,{...shot}]}};
}
export function chooseFormula(g:Game,id:string,preserveDraft=false):Game{
 if(!g.draft)return g;const f=FORMULAS.find(f=>f.id===id);if(!f)return g;
 if(isUnifiedConsultationCase(g.draft.caseId)&&!clinicalCase(g.draft.caseId)?.rules.length)throw Error('本例可选择针灸研习或暂缓处置。');
 const n=copy(g),d=n.draft!;
 const ui=d.treatmentUI??{step:'select' as const,selectedHerb:Object.keys(f.recipe)[0] as HerbId,extras:[],recipes:{}};
 if(d.formula&&d.route==='formula')ui.recipes[d.formula]={...d.recipe};
 clearClinicalNeedle(d);
 d.route='formula';d.formula=id;d.recipe={...((preserveDraft?ui.recipes[id]:undefined)??{...emptyStock(),...f.recipe})};d.migratedDose=false;
 d.treatmentUI={...ui,step:'select',extras:HERB_IDS.filter(h=>d.recipe[h]>0&&!(h in f.recipe)),selectedHerb:Object.keys(f.recipe)[0] as HerbId};delete d.treatmentUI.undo;delete d.treatmentUI.lastChange;n.route='adjust';return n;
}
export function setHerbGrams(g:Game,id:HerbId,grams:number):Game{
 if(!g.draft||!HERB_IDS.includes(id))throw new Error('先打开本次方药调剂。');
 if(!Number.isSafeInteger(grams)||grams<0||grams>999)throw new Error('药材用量须为0到999的整数克。');
 const n=copy(g),d=n.draft!,old=d.recipe[id];
 d.treatmentUI??={step:'adjust',selectedHerb:id,extras:[],recipes:{}};
 d.treatmentUI.undo={...d.recipe};d.treatmentUI.selectedHerb=id;d.treatmentUI.lastChange=getMaterial(id).name+' '+old+'→'+grams+'g';
 d.recipe[id]=grams;if(d.formula)d.treatmentUI.recipes[d.formula]={...d.recipe};d.migratedDose=false;return n;
}
export function openDispensing(g:Game):Game{
 const d=g.draft;if(!d||d.route!=='formula'||!canAffordRecipe(g,d.recipe))throw Error('先确认本次方药与克数，并补齐药柜库存。');
 const n=copy(g);if(!d.dispensing||!sameDispensingRecipe(d.dispensing,d.formula,d.recipe))n.draft!.dispensing=freshDispensing(d.formula,d.recipe);
 n.draft!.dispensingRequired=true;n.route='dispense';return n;
}
export function changeDispensing(g:Game,action:DispensingAction):Game{
 const d=g.draft;if(!d?.dispensing||d.route!=='formula')return g;
 if(!sameDispensingRecipe(d.dispensing,d.formula,d.recipe))throw Error('处方有变化，请回药材加减页重新核药。');
 const changed=dispensingAction(d.dispensing,action);if(changed===d.dispensing)return g;
 const n=copy(g);n.draft!.dispensing=changed;return n;
}
export function recordShot(g:Game,shot:Shot):Game{if(g.practice==='none'&&g.draft?.clinicalNeedleId)return recordClinicalNeedleShot(g,shot);const n=copy(g);if(n.practice!=='none'){if(!n.practiceShots.some(x=>x.id===shot.id))n.practiceShots.push(shot);return n;}if(!n.draft||n.draft.shots.some(x=>x.id===shot.id))return g;if(!n.draft.targets.includes(shot.target))throw new Error('该目标不在本轮组合中。');if(n.stock.needle<1)throw new Error('针灸耗材不足，请先采购。');n.stock.needle--;n.draft.shots.push(shot);n.draft.recipe.needle++;return n;}
// Historical workflow cases keep their original evaluation; sourced cases record a full clinical report.
export function setCasePlanTarget(g:Game,target:PlanTarget):Game{
 const d=g.draft;
 if(!d?.casePlan||!planTargets(d.caseId).some(option=>option.id===target))return g;
 const n=copy(g);n.draft!.casePlan!.target=target;return n;
}
export function chooseCasePlanObservation(g:Game):Game{
 const d=g.draft;
 if(!d?.casePlan||clinicalCase(d.caseId)?.revisit||!casePlanInquiryReady(d))throw Error('请先记下一条可用线索。');
 if(guidedExamTask(g))throw Error('请先完成本次诊察。');
 if(requiresEightJudgments(g))throw Error('请先完成八纲四组判断，可选择待辨。');
 const n=copy(g);n.draft!.route='observe';if(threePlan(d.caseId)?.targets.length===1)n.draft!.casePlan!.target=threePlan(d.caseId)!.targets[0].id as PlanTarget;return navigate(n,guideInitialExam(n)?'adjust':'visit');
}
export function startCasePlanDiagnosis(g:Game):Game{
 const exam=guidedExamTask(g);if(exam)return navigate({...g,...guidedExamNavigation(g,exam)},exam.route);
 const d=g.draft;
 if(d?.scoredInquiry&&!d.casePlan)return navigate(g,'diagnose');
 if(!d?.casePlan||clinicalCase(d.caseId)?.revisit||!casePlanInquiryReady(d))throw Error('请先从患者原话记下一项可用线索。');
 const n=copy(g);n.draft!.casePlan!.action='adjust';if(n.draft!.route==='observe')n.draft!.route=null;return navigate(n,'diagnose');
}
export function reviewCasePlanNote(g:Game,index:number):Game{
 const d=g.draft;
 if(!d?.casePlan||!clinicalCase(d.caseId)?.revisit||index!==0&&index!==1)return g;
 if(d.casePlan.reviewed?.includes(index))return g;
 const n=copy(g);n.draft!.casePlan!.reviewed=[...(d.casePlan.reviewed??[]),index];
 return n;
}
export function finishCasePlan(g:Game,action:'observe'|'adjust'|'archive'):Game{
 const d=g.draft,c=d&&clinicalCase(d.caseId);
 if(!d?.casePlan||!c)return g;
 const n=copy(g),draft=n.draft!;
 const plan=draft.casePlan!;
 if(c.revisit){
  if(plan.reviewed?.length!==2)throw Error('请先对照患者带回的两条记录。');
  if(action==='observe'&&!plan.target)throw Error('请选一项要继续核对的目标。');
  if(action==='archive'&&c.revisit.outcome!=='improved')throw Error('这次仍有不适，请留下继续核查的安排。');
  draft.followupOutcome=action==='archive'?'improved':action==='observe'?'uncertain':c.revisit.outcome;
  if(action==='archive'&&c.revisit.rootCaseId==='clinic-blood')plan.partial=true;
 }else{
  if(action!=='observe'||!casePlanInquiryReady(draft)||!plan.target)throw Error('请先记下一条线索，并选定想在下次核对的目标。');
 }
 plan.action=action;
 if(action==='adjust')return navigate(n,'diagnose');
 draft.route='observe';
 return commitVisit(n,'observe');
}
export function commitVisit(g:Game,route?:'observe',acceptMissingEvidence=false):Game{
 const draft=g.draft;if(!draft)return g;
 if(draft.storyProgress)throw Error('请用本次来访的原有流程结案。');
 const d=route?{...draft,route}:draft;
 if(g.visits.some(v=>v.id===d.id))return {...g,route:'settlement',lastVisitId:d.id,draft:null};
 if(guidedExamTask(g))throw Error('请先完成本次诊察。');
 if(requiresEightJudgments(g))throw Error('请先完成八纲四组判断，可选择待辨。');
 const clinical=clinicalCase(d.caseId);
 if(clinical?.revisit&&!d.followupOutcome)throw new Error('请先对照上次记录，判断本次变化。');
 const usePlan=!!d.casePlan&&d.route!=='needle';
 if(clinical&&(!usePlan||d.route==='formula')&&!(usePlan?caseDecisionComplete(d):completeDecision(d.clinical)))throw new Error(usePlan?'请先完成本次证候与治法。':'请先完成八纲、证候与治法；暂不确定的项目可以明确选择待辨。');
 const revisit=clinical?.revisit;
 if(usePlan){
  if(revisit){if(d.casePlan!.reviewed?.length!==2)throw Error('请先读完患者带回的新记录。');}
  else if(!casePlanInquiryReady(d))throw Error('请先从患者原话记下一项可用线索。');
  if(d.route==='formula'&&!revisit&&planEvidence(d).missing.length&&!acceptMissingEvidence)throw Error('还有重要线索待核对。先补问、先观察，或明确保留缺口再结案。');
  if(d.route==='observe'&&!revisit&&!d.casePlan!.target)throw Error('请先选择本次观察目标。');
 }else if(!d.scoredInquiry&&((!clinical&&d.guess===null)||d.clues.length<3||citedBasis(d).length<1))throw new Error('请先记录至少两条新线索，并引用一条本次判断依据。');
 if(!d.route)throw new Error('先选择本次安排。');
 if(d.route==='formula'&&!canAffordRecipe(g,d.recipe))throw new Error('库存不足，方案已保留，请补充材料。');
 let needle:ClinicalNeedleReport|undefined;
 if(d.route==='needle'&&d.clinicalNeedleId){
  const issue=clinicalNeedleBlock(g,true);if(issue)throw Error(issue);
  const rule=clinicalNeedleRule(d.caseId)!;
  needle={ruleId:rule.id,basis:needleReportBasis(d)!,points:d.targets.map(id=>({...rule.options.find(point=>point.id===id)!})),...(d.needleTechnique?{technique:d.needleTechnique}:{})};
 }else if(d.route==='needle'&&d.shots.length<d.targets.length)throw new Error('本轮目标尚未完成，可以暂存后继续。');
 const required=requiredInquiryFacts(d.caseId,!!d.scoredInquiry);
 const rawMedical=assessClinical(d.caseId,d.clinical,effectiveClues(d.caseId,d.clues,d.diagnosticRun),judgmentSupport(d),d.route,d.formula,d.recipe,needle,required);
 if(d.scoredInquiry&&!usePlan&&d.route==='formula'&&rawMedical?.missing.length&&!acceptMissingEvidence)throw Error('还有重要线索待核对。先观察，或明确保留缺口再结案。');
 const observationClosed=d.route==='observe'&&(usePlan?d.casePlan!.action==='archive'&&d.followupOutcome==='improved'&&revisit?.outcome==='improved':canConcludeFollowupWithObservation(g,rawMedical));
 const medical=usePlan&&rawMedical?applyPlanEvidence(rawMedical,d,observationClosed):rawMedical;
 if(route==='observe'&&!usePlan&&!d.scoredInquiry&&!observationClosed)throw Error('本次资料仍待核对，请先确认复诊变化与判断依据。');
 const n=observationClosed&&!g.learning?ensureLearning(g):copy(g),c=getCase(d.caseId),correct=medical?medical.matched:d.guess===c.correct&&(d.route==='observe'||d.route==='formula'&&validRecipe(d.recipe)||d.route==='needle'&&d.targets.length===3&&d.targets.every(t=>c.targets.includes(t)));
 const medicalLevel=g.learning?level(g):1,quotedIncome=visitFee(d,medicalLevel,g.facilities),xp=g.learning?0:c.initial?30+(correct?15:0):20;
 const follow=clinical?.revisit;
 const followupRecord:FollowupRecord|undefined=follow&&d.previousVisitId&&d.followupOutcome?{comparisons:usePlan?planComparisons(g,d):follow.comparisons.map(item=>({...item,before:clinicalCase(g.visits.find(v=>v.id===d.previousVisitId)?.caseId??'')?.revisit?.comparisons.find(old=>old.label===item.label)?.after??item.before})),rootCaseId:follow.rootCaseId,previousVisitId:d.previousVisitId,round:follow.round,expected:follow.outcome,chosen:d.followupOutcome,verified:observationClosed||d.followupOutcome===follow.outcome&&!!medical?.matched&&(usePlan||clinical.requiredFacts.every(id=>d.clues.some(clue=>clue.id===id&&clinical.facts.some(f=>f.id===id&&f.title===clue.title)))&&['digest','general'].some(id=>judgmentSupport(d).includes(id))),basis:usePlan?planComparisons(g,d).map(item=>item.after):citedBasis(d),...(observationClosed?{observationClosed:true as const}:{})}:undefined;
 let virtueBonus=medicalLevel>=2&&n.learning&&medical?.matched&&medical.evidence&&!medical.missing.length&&
  medical.eight.every(axis=>axis.correct)&&(!follow||followupRecord?.verified)?GROWTH_VIRTUE_BONUS:0;
 const care:CareRecord={basis:usePlan&&followupRecord?followupRecord.basis:citedBasis(d),unresolved:unresolvedCare(d),conversations:structuredClone(d.careConversations??[]),fee:{choice:d.feeChoice??'standard',standard:standardVisitFee(d,medicalLevel,g.facilities),paid:quotedIncome}};
 const inquiry=scoredInquiryOf(d);
 const savedInquiry=inquiry?{[d.qingheInquiry?'qingheInquiry':'scoredInquiry']:{version:1 as const,answers:[...inquiry.answers]}}:{};
 const v:Visit={...savedInquiry,...(g.directResults?{directResult:true as const}:{}),...(usePlan?{casePlan:structuredClone(d.casePlan)}:{}),diagnosticRun:d.diagnosticRun?structuredClone(d.diagnosticRun):undefined,period:g.period,dispensing:d.route==='formula'&&dispensingComplete(d.dispensing,d.formula,d.recipe)?structuredClone(d.dispensing):undefined,followupRecord,clinical:d.clinical?structuredClone(d.clinical):undefined,clinicalReport:medical,listeningState:d.listeningState?structuredClone({...d.listeningState,pending:''}):undefined,inquiry:d.inquiry?structuredClone(d.inquiry):undefined,observationMarks:structuredClone(patientObservationMarks(g.observationSessions,d.id)),id:d.id,caseId:d.caseId,day:g.day,clues:d.clues,guess:d.guess??getCase(d.caseId).judgments.indexOf(patternById(d.clinical?.pattern??'')?.name??''),correct,route:d.route,formula:d.formula,formulaName:d.route==='formula'?prescriptionName(d.formula,d.recipe):undefined,recipe:treatmentRecipe(d),targets:d.targets,shots:d.shots,income:quotedIncome,cost:recipeCost(treatmentRecipe(d)),xp,note:c.followup,care};
 // Resolve the same sealed course used by the result page before paying either reward.
 if(g.directResults){
  v.settlementReport=scoreDiagnosis(v,true);
  if(v.settlementReport){v.correct=v.settlementReport.matched;if(v.clinicalReport)v.clinicalReport={...v.clinicalReport,matched:v.settlementReport.matched};}
  if(v.settlementReport&&!v.settlementReport.matched)virtueBonus=0;
  v.simulation=simulateTreatment(v,v.settlementReport);
 }else if(!usePlan&&n.careTimeline)v.settlementReport=scoreDiagnosis(v);
 const baseInsight=g.learning?(v.correct?10:8):0;
 const plan=n.careTimeline?buildCourse(v):undefined;
 if(v.simulation&&plan)v.simulation.symptoms=plan.goals.map(goal=>goal.label);
 const ineffective=isIneffectiveTreatment(v,plan?.outcome,plan?.root);
 const firstToday=!g.visits.some(item=>item.day===g.day);
 const tidiedToday=g.transactions.includes('tidy-'+g.period);
 const tidyFeeBonus=!ineffective&&firstToday&&tidiedToday&&g.facilities.includes('tea-bench-2')?6:0;
 const assistantFeeBonus=!ineffective&&firstToday&&g.facilities.length>0&&g.assistant==='接待'?4:0;
 const tidyInsightBonus=!ineffective&&firstToday&&tidiedToday?(g.facilities.includes('tea-bench-2')?2:1):0;
 const assistantInsightBonus=!ineffective&&g.assistant==='病案整理'?1:0;
 const facilityInsight=!ineffective?facilityInsightBonus(g.facilities):0;
 const plaqueDiscountVirtue=g.facilities.includes('plaque-1')&&(care.fee.choice==='half'||care.fee.choice==='waived')?1:0;
 const plaqueMasterVirtue=!ineffective&&g.facilities.includes('plaque-2')?1:0;
 const income=(ineffective?Math.floor(quotedIncome/2):quotedIncome)+tidyFeeBonus+assistantFeeBonus;
 const insight=(ineffective?Math.floor(baseInsight/2):baseInsight)+facilityInsight+tidyInsightBonus+assistantInsightBonus;
 if(ineffective)v.ineffectiveSettlement={feeBefore:quotedIncome,insightBefore:baseInsight};
 v.income=income;
 care.fee.paid=income;
 const feeBonus=income-(ineffective?Math.floor(visitFee(d)/2):visitFee(d));
 if(feeBonus||virtueBonus)v.growthBonus={fee:feeBonus,virtue:virtueBonus};
 if(d.route==='formula'){for(const id of HERB_IDS)n.stock[id]-=d.recipe[id];}
 if(needle)n.stock.needle-=d.targets.length;
 addTransaction(n,d.id,'接诊 · '+c.name+(care.fee.choice==='standard'?'':' · '+feeLabel(care.fee.choice)),income,'诊金',d.id);
 n.xp+=xp;
 const needleClear=v.simulation?.kind==='needle'&&v.simulation.needleTier==='clear';
 if(n.learning){const beforeVirtue=n.learning.virtue;
  if(insight)learningChange(n,{id:'insight:'+d.id,currency:'insight',amount:insight,title:'接诊感悟 · '+c.name,source:'visit',ref:d.id});
  if(g.learning&&followupRecord?.verified&&followupRecord.expected==='improved'&&(!n.careTimeline||RECOVERY_ROOTS.includes(followupRecord.rootCaseId)))learningChange(n,{id:'recovery:'+followupRecord.rootCaseId,currency:'virtue',amount:3,title:'复诊目标好转 · '+c.name,source:'followup',ref:d.id});
  if(needleClear)learningChange(n,{id:'recovery:'+(clinical?.revisit?.rootCaseId??d.caseId),currency:'virtue',amount:3,title:'经络通畅 · '+c.name,source:'followup',ref:d.id});
  if(observationClosed)learningChange(n,{id:'observation-closure:'+d.id,currency:'virtue',amount:1,title:'克制用药 · '+c.name,source:'followup',ref:d.id});
  if(virtueBonus)learningChange(n,{id:'growth-virtue:'+d.id,currency:'virtue',amount:virtueBonus,title:'医术加成 · '+c.name,source:'visit',ref:d.id});
  if(plaqueDiscountVirtue)learningChange(n,{id:'plaque-discount-virtue:'+d.id,currency:'virtue',amount:plaqueDiscountVirtue,title:'杏林仁心 · 惠民减免',source:'visit',ref:d.id});
  if(plaqueMasterVirtue)learningChange(n,{id:'plaque-master-virtue:'+d.id,currency:'virtue',amount:plaqueMasterVirtue,title:'仁心济世 · 街坊口碑',source:'visit',ref:d.id});
  v.rewards={insight,virtue:n.learning.virtue-beforeVirtue,experience:xp};
 }
 if(n.careTimeline){if(plan){if(n.singleVisitResults){plan.processed=true;const before=n.learning?.virtue??0;if(plan.outcome==='recovered')learningChange(n,{id:'recovery:'+plan.root,currency:'virtue',amount:3,title:'本例研习目标达成 · '+c.name,source:'followup',ref:v.id});if(v.rewards)v.rewards.virtue+=(n.learning?.virtue??0)-before;}n.careTimeline.courses.push(plan);}const a=n.careTimeline.appointments.find(a=>a.caseId===v.caseId&&a.visitId===d.previousVisitId);if(a)a.status='completed';}
 n.visits.push(v);if(n.trialMakeupCase===d.caseId)delete n.trialMakeupCase;if(n.parkedDrafts)delete n.parkedDrafts[d.caseId];n.lastVisitId=d.id;n.selectedRecord=d.id;n.draft=null;n.route='settlement';n.revision++;
 const opened=openClinicalStage(g,n);
 if(opened)v.unlockedClinicalStage=opened;
 if(!trialComplete(g)&&trialComplete(n))n.trialReviewPromptDay=TRIAL_LAST_DAY;
 return n;
}

export function bookRequirement(g:Game,id:string):string|undefined{const b=getBook(id);if(g.books.includes(id))return;if(b.minLevel&&level(g)<b.minLevel)return '医术达到'+b.minLevel+'级后可入藏';if(b.requires&&!g.nodes.includes(b.requires))return '先研习“'+b.requires+'”';}
export function purchaseBook(g:Game,id:string):Game{const b=getBook(id);if(g.books.includes(id))return navigate({...g,selectedBook:id},'read');if(bookRequirement(g,id))throw Error(bookRequirement(g,id));if(g.cash<b.price)throw new Error('还差'+(b.price-g.cash)+'文，可以先回医馆经营。');if(availableCases(g).length===0&&g.cash-b.price<DAILY_OPERATING_COST)throw new Error('今日已无新来访，请先保留4文营业开销，明日再购书。');const n=copy(g);addTransaction(n,'book-'+id,'经典 · '+b.short,-b.price,'购书',id);n.books.push(id);n.selectedBook=id;n.route='library';return n;}
export function unlockReading(g:Game,bookId:string,index:number):Game{
 const b=getBook(bookId);if(!g.books.includes(b.id))throw Error('先将这本经典收入馆藏。');if(!Number.isInteger(index)||!b.units[index])throw Error('这一节尚不存在。');
 const n=copy(g);n.selectedBook=b.id;n.unitIndex=index;n.route='read';if(readingUnlocked(g,b.id,index))return n;
 const id=b.id+'-'+index;learningChange(n,{id:'read-cost:'+id,currency:'insight',amount:-readInsightCost(index),title:'研读 '+b.short+' · '+b.units[index].title,source:'reading',ref:id});n.learning!.paidUnits.push(id);return n;
}
export function shouldRemindStudy(g:Game):boolean{
 if(g.route!=='closeDay'||g.studyReminderResolvedDay===g.day)return false;
 if(!g.visits.some(visit=>visit.day===g.day)&&!emptyClinicStudyPrompt(g))return false;
 return !g.learning?.entries.some(entry=>entry.day===g.day&&entry.source==='reading'&&
  entry.currency==='experience'&&entry.id==='read-xp:'+entry.ref&&g.readUnits.includes(entry.ref));
}
export function skipStudyReminder(g:Game):Game{
 return shouldRemindStudy(g)?{...g,studyReminderResolvedDay:g.day}:g;
}
export function completeRead(g:Game,answer:number):Game{
 const b=getBook(g.selectedBook),unit=b.units[g.unitIndex];if(!unit)throw Error('本节不存在。');if(!g.books.includes(b.id))throw new Error('试读只开放导读，购入馆藏后可以完成研读。');
 if(!readingUnlocked(g,b.id,g.unitIndex))throw Error('先使用感悟开始本节，退出后可免费续读。');
 if(answer!==unit.correct)throw new Error('再想一想：'+unit.guide);const id=b.id+'-'+g.unitIndex,n=copy(g);
 if(!n.readUnits.includes(id)){n.readUnits.push(id);learningChange(n,{id:'read-xp:'+id,currency:'experience',amount:50,title:'读懂 '+unit.title,source:'reading',ref:id});}
 if(!n.nodes.includes(unit.node))n.nodes.push(unit.node);
 n.studyReminderResolvedDay=g.day;
 n.route=g.readUnits.includes(id)?'read':'readResult';
 openClinicalStage(g,n);
 return n;
}
export function growthReady(g:Game,id:string){const req:Record<string,string[]>={diagnosis:['病程对照'],formula:['候选方比较','材料分工'],needle:['基础选点组合','针灸入门'],communication:['医者沟通']};return (req[id]??[]).some(n=>g.nodes.some(x=>x===n||x.startsWith(n+' · ')));}
export function allocateGrowth(g:Game,id:string,expectedAllocation=g.allocations.length):Game{if(expectedAllocation!==g.allocations.length)return g;if(!growthReady(g,id))throw new Error('先从相关经典或师承开放这项知识，再分配成长。');if(availableGrowth(g)<=0)throw new Error('经验还没有达到下一级。');const n=copy(g);n.allocations.push(id);return n;}
/** Complete one authored story once per clinic, using the existing experience ledger. */
export function completeDoctorComic(g:Game,proof:ComicCompletion):Game{
 const story=validateComicCompletion(g,proof),id=comicRewardId(story.id);
 if(g.learning?.claimed.includes(id))return g;
 const n=ensureLearning(copy(g));
 learningChange(n,{id,currency:'experience',amount:COMIC_EXPERIENCE,title:'读完名医故事 · '+story.name,source:'comic',ref:story.id});
 openClinicalStage(g,n);
 return n;
}
export function startLesson(g:Game,id:string):Game{if(g.lesson)return navigate({...g,selectedMaster:g.lesson.masterId,practice:'lesson'},'dream');if(!unlockedMaster(g,id))throw new Error('这位老师的解锁条件尚未满足。');if(!monthlyAvailable(g))throw new Error('本游戏月的新课机会已用，已学内容仍可复习。');const n=copy(g);const unit=n.lessons.filter(x=>x.masterId===id).length+1;const lesson={id:'lesson-'+month(g)+'-'+id,masterId:id,unit,startedMonth:month(g),practiced:false,complete:false};learningChange(n,{id:'lesson-cost:'+lesson.id,currency:'virtue',amount:-lessonVirtueCost(id),title:'入梦跟师 · '+getMaster(id).name,source:'lesson',ref:lesson.id});n.masterUses[String(month(g))]=lesson.id;n.lesson=lesson;n.selectedMaster=id;n.practice='lesson';n.practiceGuess=null;n.practiceSupport=[];n.route='dream';return n;}
export function finishPractice(g:Game):Game{
 const n=copy(g);
 if(n.practice==='lesson'&&n.lesson?.masterId===n.selectedMaster)n.lesson.practiced=true;
 return navigate(n,g.practice==='book'?'read':'dream');
}
export function practiceCareLesson(g:Game,answer:number):Game{
 if(g.selectedMaster!=='sun'||!['lesson','review'].includes(g.practice))throw new Error('请先进入孙思邈的梦中课。');
 if(g.practice==='lesson'&&g.lesson?.masterId!=='sun')throw new Error('请先继续当前老师的课程。');
 if(answer!==SUN_CARE_SCENE.correct)throw new Error(SUN_CARE_SCENE.options[answer]?.feedback??'先听清这位来访者的顾虑。');
 const n=copy(g);n.practiceGuess=answer;return finishPractice(n);
}
export function completeLesson(g:Game):Game{
 if(g.practice==='review')return navigate(g,'lessonDone');
 if(!g.lesson)return g;
 if(g.dreamSessions?.[g.lesson.id]&&g.dreamSessions[g.lesson.id].phase!=='done')throw new Error('先完成这场访师的跟做与独立尝试。');
 if(!g.lesson.practiced)throw new Error('先自己练习一段，或者使用稳定辅助完成。');
 const n=copy(g),lesson={...n.lesson!,complete:true};
 if(!n.lessons.some(item=>item.id===lesson.id)){
  n.lessons.push(lesson);
  learningChange(n,{id:'lesson-xp:'+lesson.id,currency:'experience',amount:80,title:'师承领悟 · '+getMaster(lesson.masterId).name,source:'lesson',ref:lesson.id});
 }
 const node=getMaster(lesson.masterId).focus+' · '+lesson.unit;
 if(!n.nodes.includes(node))n.nodes.push(node);
 n.lesson=null;n.practice='none';n.route='lessonDone';
 openClinicalStage(g,n);
 return n;
}
export function openDream(g:Game,skill:DreamSkill,mode:'visit'|'trial'|'review'='trial',reviewMaster?:string):Game {
 let n=g;
 if(mode==='visit'){
  if(!g.lesson)throw new Error('请先确认本月访师。');
  skill=g.lesson.masterId==='zhang'?'decoction':['cheng','huangfu','chengn'].includes(g.lesson.masterId)?'needle':'pulse';
 }
 const masterId=mode==='visit'?g.lesson!.masterId:mode==='review'&&reviewMaster?getMaster(reviewMaster).id:SKILLS[skill].teacher;
 const id=mode==='visit'?g.lesson!.id:mode+'-'+(reviewMaster?masterId+'-':'')+skill;
 n=copy(n);n.dreamSessions??={};
 if(!n.dreamSessions[id]||n.dreamSessions[id].phase==='done'&&mode!=='visit')n.dreamSessions[id]=newDream(id,masterId,skill,mode);
 n.activeDreamId=id;n.selectedMaster=masterId;n.practice=mode==='visit'?'lesson':'review';n.route='dream';return n;
}
export function changeDream(g:Game,fn:(s:DreamSession)=>DreamSession):Game {
 const id=g.activeDreamId,s=id&&g.dreamSessions?.[id];if(!id||!s)return g;
 const next=fn(structuredClone(s));if(!validDream(next))throw new Error('学习记录未能保存，请重试。');
 const n=copy(g);n.dreamSessions![id]=next;return n;
}
export function finishDream(g:Game):Game {
 const id=g.activeDreamId,s=id&&g.dreamSessions?.[id];if(!s)return g;
 if(s.phase==='done')return navigate(g,'lessonDone');
 if(!s.attempts.some(a=>a.round==='guided')||!s.attempts.some(a=>a.round==='independent'))throw new Error('完成跟做和独立尝试，再收下师父的点拨。');
 let n=changeDream(g,x=>({...x,phase:'done',paused:false}));
 if(s.mode==='visit'){
  if(n.lesson?.id!==s.id||n.lesson.masterId!==s.masterId)throw new Error('这份练习不属于当前访师，原课程仍保留。');
  n.lesson.practiced=true;n.practice='lesson';n.selectedMaster=s.masterId;n=completeLesson(n);
  if(!n.nodes.includes(SKILLS[s.skill].insight))n.nodes.push(SKILLS[s.skill].insight);
 }else n.route='lessonDone';
 return n;
}
export function prescriptionShortage(g:Game){
 if(g.draft?.route!=='formula')return {items:[] as {id:HerbId;grams:number;cost:number}[],cost:0};
 const items=HERB_IDS.map(id=>({id,grams:Math.max(0,g.draft!.recipe[id]-g.stock[id])}))
  .filter(item=>item.grams>0).map(item=>({...item,cost:purchaseCost(item.id,item.grams,g)}));
 return {items,cost:items.reduce((sum,item)=>sum+item.cost,0)};
}
export function buyPrescriptionShortage(g:Game,id:string):Game{
 if(g.transactions.includes(id))return g;
 if(g.draft?.route!=='formula')throw new Error('请先选好本次方药与克数。');
 const plan=prescriptionShortage(g);if(!plan.items.length)return g;
 const reserve=dailyOperatingCharge(g);
 if(g.cash<plan.cost)throw new Error('可用资金不足，还差'+(plan.cost-g.cash)+'文。');
 if(availableCases(g).length===0&&g.cash-plan.cost<reserve)throw new Error(`请保留今日${reserve}文开销，明日可继续采购。`);
 const n=copy(g);
 addTransaction(n,id,'补齐 '+prescriptionName(g.draft.formula,g.draft.recipe)+' · '+plan.items.map(item=>getMaterial(item.id).name+' '+item.grams+'g').join('、'),-plan.cost,'采购');
 for(const item of plan.items)n.stock[item.id]+=item.grams;
 return n;
}
const COMMON_RESTOCK_TARGETS:readonly {id:MaterialId;min:number}[]=[
 {id:'renshen',min:20},{id:'baizhu',min:20},{id:'fuling',min:20},{id:'zhigancao',min:20},
 {id:'baishao',min:20},{id:'danggui',min:20},{id:'chenpi',min:20},{id:'guizhi',min:20},
 {id:'shengjiang',min:20},{id:'dazao',min:20},{id:'needle',min:4},
];
export function commonRestockPlan(g:Game){
 const items=COMMON_RESTOCK_TARGETS
  .filter(t=>ACUPUNCTURE_ENABLED||t.id!=='needle')
  .map(t=>({id:t.id,qty:Math.max(0,t.min-(g.stock[t.id]??0))}))
  .filter(item=>item.qty>0)
  .map(item=>({...item,cost:purchaseCost(item.id,item.qty,g)}));
 return {items,cost:items.reduce((sum,item)=>sum+item.cost,0)};
}
export function hasLowCommonStock(g:Game):boolean{
 return COMMON_RESTOCK_TARGETS.some(t=>(ACUPUNCTURE_ENABLED||t.id!=='needle')&&(g.stock[t.id]??0)<Math.ceil(t.min/2));
}
export function restockCommonMaterials(g:Game,id:string):Game{
 if(g.transactions.includes(id))return g;
 if(!g.facilities.includes('herb-cabinet-2'))throw new Error('升级「樟木防潮药柜」后可使用一键补齐常用料。');
 const plan=commonRestockPlan(g);
 if(!plan.items.length)return g;
 const reserve=dailyOperatingCharge(g);
 if(g.cash<plan.cost)throw new Error('可用资金不足，还差'+(plan.cost-g.cash)+'文。');
 if(availableCases(g).length===0&&g.cash-plan.cost<reserve)throw new Error(`请保留今日${reserve}文开销，明日再补仓。`);
 const n=copy(g);
 addTransaction(n,id,'樟木药柜一键补仓（'+plan.items.length+'味）',-plan.cost,'采购');
 for(const item of plan.items)n.stock[item.id]+=item.qty;
 return n;
}
export function buyStock(g:Game,key:MaterialId,qty:number,id:string):Game{
 if(g.transactions.includes(id))return g;
 const m=MATERIALS.find(m=>m.id===key);if(!m)throw new Error('药材不在当前药柜目录中。');
 if(!Number.isSafeInteger(qty)||qty<1||qty>(key==='needle'?20:2000))throw new Error(key==='needle'?'采购数量为1到20份。':'采购重量为1到2000的整数克。');
 const cost=purchaseCost(key,qty,g);if(g.cash<cost)throw new Error('可用资金不足，还差'+(cost-g.cash)+'文。');
 const reserve=dailyOperatingCharge(g);
 if(availableCases(g).length===0&&g.cash-cost<reserve)throw new Error(`请保留今日${reserve}文开销，明日可继续采购。`);
 const n=copy(g);addTransaction(n,id,'采购 · '+m.name+' '+qty+m.unit,-cost,'采购');n.stock[key]+=qty;return n;
}
export function buyFacility(g:Game,id:string):Game{
 if(g.facilities.includes(id))return g;
 const def=facilityDef(id);
 if(!def)throw new Error('未找到这项医馆改善。');
 const req=facilityRequirement(g,id,level(g),cumulativeVirtue(g));
 if(req)throw new Error(req);
 if(g.cash<def.price)throw new Error('还差'+(def.price-g.cash)+'文。');
 const nextFee=clinicBrand([...g.facilities,def.id]).operatingCost;
 if(availableCases(g).length===0&&g.cash-def.price<nextFee)throw new Error(`请先保留今日${nextFee}文开销，再改善医馆。`);
 const n=copy(g);
 addTransaction(n,'facility-'+def.id,'改善 · '+def.name,-def.price,'改善');
 n.facilities.push(def.id);
 if(n.dailyQueue?.day===n.day){const current=n.dailyQueue;const ids=[...new Set([...current.ids,...availableCases(n).map(c=>c.id)])];n.dailyQueue={...current,ids,limit:authoredDayCap(n)};}
 return n;
}
export function closePeriod(g:Game,expectedPeriod=g.period):Game{
 if(expectedPeriod!==g.period)return g;
 if(trialAtLastDay(g)){
  if(trialFinished(g))return navigate(g,'trialEnd');
  // Explicit closure is separate from a completed visit. Keep uncompleted drafts and the same calendar day.
  const n=copy(g);
  if(n.draft)n.parkedDrafts={...n.parkedDrafts,[n.draft.caseId]:n.draft};
  n.draft=null;n.practice='none';n.trialDayClosed=true;n.trialReviewPromptDay=TRIAL_LAST_DAY;n.route='trialEnd';n.revision++;
  return n;
 }
 if(g.careTimeline?.pendingAdvance){const n=copy(g),pending={...n.careTimeline!.pendingAdvance!};advanceCareSegment(n,Math.min(n.day+1,pending.targetDay));if(n.day<pending.targetDay)n.careTimeline!.pendingAdvance=pending;n.route='home';return n;}
 if(g.lastClosedPeriod===g.period)return g;const fee=dailyOperatingCharge(g);if(g.cash<fee)throw new Error('今日开销还差'+(fee-g.cash)+'文，先完成来访或提供基础沟通。');
 const n=copy(g);addTransaction(n,'period-'+g.period,fee?'每日营业开销':'余额不足 · 本期免营业费',fee?-fee:0,'营业');n.lastClosedPeriod=g.period;n.period++;advanceCareSegment(n,g.day+1);n.route='home';return n;
}
function validClinicalNeedleDraft(d:Draft){
 const rule=clinicalNeedleRule(d.caseId);
 return !!rule&&d.clinicalNeedleId===rule.id&&d.route==='needle'&&d.formula===''&&d.recipe?.needle===0
  &&(d.needleTechnique===undefined||['bu','ping','xie'].includes(d.needleTechnique))
  &&Array.isArray(d.targets)&&d.targets.length<=rule.points.length&&new Set(d.targets).size===d.targets.length
  &&d.targets.every(id=>rule.options.some(point=>point.id===id))&&Array.isArray(d.shots)
  &&(!d.shots.length||clinicalNeedleTargetsReady(d)&&d.shots.length<=d.targets.length
   &&d.shots.every((shot,index)=>validClinicalNeedleShot(d.id,d.targets[index],shot)));
}
function validClinicalNeedleVisit(v:Visit){
 const report=v.clinicalReport!.needle!,points=report.points;
 const rule=clinicalNeedleRule(v.caseId);
 return !!rule&&rule.id===report.ruleId&&v.route==='needle'&&v.formula===''&&v.recipe?.needle===points.length
  &&points.length===rule.points.length&&points.every(point=>rule.options.some(option=>option.id===point.id&&option.name===point.name))
  &&Array.isArray(v.clues)&&needleReportBasis(v)===report.basis
  &&Array.isArray(v.targets)&&Array.isArray(v.shots)&&v.targets.length===points.length&&v.shots.length===points.length
  &&points.every((point,index)=>v.targets[index]===point.id&&validClinicalNeedleShot(v.id,point.id,v.shots[index]));
}
function validStoredInquiry(record:Draft|Visit,allowQinghe:boolean,complete=false){
 if(record.qingheInquiry!==undefined)return allowQinghe&&record.caseId===QINGHE_CASE&&record.scoredInquiry===undefined&&validScoredInquiry(record.qingheInquiry,record.caseId,complete);
 return record.scoredInquiry===undefined||record.caseId!==QINGHE_CASE&&validScoredInquiry(record.scoredInquiry,record.caseId,complete);
}
function validDailyQueue(q:unknown,g:Game):q is NonNullable<Game['dailyQueue']>{
 const x=q as NonNullable<Game['dailyQueue']>;
 const known=(id:string)=>!!storyCase(id)||!!clinicalCase(id)||CASES.some(c=>c.id===id)||/^routine-[1-9][0-9]*$/.test(id)||g.draft?.caseId===id||!!g.parkedDrafts?.[id]||!!g.careTimeline?.appointments?.some(a=>a.caseId===id)||!!g.visits?.some(v=>v.caseId===id);
 return !!x&&Number.isSafeInteger(x.day)&&x.day>=1&&Number.isSafeInteger(g.day)&&x.day<=g.day&&
  (x.limit===undefined||Number.isSafeInteger(x.limit)&&x.limit!>=0&&x.limit!<=4)&&Array.isArray(x.ids)&&x.ids.length<=100&&new Set(x.ids).size===x.ids.length&&x.ids.every(id=>typeof id==='string'&&id.length>0&&id.length<=200&&known(id));
}
function validIneffectiveSettlement(v:Visit){
 const original=v.ineffectiveSettlement;
 return !!original&&Number.isSafeInteger(original.feeBefore)&&original.feeBefore>=0&&
  Number.isSafeInteger(original.insightBefore)&&original.insightBefore>=0&&
  v.income===Math.floor(original.feeBefore/2)&&
  (v.rewards?.insight??0)===Math.floor(original.insightBefore/2)&&
  (!v.care||v.care.fee?.paid===v.income);
}
function validVisitGrowthBonus(v:Visit){
 const bonus=v.growthBonus;
 return !!bonus&&Number.isSafeInteger(bonus.fee)&&bonus.fee>=0&&bonus.fee<=v.income&&
  (bonus.virtue===0||bonus.virtue===GROWTH_VIRTUE_BONUS&&bonus.virtue<=(v.rewards?.virtue??0));
}
function validStudyReminderDay(day:unknown,gameDay:number):day is number{
 return typeof day==='number'&&Number.isSafeInteger(day)&&day>=1&&day<=gameDay;
}
export function validateSave(value:unknown):value is Game{
 if(!value||typeof value!=='object')return false;
 const g=value as Game,d=g.draft;
 if(g.trialFeedback!==undefined&&(typeof g.trialFeedback!=='string'||g.trialFeedback.length>500||!Array.isArray(g.visits)||!completedLegacyTrial(g)))return false;
 if(g.trialPromptShown!==undefined&&(g.trialPromptShown!==true||!Array.isArray(g.visits)||!completedLegacyTrial(g)))return false;
 if(g.trialDayClosed!==undefined&&(g.trialDayClosed!==true||!trialAtLastDay(g)))return false;
 if(g.trialMakeupCase!==undefined&&(!g.trialDayClosed||!trialIds.includes(g.trialMakeupCase)||completedCase(g,g.trialMakeupCase)))return false;
 if(g.trialReviewPromptDay!==undefined&&(g.trialReviewPromptDay!==TRIAL_LAST_DAY||!Array.isArray(g.visits)||!trialFinished(g)))return false;
 const storyDraft=d&&storyCase(d.caseId);
 if(d?.storyProgress!==undefined){
  if(!storyDraft||!validStoryProgress(storyDraft,d.storyProgress))return false;
 }else if(storyDraft&&(!isUnifiedConsultationCase(storyDraft.id)||!d?.clinical))return false;
 if(g.route==='storyClinic'&&!d?.storyProgress)return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>{
  const c=storyCase(v.caseId);
  if(v.storyProgress===undefined)return !!c&&(!isUnifiedConsultationCase(c.id)||v.route==='story'||!v.clinicalReport);
  return !c||!validStoryProgress(c,v.storyProgress,true)||v.route!=='story'||v.directResult!==true||v.income!==0||v.cost!==0||v.xp!==0||v.formula!==''||!!v.followupRecord||!!v.clinicalReport;
 }))return false;
 if(g.comicLegacyReading!==undefined&&g.comicLegacyReading!==true)return false;
 if(g.comicClinicId!==undefined&&(typeof g.comicClinicId!=='string'||g.comicClinicId.length<10||g.comicClinicId.length>80))return false;
 if(g.dailyQueue!==undefined&&!validDailyQueue(g.dailyQueue,g))return false;
 if(g.studyReminderResolvedDay!==undefined&&!validStudyReminderDay(g.studyReminderResolvedDay,g.day))return false;
 if(g.directResults!==undefined&&g.directResults!==true)return false;
 if(g.singleVisitResults!==undefined&&g.singleVisitResults!==true)return false;
 if(g.guidedExams!==undefined&&g.guidedExams!==true)return false;
 if(d?.pulseResultRecorded!==undefined&&typeof d.pulseResultRecorded!=='boolean')return false;
 if(d?.casePlan!==undefined&&!validCasePlan(d.casePlan,d.caseId))return false;
 if(d&&!validStoredInquiry(d,!!d.casePlan))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.directResult!==undefined&&v.directResult!==true))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.unlockedClinicalStage!==undefined&&v.unlockedClinicalStage!==2&&v.unlockedClinicalStage!==3))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.simulation!==undefined&&!validTreatmentSimulation(v.simulation)))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.ineffectiveSettlement!==undefined&&!validIneffectiveSettlement(v)))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.growthBonus!==undefined&&!validVisitGrowthBonus(v)))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.casePlan!==undefined&&!validCasePlan(v.casePlan,v.caseId)))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>!validStoredInquiry(v,true,true)))return false;
 if(d?.clinicalNeedleId!==undefined&&!validClinicalNeedleDraft(d))return false;
 if(d&&(!Number.isSafeInteger(d.pulseHits)||d.pulseHits<0||d.pulseHits>9||!Number.isFinite(d.pulseElapsed)||d.pulseElapsed<0||d.pulseElapsed>9||d.pulseSampleIds!==undefined&&(!Array.isArray(d.pulseSampleIds)||d.pulseSampleIds.length>9||new Set(d.pulseSampleIds).size!==d.pulseSampleIds.length||!d.pulseSampleIds.every(id=>Number.isSafeInteger(id)&&id>=0&&id<9))))return false;
 if(!Number.isSafeInteger(g.revision)||g.revision<0||!Number.isSafeInteger(g.period)||g.period<1||!Number.isSafeInteger(g.lastClosedPeriod)||g.lastClosedPeriod<0||!g.settings||![100,115,130].includes(g.settings.largeText)||!['sound','music','sfx','pulseAssist','needleAssist','reduceMotion'].every(k=>typeof g.settings[k as keyof Game['settings']]==='boolean'))return false;
 if(g.learning!==undefined&&!validLearning(g.learning))return false;
 if(g.careTimeline!==undefined&&(!Array.isArray(g.visits)||!validCareTimeline(g.careTimeline,g)))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.settlementReport!==undefined&&!validDiagnosisScore(v.settlementReport)))return false;
 if(d?.diagnosticRun!==undefined&&!validDiagnosticRun(d.diagnosticRun))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.diagnosticRun!==undefined&&!validDiagnosticRun(v.diagnosticRun)))return false;
 if(d?.treatmentUI!==undefined&&!validTreatmentUI(d.treatmentUI))return false;
 if(d?.dispensingRequired!==undefined&&typeof d.dispensingRequired!=='boolean')return false;
 if(d?.dispensing!==undefined&&!validDispensing(d.dispensing))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.dispensing&&(!validDispensing(v.dispensing)||v.dispensing.stage!=='done'||v.route!=='formula'||!sameDispensingRecipe(v.dispensing,v.formula,v.recipe))))return false;
 if(d?.followupOutcome!==undefined&&!['improved','unchanged','uncertain'].includes(d.followupOutcome))return false;
 if(d?.previousVisitId!==undefined&&typeof d.previousVisitId!=='string')return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.rewards&&(![v.rewards.insight,v.rewards.virtue,v.rewards.experience].every(n=>Number.isSafeInteger(n)&&n>=0))))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.followupRecord&&(!['improved','unchanged'].includes(v.followupRecord.expected)||!['improved','unchanged','uncertain'].includes(v.followupRecord.chosen)||typeof v.followupRecord.verified!=='boolean'||typeof v.followupRecord.previousVisitId!=='string'||!CLINICAL_CASES.some(c=>c.id===v.followupRecord!.rootCaseId)||!g.visits.some(previous=>previous.id===v.followupRecord!.previousVisitId&&previous.id!==v.id&&(previous.caseId===v.followupRecord!.rootCaseId||previous.followupRecord?.rootCaseId===v.followupRecord!.rootCaseId))||![1,2,3].includes(v.followupRecord.round)||!Array.isArray(v.followupRecord.basis)||!v.followupRecord.basis.every(x=>typeof x==='string')||(v.followupRecord.comparisons!==undefined&&(!Array.isArray(v.followupRecord.comparisons)||!v.followupRecord.comparisons.every(c=>c&&typeof c.label==='string'&&typeof c.before==='string'&&typeof c.after==='string'))))))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>{
  const record=v.followupRecord;
  return record?.observationClosed!==undefined&&(record.observationClosed!==true||v.route!=='observe'||!v.clinicalReport?.matched||!record.verified||record.expected!=='improved'||record.chosen!=='improved');
 }))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>(v.clinical!==undefined&&!validDecision(v.clinical))||(v.clinicalReport!==undefined&&!validClinicalReport(v.clinicalReport))))return false;
 if(Array.isArray(g.visits)&&g.visits.some(v=>v.clinicalReport?.needle&&!validClinicalNeedleVisit(v)))return false;
 if(g.contentEdition!==undefined&&g.contentEdition!==2)return false;
 if(d?.clinical!==undefined&&!validDecision(d.clinical))return false;
 if(d?.pulseDifficulty!==undefined&&!['sequential','gestures','paired','full'].includes(d.pulseDifficulty))return false;
 if(d?.pulseCompleted!==undefined&&typeof d.pulseCompleted!=='boolean')return false;
 if(g.parkedDrafts!==undefined&&(typeof g.parkedDrafts!=='object'||g.parkedDrafts===null||Array.isArray(g.parkedDrafts)||!Object.entries(g.parkedDrafts).every(([id,saved])=>saved?.caseId===id&&validateSave({...g,parkedDrafts:undefined,route:'home',draft:saved}))))return false;
 const quantities=(r:unknown)=>!!r&&typeof r==='object'&&MATERIALS.every(m=>{const n=(r as Record<string,unknown>)[m.id];return typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;});
 return g.version===1&&g.inventoryVersion===2&&Number.isSafeInteger(g.cash)&&g.cash>=0&&Number.isSafeInteger(g.xp)&&g.xp>=0&&Number.isSafeInteger(g.day)&&g.day>0&&g.route in ROUTE_TITLES&&quantities(g.stock)&&Array.isArray(g.visits)&&Array.isArray(g.transactions)&&Array.isArray(g.books)&&Array.isArray(g.nodes)&&Array.isArray(g.ledger)&&Array.isArray(g.lessons)&&Array.isArray(g.readUnits)&&Array.isArray(g.allocations)&&!!g.settings&&!!g.masterUses&&typeof g.masterUses==='object'&&typeof g.selectedBook==='string'&&(!d||(typeof d.id==='string'&&Array.isArray(d.clues)&&Array.isArray(d.shots)&&quantities(d.recipe)&&(d.feeChoice===undefined||['standard','half','waived'].includes(d.feeChoice))&&(d.careConversations===undefined||(Array.isArray(d.careConversations)&&d.careConversations.every(c=>CARE_ACTIONS.some(a=>a.id===c.id)&&typeof c.doctor==='string'&&typeof c.patient==='string'&&typeof c.title==='string')))));
}
/**
 * Permanent clinic save identity. Never derive this from a build number or
 * channel: the same key must keep working across releases and hosts.
 */
export const SAVE_KEY='qinghe-clinic-v1',BACKUP_KEY=SAVE_KEY+'-backup';
/**
 * Temporary 0.2.0-test.71 – test.85 namespace. These keys are migration
 * sources only: the game copies them into SAVE_KEY/BACKUP_KEY when the
 * permanent key is empty, verifies the copy by reading it back, and keeps the
 * temporary originals untouched as a read-only recovery source.
 */
export const LEGACY_SAVE_KEY=LEGACY_KEY_PREFIX+SAVE_KEY,LEGACY_BACKUP_KEY=LEGACY_KEY_PREFIX+BACKUP_KEY;
// One-time adjustment for clinics created under the former 60-wen opening balance.
export function grantOpeningSupport(g:Game):Game{
 const id='opening-support-20261030';
 if(g.transactions.includes(id)||!g.ledger.some(entry=>entry.id==='opening'&&entry.amount===60))return g;
 const n=copy(g);addTransaction(n,id,'开馆资金调整补助',100,'补助');return n;
}
export function restoreSave(raw:string|null):Game|null{
 try{
  const parsed=JSON.parse(raw??'null');
  if(parsed&&parsed.version===1&&parsed.inventoryVersion===undefined&&parsed.stock&&['A','B','C','needle'].every(k=>Number.isSafeInteger(parsed.stock[k])&&parsed.stock[k]>=0)){
   const old=parsed;old.stock=legacyStockToGrams(old.stock);old.inventoryVersion=2;
   if(!Array.isArray(old.visits))return null;
   old.visits=old.visits.map((v:Visit&{recipe:LegacyStock})=>({...v,legacyRecipe:{...v.recipe},recipe:{...emptyStock(),needle:v.recipe.needle}}));
   if(old.draft){const d=old.draft;d.recipe=d.route==='formula'?{...emptyStock(),...getFormula(d.formula).recipe}:{...emptyStock(),needle:d.recipe.needle};d.migratedDose=d.route==='formula';}
  }
  if(parsed?.inventoryVersion===2&&parsed.stock){
   const added:readonly HerbId[]=['guizhi','shengjiang','dazao','shanzha','shenqu','fabanxia','lianqiao','laifuzi','beishashen','maidong','shengdihuang','yuzhu','bingtang','gegen',...EXPANDED_HERBS.map(([id])=>id)];
   const fill=(recipe:Stock|undefined)=>{
    if(recipe&&typeof recipe==='object'&&!Array.isArray(recipe)){
     for(const id of added)if(!Object.hasOwn(recipe,id))recipe[id]=0;
    }
   };
   const fillDraft=(draft:Draft|undefined)=>{
    fill(draft?.recipe);
    fill(draft?.dispensing?.recipe);
    fill(draft?.treatmentUI?.undo);
    for(const recipe of Object.values(draft?.treatmentUI?.recipes??{}))fill(recipe);
   };
   fill(parsed.stock);
   fillDraft(parsed.draft);
   for(const d of Object.values(parsed.parkedDrafts??{}))fillDraft(d as Draft);
  }
  // A corrupt derived queue must not make an otherwise valid patient save unreadable.
  if(parsed?.dailyQueue!==undefined&&!validDailyQueue(parsed.dailyQueue,parsed))delete parsed.dailyQueue;
  if(parsed?.studyReminderResolvedDay!==undefined&&!validStudyReminderDay(parsed.studyReminderResolvedDay,parsed.day))delete parsed.studyReminderResolvedDay;
  // Older saves only carried one combined sound switch. Open both new channels and keep the
  // legacy boolean in sync so a clinic last played without background music gets the new score
  // (and can still mute it from settings at any time).
  if(parsed?.settings&&typeof parsed.settings==='object'){
   if(typeof parsed.settings.music!=='boolean')parsed.settings.music=true;
   if(typeof parsed.settings.sfx!=='boolean')parsed.settings.sfx=true;
   parsed.settings.sound=parsed.settings.music||parsed.settings.sfx;
  }
  if(!validateSave(parsed))return null;const g=parsed as Game;
  // Old unfinished visits survive; old automatic +5 appointments become unbooked.
  g.careTimeline??=newCareTimeline();
  if(g.parkedDrafts){for(const [id,draft] of Object.entries(g.parkedDrafts)){if(draft.caseId!==id||!validateSave({...g,parkedDrafts:undefined,route:'home',draft}))return null;if(completedCase(g,id))delete g.parkedDrafts[id];}}
  if(g.draft&&completedCase(g,g.draft.caseId)){g.draft=null;g.route='home';}
  // Correct the old placeholder chief complaint in unfinished visits only.
  // Completed records and historical audio annotations retain their original text.
  if(g.draft&&g.route==='pulseResult'){g.draft.pulseCompleted=true;g.draft.pulseElapsed=9;}
  if(g.draft?.caseId==='xiaoman'){
   const chief=g.draft.clues.find(c=>c.id==='chief');
   if(chief?.title==='雨宁说你会先听人把话说完。')chief.title=getCase('xiaoman').quote;
  }
  if(g.draft?.pulseCompleted&&g.draft.diagnosticRun?.pulse)g.draft=syncPulseEvidence(g).draft;
  for(const d of Object.values(g.parkedDrafts??{}))if(d.pulseCompleted&&d.diagnosticRun?.pulse)g.parkedDrafts![d.caseId]=syncPulseEvidence({...g,draft:d}).draft!;
  if(g.draft?.listeningState&&!validListen(g.draft.listeningState,g.draft.caseId))delete g.draft.listeningState;
  if(g.draft?.inquiry&&!validInquiry(g.draft.inquiry))delete g.draft.inquiry;
  if(g.observationSessions){for(const [key,s] of Object.entries(g.observationSessions))if(!validObservation(s))delete g.observationSessions[key];}
  if(g.dreamSessions){for(const [id,s] of Object.entries(g.dreamSessions)){if(!validDream(s))delete g.dreamSessions[id];else if(s.phase==='active')s.paused=true;}if(g.activeDreamId&&!g.dreamSessions[g.activeDreamId])g.activeDreamId=undefined;}
  if(g.draft?.dispensing)g.draft.dispensing.paused=true;
  // Removed steps resume at the current task; retain the original draft data.
  if(g.draft&&['dispense','communicate','route','formula'].includes(g.route))g.route=visitTask(g).route;
  if(g.draft?.storyProgress){
   const story=storyCase(g.draft.caseId);
   if(story){g.draft.storyProgress=continueStoryProgress(story,g.draft.storyProgress);
    if(['storyClinic','visit','diagnose','adjust'].includes(g.route))g.route=storyTask(story,g.draft.storyProgress).route;}
  }
  // Old trial completions end without charging day 16. Reopen in day 17, with no retroactive charge.
  if((g.trialPromptShown||g.route==='trialEnd')&&g.day===LEGACY_TRIAL_LAST_DAY&&completedLegacyTrial(g)&&!g.draft){
   const oldPeriod=g.period;
   g.lastClosedPeriod=Math.max(g.lastClosedPeriod,oldPeriod);
   g.period=Math.max(oldPeriod+1,g.lastClosedPeriod+1);
   advanceCareSegment(g,LEGACY_TRIAL_LAST_DAY+1);
   delete g.dailyQueue;
   if(['trialEnd','settlement','closeDay','queue'].includes(g.route))g.route='home';
  }else if(g.route==='trialEnd'&&!trialFinished(g))g.route='home';
  if(trialFinished(g)&&!g.trialMakeupCase&&['home','queue','closeDay'].includes(g.route))g.route='trialEnd';
  if(['careDiary','patientMail'].includes(g.route))g.route='records';
  if(g.route==='upgrade')g.route='ledger';
  if(g.singleVisitResults)Object.assign(g,useSingleVisitResults(g));
  if(g.route==='pulse'||g.route==='needle'){g.returnTo=g.route==='pulse'?'pulseReady':'needleSelect';g.route='pause';}return repairObservationConfirmations(g);
 }catch{return null;}
}
export type SaveStorageLike=Pick<Storage,'getItem'|'setItem'>&Partial<Pick<Storage,'removeItem'|'key'|'length'>>;
const MAX_LOCAL_ARCHIVES=2;
export function isStorageQuotaError(error:unknown):boolean{
 if(!error||typeof error!=='object')return false;
 const e=error as {name?:unknown;code?:unknown;message?:unknown};
 const name=typeof e.name==='string'?e.name:'';
 const code=typeof e.code==='number'?e.code:-1;
 const msg=typeof e.message==='string'?e.message.toLowerCase():'';
 return name==='QuotaExceededError'||name==='NS_ERROR_DOM_QUOTA_REACHED'||code===22||code===1014||msg.includes('quota');
}
export function isStorageAccessError(error:unknown):boolean{
 if(!error||typeof error!=='object')return false;
 const e=error as {name?:unknown;message?:unknown};
 const name=typeof e.name==='string'?e.name:'';
 const msg=typeof e.message==='string'?e.message.toLowerCase():'';
 return name==='SecurityError'||name==='InvalidStateError'||msg.includes('security')||msg.includes('denied')||msg.includes('access');
}
export function isStorageBackendError(error:unknown):boolean{
 if(isStorageQuotaError(error)||isStorageAccessError(error))return true;
 return error instanceof Error&&error.message.startsWith('存储未能读回核实');
}
export function formatSaveError(error:unknown):string{
 if(isStorageQuotaError(error))return '网页存储配额不足或写入受限（与手机剩余磁盘空间无关）。已保留当前页面进度与原备份，可先导出或重试。';
 if(isStorageAccessError(error))return '当前运行环境限制了本地存储写入。已保留当前页面进度与原备份，可先导出或重试。';
 if(error instanceof Error&&error.message)return error.message;
 return '网页存储暂时无法写入。不会把这次操作显示为已保存。';
}
export function pruneOldLocalArchives(storage:SaveStorageLike,keep=MAX_LOCAL_ARCHIVES):number{
 if(typeof storage.length!=='number'||typeof storage.key!=='function'||typeof storage.removeItem!=='function')return 0;
 const prefix=SAVE_KEY+'-archive-';
 const keys:string[]=[];
 for(let i=0;i<storage.length;i++){
  const k=storage.key(i);
  if(k&&k.startsWith(prefix))keys.push(k);
 }
 keys.sort();
 let removed=0;
 while(keys.length>keep){
  const oldest=keys.shift();
  if(!oldest)break;
  try{storage.removeItem(oldest);removed++;}catch{break;}
 }
 return removed;
}
function checkedWrite(storage:SaveStorageLike,key:string,value:string){
 storage.setItem(key,value);
 if(storage.getItem(key)!==value)throw new Error('存储未能读回核实，请导出当前进度后重试。');
}
export function archiveLocalSave(storage:SaveStorageLike,raw:string):string{
 const key=SAVE_KEY+'-archive-'+Date.now();
 try{
  pruneOldLocalArchives(storage,MAX_LOCAL_ARCHIVES-1);
  checkedWrite(storage,key,raw);
  return key;
 }catch(err){
  if(isStorageQuotaError(err)){
   const removed=pruneOldLocalArchives(storage,0);
   if(removed>0){
    checkedWrite(storage,key,raw);
    return key;
   }
  }
  throw err;
 }
}
function copyLegacySaveKeyIfEmpty(storage:SaveStorageLike,permanentKey:string,temporaryKey:string):'migrated'|'present'|'missing'|'invalid'{
 if(storage.getItem(permanentKey)!==null)return 'present';
 const temporaryRaw=storage.getItem(temporaryKey);
 if(temporaryRaw===null)return 'missing';
 if(!restoreSave(temporaryRaw))return 'invalid';
 storage.setItem(permanentKey,temporaryRaw);
 if(storage.getItem(permanentKey)!==temporaryRaw)throw new Error('存储未能读回核实，请导出当前进度后重试。');
 return 'migrated';
}
export type SaveKeyMigration={migrated:string[];failed:string[]};
/**
 * One-way, copy-only migration from the temporary QA save keys. Runs only
 * while the permanent key is empty; an existing permanent save is never
 * replaced, and the temporary bytes stay on disk.
 */
export function migrateLocalSaveKeys(storage:SaveStorageLike):SaveKeyMigration{
 const report:SaveKeyMigration={migrated:[],failed:[]};
 try{
  if(copyLegacySaveKeyIfEmpty(storage,SAVE_KEY,LEGACY_SAVE_KEY)==='migrated')report.migrated.push(SAVE_KEY);
 }catch{report.failed.push(SAVE_KEY);}
 try{
  if(copyLegacySaveKeyIfEmpty(storage,BACKUP_KEY,LEGACY_BACKUP_KEY)==='migrated')report.migrated.push(BACKUP_KEY);
 }catch{report.failed.push(BACKUP_KEY);}
 return report;
}
/** Read the permanent save, falling back to the untouched temporary original. */
export function readLocalSaveRaw(storage:Pick<Storage,'getItem'>):string|null{
 try{migrateLocalSaveKeys(storage as SaveStorageLike);}catch{}
 try{
  const permanent=storage.getItem(SAVE_KEY);
  return permanent!==null?permanent:storage.getItem(LEGACY_SAVE_KEY);
 }catch{return null;}
}
/** Read the permanent backup, falling back to the untouched temporary original. */
export function readLocalBackupRaw(storage:Pick<Storage,'getItem'>):string|null{
 try{migrateLocalSaveKeys(storage as SaveStorageLike);}catch{}
 try{
  const permanent=storage.getItem(BACKUP_KEY);
  return permanent!==null?permanent:storage.getItem(LEGACY_BACKUP_KEY);
 }catch{return null;}
}
export function saveGame(storage:SaveStorageLike,g:Game,expectedRaw?:string|null){
 if(!validateSave(g))throw new Error('存档校验未通过，旧存档保留。');
 try{migrateLocalSaveKeys(storage);}catch{/* keep temporary original as read-only fallback below */}
 const previous=readLocalSaveRaw(storage);
 if(expectedRaw!==undefined&&previous!==expectedRaw)throw new Error('另一页面已更新医馆。为保留双方进度，本页暂停写入；请先导出当前操作，再重新打开游戏。');
 const previousValid=!!previous&&!!restoreSave(previous);
 let previousRevision=0;
 if(previousValid){
  const old=JSON.parse(previous!);previousRevision=Number.isSafeInteger(old.revision)?old.revision:0;
 }
 const serialized=JSON.stringify({...g,revision:Math.max(g.revision,previousRevision)+1});
 const commit=()=>{
  if(previousValid&&previous){
   const old=JSON.parse(previous);
   if(g.careTimeline&&!old.careTimeline&&!storage.getItem(SAVE_KEY+'-before-care-loop-v1'))checkedWrite(storage,SAVE_KEY+'-before-care-loop-v1',previous);
   if(g.learning&&!old.learning&&!storage.getItem(SAVE_KEY+'-before-learning-v1'))checkedWrite(storage,SAVE_KEY+'-before-learning-v1',previous);
   if(old.inventoryVersion===undefined&&!storage.getItem(SAVE_KEY+'-before-grams'))checkedWrite(storage,SAVE_KEY+'-before-grams',previous);
   checkedWrite(storage,BACKUP_KEY,previous);
  }else if(previous){
   // Never replace an unreadable main save without keeping its original bytes.
   checkedWrite(storage,SAVE_KEY+'-archive-'+Date.now(),previous);
  }
  checkedWrite(storage,SAVE_KEY,serialized);
 };
 try{
  commit();
 }catch(err){
  if(isStorageQuotaError(err)&&previousValid){
   // Only prune old redundant archives when the current main save is verified readable.
   const removed=pruneOldLocalArchives(storage,0);
   if(removed>0){
    commit();
    return;
   }
  }
  throw err;
 }
}

function validTreatmentUI(u:TreatmentUI){return !!u&&['select','adjust'].includes(u.step)&&HERB_IDS.includes(u.selectedHerb)&&Array.isArray(u.extras)&&u.extras.every(h=>HERB_IDS.includes(h))&&new Set(u.extras).size===u.extras.length&&!!u.recipes&&typeof u.recipes==='object'&&!Array.isArray(u.recipes)&&Object.entries(u.recipes).every(([id,r])=>FORMULAS.some(f=>f.id===id)&&validStoredRecipe(r))&&(u.undo===undefined||validStoredRecipe(u.undo))&&(u.lastChange===undefined||typeof u.lastChange==='string');}
function validStoredRecipe(r:Stock){return !!r&&MATERIALS.every(m=>Number.isSafeInteger(r[m.id])&&r[m.id]>=0&&r[m.id]<=999)&&r.needle===0;}
function validDiagnosisScore(r:DiagnosisScore){return !!r&&[1,2,3].includes(r.version)&&typeof r.caseRevision==='string'&&typeof r.matched==='boolean'&&Array.isArray(r.items)&&r.items.length===4&&r.items.every((x,i)=>x.id===['facts','eight','pattern','formula'][i]&&x.max===[20,30,20,30][i]&&Number.isFinite(x.score)&&x.score>=0&&x.score<=x.max&&typeof x.title==='string'&&typeof x.reason==='string')&&(r.total===null||Number.isFinite(r.total)&&r.total>=0&&r.total<=100&&r.total===(r.version===3?Math.round((r.items.reduce((n,i)=>n+i.score,0)+Number.EPSILON)*100)/100:r.version===2?Math.floor(r.items.reduce((n,i)=>n+i.score,0)+1e-8):Math.round(r.items.reduce((n,i)=>n+i.score,0))));}
