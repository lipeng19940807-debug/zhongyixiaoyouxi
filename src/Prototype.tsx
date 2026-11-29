import SourceLink from './h5/SourceLink';
import { gameDeviceStorage, isXiaohongshu } from './h5/channel';
import {storyExamFor} from './game/story-exam-pilot';
import {DOCTOR_COMICS} from './game/doctor-comics';
import {scheduleComicCovers} from './game/comic-page-loader';
import {StoryConsultation,StoryDecision,StoryRecord,StoryVoiceEvidence,StorySourceContrast} from './game/StoryClinicFlow';
import {storyCase,storyUsesVoice,storyUsesSources,storyEvidenceDirect} from './game/story-clinic';
import {advanceStoryClinic,trialComplete,trialFinished,trialMakeupCases,startTrialMakeup,trialAtLastDay,trialDay,TRIAL_LAST_DAY,TRIAL_PATIENT_COUNT,trialCompletedCount} from './game/model';
import './trial-demo.css';
import {COMIC_EXPERIENCE,useComicReading,type ComicCompletion,comicRewardId} from './game/comic-reading';
import {bindLegacyComicOwner} from './game/comic-progress';
import type {ComicFinishResult} from './game/DoctorComicReader';
import pkg from '../package.json';
import {settingsEntryReturn,settingsExitRoute} from './game/settings-navigation';
import {resetArrivalCue} from './game/arrival-cue';
import {scoredInquiryComplete,scoredInquiryOf,scoredInquiryRounds} from './game/qinghe-inquiry';
const ThreePatientFollowup=lazy(()=>import('./game/ThreePatientFollowup'));
import {planFeedback} from './game/three-patient-plan';
import {observationConfirmationRepairNeeded,chooseCasePlanObservation,commitVisit,finishCasePlan,guideInitialExam,guidedExamTask,nextScoredQuestion,recordGuidedPulseResult,startCasePlanDiagnosis,startPlayableCase,useSingleVisitResults,useGuidedExams} from './game/model';
import './page-continuity.css';
import {GameSafeFrame,ScreenSafetyControls} from './h5/SafeArea';
import {recordClinicalDecision,finishDiagnosticPulse,clinicalNeedleBlock,startClinicalNeedle,startClinicalNeedleTiming,leaveClinicalNeedle,isNeedleOnlyCase} from './game/model';
import {acupointInfo,hasNeedleRecord,NEEDLE_TECHNIQUES,needleMasterBonuses,recommendedTechniqueFor,type NeedleTechnique} from './game/acupoint-guide';
const SettlementScene=lazy(()=>import('./game/SettlementScene'));
import {closePeriodFromReview,waitingToStart} from './game/period-review';
import {careAdvanceTarget,observationArchived} from './game/care-progress';
import {trialRecordSummary} from './game/trial-summary';
const TreatmentPlan=lazy(()=>import('./game/TreatmentPlan'));
import ClinicalNeedlePlan,{ClinicalNeedleRecord} from './game/ClinicalNeedle';
import {dispensingSummary} from './game/dispensing';
import SaveTransfer,{downloadSave,SaveText} from './game/SaveTransfer';
const DreamLobby=lazy(()=>import('./game/DreamLobby'));
const AcupointAtlas=lazy(()=>import('./game/AcupointAtlas'));
import GameImage from './game/GameImage';
const PharmacyRoom=lazy(()=>import('./game/PharmacyRoom'));
import StudyRoom,{ReadingDesk} from './game/StudyRoom';
import StudyReminder from './game/StudyReminder';
import {emptyClinicStudyPrompt,shouldRemindStudy,skipStudyReminder} from './game/model';
import type {GrowthIntent,GrowthResult} from './game/GrowthScene';
const GrowthScene=lazy(()=>import('./game/GrowthScene'));
import {playGameSound,unlockGameAudio,useGameAudio} from './game/game-audio';
const FollowupReview=lazy(()=>import('./game/FollowupReview'));
import {ensureLearning} from './game/learning';
import {ClinicalDiagnosis,ClinicalReportView} from './game/ClinicalDiagnosis';
import {CLINICAL_CASES,clinicalCase,clinicalNeedleRule,PATTERNS} from './game/clinical';
import Consultation from './game/Consultation';
import FirstVisitGuide from './game/FirstVisitGuide';
import ClinicHome from './game/ClinicHome';
import {ClinicCapacity,ClinicGrowthPreview} from './game/ClinicGrowthPanels';
import './prototype.css';
import './light3d.css';
const NeedleTimingGame=lazy(()=>import('./game/NeedleTimingGame'));
import fallbackMaterialTrays from './game/scene-assets/material-trays.jpg?url';
import fallbackYuning from './game/observation-assets/yuning.jpg?url';
import fallbackXiaoman from './game/observation-assets/xiaoman.jpg?url';
import fallbackZhou from './game/observation-assets/zhou.jpg?url';
import { Fragment, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft,ArrowRight,BookOpen,Books,Coins,Eye,Ear,ChatCircle,HandPalm,Leaf,House,Scroll,GraduationCap,Crosshair,Pause,Play,Check,Plus,Minus,X,Info,Warning,Archive as ArchiveBox,CalendarBlank,Gear,ArrowCounterClockwise,ClipboardText,Moon,Heartbeat,Target,Lock,Users,SpeakerHigh,SpeakerSlash,MusicNote,MusicNotesMinus,MagnifyingGlass,Storefront,Plant } from '@phosphor-icons/react';
import { BottomSheet, ScrollView, dismissKeyboard } from './h5';
import PulseGame, { PulseStation } from './game/PulseGame';
const PulseResultScene=lazy(()=>import('./game/PulseResultScene'));
const TreatmentResultScene=lazy(()=>import('./game/TreatmentResultScene'));
import ObservationGame, { ObservationNotes, VisitObservation } from './game/ObservationGame';
import {observationRouteState,patientObservationKey} from './game/observation';
import {ListeningGame,InquiryGame,DialogueRecord} from './game/DialogueGame';
import { ACUPUNCTURE_ENABLED,BOOKS,CASES,FORMULAS,MATERIALS,ROUTE_TITLES,TARGETS,CARE_ACTIONS,CARE_SOURCES,careProfile,type Clue,type MaterialId,type HerbId } from './game/content';
import { archiveLocalSave,formatSaveError,isStorageBackendError,dailyOperatingCharge,retiredStoryPulsePhase,continueRetiredStoryPulse,migrateLocalSaveKeys,readLocalBackupRaw,readLocalSaveRaw,finishClinicalDiagnosis,openDispensing,changeDispensing,dailyClinicCapacity,bookRequirement,unlockReading,pendingStage,grantOpeningSupport,visitTask,parkVisit,addClue,allocateGrowth,ask,availableCases,availableGrowth,buyFacility,buyStock,buyPrescriptionShortage,prescriptionShortage,restockCommonMaterials,canAffordRecipe,chooseFormula,completeDoctorComic,completeRead,completedCase,createGame,dayInMonth,getBook,getCase,level,month,navigate,purchaseBook,recipeCost,recordShot,restoreSave,saveGame,emptyStock,getFormula,formulaName,prescriptionName,getMaterial,recipeWeight,recipeSummary,treatmentRecipe,purchaseCost,setHerbGrams,standardVisitFee,visitFee,feeLabel,careConversation,recordCareConversation,setVisitFee,finishPractice,type FeeChoice,type Visit,type Game,type Shot,type Stock } from './game/model';
import { clinicBrand } from './game/clinic-facilities';
const ClinicUpgradeScene=lazy(()=>import('./game/ClinicUpgradeScene'));
import { archiveSaveInDatabase,pickPreferredSave,readSaveFromDatabase,writeSaveToDatabase } from './game/save-storage';
import { migrateComicProgressStorage } from './game/comic-progress';
import { migrateSafetyPreference } from './h5/safe-area-policy';
import { migrateLocalMarkers } from './game/local-markers';
import CloudSaveSection from './game/CloudSaveSection';

import './scenic-ui.css';
import './game/clinic-queue.css';

const ART=import.meta.env.BASE_URL+'assets/game/';
// CSS custom-property URLs resolve against the stylesheet, so use a document-absolute URL.
const CSS_ART=new URL(ART,document.baseURI).href;
const number=(n:number)=>String(n).padStart(2,'0');
const dateText=(g:Game)=>{const shown={...g,day:trialDay(g)};return `第${month(shown)}月${number(dayInMonth(shown))}日`;};
const routeParents:Record<string,string>={patientMail:'careDiary',careDiary:'home',saves:'title',queue:'home',visit:'queue',observe:'visit',listen:'visit',ask:'visit',pulseReady:'visit',pulseResult:'visit',evidence:'visit',diagnose:'visit',route:'diagnose',formula:'diagnose',adjust:'diagnose',dispense:'adjust',communicate:'route',needleSelect:'route',needleResult:'needleSelect',acupointAtlas:'library',settlement:'home',revisit:'queue',record:'records',bookshop:'home',book:'library',library:'home',read:'library',readResult:'library',growth:'library',masters:'library',master:'masters',lessonConfirm:'masters',dream:'library',lessonDone:'library',closeDay:'home',inventory:'ledger',ledger:'home',upgrade:'ledger',records:'home',settings:'home',pause:'home'};
function legacyGrowthSettlement(g:Game):string|null{
 const id=g.lastVisitId;
 if(g.route!=='growth'||g.learning||g.contentEdition||g.returnTo!=='settlement'||!id||g.selectedRecord!==id||!g.visits.some(v=>v.id===id))return null;
 // In the pre-learning build this entry came from the last settlement. Require the prior save to prove that route and visit.
 try{const previous=restoreSave(readLocalBackupRaw(gameDeviceStorage()));return previous?.route==='settlement'&&previous.lastVisitId===id&&previous.selectedRecord===id?id:null;}catch{return null;}
}
type BtnProps={children:ReactNode;onClick:()=>void;disabled?:boolean;variant?:'primary'|'secondary'|'quiet';className?:string};
function Button({children,onClick,disabled,variant='primary',className=''}:BtnProps){return <button type="button" className={`game-button ${variant} ${className}`} onClick={onClick} disabled={disabled}>{children}</button>;}
function Tag({children,tone='jade'}:{children:ReactNode;tone?:string}){return <span className={'game-tag '+tone}>{children}</span>;}
function Panel({children,className=''}:{children:ReactNode;className?:string}){return <section className={'paper-panel '+className}>{children}</section>;}
function Note({children}:{children:ReactNode}){return <p className="soft-note"><Info size={17}/><span>{children}</span></p>;}
function Row({title,detail,icon,children,onClick,selected=false,disabled=false}:{title:string;detail?:string;icon?:ReactNode;children?:ReactNode;onClick?:()=>void;selected?:boolean;disabled?:boolean}){const inner=<>{icon&&<span className="row-icon">{icon}</span>}<span className="row-copy"><strong>{title}</strong>{detail&&<small>{detail}</small>}</span>{children??(onClick?<ArrowRight size={19}/>:null)}</>;return onClick?<button className={'choice-row '+(selected?'selected':'')} onClick={onClick} disabled={disabled} type="button">{inner}</button>:<div className={'choice-row '+(selected?'selected':'')}>{inner}</div>;}
const patientFallbacks:Record<string,string>={'material-trays.jpg':fallbackMaterialTrays,'patient-yuning.jpg':fallbackYuning,'patient-xiaoman.jpg':fallbackXiaoman,'patient-zhou.jpg':fallbackZhou};
function patientImageFallback(e:React.SyntheticEvent<HTMLImageElement>,file:string){const fallback=patientFallbacks[file];if(fallback&&e.currentTarget.src!==fallback)e.currentTarget.src=fallback;}
function Hero({file,alt,compact=false}:{file:string;alt:string;compact?:boolean}){const scenes:Record<string,string>={'study-desk.jpg':'light3d/study-room-v2.webp','material-trays.jpg':'light3d/pharmacy-room-v1.webp','clinic-scene.jpg':'light3d/clinic-interior.webp','copper-map.jpg':'light3d/copper-model.webp'};return <GameImage className={'scene-hero '+(compact?'compact':'')} src={ART+(scenes[file]??file)} alt={alt} style={{objectPosition:file.startsWith('light3d/patient')?'50% 29%':file==='study-desk.jpg'?'50% 55%':file==='material-trays.jpg'?'50% 72%':'50% 42%'}} fallback={patientFallbacks[file]}/>;}
function OpeningComic(){
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 const [attempt,setAttempt]=useState(0);
 return <div className="comic-frame">
  {status!=='ready'&&<div className="comic-loading" role="status" aria-live="polite">{status==='loading'?<><span className="comic-spinner" aria-hidden="true"/><strong>正在翻开漫画…</strong><small>第一位客人的故事马上就来</small></>:<><strong>漫画暂时没有加载出来</strong><small>可以重试，也可以直接开始接诊。</small><button type="button" onClick={()=>{setStatus('loading');setAttempt(n=>n+1);}}>重新加载</button></>}</div>}
  <img key={attempt} className="opening-comic" style={{display:status==='ready'?'block':'none'}} src={ART+'opening-comic.jpg'+(attempt?'?retry='+attempt:'')} onLoad={()=>setStatus('ready')} onError={()=>setStatus('error')} alt="雨宁来访：医生，现在能看吗？肚子疼，今天还得开店。医生说：慢慢说，我先听听。" draggable={false}/>
 </div>;
}
function TinyPortrait({file,name}:{file:string;name:string}){return <img className="tiny-portrait" src={ART+file} alt={name} draggable={false} decoding="async" loading="lazy" fetchPriority="low" onError={e=>patientImageFallback(e,file)}/>;}

function CareRecap({visit,compact=false}:{visit:Visit;compact?:boolean}){
 const care=visit.care;if(!care)return <Note>这份旧病案尚未记载沟通内容，保留原来的记录。</Note>;
 return <Panel className="care-recap"><span className="small-label">大医精诚 · 接诊札记</span><h3>{care.conversations.length?'这次，认真听见了':'把依据与待核对的事留下'}</h3>
 {care.conversations.length>0&&(compact?<p className="care-patient-reply">“{care.conversations.at(-1)!.patient}”</p>:care.conversations.map(x=><div className="care-dialogue" key={x.id}><h4>{x.title}</h4><p><span>医师</span>{x.doctor}</p><p className="care-patient-reply"><span>{getCase(visit.caseId).name}</span>“{x.patient}”</p></div>))}
 <div className="care-evidence"><b>精 · 引用本次依据</b><p>{care.basis.join('；')}</p><b>诚 · 仍待核对</b>{compact?<p>{care.unresolved.length?care.unresolved.slice(0,2).join('；')+'。完整待核对内容已留在病案。':'这份病案未另载待核对项目；未记录的内容仍保持未知。'}</p>:<ul>{care.unresolved.map(t=><li key={t}>{t}</li>)}</ul>}</div>
 <p className="care-fee-note">{feeLabel(care.fee.choice)} · 实收{care.fee.paid}文{care.fee.choice!=='standard'?'（原诊金'+care.fee.standard+'文）':''}</p></Panel>;
}

function NeedleGame({game,technique,onShot,onFinish,onPause,onAssist}:{game:Game;technique:NeedleTechnique;onShot:(s:Shot)=>boolean;onFinish:()=>void;onPause:()=>boolean|void;onAssist:()=>void}){
 const targets=game.practice==='none'?game.draft?.targets??[]:game.practiceTargets;
 const shots=game.practice==='none'?game.draft?.shots??[]:game.practiceShots;
 const clinical=game.practice==='none'&&game.draft?.clinicalNeedleId?clinicalNeedleRule(game.draft.caseId):undefined;
 const bonuses=needleMasterBonuses(game);
 const timingTargets=clinical?targets.map(id=>{
  const opt=clinical.options.find(point=>point.id===id);
  const info=acupointInfo(id,opt?.name);
  return {id,label:opt?.name??info.name,x:info.x,y:info.y,zone:info.zone,role:info.role};
 }):targets.map(id=>{const point=TARGETS.find(t=>t.id===id)??TARGETS[0];return {...point,label:'示意点 '+id};});
 return <NeedleTimingGame targets={timingTargets} completed={shots.length} title={clinical?'铜人施针 · 候气得气':undefined}
  technique={clinical?technique:'ping'} masterBonus={clinical?(bonuses.widerWindow||game.facilities.includes('copper-stand')):false} firstNeedleHint={clinical&&!hasNeedleRecord(game)}
  assist={game.settings.needleAssist} onAssist={onAssist} beginner={level(game)<3} onPause={onPause} onFinish={onFinish}
  onAttempt={attempt=>onShot({...attempt,id:(game.draft?.id??game.lesson?.id??'practice')+'-'+attempt.target})}/>;
}

let storageMigrationStarted=false;
export default function Prototype(){
 if(!storageMigrationStarted){storageMigrationStarted=true;try{const storage=gameDeviceStorage();migrateLocalSaveKeys(storage);migrateComicProgressStorage(storage);migrateSafetyPreference(storage);migrateLocalMarkers(storage);}catch{/* each read path also retries lazily */}}
 const initialRef=useRef<{game:Game;hadSave:boolean;broken:boolean;raw:string|null;needsComicIdentity:boolean;needsObservationRepair:boolean}|null>(null);if(!initialRef.current){let raw:string|null=null;try{raw=readLocalSaveRaw(gameDeviceStorage());}catch{}const restored=restoreSave(raw);initialRef.current={game:useComicReading(useGuidedExams(useSingleVisitResults(restored??createGame())),!!restored),needsComicIdentity:!!restored&&!restored.comicClinicId,needsObservationRepair:!!restored&&observationConfirmationRepairNeeded(raw),hadSave:!!restored,broken:!restored&&(!!raw||isXiaohongshu&&!!readLocalBackupRaw(gameDeviceStorage())),raw};}
 const [game,setGame]=useState<Game>(initialRef.current.game),gameRef=useRef(game),[hadSave,setHadSave]=useState(initialRef.current.hadSave),[broken,setBroken]=useState(initialRef.current.broken),[notice,setNotice]=useState(''),[sheet,setSheet]=useState<{title:string;content:ReactNode;action?:()=>void;label?:string;closeLabel?:string;onCloseButton?:()=>void}|null>(null),[saveError,setSaveError]=useState(false),pending=useRef<Game|null>(null),brokenRef=useRef(initialRef.current.broken),createdRef=useRef(initialRef.current.hadSave),[search,setSearch]=useState(''),[recordTab,setRecordTab]=useState('病案'),[recordFilter,setRecordFilter]=useState<'全部'|'方药'|'针灸'|'观察'>('全部'),[answer,setAnswer]=useState<number|null>(null),[stockKey,setStockKey]=useState<keyof Stock>('baishao'),[quantity,setQuantity]=useState(10),[showAdditions,setShowAdditions]=useState(false),[selectedCandidate,setSelectedCandidate]=useState(initialRef.current.game.draft?.formula??'A'),[demo,setDemo]=useState(false),[assistantTab,setAssistantTab]=useState(false),[moreMasters,setMoreMasters]=useState(false),[actionHeight,setActionHeight]=useState(82),footerRef=useRef<HTMLDivElement|null>(null);
 const committedRaw=useRef(initialRef.current.raw),pendingArrivalReset=useRef(false),[saveErrorReason,setSaveErrorReason]=useState('');
 const storageBackendRef=useRef<'local'|'idb'>(isXiaohongshu?'idb':'local'),dbBackupRawRef=useRef<string|null>(null),dbWriteQueueRef=useRef<Promise<void>>(Promise.resolve()),userInteractedRef=useRef(false);
 const settingsReturn=useRef('home'),recordReturn=useRef('records'),savesReturn=useRef('title');
 const growthSettlement=useRef<string|null|undefined>(undefined),growthFrom=useRef<string|null>(null);
 if(growthSettlement.current===undefined)growthSettlement.current=legacyGrowthSettlement(initialRef.current.game);
 const [careOpen,setCareOpen]=useState<string|null>(null),[resultDetail,setResultDetail]=useState(false);
 const g=game,draft=g.draft,task=visitTask(g),c=getCase(draft?.caseId??g.selectedCase),book=getBook(g.selectedBook),isPractice=g.practice!=='none',visit=g.visits.find(v=>v.id===(g.selectedRecord??g.lastVisitId))??g.visits.at(-1),remaining=availableCases(g);
 const needleTechnique:NeedleTechnique=draft?.needleTechnique??(draft?recommendedTechniqueFor(clinicalCase(draft.caseId)?.eight.strength[0]):'ping');
 useGameAudio(g);
 useEffect(()=>{
  if(isXiaohongshu)return;
  let cancelled=false;
  readSaveFromDatabase().then(snap=>{
   if(cancelled)return;
   if(snap.backupRaw)dbBackupRawRef.current=snap.backupRaw;
   const preferred=pickPreferredSave(initialRef.current?.raw??null,snap.raw);
   if(preferred.source==='idb'&&preferred.game&&!userInteractedRef.current){
    storageBackendRef.current='idb';
    committedRaw.current=preferred.raw;
    brokenRef.current=false;
    createdRef.current=true;
    setBroken(false);
    setHadSave(true);
    const restored=useComicReading(useGuidedExams(useSingleVisitResults(preferred.game)),true);
    gameRef.current=restored;
    setGame(restored);
   }
  }).catch(()=>{/* IndexedDB unavailable; keep the browser storage path */});
  return ()=>{cancelled=true;};
 },[]);
 useEffect(()=>{if(g.route==='masters'&&!saveError)return scheduleComicCovers(DOCTOR_COMICS.map(c=>c.assetDirectory));},[g.route,saveError]);
 useLayoutEffect(()=>{const element=footerRef.current;if(!element)return;const observer=new ResizeObserver(()=>setActionHeight(Math.ceil(element.offsetHeight)));observer.observe(element);return()=>observer.disconnect();},[game.route,game.settings.largeText]);
 useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),4200);return()=>clearTimeout(t);},[notice]);
 useEffect(()=>{if(ACUPUNCTURE_ENABLED)return;const inNeedle=!isPractice&&!!draft?.clinicalNeedleId;if(!['needleSelect','needle','needleResult'].includes(g.route)&&!inNeedle&&g.draft?.route!=='needle')return;if(isPractice){update(s=>({...s,practice:'none',route:'library'}));return;}if(!draft||isNeedleOnlyCase(draft.caseId)){update(s=>({...s,draft:null,route:'home'}));return;}if(draft.clinicalNeedleId){update(leaveClinicalNeedle);return;}update(s=>s.draft?{...s,draft:{...s.draft,route:null,targets:[]},route:'adjust'}:s);},[g.route,draft?.id,draft?.route,draft?.caseId,draft?.clinicalNeedleId,isPractice]);
 useEffect(()=>()=>{if('speechSynthesis' in window)speechSynthesis.cancel();},[]);
 function restoreImported(imported:Game){
  const applyImported=(raw:string|null)=>{committedRaw.current=raw;brokenRef.current=false;createdRef.current=true;const restored=useComicReading(ensureLearning(imported),true);if(update(()=>({...restored,route:restored.route==='masters'?'masters':imported.draft?.casePlan?visitTask(imported).route:imported.draft?'visit':'home'}),undefined,true)){if(!isXiaohongshu)setNotice('记录已载入，原医馆归档保留。');else void dbWriteQueueRef.current.then(()=>{if(!pending.current)setNotice('记录已载入，原医馆归档保留。');});}};
  let raw:string|null=committedRaw.current;if(!raw){try{raw=readLocalSaveRaw(gameDeviceStorage());}catch{raw=null;}}
  if(!raw){applyImported(null);return;}
  if(storageBackendRef.current==='idb'){archiveSaveInDatabase(raw).then(()=>applyImported(raw)).catch(e=>setNotice(formatSaveError(e)));return;}
  try{archiveLocalSave(gameDeviceStorage(),raw);applyImported(raw);}catch(e){if(isStorageBackendError(e)){archiveSaveInDatabase(raw).then(()=>{storageBackendRef.current='idb';applyImported(raw);}).catch(dbErr=>setNotice(formatSaveError(dbErr)));}else{setNotice(e instanceof Error?e.message:'导入未完成，原记录保留。');}}
 }
 function confirmNewClinic(){
  confirm('开一家新医馆',ACUPUNCTURE_ENABLED?'会保存当前存档的归档副本。新馆备好基础材料与3份针灸练习耗材，从第一位客人开始。':'会保存当前存档的归档副本。新馆备好基础药材，从第一位客人开始。',()=>{
   const startNewClinic=()=>{brokenRef.current=false;createdRef.current=true;setBroken(false);setSelectedCandidate('A');setSearch('');setAnswer(null);setRecordTab('病案');setMoreMasters(false);update(s=>({...createGame(),settings:s.settings,route:'comic'}),undefined,true);};
   const archiveFailed=()=>setNotice('归档未成功，旧医馆已保留。');
   let raw:string|null=committedRaw.current;
   if(!raw){try{raw=readLocalSaveRaw(gameDeviceStorage());}catch{archiveFailed();return;}}
   if(!raw){if(hadSave||brokenRef.current){archiveFailed();return;}startNewClinic();return;}
   if(storageBackendRef.current==='idb'){archiveSaveInDatabase(raw).then(startNewClinic).catch(archiveFailed);return;}
   try{archiveLocalSave(gameDeviceStorage(),raw);startNewClinic();}catch(err){
    if(isStorageBackendError(err))archiveSaveInDatabase(raw).then(()=>{storageBackendRef.current='idb';startNewClinic();}).catch(archiveFailed);
    else archiveFailed();
   }
  },'开馆');
 }
 function confirmRestoreImported(imported:Game){confirm('载入这份医馆记录',`第${imported.day}日 · ${imported.cash}文 · ${imported.visits.length}份病案。当前医馆先归档保留，再载入这份记录。`,()=>restoreImported(imported),'载入这份记录');}
 function openTrialReview(){
  if(!trialFinished(gameRef.current))return;
  setSheet({title:'感谢你来医馆坐坐',closeLabel:'返回医馆',onCloseButton:()=>go('home'),content:<div className="trial-review-note" data-testid="trial-review-notice">
   <p>试玩到这里就结束了。喜欢的话，欢迎鼓励一下作者。也欢迎分享你的真实体验。</p>
   <p>{isXiaohongshu?'你可以在小红书笔记下分享你的医馆故事。':'可以在 TapTap 搜索《中医练习生》，详情页开放后可留言或评价。'}</p>
  </div>});
 }
 function publishSaved(next:Game){
  const before=gameRef.current;gameRef.current=next;setGame(next);setHadSave(true);
  if(before.trialReviewPromptDay!==TRIAL_LAST_DAY&&next.trialReviewPromptDay===TRIAL_LAST_DAY&&!trialFinished(before)&&trialFinished(next))openTrialReview();
 }
 function queueDatabaseCommit(fn:(current:Game)=>Game,resetArrivalOnCommit:boolean,onGrowthFailure?:(error:unknown)=>void,initialError?:unknown,retry=false){
  const run=async()=>{
   if(isXiaohongshu&&pending.current&&!retry){onGrowthFailure?.(new Error('请先重试上一次存档。'));return;}
   let next:Game;
   try{
    next=useComicReading(useGuidedExams(useSingleVisitResults(fn(gameRef.current))));
   }catch(err){
    if(onGrowthFailure)onGrowthFailure(err);
    else setNotice(err instanceof Error?err.message:'暂时未能完成，请重试。');
    return;
   }
   if(next===gameRef.current)return;
   const switchingFromLocal=storageBackendRef.current==='local';
   try{
    const result=await writeSaveToDatabase(next,{
     fallbackPreviousRaw:committedRaw.current,
     expectedRaw:switchingFromLocal?undefined:committedRaw.current,
    });
    storageBackendRef.current='idb';
    committedRaw.current=result.serialized;
    if(result.backupRaw)dbBackupRawRef.current=result.backupRaw;
    if(resetArrivalOnCommit)resetArrivalCue();
    pending.current=null;
    pendingArrivalReset.current=false;
    setSaveError(false);
    publishSaved(result.saved);
    if(switchingFromLocal)setNotice('网页存储空间紧张，已自动切换至独立存档库保存。');
   }catch(dbErr){
    const displayErr=initialError&&isStorageBackendError(initialError)?initialError:dbErr;
    if(onGrowthFailure){onGrowthFailure(displayErr);return;}
    pending.current=next;
    pendingArrivalReset.current=resetArrivalOnCommit;
    setSaveErrorReason(formatSaveError(displayErr));
    setSaveError(true);
   }
  };
  dbWriteQueueRef.current=dbWriteQueueRef.current.then(run,run);
 }
 function update(fn:(current:Game)=>Game,onGrowthFailure?:(error:unknown)=>void,resetArrivalOnCommit=false){try{userInteractedRef.current=true;if(brokenRef.current||!createdRef.current){const next=useComicReading(useGuidedExams(useSingleVisitResults(fn(gameRef.current))));if(next===gameRef.current)return true;gameRef.current=next;setGame(next);return true;}if(storageBackendRef.current==='idb'){queueDatabaseCommit(fn,resetArrivalOnCommit,onGrowthFailure);return true;}const next=useComicReading(useGuidedExams(useSingleVisitResults(fn(gameRef.current))));if(next===gameRef.current)return true;try{saveGame(gameDeviceStorage(),next,committedRaw.current);committedRaw.current=readLocalSaveRaw(gameDeviceStorage());}catch(err){if(isStorageBackendError(err)){queueDatabaseCommit(fn,resetArrivalOnCommit,onGrowthFailure,err);return true;}if(onGrowthFailure){onGrowthFailure(err);return false;}pending.current=next;pendingArrivalReset.current=resetArrivalOnCommit;setSaveErrorReason(formatSaveError(err));setSaveError(true);return false;}if(resetArrivalOnCommit)resetArrivalCue();publishSaved(next);return true;}catch(err){if(onGrowthFailure)onGrowthFailure(err);else setNotice(err instanceof Error?err.message:'暂时未能完成，请重试。');return false;}}
 function confirmGrowth(intent:GrowthIntent):GrowthResult|Promise<GrowthResult>{
  if(brokenRef.current||!createdRef.current)return {kind:'failed',message:'暂时无法写入医馆存档，请重新打开有效存档后再分配。'};
  let added=false;
  let failure:GrowthResult={kind:'failed',message:'这次分配没能确认保存，当前点数已保留。请重试。'};
  const saved=update(current=>{
   if(current.route!=='growth')return current;
   const next=allocateGrowth(current,intent.id,intent.expectedAllocation);
   added=next!==current;
   return next;
  },error=>{
   if(error instanceof Error&&error.message.startsWith('另一页面已更新医馆')){
    let points:number|null=null;
    try{const latest=restoreSave(readLocalSaveRaw(gameDeviceStorage()));if(latest)points=Math.max(0,availableGrowth(latest));}catch{}
    failure={kind:'conflict',points};
   }else if(!added&&error instanceof Error)failure={kind:'failed',message:error.message};
  });
  const result=():GrowthResult=>saved?(added?{kind:'saved'}:{kind:'unchanged'}):failure;
  if(isXiaohongshu&&saved)return dbWriteQueueRef.current.then(()=>added&&gameRef.current.allocations.length===intent.expectedAllocation?failure:!added?failure:result());
  return result();
 }
 useEffect(()=>{if(initialRef.current?.hadSave&&!brokenRef.current){const previous=gameRef.current;if(!previous.transactions.includes('opening-support-20261030')&&previous.ledger.some(entry=>entry.id==='opening'&&entry.amount===60)){if(update(grantOpeningSupport))setNotice('已发放开馆资金调整补助 100 文，原有进度与账目保留。');}}},[]);
 useEffect(()=>{if(initialRef.current?.hadSave&&!brokenRef.current&&!gameRef.current.learning)update(ensureLearning);},[]);
 useEffect(()=>{
  if(!initialRef.current?.hadSave||brokenRef.current)return;
  if((initialRef.current.needsComicIdentity||initialRef.current.needsObservationRepair)&&!update(current=>({...current})))return;
  const current=gameRef.current;
  if(current.comicClinicId&&current.comicLegacyReading)bindLegacyComicOwner({clinicId:current.comicClinicId,adoptLegacy:true},gameDeviceStorage());
 },[]);
 function go(route:string,extra:Partial<Game>={}){const from=gameRef.current;dismissKeyboard();setResultDetail(false);if(route==='settings'){settingsReturn.current=settingsEntryReturn(from.route,settingsReturn.current);if(from.route==='settings')return;}if(route==='saves'&&from.route!=='saves')savesReturn.current=from.route;if(route==='records'&&recordTab==='人物札记')setRecordTab('人物');else if(from.route==='records'&&route!=='record'&&route!=='records'&&recordTab!=='病案')setRecordTab('病案');if(route==='formula')setSelectedCandidate(gameRef.current.draft?.formula??'');setAnswer(null);setDemo(false);setCareOpen(null);if(route==='home')extra={practice:'none',...extra};if(route==='observe'&&!extra.activeObservation&&from.route!=='settings'){const view=guidedExamTask(from)?.view;if(view&&from.draft)extra={...extra,activeObservation:patientObservationKey(from.draft.id,view)};}const navigated=update(s=>navigate({...s,...observationRouteState(s,route,extra)},route));
  if(navigated&&route==='growth'&&from.route!=='growth'&&!(from.route==='settings'&&settingsReturn.current==='growth')){
   growthSettlement.current=from.route==='settlement'?from.visits.find(v=>v.id===(from.selectedRecord??from.lastVisitId))?.id??null:null;
   growthFrom.current=from.route==='settlement'?null:from.route;
  }
 }
 function leaveGrowth(){
  const id=growthSettlement.current;
  if(id&&gameRef.current.visits.some(v=>v.id===id))go('settlement',{selectedRecord:id});
  else go(growthFrom.current??'library');
 }
 function completeComic(proof:ComicCompletion):ComicFinishResult|Promise<ComicFinishResult>{
  if(brokenRef.current||!createdRef.current)return {saved:false,error:'暂时无法写入医馆存档，请重新打开有效存档后继续。'};
  const before=gameRef.current,levelBefore=level(before),awarded=!before.learning?.claimed.includes(comicRewardId(proof.storyId));
  let expectedAfter=levelBefore;
  try{expectedAfter=level(completeDoctorComic(before,proof));}catch{/* handled inside update */}
  let error='阅读奖励尚未保存',commitFailed=false;
  const saved=update(current=>completeDoctorComic(current,proof),failure=>{commitFailed=true;error=failure instanceof Error?failure.message:error;});
  const finish=(confirmed:boolean):ComicFinishResult=>{
  if(confirmed){
   if(awarded)setNotice(`已完成梦境，医术经验 +${COMIC_EXPERIENCE}${expectedAfter>levelBefore?` · 升至 ${expectedAfter} 级`:''}`);
   else setNotice('已完成本次梦境重温。');
  }
  return {saved:confirmed,awarded:confirmed&&awarded,error:confirmed?undefined:error,levelBefore,levelAfter:confirmed?Math.max(level(gameRef.current),expectedAfter):levelBefore};
  };
  if(isXiaohongshu&&saved)return dbWriteQueueRef.current.then(()=>finish(!commitFailed&&gameRef.current.learning?.claimed.includes(comicRewardId(proof.storyId))===true));
  return finish(saved);
 }

 function changeDraft(fn:(d:NonNullable<Game['draft']>)=>void){return update(s=>{if(!s.draft)return s;const n=structuredClone(s);fn(n.draft!);return n;});}
 function confirm(title:string,content:ReactNode,action:()=>void,label='确认'){dismissKeyboard();setSheet({title,content,action:()=>{setSheet(null);action();},label});}
 function openCareJournal(){dismissKeyboard();setSheet({title:'大医精诚 · 小馆的初心',content:<>
  <div className="creed-pair"><div><b>精 · 求真与勤学</b><p>凭本次线索判断，认真研习经典，把已查明的和还拿不准的分别记下。</p></div><div><b>诚 · 体察与平等</b><p>听见每个人的处境，说实在的话，一样用心接待。</p></div></div>
  <p className="creed-original">“博极医源，精勤不倦”<br/>“普同一等，皆如至亲之想”</p>
  <p>诊金让小馆能够备药、购书、长久开门。费用可以商量，每位来访者得到的认真诊察与说明都一样。</p>
  <h3>留在病案里的片刻</h3>{g.visits.some(v=>v.care)?g.visits.filter(v=>v.care).slice(-3).reverse().map(v=><div className="journal-entry" key={v.id}><b>{getCase(v.caseId).name} · 第{v.day}日</b><p>{v.care!.conversations.at(-1)?.patient??'本次引用的依据与待核对内容已保留。'}</p><small>{v.care!.conversations.map(x=>x.title).join(' · ')||'本次依据已收好'} · {feeLabel(v.care!.fee.choice)}</small></div>):<p className="muted">从第一次认真听取、如实说明开始，这里会留下实际发生的接诊片段。</p>}
  <Button variant="secondary" onClick={()=>{setSheet(null);go('masters',{selectedMaster:'sun'});}}>阅读孙思邈故事 <ArrowRight size={18}/></Button>
  <p className="tiny care-source">思想参考《备急千金要方·大医精诚》，对白为游戏原创。{CARE_SOURCES.map(x=><SourceLink key={x.url} href={x.url} target="_blank" rel="noreferrer">{x.title}</SourceLink>)}</p>
 </>});}
 function tone(){playGameSound('pulse-hit');}
 function toggleAudio(key:'music'|'sfx'){
  const current=gameRef.current.settings;
  const next={music:key==='music'?!current.music:current.music,sfx:key==='sfx'?!current.sfx:current.sfx};
  if(update(s=>({...s,settings:{...s.settings,...next,sound:next.music||next.sfx}}))&&(next.music||next.sfx))unlockGameAudio();
 }
 function settings(){go('settings');}
 function back(){if(g.route==='settings')go(settingsExitRoute(settingsReturn.current));else if(g.route==='saves')go(savesReturn.current);else if(g.route==='record')go(recordReturn.current);else if(g.route==='storyClinic')go('queue');else if(g.route==='evidence'&&draft?.storyProgress)go(task.route);else if(g.route==='diagnose'&&draft?.storyProgress)update(s=>advanceStoryClinic(s,{type:'back'}));else if(g.route==='inventory')go(g.returnTo||'ledger');else if(g.route==='needleSelect'&&isPractice)go(g.practice==='book'?'read':'dream');else if(g.route==='diagnose'&&draft?.casePlan&&clinicalCase(draft.caseId)?.revisit)go('revisit');else go(routeParents[g.route]??'home');}
 function footerButtons(label:string,action:()=>void,secondary?:string,secondaryAction?:()=>void,disabled=false){return <div className="footer-buttons">{secondary&&<Button variant="secondary" onClick={secondaryAction??back}>{secondary}</Button>}<Button onClick={action} disabled={disabled}><span className="footer-action-label">{label}</span><ArrowRight size={19}/></Button></div>;}
 function persistPractice(){update(finishPractice);}
 function addEvidence(clue:Clue){
  let recorded=false;
  const saved=update(current=>{
   if(!current.draft||current.draft.clues.some(existing=>existing.id===clue.id))return current;
   recorded=true;
   return addClue(current,clue);
  });
  if(saved&&recorded){
   playGameSound('observe-match');
   setNotice('整体观察已记入本次线索。');
  }
 }
 function pause(origin:string){go('pause',{returnTo:origin});}
 function recordPulseResult(){
  const current=gameRef.current;
  if(current.draft?.storyProgress&&storyExamFor(current.draft.caseId)){update(s=>advanceStoryClinic(s,{type:'recordStoryPulse'}));return;}
  if(guideInitialExam(current)){update(recordGuidedPulseResult);return;}
  if(current.draft?.clinical?.view?.step==='pattern'){go('diagnose');return;}
  const next=visitTask(current).route;
  go(next===current.route?'diagnose':next);
 }

 const studyGap=g.route==='queue'||g.route==='closeDay'?emptyClinicStudyPrompt(g):undefined;
 const navRoutes=['home','records','growth','ledger','upgrade'];
 const clinicalNeedle=!isPractice&&!!draft?.clinicalNeedleId;
 const storyPilot=draft?.storyProgress?storyExamFor(draft.caseId):undefined;
 function retryPulse(){
  if(storyPilot){
   if(update(s=>advanceStoryClinic(s,{type:'retryStoryPulse'})))go('pulse');return;
  }
  changeDraft(d=>{d.pulseCompleted=false;d.pulseHits=0;d.pulseSampleIds=[];d.pulseElapsed=0;});go('pulse');
 }
 const needlePlan=(review=false)=><ClinicalNeedlePlan game={g} review={review} technique={needleTechnique} onTechniqueChange={next=>changeDraft(d=>{d.needleTechnique=next;})} update={update} onBack={()=>go(review?'needleSelect':'diagnose')}
  onRestock={()=>update(s=>{const qty=Math.max(0,(clinicalNeedleRule(s.draft?.caseId??'')?.points.length??0)-s.stock.needle);return qty?buyStock(s,'needle',qty,'needle-top-up-'+s.draft?.id+'-'+s.revision):s;})}
  onRestockAndStart={()=>update(s=>{const qty=Math.max(0,(clinicalNeedleRule(s.draft?.caseId??'')?.points.length??0)-s.stock.needle);const stocked=qty?buyStock(s,'needle',qty,'needle-top-up-'+s.draft?.id+'-'+s.revision):s;return startClinicalNeedleTiming(stocked);})}
  onCommit={()=>update(s=>commitVisit(s))}
  onLeave={()=>{if(draft?.shots.length)confirm('返回方案选择？','将放弃本轮选穴和点击。尚未扣除针灸耗材。',()=>update(leaveClinicalNeedle),'确认返回');else update(leaveClinicalNeedle);}}/>;
 let footer:ReactNode=null,body:ReactNode=null;const route=g.route;const needsDraft=['storyClinic','visit','observe','listen','ask','pulseReady','pulse','pulseResult','evidence','diagnose','route','formula','adjust','dispense','communicate','needleSelect','needle','needleResult'].includes(route);
 if(needsDraft&&!draft&&!isPractice){body=<Panel><h3>诊台还空着</h3><p>先从候诊里接待一位街坊，再慢慢把线索看清。</p></Panel>;footer=footerButtons('接待来访者',()=>go('queue'));}
 else if(retiredStoryPulsePhase(g)){body=<section className="legacy-pulse-recovery" data-testid="retired-story-pulse"><Panel><span className="small-label">{c.name} · 继续原接诊</span><h2>本例没有可核对的脉象资料</h2><p>旧稿的问诊与观察照常保留。此前的练习进度也保留，但不当作本次脉象。</p><div className="legacy-pulse-actions"><Button onClick={()=>update(continueRetiredStoryPulse)}>保留未采集 · 核对依据</Button><Button variant="secondary" onClick={()=>update(parkVisit)}>保存返回候诊</Button></div></Panel></section>;}
 else switch(route){
 case 'title':body=<div className="title-scene"><img className="title-exterior" src={ART+'clinic-exterior.jpg'} alt="暖光里的街坊中医馆"/><div className="title-plaque exterior-title"><span>街坊的日子，慢慢听</span><h1>中医练习生</h1><p>一间小馆，一份用心。</p><p className="trial-opening" data-testid="trial-opening-notice">试玩版 · {TRIAL_PATIENT_COUNT} 位来访者 · 针药并举</p></div><div className="title-actions"><Button onClick={()=>go('saves')}>{hadSave?'继续经营':'开一家新医馆'}</Button>{hadSave&&<Button variant="secondary" onClick={()=>go('saves')}>存档与新医馆</Button>}<button className="title-settings" onClick={settings}><Gear size={20}/>设置 <span>{isXiaohongshu?'小红书':'自测'} {pkg.version}</span></button></div></div>;break;
 case 'saves':body=<><div className="clinic-saves-hero"><Hero file="clinic-scene.jpg" alt="自己的医馆" compact/></div>{broken&&<Panel><Warning/><h3>原存档未能读取</h3><p>原文件仍保留。可以尝试备份，或确认后开新医馆。</p></Panel>}<section className="save-entry-group" aria-label="医馆入口">{hadSave&&<button type="button" className="clinic-save-resume" data-testid="clinic-save-resume" onClick={()=>go(g.draft?task.route:'home')}><ArchiveBox size={26} weight="duotone" aria-hidden="true"/><span><strong>继续经营</strong><small>{dateText(g)} · {g.cash}文 · {g.draft?'接诊草稿已保存':g.visits.length+'次来访已记录'}</small></span><ArrowRight size={21} aria-hidden="true"/></button>}<button type="button" className={'clinic-save-new'+(hadSave||broken?' clinic-save-new-secondary':'')} data-testid="clinic-save-new" onClick={confirmNewClinic}><span className="clinic-save-emblem"><Plant size={25} weight="duotone" aria-hidden="true"/></span><span className="clinic-save-new-copy"><strong>新建医馆</strong><small>{hadSave||broken?'另开一家，从第一位来访者开始':'从第一位来访者开始 · 备好基础药材'}</small><span className="clinic-save-money">开馆资金 160文 · 备料后可用 144文</span></span><span className="clinic-save-arrow"><ArrowRight size={21} aria-hidden="true"/></span></button></section><Row title="备份记录" detail="恢复上一次成功写入的版本" icon={<ArrowCounterClockwise size={26}/>} onClick={()=>{let localBackup:Game|null=null;try{localBackup=restoreSave(readLocalBackupRaw(gameDeviceStorage()));}catch{}const dbBackup=restoreSave(dbBackupRawRef.current);const backup=dbBackup&&(!localBackup||dbBackup.revision>=localBackup.revision)?dbBackup:localBackup;if(!backup){setNotice('还没有可恢复的备份。');return;}const b=backup;confirm('恢复备份',dateText(b)+'，'+b.cash+'文，'+b.visits.length+'次记录。当前存档会先保留为备份。',()=>{brokenRef.current=false;createdRef.current=true;setBroken(false);update(()=>useComicReading(ensureLearning(b),true),undefined,true);},'恢复这份备份');}}/>{!isXiaohongshu&&<CloudSaveSection game={g} currentRaw={()=>committedRaw.current??readLocalSaveRaw(gameDeviceStorage())} onRestore={restored=>restoreImported(restored)}/>}</>;footer=<div className="footer-buttons save-footer"><Button variant="secondary" onClick={()=>go('title')}>返回标题</Button></div>;break;
 case 'comic':body=<>{g.contentEdition===2?<><Hero file={CLINICAL_CASES[0].info.portrait} alt="第一位来访者"/><Panel><span className="small-label">开馆第一天</span><h3>{CLINICAL_CASES[0].info.name}来访了</h3><p>“{CLINICAL_CASES[0].info.quote}”</p></Panel></>:<OpeningComic/>}<Note>关键主诉会同步进入病案，跳过开场也不会漏掉线索。</Note></>;footer=footerButtons('开始接诊',()=>update(s=>startPlayableCase(s,s.contentEdition===2?'clinic-qinghe':'yuning')),'跳过',()=>update(s=>startPlayableCase(s,s.contentEdition===2?'clinic-qinghe':'yuning')));break;
 case 'trialEnd':{const makeup=trialMakeupCases(g),summary=trialRecordSummary(g);body=<><Hero file="clinic-scene.jpg" alt={'第'+TRIAL_LAST_DAY+'日打烊后的诊所'} compact/><Panel className="trial-record"><span className="small-label">第{TRIAL_LAST_DAY}日 · 二十日青禾行医录</span><h2>{summary.rank.title}</h2><p>{summary.rank.detail}</p><div className="trial-record-grid"><div><small>接诊</small><b>{summary.total}</b><span>方药 {summary.formula} · 针灸 {summary.needle} · 观察 {summary.observe}</span></div><div><small>平均综合分</small><b>{summary.averageScore??'—'}</b><span>{summary.scoredVisits?summary.scoredVisits+' 份评分病案':'尚无评分病案'}</span></div><div><small>医术</small><b>{summary.level}级</b><span>{summary.clinicName} · 改善 {summary.facilityCount}/8</span></div><div><small>累计医德</small><b>{summary.virtue}</b><span>名医故事 {summary.comics}/{summary.comicTotal}</span></div><div><small>已习得穴位</small><b>{summary.learnedPoints}<em>/{summary.pointTotal}</em></b><span>由针灸病案推导</span></div></div></Panel><Panel>
  <span className="small-label">第{TRIAL_LAST_DAY}日 · 试玩范围</span><h2>试玩已结束</h2><p>已完成 {trialCompletedCount(g)} / {TRIAL_PATIENT_COUNT} 位来访者的记录。后续内容还在开发中。</p><p>仍可回看病案、书房和名医故事。</p>
  <div className="trial-end-buttons"><Button onClick={()=>go('records')}>回看病案</Button><Button variant="secondary" onClick={()=>go('library')}>去书房研读</Button><Button variant="secondary" onClick={openTrialReview}>查看 TapTap 评价说明</Button></div></Panel>{!trialComplete(g)&&<Panel><h3>补接错过的患者（自愿）</h3><p>每次只选一位，不占当天候诊名额，也不影响已保存的病案。</p>{makeup.map(p=><Row key={p.id} title={p.name} detail={g.parkedDrafts?.[p.id]||g.draft?.caseId===p.id?'继续保存的接诊':'补接这位患者'} icon={<ClipboardText size={21}/>} onClick={()=>update(s=>startTrialMakeup(s,p.id))}/>)}{pendingStage(g)&&<p>其他进阶患者须在书房提升医术后才能补接。</p>}</Panel>}</>;break;}
 case 'home':body=<ClinicHome game={g} queue={remaining} cleaned={!!g.transactions.includes('tidy-'+g.period)} onRoute={r=>go(r,r==='inventory'?{returnTo:'home'}:{})} onCreed={openCareJournal} onContinue={()=>trialFinished(g)?go('trialEnd'):draft?go(task.route,{practice:'none'}):go(remaining.length?'queue':pendingStage(g)?'library':'closeDay')} onClean={()=>{if(g.transactions.includes('tidy-'+g.period))return;if(update(s=>({...s,transactions:[...s.transactions,'tidy-'+s.period]})))setNotice(g.facilities.includes('tea-bench-2')?'诊桌与屏风茶座已拾掇一新，今日首位有效结案额外 +6文、+2感悟！':'诊桌与候诊区整理好了，今日首位有效结案额外 +1感悟！');}}/>;break;
 case 'queue':body=<div className="clinic-queue">{g.trialMakeupCase?<Note>试玩补接 · 本次只接待选中的一位。</Note>:trialAtLastDay(g)&&!trialFinished(g)&&<Note>试玩最后一天。结束营业后，可从试玩总结自愿补接错过的患者。</Note>}<ClinicCapacity game={g}>{draft&&<Button variant="secondary" onClick={()=>go(task.route,{practice:'none'})}>继续{getCase(draft.caseId).name} · {task.label}</Button>}</ClinicCapacity>{remaining.length>0&&<p className="clinic-queue-count">待接诊和未完成 · {remaining.length} 人</p>}{remaining.length===0?(studyGap?<Panel className="clinic-queue-study">
 <h3>今日暂无候诊</h3>
 <p className="clinic-queue-study-progress">医术 {g.xp} / {studyGap.threshold} · <strong>还差 {studyGap.missing} 经验</strong></p>
 <p>{studyGap.missing<=50?'研读一节没学过的医书，达标后今天就能接诊。':'研读医书提升医术，达标后今天就能接诊。'}</p>
 <Button onClick={()=>go('library')}>去书房</Button>
 <Button variant="secondary" onClick={()=>go('closeDay')}>结束今日营业</Button>
 </Panel>:<Panel><h3>{dailyClinicCapacity(g).slots===0?'今日已接满':'当前没有待接诊患者'}</h3><p>{pendingStage(g)?'下一阶段需要医术'+pendingStage(g)!.required+'级。先去书房消化感悟。':'结束今日营业后，候诊会更新。'}</p><Button onClick={()=>go('closeDay')}>结束今日营业</Button></Panel>):<div className="clinic-queue-portrait"><Hero file={remaining[0].portrait} alt={getCase(remaining[0].id).name+' · 今天的来访者'} compact/></div>}{remaining.map((p,i)=>{const saved=draft?.caseId===p.id?draft:g.parkedDrafts?.[p.id],t=saved?visitTask({...g,draft:saved}):null;return <button className="patient-row" key={p.id} onClick={()=>{if(p.parent&&!saved&&!clinicalCase(p.id)?.revisit)go('revisit',{selectedCase:p.id,practice:'none'});else update(s=>startPlayableCase(s,p.id));}}><TinyPortrait file={p.portrait} name={p.name}/><span><strong>{p.name} · {p.initial?'初诊':'复诊'}{saved?' · 待完成':i===0?' · 建议下一位':''}</strong><small>{t?'继续：'+t.label:p.subtitle}</small></span><ArrowRight size={20}/></button>;})}<ClinicGrowthPreview game={g} onStudy={()=>go('library')}/>{remaining.length>0&&g.visits.some(v=>v.day===g.day)&&<Panel><p>还有患者候诊，你可以继续接待，也可以结束今日营业，剩余患者会在之后候诊。</p><Button variant="secondary" onClick={()=>go('closeDay')}>结束今日营业</Button></Panel>}<Panel><h3>已结案记录</h3>{g.visits.length?g.visits.map(v=><p key={v.id}>✓ {getCase(v.caseId).name} · {getCase(v.caseId).initial?'初诊':'复诊'} · 第{v.day}日</p>):<p>先照顾好眼前这位患者，结案后记录会留在这里。</p>}{g.contentEdition===2&&<small>其他患者会随游戏日期与医术成长逐步来访。</small>}</Panel></div>;break;
 case 'storyClinic':body=<Panel><p>这份草稿可继续。</p><Button onClick={()=>go(task.route)}>继续接诊</Button></Panel>;break;
 case 'visit':{const story=draft&&storyCase(draft.caseId),p=draft?.storyProgress;
  if(story&&p){
   const action=(a:Parameters<typeof advanceStoryClinic>[1])=>update(g=>advanceStoryClinic(g,a));
   body=<><div className="consult-mission case-plan-visit-mission"><div className="mission-steps"><span className="current">诊察</span><span>辨证</span><span>方案结案</span></div></div>
    <StoryConsultation key={draft.id} c={story} s={p} act={action} clues={draft.clues} clueCount={draft.clues.length} onRecord={()=>go('evidence')}/></>;
   if(story.urgent){if(p.help)footer=footerButtons('确认收到交接回执',()=>action({type:'receipt'}),undefined,undefined,p.handoff===null);}
   else {const round=p.round??0,has=p.read.includes(round),done=p.read.length===story.questions.length,next=story.questions.findIndex((_,i)=>!p.read.includes(i));
    if(p.stage&&p.stage!=='ask')footer=footerButtons('继续 · '+task.label,()=>go(task.route));
    else if(p.partial?.includes(round))footer=footerButtons('再补问一句',()=>action({type:'clarify'}));
    else footer=has?footerButtons(done?storyPilot&&!storyEvidenceDirect(story.id)&&!p.observation&&!p.sourceReview?(storyUsesSources(story.id)?'下一步 · 对照两段口述':storyUsesVoice(story.id)?'下一步 · 听两段':'下一步 · 观察患者'):'下一步 · 核对依据':'下一轮 · '+(storyPilot?.turns[next]?.topic??story.questions[next]?.prompt),()=>action({type:'next'}),undefined,undefined,false):<p className="qinghe-inquiry-footer-hint">选一句后，听患者怎么说。</p>;
   }
   break;
  }
 }
 if(draft&&(draft.casePlan||draft.scoredInquiry)&&!clinicalCase(c.id)?.revisit){
  const exam=guidedExamTask(g),rounds=scoredInquiryOf(draft);
  body=<><div className="consult-mission case-plan-visit-mission"><div className="mission-steps"><span className="current">诊察</span><span>辨证</span><span>方案结案</span></div></div><Consultation key={draft.id} game={g} update={update} onRoute={go} onObserve={view=>go('observe',{activeObservation:patientObservationKey(draft.id,view)})}/></>;
  if(rounds&&!scoredInquiryComplete(rounds)){
   const current=scoredInquiryRounds(c.id)![rounds.answers.length];
   footer=rounds.awaitingNext?footerButtons('下一轮 · '+current.title,()=>{update(nextScoredQuestion);}):<p className="qinghe-inquiry-footer-hint">选一句后，听患者怎么说。</p>;
  }else footer=<div className="case-plan-exam-footer"><p>人物望诊 → 舌象 → 切脉</p>{footerButtons('下一步 · '+(exam?.route==='visit'?'观察患者':exam?.label??'辨证'),()=>update(startCasePlanDiagnosis),undefined,undefined,exam?.route==='visit')}</div>;
  break;
 }body=<><Panel className="mission-panel consult-mission"><span className="small-label">本次接诊 · 第 {task.step+1}/3 步</span><h3>{task.label}</h3><p>{task.detail}</p><div className="mission-steps">{['诊察','辨证','方案结案'].map((name,i)=><span key={name} className={i===task.step?'current':i<task.step?'done':''}>{i<task.step?'✓':i+1} {name}</span>)}</div></Panel><Consultation key={draft!.id} game={g} update={update} onRoute={go} onObserve={view=>go('observe',{activeObservation:patientObservationKey(draft!.id,view)})}/></>;footer=footerButtons(task.route==='visit'?(clinicalCase(c.id)?'先收集关键问诊线索':'先听完本次问答'):'下一步：'+task.label,()=>go(task.route),undefined,undefined,task.route==='visit');break;
 case 'observe':{
  const detailed=draft?.storyProgress&&storyCase(draft.caseId);
  const storyAct=(a:Parameters<typeof advanceStoryClinic>[1])=>update(g=>advanceStoryClinic(g,a));
  if(detailed&&storyEvidenceDirect(detailed.id)){body=<Panel><h3>当时没有留下可核对的检查图</h3><p>原来已记下的话仍在病案；无需从人物画面补出体征。</p><Button onClick={()=>storyAct({type:'observeStory',marked:false})}>保留资料缺口 · 核对依据</Button></Panel>;break;}
  if(detailed&&storyUsesSources(detailed.id)){body=<StorySourceContrast key={draft!.id} c={detailed} clues={draft!.clues} act={storyAct} onBack={()=>go('visit')}/>;break;}
  if(detailed&&storyUsesVoice(detailed.id)){body=<StoryVoiceEvidence c={detailed} act={storyAct} onBack={()=>go('visit')}/>;break;}
  body=<ObservationGame key={draft!.id} game={g} update={update} onExit={()=>go(task.route==='observe'?'visit':task.route)} onRoute={go} onRecordOverall={()=>addEvidence(c.observation)} onStoryObservation={storyPilot?()=>update(s=>advanceStoryClinic(s,{type:'observeStory',marked:false})):undefined}/>;break;}
 case 'listen':body=<ListeningGame key={draft!.id} game={g} update={update} onRoute={go}/>;break;
 case 'ask':body=<InquiryGame key={draft!.id} game={g} update={update} onRoute={go}/>;break;
 case 'pulseReady':body=draft!.pulseCompleted?<PulseResultScene game={g} illustrationOnly={!!storyPilot} onBack={()=>go('visit')} onRetry={retryPulse} onRecord={recordPulseResult}/>:<PulseStation game={g} onRoute={go} onAssist={()=>update(s=>({...s,settings:{...s.settings,pulseAssist:!s.settings.pulseAssist}}))} onStart={()=>update(s=>{const n=structuredClone(s);if(n.draft&&(!n.draft.pulseElapsed||n.draft.pulseCompleted)){n.draft.pulseCompleted=false;n.draft.pulseElapsed=0;n.draft.pulseHits=0;n.draft.pulseSampleIds=[];}return navigate(n,'pulse');})}/>;break;
 case 'pulse':body=<PulseGame key={draft!.id} game={g} tone={tone} onSave={(elapsed,hits,ids,difficulty)=>changeDraft(d=>{d.pulseDifficulty=difficulty;d.pulseElapsed=elapsed;d.pulseHits=hits;d.pulseSampleIds=ids;})} onPause={()=>pause('pulseReady')} onNavigate={storyPilot?undefined:go} onFinish={hits=>{update(s=>finishDiagnosticPulse(s,hits));}}/>;break;
 case 'pulseResult':body=<PulseResultScene game={g} illustrationOnly={!!storyPilot} onBack={()=>go('visit')} onRetry={retryPulse} onRecord={recordPulseResult}/>;break;
 case 'evidence':{const story=draft&&storyCase(draft.caseId);
  if(story&&draft?.storyProgress){body=<><StoryRecord c={story} s={draft.storyProgress} clues={draft.clues}/>{!!g.observationSessions?.[patientObservationKey(draft.id,'face')]?.marks.length&&<ObservationNotes marks={g.observationSessions[patientObservationKey(draft.id,'face')].marks}/>}</>;footer=footerButtons('返回接诊',()=>go(task.route));break;}
  const evidence=isPractice?[{id:'study-a',kind:'问询' as const,title:'过去在相近时点出现过',detail:'课堂示例的患者自述。'},{id:'study-b',kind:'观察' as const,title:'今天还要赶着开店',detail:'生活顾虑，不自动等于症状更重。'},{id:'study-c',kind:'问询' as const,title:'没有连续的前后记录',detail:'尚未解释的信息。'}]:draft!.clues;body=<><Panel><h3>{isPractice?'课堂案例':c.name+' · 本次线索'}</h3><p className="muted">把自述、观察和判断分开看。</p>{evidence.map(clue=><div className="clue-card" key={clue.id}><Tag tone={clue.kind==='自述'?'amber':'jade'}>{clue.kind}</Tag><h4>{clue.title}</h4><p>{clue.detail}</p></div>)}</Panel>{!isPractice&&<DialogueRecord record={draft!}/>} {!isPractice&&!!g.observationSessions?.['patient:'+draft!.id]?.marks.length&&<ObservationNotes marks={g.observationSessions['patient:'+draft!.id].marks}/>} {!isPractice&&!!g.observationSessions?.['patient-tongue:'+draft!.id]?.marks.length&&<ObservationNotes marks={g.observationSessions['patient-tongue:'+draft!.id].marks}/>} {!isPractice&&draft!.clues.length<3&&<Note>再记录至少两条新线索，便于引用依据。可以问诊、观察或切脉。</Note>}</>;footer=footerButtons(isPractice?'形成判断':'下一步：'+task.label,()=>go(isPractice?'diagnose':task.route),'收好回看',()=>go(isPractice?'dream':'visit'));break;}
 case 'diagnose':{const story=draft&&storyCase(draft.caseId);
  if(story&&draft?.storyProgress){const act=(a:Parameters<typeof advanceStoryClinic>[1])=>update(g=>advanceStoryClinic(g,a));body=<StoryDecision c={story} s={draft.storyProgress} clues={draft.clues} act={act} onRecord={()=>go('evidence')} onBack={()=>act({type:'back'})}/>;break;}
  if(!isPractice&&clinicalCase(c.id)){body=<ClinicalDiagnosis game={g} onRoute={go} onChange={decision=>update(s=>recordClinicalDecision(s,decision))} onContinue={()=>update(s=>finishClinicalDiagnosis(s))} onObserve={draft?.casePlan&&c.initial?()=>update(chooseCasePlanObservation):undefined}/>;break;}const options=isPractice?['只凭今天的顾虑下结论','反复时点与未解释部分一起看']:c.judgments;const guess=isPractice?g.practiceGuess:draft!.guess;const selectedSupport=isPractice?g.practiceSupport:draft!.support;const clues=isPractice?[{id:'study-a',title:'过去在相近时点出现过'},{id:'study-b',title:'今天还要开店'},{id:'study-c',title:'还缺少连续的前后记录'}]:draft!.clues;body=<><Panel><h3>选择当前的理解</h3>{options.map((text,i)=><Row key={text} title={text} selected={guess===i} icon={guess===i?<Check size={23}/>:<ChatCircle size={23}/>} onClick={()=>{if(isPractice)update(s=>({...s,practiceGuess:i}));else changeDraft(d=>{d.guess=i;});}}/>)}</Panel><Panel><h3>引用支持线索</h3><p className="muted">至少选一条，也保留尚未解释的部分。</p>{clues.map(clue=><Row key={clue.id} title={clue.title} detail={g.allocations.includes('diagnosis')&&!isPractice?draft!.clues.find(x=>x.id===clue.id)?.detail:undefined} selected={selectedSupport.includes(clue.id)} onClick={()=>{const toggle=(a:string[])=>a.includes(clue.id)?a.filter(x=>x!==clue.id):[...a,clue.id];if(isPractice)update(s=>({...s,practiceSupport:toggle(s.practiceSupport)}));else changeDraft(d=>{d.support=toggle(d.support);});}}>{selectedSupport.includes(clue.id)?<Check size={20}/>:<Plus size={20}/>}</Row>)}</Panel></>;footer=footerButtons(isPractice?'带回课堂':'下一步 · 拟定方案',()=>{if(isPractice){if(guess!==1){setNotice('再想一想：把已有支持和仍未解释的部分一起看。');return;}persistPractice();}else go('adjust');},'再核对一下',()=>go('evidence'),guess===null||selectedSupport.length===0);break;}
 case 'route':case 'formula':case 'adjust':case 'dispense':case 'communicate':{
 const story=draft&&storyCase(draft.caseId);
 if(story&&draft?.storyProgress){const act=(a:Parameters<typeof advanceStoryClinic>[1])=>update(g=>advanceStoryClinic(g,a));body=<StoryDecision c={story} s={draft.storyProgress} clues={draft.clues} act={act} onRecord={()=>go('evidence')} onBack={()=>act({type:'back'})}/>;break;}
 if(ACUPUNCTURE_ENABLED&&clinicalNeedle){body=needlePlan(task.route==='needleResult');break;}
 body=<TreatmentPlan game={g} update={update} onBack={()=>go(draft?.casePlan?(clinicalCase(c.id)?.revisit?'revisit':'visit'):'diagnose')} onCommit={(route,acceptMissingEvidence)=>task.step<2?go(task.route):update(s=>draft?.casePlan&&c.initial&&draft.route==='observe'?finishCasePlan(s,'observe'):commitVisit(s,route,acceptMissingEvidence))} onObserve={draft?.casePlan&&c.initial?()=>update(chooseCasePlanObservation):undefined} {...(ACUPUNCTURE_ENABLED?{onNeedleDiagnosis:()=>go('diagnose'),onNeedle:()=>update(startClinicalNeedle),onNeedleInquiry:()=>go('visit')}:{})}/>;break;}
 case 'needleSelect':{if(!ACUPUNCTURE_ENABLED){body=draft&&!isNeedleOnlyCase(draft.caseId)?<TreatmentPlan game={g} update={update} onBack={()=>go('diagnose')} onCommit={(route,acceptMissingEvidence)=>task.step<2?go(task.route):update(s=>draft?.casePlan&&c.initial&&draft.route==='observe'?finishCasePlan(s,'observe'):commitVisit(s,route,acceptMissingEvidence))}/>:<Panel><h3>功能暂未开放</h3><p>针灸功能将在后续版本开放。</p><Button onClick={()=>go('home')}>回医馆</Button></Panel>;break;}if(clinicalNeedle){body=needlePlan();break;}const selected=isPractice?g.practiceTargets:draft!.targets;body=<><div className="selection-map"><img src={ART+'copper-map.jpg'} alt="教学铜人经络图"/>{TARGETS.map(t=><button key={t.id} aria-label={'点位'+t.id} className={'map-point '+(selected.includes(t.id)?'selected':'')} style={{left:t.x+'%',top:t.y+'%'}} onClick={()=>{update(s=>{const n=structuredClone(s),practice=n.practice!=='none',items=practice?n.practiceTargets:n.draft?.targets??[];if(!practice&&n.draft!.shots.length)throw new Error('本组已开始，已完成的目标保留。');if(!items.includes(t.id)&&items.length>=3)throw new Error('本次选3个目标，先移除一个再换。');const next=items.includes(t.id)?items.filter(x=>x!==t.id):[...items,t.id];if(practice)n.practiceTargets=next;else n.draft!.targets=next;return n;});}}>{t.id}</button>)}</div><Panel><h3>{(isPractice?g.practiceShots:draft!.shots).length>=3?'本组操作已完成':'本次 '+selected.length+' / 3 个目标'}</h3><div className="target-tags">{selected.length?selected.map(t=><Tag key={t}>{t}</Tag>):<span className="muted">在图中选择这一组</span>}</div><p className="muted">{(isPractice?g.practiceShots:draft!.shots).length>=3?'三个落点已保存。下一步查看结果，无需重新操作。':isPractice?'课堂建议 A · C · D，先说明组合，再看操作。':'把目标与已有依据联系起来，落点在下一页单独回顾。'}</p>{!isPractice&&<p className="small-label">可用针灸耗材 {g.stock.needle}份 · 每次释放才使用1份</p>}</Panel></>;footer=footerButtons(selected.length===3&&(isPractice?g.practiceShots:draft!.shots).length>=3?'操作已完成 · 查看结果':draft?.shots.length&&!isPractice?'继续剩余亮点':'进入时机练习',()=>{if(selected.length===3&&(isPractice?g.practiceShots:draft!.shots).length>=3){go('needleResult');return;}if(!isPractice&&g.stock.needle<3-draft!.shots.length){const qty=3-draft!.shots.length-g.stock.needle;confirm('补齐本轮耗材？','补 '+qty+' 份 · '+purchaseCost('needle',qty)+'文；选点会保留。',()=>{if(update(s=>buyStock(s,'needle',qty,'legacy-needle-top-up-'+draft!.id+'-'+s.revision)))setSheet(null);},'补齐耗材');return;}go('needle');},'清空重选',()=>{if(!isPractice&&draft!.shots.length){setNotice('本轮已有落点，完成后再复盘。');return;}if(isPractice)update(s=>({...s,practiceTargets:[],practiceShots:[]}));else changeDraft(d=>{d.targets=[];});},selected.length!==3);break;}
 case 'needle':{
  if(!ACUPUNCTURE_ENABLED){body=draft&&!isNeedleOnlyCase(draft.caseId)?<TreatmentPlan game={g} update={update} onBack={()=>go('diagnose')} onCommit={(route,acceptMissingEvidence)=>task.step<2?go(task.route):update(s=>draft?.casePlan&&c.initial&&draft.route==='observe'?finishCasePlan(s,'observe'):commitVisit(s,route,acceptMissingEvidence))}/>:<Panel><h3>功能暂未开放</h3><p>针灸功能将在后续版本开放。</p><Button onClick={()=>go('home')}>回医馆</Button></Panel>;break;}
  if(clinicalNeedle&&clinicalNeedleBlock(g)){body=needlePlan();break;}
  const timing=<NeedleGame key={(isPractice?'study':draft!.id)} game={g} technique={needleTechnique} onShot={shot=>update(s=>recordShot(s,shot))} onFinish={()=>go('needleResult')}
   onPause={()=>clinicalNeedle?update(s=>navigate(s,'needleSelect')):pause('needleSelect')} onAssist={()=>update(s=>({...s,settings:{...s.settings,needleAssist:!s.settings.needleAssist}}))}/>;
  body=clinicalNeedle?<div className="clinical-needle-timing-shell">{timing}</div>:timing;break;
 }
 case 'needleResult':{if(!ACUPUNCTURE_ENABLED){body=draft&&!isNeedleOnlyCase(draft.caseId)?<TreatmentPlan game={g} update={update} onBack={()=>go('diagnose')} onCommit={(route,acceptMissingEvidence)=>task.step<2?go(task.route):update(s=>draft?.casePlan&&c.initial&&draft.route==='observe'?finishCasePlan(s,'observe'):commitVisit(s,route,acceptMissingEvidence))}/>:<Panel><h3>功能暂未开放</h3><p>针灸功能将在后续版本开放。</p><Button onClick={()=>go('home')}>回医馆</Button></Panel>;break;}if(clinicalNeedle){body=needlePlan(true);break;}const shots=isPractice?g.practiceShots:draft!.shots,targets=isPractice?g.practiceTargets:draft!.targets;body=<><Panel><h3>这一组完成了</h3>{shots.map(s=><Row key={s.id} title={s.target+' · '+s.grade} detail={g.allocations.includes('needle')?(c.targets.includes(s.target)?'组合依据一致，落点另行回顾':'这项目标的依据仍需核对'):'点击时机已保留'} icon={<Target size={28}/>} />)}<div className="two-columns result-pairs"><div><Leaf size={24}/><b>选点依据</b><small>{targets.length===3&&targets.every(t=>(isPractice?['A','C','D']:c.targets).includes(t))?'组合与当前目标一致':'部分目标的依据仍需核对'}</small></div><div><HandPalm size={24}/><b>操作 {shots.length} / {targets.length}</b><small>与判断分别查看</small></div></div></Panel>{isPractice&&<Button variant="secondary" onClick={()=>go('needleSelect',{practiceShots:[]})}>重新选点与练习</Button>}<Row title="查看落点回放" icon={<Play size={23}/>} onClick={()=>setSheet({title:'落点记录',content:<><img className="sheet-art copper" src={ART+'copper-map.jpg'} alt="铜人回顾"/>{shots.map(s=><p key={s.id}>{s.target}：{s.grade}，偏差{Math.round(s.error)}个游戏刻度。</p>)}<p>回放只读，不消费材料或重复奖励。</p></>})}/></>;footer=footerButtons(isPractice?'操作已完成 · 返回课堂':'操作已完成 · 确认结案',()=>isPractice?persistPractice():go('adjust'));break;}
 case 'settlement':{const v=g.visits.find(v=>v.id===(g.selectedRecord??g.lastVisitId));
  const ending=trialFinished(g)&&v?.id===g.lastVisitId;const nextLabel=ending?'查看试玩总结':draft?'继续当前接诊':remaining[0]?'接待下一位 · '+remaining[0].name:'结束今日营业';const resultNextLabel=ending?'查看试玩总结':draft?'继续当前接诊':remaining[0]?'接待下一位 · '+remaining[0].name:v?.directResult?'结束今日营业':'回医馆';const nextVisit=()=>ending?go('trialEnd'):draft?go(task.route):remaining[0]?update(s=>startPlayableCase(s,remaining[0].id)):go('closeDay');const recordVisit=()=>{recordReturn.current='settlement';go('record',{selectedRecord:v?.id??null});};body=v?(resultDetail&&!v.storyProgress?<SettlementScene game={g} visit={v} update={update} onHome={()=>go('home')} onRecord={recordVisit} nextLabel={nextLabel} onNext={nextVisit}/>:<TreatmentResultScene game={g} visit={v} nextLabel={resultNextLabel} onRecord={recordVisit} onNext={ending?()=>go('trialEnd'):v.directResult&&!draft&&!remaining[0]?()=>go('closeDay'):nextVisit} onDetail={()=>v.storyProgress?recordVisit():setResultDetail(true)} onStudy={()=>go('library')} onCloseDay={v.directResult&&v.id===g.lastVisitId&&v.day===g.day&&remaining.length>0?()=>go('closeDay'):undefined}/>):<Panel>还没有结案记录。</Panel>;break;}
 case 'record':{const story=visit&&storyCase(visit.caseId);if(story&&visit?.storyProgress){
  body=<><StoryRecord c={story} s={visit.storyProgress} clues={visit.clues}/><VisitObservation visit={visit}/></>;footer=footerButtons('返回上一页',()=>go(recordReturn.current));break;}}
  body=visit?<><Hero file={getCase(visit.caseId).portrait} alt={getCase(visit.caseId).name} compact/>{clinicalCase(visit.caseId)&&<Panel><span className="small-label">本次已封存的复盘</span><h3>{visit.casePlan?planFeedback(visit).title:visit.settlementReport?.total!==undefined&&visit.settlementReport.total!==null?visit.settlementReport.total+'分 · '+(visit.clinicalReport?.needle?'针灸研习已记录':observationArchived(visit)?'观察安排已核对':visit.settlementReport.matched?'方证相合':'仍待核对'):visit.settlementReport?'资料不足 · 未作完整评分':'旧案保留 · 不补写评分'}</h3><Button variant="secondary" onClick={()=>go('settlement',{selectedRecord:visit.id})}>{visit.directResult?'查看看诊结果':'查看评分与病程记录'}</Button></Panel>}<div className="segmented">{['病案','人物札记'].map(t=><button className={recordTab===t?'active':''} key={t} onClick={()=>setRecordTab(t)}>{t}</button>)}</div><Panel><h3>{getCase(visit.caseId).name}的记录</h3>{recordTab==='人物札记'?<><p>{getCase(visit.caseId).story}</p><p>{visit.note}</p></>:<><p className="small-label">第{Math.floor((visit.day-1)/30)+1}月{(visit.day-1)%30+1}日 · 已记录</p>{visit.clues.map(clue=><div className="clue-card" key={clue.id}><Tag>{clue.kind}</Tag><h4>{clue.title}</h4><small>{clue.detail}</small></div>)}{visit.casePlan?.partial&&<Note>经量待下一周期核对。本次观察已归档。</Note>}{visit.followupRecord&&<><h4>本次复诊对照</h4><p>{visit.followupRecord.comparisons?.map(c=><span className="record-change" key={c.label}><b>{c.label}</b>：{c.before} → {c.after}<br/></span>)}第{visit.followupRecord.round}次 · {visit.followupRecord.chosen==='improved'?'判断好转':visit.followupRecord.chosen==='unchanged'?'未见明显变化':'待核实'} · {visit.followupRecord.verified?'依据与安排已核对':'仍有待核对项'}</p></>}<h4>玩家判断</h4><p>{visit.clinical?Object.values(visit.clinical.eight).join(' · ')+'；'+(PATTERNS.find(p=>p.id===visit.clinical!.pattern)?.name??'证候待辨')+'；'+visit.clinical.method:getCase(visit.caseId).judgments[visit.guess]}</p><h4>本次安排</h4><p>{visit.clinicalReport?.needle?'针灸研习 · 耗材 '+visit.recipe.needle+' 份':visit.route==='needle'?'针灸 '+visit.targets.join(' · '):visit.route==='formula'?(visit.legacyRecipe?'旧版方药记录':visit.formulaName??prescriptionName(visit.formula,visit.recipe)):'沟通与观察'}</p>{visit.clinicalReport?.needle&&<ClinicalNeedleRecord basis={visit.clinicalReport.needle.basis} points={visit.clinicalReport.needle.points} shots={visit.shots} technique={visit.clinicalReport.needle.technique} masterNote={needleMasterBonuses(g).masterNote}/>}{visit.route==='formula'&&(visit.legacyRecipe?<Note>旧版未记录具体药名和克数，原始记录已保留。</Note>:<p className="prescription-summary">1剂 · {recipeWeight(visit.recipe)}g<br/>{recipeSummary(visit.recipe)}</p>)}<p>{visit.note}</p></>}</Panel>{visit.dispensing&&<Panel><h3>调剂与煎药记录</h3><p>{dispensingSummary(visit.dispensing)}</p></Panel>}<ClinicalReportView visit={visit}/><VisitObservation visit={visit}/><DialogueRecord record={visit}/><CareRecap visit={visit}/></>:<Panel>还没有病案，可以先接待一位街坊。</Panel>;footer=footerButtons('返回记录',()=>go(recordReturn.current));break;
 case 'bookshop':body=<StudyRoom game={g} onRoute={go} onPurchase={id=>go('book',{selectedBook:id,returnTo:'library'})}/>;break;
 case 'book':body=<><Hero file="study-desk.jpg" alt="书册与学习便签"/><Panel><h3>{book.title}</h3><p>{book.direction}</p>{book.units.map(u=><p key={u.title} className="book-topic"><Leaf size={18}/>{u.title}</p>)}</Panel><Panel><h3>{g.books.includes(book.id)?'已经入藏':bookRequirement(g,book.id)??'购买确认'}</h3><div className="bill-summary"><span>价格</span><b>{book.price}文</b><span>可用资金</span><b>{g.cash}文</b>{!g.books.includes(book.id)&&<><span>购买后</span><b>{g.cash-book.price>=0?g.cash-book.price+'文':'还差'+(book.price-g.cash)+'文'}</b></>}</div><p className="tiny">一次购买，永久入藏。</p></Panel></>;footer=footerButtons(g.books.includes(book.id)?'开始研读':bookRequirement(g,book.id)??(g.cash>=book.price?'支付'+book.price+'文并入藏':'还差'+(book.price-g.cash)+'文'),()=>g.books.includes(book.id)?go('read',{unitIndex:0,practice:'none'}):confirm('购买这本研读册',book.title+'，'+book.price+'文。购买后可用'+(g.cash-book.price)+'文。',()=>update(s=>purchaseBook(s,book.id)),'确认购买'),'先试读',()=>go('read',{unitIndex:0,practice:'none'}),!g.books.includes(book.id)&&(g.cash<book.price||!!bookRequirement(g,book.id)));break;
 case 'library':body=<StudyRoom game={g} onRoute={go} onPurchase={id=>go('book',{selectedBook:id,returnTo:'library'})}/>;break;
 case 'read':body=<ReadingDesk key={g.selectedBook+'-'+g.unitIndex} game={g} onRoute={go} onUnlock={()=>update(s=>unlockReading(s,s.selectedBook,s.unitIndex))} onAnswer={answer=>update(s=>completeRead(s,answer))}/>;break;
 case 'readResult':body=<ReadingDesk key={'result-'+g.selectedBook+'-'+g.unitIndex} game={g} onReview onRoute={go} onUnlock={()=>{}} onAnswer={()=>{}}/>;break;
 case 'growth':body=<GrowthScene game={g} onAllocate={confirmGrowth} onBack={leaveGrowth} onSettings={settings} fromSettlement={!!growthSettlement.current}/>;break;
 case 'masters':case 'master':case 'lessonConfirm':case 'dream':case 'lessonDone':body=<DreamLobby game={g} onRoute={go} onComplete={completeComic}/>;break;
 case 'acupointAtlas':body=<AcupointAtlas game={g}/>;break;
 case 'closeDay':{if(trialAtLastDay(g)){body=<Panel><h3>结束第{TRIAL_LAST_DAY}日营业</h3><p>打烊后可以查看试玩总结，未接完的患者及草稿仍可自愿补接。不会开启新的一天或扣除营业费。</p></Panel>;footer=footerButtons('结束营业 · 查看试玩总结',()=>update(s=>closePeriodFromReview(s,{route:'closeDay',day:g.day,period:g.period,targetDay:careAdvanceTarget(g),prepaidTarget:g.careTimeline?.pendingAdvance?.targetDay})),'返回候诊簿',()=>go('queue'));break;}const next={...g,day:careAdvanceTarget(g)},prepaid=!!g.careTimeline?.pendingAdvance,fee=dailyOperatingCharge(g),waived=!prepaid&&fee===0,waiting=waitingToStart(g),entries=g.ledger.filter(l=>l.kind!=='开馆'&&l.kind!=='营业'&&l.day===g.day),income=entries.filter(l=>l.amount>0).reduce((s,l)=>s+l.amount,0),out=entries.filter(l=>l.amount<0).reduce((s,l)=>s-l.amount,0);body=<><Hero file="study-desk.jpg" alt="每日营业结算账本" compact/><Panel><h3>今日收支</h3>{(g.draft||remaining.some(c=>g.parkedDrafts?.[c.id]))&&<Note>未完成和暂存的接诊会继续保留，结束营业不会替你提交。</Note>}{waiting>0&&<Note>还有{waiting}位患者候诊，未接待的患者会在之后候诊。</Note>}<div className="bill-summary"><span>收入</span><b>+{income}文</b><span>采购与其他支出</span><b>−{out}文</b><span>今日营业开销</span><b>{prepaid?'此前已支付':waived?'本期免收':'−'+fee+'文'}</b><span>结算后余额</span><b>{Math.max(0,g.cash-fee)}文</b></div></Panel><Panel><h3>{dateText(g)} → {dateText(next)}</h3>{pendingStage(g)&&<Button variant="secondary" onClick={()=>go('library')}>进阶病例需医术{pendingStage(g)!.required}级 · 先去研读</Button>}{month(next)!==month(g)&&<p>进入新游戏月。</p>}<p>{prepaid?'此前的营业费已结算，本次推进1个游戏日，不重复收取。':waived?`当前余额不足 ${clinicBrand(g.facilities).operatingCost} 文，本期免收营业费，余额不变。确认后推进 1 个游戏日。`:'确认后扣除'+fee+'文营业开销并推进1个游戏日。读书、离线和结案不会推进。'}</p></Panel></>;footer=footerButtons(prepaid?'继续1日 · 不再付费':waived?'免收 · 打烊':'确认结束营业 · '+fee+'文',()=>{dismissKeyboard();update(s=>closePeriodFromReview(s,{route:'closeDay',day:g.day,period:g.period,targetDay:next.day,prepaidTarget:g.careTimeline?.pendingAdvance?.targetDay}));},'先回医馆',()=>go('home'),g.cash<fee);break;}
 case 'inventory':body=<PharmacyRoom game={g} onRoute={go} onRestock={()=>{const orderId='fill-'+crypto.randomUUID();if(update(s=>buyPrescriptionShortage(s,orderId)))setNotice('本方所缺药材已一次补齐，下一步返回调剂确认。');}} onRestockCommon={()=>{const orderId='common-fill-'+crypto.randomUUID();if(update(s=>restockCommonMaterials(s,orderId)))setNotice('樟木药柜已一键补齐常用药材与银针。');}} onBuy={(id,qty)=>{const orderId='buy-'+id+'-'+Date.now();if(update(s=>buyStock(s,id,qty,orderId)))setNotice(`已入库 ${getMaterial(id).name} ${qty}${getMaterial(id).unit}。`);}}/>;break;
 case 'ledger':{const brand=clinicBrand(g.facilities);body=<><Panel><span className="small-label">当前可用资金 · {brand.name}（Lv.{brand.tier}）</span><h2 className="money-large">{g.cash}<small>文</small></h2><p>每日营业开销 {brand.operatingCost} 文，这里记录医馆已经发生的收入和支出。</p></Panel><Button className="ledger-improvement-open" variant="secondary" onClick={()=>go('upgrade')}><House size={21}/>医馆改善与助手 <small>已改善 {g.facilities.length}/8 · 去升级</small></Button><Panel><h3>收支流水</h3>{g.ledger.map(l=><Row key={l.id} title={l.title} detail={'第'+Math.floor((l.day-1)/30+1)+'月'+((l.day-1)%30+1)+'日 · '+l.kind} onClick={l.kind==='诊金'?()=>{recordReturn.current='ledger';go('record',{selectedRecord:l.ref??null});}:undefined}><b className={l.amount>0?'income':l.amount<0?'expense':'muted'}>{l.amount>0?'+':''}{l.amount}文</b></Row>)}</Panel></>;break;}
 case 'upgrade':body=<ClinicUpgradeScene game={g} tab={assistantTab?'assistant':'facility'} onTabChange={t=>setAssistantTab(t==='assistant')} onSelectAssistant={id=>{if(update(s=>({...s,assistant:id})))setNotice(`今日助手将优先留意「${id}」。`);}} onBuyFacility={def=>confirm(`改善 · ${def.name}`,`支付 ${def.price} 文，永久获得：${def.effect}。`,()=>{const beforeTier=clinicBrand(gameRef.current.facilities).tier;if(update(s=>buyFacility(s,def.id))){const afterTier=clinicBrand([...gameRef.current.facilities,def.id]).tier;setNotice(afterTier>beforeTier?`「${def.name}」已落成！医馆进阶至 Lv.${afterTier} 新风貌！`:`「${def.name}」已落成，${def.effect}。`);}},`支付 ${def.price} 文`)}/>;break;
 case 'records':{const summary=(v:Visit)=>v.clues.find(clue=>clue.id==='chief')?.title??getCase(v.caseId).subtitle;
 const visitTag=(v:Visit)=>v.route==='formula'?(v.formulaName??prescriptionName(v.formula,v.recipe)):v.route==='needle'?'针灸 · '+(v.clinicalReport?.needle?.technique?NEEDLE_TECHNIQUES[v.clinicalReport.needle.technique].short:'未记录手法'):v.route==='story'?'当诊记录':'继续观察';
 const byFilter=(v:Visit)=>recordFilter==='全部'||(recordFilter==='方药'?v.route==='formula':recordFilter==='针灸'?v.route==='needle':v.route!=='formula'&&v.route!=='needle');
 const list=g.visits.filter(v=>(getCase(v.caseId).name+' '+summary(v)).includes(search)).filter(byFilter);body=<><div className="search-box"><MagnifyingGlass size={21}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="姓名或来意" aria-label="搜索病案"/><button className="icon-button" aria-label="清空病案搜索" onClick={()=>{setSearch('');dismissKeyboard();}}><X size={18}/></button></div><div className="segmented">{['病案','人物','漫画'].map(t=><button key={t} className={recordTab===t?'active':''} onClick={()=>{dismissKeyboard();setRecordTab(t);}}>{t}</button>)}</div>{recordTab==='病案'&&<div className="segmented record-filters" aria-label="病案筛选">{['全部','方药','针灸','观察'].map(f=><button key={f} className={recordFilter===f?'active':''} onClick={()=>setRecordFilter(f as typeof recordFilter)}>{f}</button>)}</div>}{recordTab==='漫画'?<Row title="开门第一位客人" detail="竖屏三格 · 已解锁回看" icon={<BookOpen size={27}/>} onClick={()=>setSheet({title:'开门第一位客人',content:<img className="sheet-art" src={ART+'opening-comic.jpg'} alt="三格开场漫画"/>})}/>:list.length?list.map(v=><button className="patient-row" key={v.id} onClick={()=>{recordReturn.current='records';setRecordTab(recordTab==='人物'?'人物札记':'病案');go('record',{selectedRecord:v.id});}}><TinyPortrait file={(v.storyProgress?storyCase(v.caseId)?.portrait:undefined)??getCase(v.caseId).portrait} name={getCase(v.caseId).name}/><span><strong>{getCase(v.caseId).name} · {getCase(v.caseId).initial?'初诊':'复诊'}</strong><small>{summary(v)}</small></span><span className={'record-tag '+(v.route==='formula'?'formula':v.route==='needle'?'needle':'observe')}>{visitTag(v)}</span></button>):<Panel><ClipboardText size={31}/><h3>{search||recordFilter!=='全部'?'没有匹配记录':'还没有病案'}</h3><p>{search||recordFilter!=='全部'?'换一个姓名或筛选，或清空条件。':'接待第一位客人，记录就会留在这里。'}</p><Button variant="secondary" onClick={()=>{if(search||recordFilter!=='全部'){setSearch('');setRecordFilter('全部');}else go('queue');}}>{search||recordFilter!=='全部'?'清空筛选':'去接诊'}</Button></Panel>}</>;break;}
 case 'settings':body=<><Panel>{!isXiaohongshu&&<><button type="button" className="choice-row" role="switch" aria-label="背景音乐" aria-checked={g.settings.music} onClick={()=>toggleAudio('music')}>
  <span className="row-icon" aria-hidden="true">{g.settings.music?<MusicNote size={25}/>:<MusicNotesMinus size={25}/>}</span>
  <span className="row-copy"><strong>背景音乐</strong><small>医馆、问诊、书房等场景的配乐</small></span>
  <span className={'switch '+(g.settings.music?'on':'')} aria-hidden="true"/>
 </button><button type="button" className="choice-row" role="switch" aria-label="操作音效" aria-checked={g.settings.sfx} onClick={()=>toggleAudio('sfx')}>
  <span className="row-icon" aria-hidden="true">{g.settings.sfx?<SpeakerHigh size={25}/>:<SpeakerSlash size={25}/>}</span>
  <span className="row-copy"><strong>操作音效</strong><small>翻页、问诊、采脉等反馈</small></span>
  <span className={'switch '+(g.settings.sfx?'on':'')} aria-hidden="true"/>
 </button><p className="tiny settings-audio-hint">声音会在第一次点击之后开始播放，也可以随时在这里关闭。患者语音在对话里单独播放。</p></>}<h4>字体大小</h4><div className="segmented">{[100,115,130].map(size=><button key={size} className={g.settings.largeText===size?'active':''} onClick={()=>update(s=>({...s,settings:{...s.settings,largeText:size}}))}>{size}%</button>)}</div>{[{id:'pulseAssist',label:'切脉观察辅助',detail:'轻触保留源片段，成长资格相同',icon:<Heartbeat size={25}/>},{id:'needleAssist',label:'针灸时机辅助',detail:'放宽亮点判定窗口，仍需选点与点击',icon:<Crosshair size={25}/>},{id:'reduceMotion',label:'减少动态',detail:'简化非必要的界面动效',icon:<Leaf size={25}/>}].filter(s=>ACUPUNCTURE_ENABLED||s.id!=='needleAssist').map(s=><Row key={s.id} title={s.label} detail={s.detail} icon={s.icon} onClick={()=>update(g=>({...g,settings:{...g.settings,[s.id]:!g.settings[s.id as 'pulseAssist']}}))}><span className={'switch '+(g.settings[s.id as 'pulseAssist']?'on':'')}/></Row>)}<Row title="医馆与存档" detail="继续、查看备份或开一家新医馆" icon={<ArchiveBox size={25}/>} onClick={()=>go('saves')}/><ScreenSafetyControls/><SaveTransfer game={g} onRestore={confirmRestoreImported}/><Button variant="quiet" onClick={()=>confirm('恢复默认设置','只恢复声音、字体和辅助偏好，不删除医馆或病案。',()=>update(s=>({...s,settings:createGame().settings})),'恢复设置')}>恢复默认</Button></Panel><Panel><Row title="重新开局" detail="先归档当前医馆，再从第一天开始" icon={<ArrowCounterClockwise size={22}/>} onClick={confirmNewClinic}/></Panel></>;footer=footerButtons('保存并返回',()=>go(settingsExitRoute(settingsReturn.current)));break;
 case 'pause':body=<div className="pause-scene"><img src={ART+(g.returnTo==='needleSelect'&&!clinicalNeedle?'copper-map.jpg':'clinic-scene.jpg')} alt="已暂停的操作背景"/><Panel><Pause size={31}/><h2>已暂停</h2><p>已完成的片段保留。<br/>恢复前先看准备页。</p><Button onClick={()=>go(g.returnTo==='needleSelect'?'needleSelect':g.returnTo==='dream'?'dream':'pulseReady')}>回准备页继续 <Play size={20}/></Button><Button variant="secondary" onClick={()=>{settingsReturn.current='pause';go('settings');}}><Gear size={21}/>操作设置</Button><Button variant="secondary" onClick={()=>go(isPractice?'library':'home')}><House size={21}/>保存回{isPractice?'研习':'医馆'}</Button><Note>不会因中断记为失误。</Note></Panel></div>;break;
 default:body=<Panel><h3>回医馆继续</h3><Button onClick={()=>go('home')}>回医馆</Button></Panel>;
 }
 const dreamActive=route==='dream'&&!!g.activeDreamId&&!!g.dreamSessions?.[g.activeDreamId];const live=route==='observe'||route==='listen'||route==='ask'||['pulse','pulseReady','pulseResult'].includes(route)||(ACUPUNCTURE_ENABLED&&route==='needle')||dreamActive,full=['settlement','adjust','formula','route','dispense','communicate','title','pause','home','library','bookshop','read','readResult','inventory','masters','growth'].includes(route)||(route==='revisit'&&!!draft&&!!clinicalCase(draft.caseId)?.revisit)||(['needleSelect','needle','needleResult'].includes(route)&&(ACUPUNCTURE_ENABLED?clinicalNeedle:!!draft&&!isNeedleOnlyCase(draft.caseId))),showNav=navRoutes.includes(route);const activeNav=['library','bookshop','growth','masters'].includes(route)?'library':route==='records'?'records':'home';
 return <div className={'clinic-app '+(full?'full-screen ':'')+(!full&&!live?'scenic-page ':'')+(live?'live-screen ':'')+(dreamActive?'dream-active ':'')+(route==='observe'?'observation-active ':'')+(['listen','ask'].includes(route)?'dialogue-active ':'')+(showNav?'root-with-nav ':'')+(route==='home'?'home-screen ':'')+(g.settings.reduceMotion?'reduced-motion':'')} style={{'--game-top':'0px','--game-bottom':'0px','--scenic-image':`url("${CSS_ART}${route==='home'?clinicBrand(g.facilities).sceneFile:['masters','master','lessonConfirm','dream','lessonDone'].includes(route)?'light3d/dream-courtyard.webp':['formula','adjust','inventory'].includes(route)?'light3d/pharmacy-room-v1.webp':['library','acupointAtlas','read','growth','book','closeDay','ledger','upgrade'].includes(route)?'light3d/study-room-v2.webp':'light3d/diagnostic-desk.webp'}")`,'--clinic-scene':`url("${CSS_ART}${clinicBrand(g.facilities).sceneFile}")`,'--jade-button':`url("${CSS_ART}light3d/button-jade.webp")`,'--game-font-scale':g.settings.largeText/100,'--game-action-height':actionHeight+'px'} as CSSProperties} data-game-screen={route}>
 <GameSafeFrame>
 <FirstVisitGuide game={g}>
 {!full&&route!=='observe'&&route!=='listen'&&route!=='ask'&&!['pulse','pulseReady','pulseResult'].includes(route)&&!dreamActive&&<header className={'game-header '+(route==='home'?'resource-header':'')}>{route==='home'?<><button onClick={()=>go('closeDay')} aria-label="查看游戏日期与营业结算"><CalendarBlank size={20}/>{dateText(g)}</button><button onClick={()=>go('ledger')}><Coins size={21}/>{g.cash}文</button><button onClick={()=>go('growth')}><Books size={21}/>医术{level(g)}级</button></>:<><button className="icon-button back-button" aria-label="返回上一页" onClick={live?()=>pause(route==='pulse'?'pulseReady':'needleSelect'):back}><ArrowLeft size={21}/></button><h1>{['visit','storyClinic'].includes(route)?c.name+' · '+(c.initial?'初诊':'复诊'):route==='book'?book.short:ROUTE_TITLES[route]}</h1><button className="icon-button" aria-label="操作设置" onClick={live?()=>pause(route==='pulse'?'pulseReady':'needleSelect'):settings}><Gear size={20}/></button></>}</header>}
 <Suspense fallback={<div className="screen-content"><p className="muted" style={{textAlign:'center',padding:'32px 0'}}>加载中…</p></div>}>{full?body:live?<main className={'live-container '+(route==='pulse'?'paper-pulse-container':['pulseReady','pulseResult'].includes(route)?'pulse-station-container':'')}>{body}</main>:<ScrollView key={route} className={'clinic-scroll '+(showNav?'has-nav ':'')+(footer?'has-footer':'')}><main className={'screen-content '+(route==='home'?'home-content':'')} aria-label={ROUTE_TITLES[route]}>{body}</main></ScrollView>}</Suspense>
 {!full&&!live&&footer&&<div className="game-footer" ref={footerRef}>{footer}</div>}{showNav&&<nav className="game-nav" aria-label="游戏主导航">{[{id:'home',name:'医馆',icon:<House size={25} weight={activeNav==='home'?'fill':'regular'}/>},{id:'library',name:'研习',icon:<BookOpen size={25} weight={activeNav==='library'?'fill':'regular'}/>},{id:'records',name:'记录',icon:<Scroll size={25} weight={activeNav==='records'?'fill':'regular'}/>}].map(n=><button key={n.id} aria-current={activeNav===n.id?'page':undefined} onClick={()=>{setRecordTab('病案');go(n.id);}}>{n.icon}<span>{n.name}</span></button>)}</nav>}
 </FirstVisitGuide>
 {!sheet&&!saveError&&shouldRemindStudy(g)&&<StudyReminder missingExperience={studyGap?.missing} onStudy={()=>go('library',studyGap?{studyReminderResolvedDay:g.day}:undefined)}
  onSkip={()=>update(skipStudyReminder)} onClose={()=>{
   if(gameRef.current.route==='closeDay'&&!pending.current)footerRef.current?.querySelector<HTMLButtonElement>('button.primary')?.focus();
  }}/>}
 {notice&&<div className="game-toast" role="status"><Info size={19}/>{notice}</div>}
 <BottomSheet open={!!sheet} onOpenChange={open=>{if(!open)setSheet(null);}} title={sheet?.title??'提示'} snap={.72}><div className="game-sheet-content">{sheet?.content}{sheet?.action?<div className="sheet-buttons"><Button variant="secondary" onClick={()=>setSheet(null)}>先返回</Button><Button onClick={sheet.action}>{sheet.label??'确认'}</Button></div>:<Button variant={sheet?.onCloseButton?undefined:"secondary"} onClick={()=>{setSheet(null);sheet?.onCloseButton?.();}}>{sheet?.closeLabel??'收好返回'}</Button>}</div></BottomSheet>
 <BottomSheet open={saveError} onOpenChange={()=>{}} title="保存还没有完成" description="本次操作暂存在这个页面，最近有效进度的备份保留。" snap={.48}><div className="game-sheet-content"><p>{saveErrorReason||'可能是网页存储配额不足或写入受限。不会把这次操作显示为已保存。'}</p>{isXiaohongshu?<SaveText game={pending.current??gameRef.current}/>:<Button variant="secondary" onClick={()=>{downloadSave(pending.current??gameRef.current);setNotice('已请求导出当前操作，请确认文件已收到后再退出。');}}>导出当前页面进度</Button>}<Button onClick={()=>{if(!pending.current)return;const target=pending.current;const resetArrival=pendingArrivalReset.current;if(storageBackendRef.current==='idb'){queueDatabaseCommit(()=>target,resetArrival,undefined,undefined,true);return;}try{saveGame(gameDeviceStorage(),target,committedRaw.current);committedRaw.current=readLocalSaveRaw(gameDeviceStorage());if(resetArrival)resetArrivalCue();pendingArrivalReset.current=false;pending.current=null;setSaveError(false);publishSaved(target);}catch(err){if(isStorageBackendError(err)){queueDatabaseCommit(()=>target,resetArrival,undefined,err);return;}setSaveErrorReason(formatSaveError(err));setNotice('仍未保存，请保留这个页面后重试。');}}}>重试保存</Button></div></BottomSheet>
 </GameSafeFrame>
 </div>;
}
