import { packedAsset } from '../h5/packed-assets';
import { isXiaohongshu } from '../h5/channel';
import ConsultationFrame from './ConsultationFrame';
import ScoredInquiry,{ScoredInquiryProgress} from './ScoredInquiry';
import {scoredInquiryOf} from './qinghe-inquiry';
import ThreePatientInquiry from './ThreePatientInquiry';
import {planQuestions} from './three-patient-plan';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {preload} from 'react-dom';
import {playGameSound,setGameVoicePlaying} from './game-audio';
import {ArrowRight, ClipboardText, HandPalm, SpeakerHigh, SpeakerSlash, ChatCircle, BookOpen, Check} from '@phosphor-icons/react';
import {ask,askConcern,recordCareConversation,getCase,visitTask,guidedExamTask,type Game} from './model';
import {careProfile} from './content';
import {clinicalCase,mealComparison} from './clinical';
import {currentClipKey,inquiryProgress} from './dialogue';
import {clinicalTongue} from './observation';
import InquiryChoices,{InquiryMeter} from './InquiryChoices';
import audioData from './dialogue-audio.json';
import '../consultation.css';
import yuning from './observation-assets/yuning.jpg?url';
import xiaoman from './observation-assets/xiaoman.jpg?url';
import zhou from './observation-assets/zhou.jpg?url';
const ART=import.meta.env.BASE_URL+'assets/game/';
const fallback:Record<string,string>={'patient-yuning.jpg':yuning,'patient-xiaoman.jpg':xiaoman,'patient-zhou.jpg':zhou};
const sounds:Record<string,{file:string;text:string}>=audioData;
type Props={game:Game;update:(f:(g:Game)=>Game)=>boolean;onRoute:(route:string)=>void;onObserve:(view:'face'|'tongue')=>void};
export default function Consultation({game,update,onRoute,onObserve}:Props){
 const d=game.draft!,c=getCase(d.caseId),sound=sounds[currentClipKey(c.id,'quote')],audio=useRef<HTMLAudioElement>(null);
 const comparison=c.initial&&!d.casePlan?mealComparison(c.id):undefined,clinical=!!clinicalCase(c.id);
 const planQuestionIds=d.casePlan?planQuestions(c.id).map(q=>q.id):[];
 const recordedCount=d.questions.filter(id=>planQuestionIds.includes(id)).length;
 const progress=inquiryProgress(c,d.clues,comparison?.evidenceId);
 const [request,setRequest]=useState<''|'tongue'|'pulse'>(''),[playing,setPlaying]=useState(false),[soundError,setSoundError]=useState(false);
 const [openTurn,setOpenTurn]=useState<string|undefined>(d.inquiry?.current);
 const focus=useRef(''),pairs=useRef(new Map<string,HTMLDivElement>());
 const current=request||openTurn;
 const stop=()=>{const player=audio.current;if(player){player.pause();setGameVoicePlaying(player,false);}setPlaying(false);};
 useEffect(()=>{
  const player=audio.current;
  return()=>{if(player){player.pause();setGameVoicePlaying(player,false);}};
 },[sound?.file]);
 useLayoutEffect(()=>{if(!focus.current)return;const node=pairs.current.get(focus.current);if(node){node.scrollIntoView({block:'nearest',behavior:game.settings.reduceMotion?'instant':'smooth'});focus.current='';}},[current,d.inquiry,game.settings.reduceMotion]);
 const choose=(id:string,recorded:boolean)=>{stop();const closing=!request&&openTurn===id;if(!recorded&&!update(g=>id==='concern'?askConcern(g):ask(g,id)))return;if(!recorded)playGameSound('inquiry');focus.current=closing?'':id;setRequest('');setOpenTurn(closing?undefined:id);};
 const prompt=(kind:'tongue'|'pulse')=>{stop();focus.current=kind;setRequest(kind);};
 const questions=[...(clinical?[]:progress.questions.map(q=>({id:q.id,question:q.question,answer:q.answer,asked:q.recorded}))),{id:'concern',question:'聊聊你现在的顾虑（可选）',answer:careProfile(c.id).concern,asked:!!d.inquiry?.turns.some(t=>t.id==='concern')}];
 const basicComplete=progress.requiredRemaining===0;
 const guided=!!guidedExamTask(game);
 const rounds=scoredInquiryOf(d);
 const readyToPrefetch=rounds?rounds.answers.length>0:basicComplete;
 const nextPicture=readyToPrefetch?clinicalTongue(c.id)?.file:undefined;
 useEffect(()=>{
  if(nextPicture){const url=ART+nextPicture;if(!packedAsset(url))preload(url,{as:'image',fetchPriority:'low'});}
 },[nextPicture]);
 const observationShortcut=!guided&&!rounds;
 return <ConsultationFrame name={c.name} portrait={c.id==='xiaoman'?'dialogue/xiaoman-consult.png':c.portrait} quote={c.quote} clueCount={d.clues.length}
  layout={rounds?'case-plan-consultation qinghe-inquiry-consultation':d.casePlan?'case-plan-consultation':''} fallback={fallback[c.portrait]}
  meter={rounds?null:d.casePlan?<div className="inquiry-meter case-plan-count" aria-live="polite"><b><ClipboardText size={17}/> 问诊对话</b><span>已记录 {recordedCount} 项 · 还有 {planQuestionIds.length-recordedCount} 项可问</span></div>:<InquiryMeter progress={progress}/>} voice={isXiaohongshu?null:<>{sound&&<><audio ref={audio} src={ART+sound.file} preload="metadata" onPlay={e=>{setPlaying(true);setGameVoicePlaying(e.currentTarget,true);}} onPause={e=>{setPlaying(false);setGameVoicePlaying(e.currentTarget,false);}} onEnded={e=>{setPlaying(false);setGameVoicePlaying(e.currentTarget,false);}} onError={e=>{setSoundError(true);setGameVoicePlaying(e.currentTarget,false);}}/><button className="consult-voice" aria-label={playing?'暂停患者语音':'播放患者语音'} onClick={()=>{const a=audio.current;if(!a)return;if(!a.paused)a.pause();else {if(a.ended)a.currentTime=0;void a.play().catch(()=>setSoundError(true));}}}>{playing?<SpeakerSlash size={21}/>:<SpeakerHigh size={21}/>}</button></>}{soundError&&<small>语音暂不可用，可阅读文字。</small>}</>}
  onObserve={observationShortcut?()=>{stop();onObserve('face');}:undefined} onRecord={()=>{stop();onRoute('evidence');}}>
  {rounds&&<ScoredInquiryProgress caseId={c.id} inquiry={rounds}/>}
   {rounds?<ScoredInquiry game={game} update={update} onInteract={stop}/>:d.casePlan?<ThreePatientInquiry game={game} update={update} onInteract={stop}/>:clinical?<InquiryChoices game={game} progress={progress} update={update} onInteract={stop}/>:<>
    <div className="consult-section-label"><b>{basicComplete?'本次问询已完成':'慢慢问，听患者把话说完'}</b></div>
    <p className="consult-hint">{basicComplete?'问答已保存。下一步：'+visitTask(game).label+'。已问内容可按需回看。':'点开问题，回答就在这一条下面。'}</p>
   </>}
   {comparison&&<details className="visit-optional-nav"><summary>{comparison.heading}</summary><p className="consult-hint">{comparison.prompt}</p></details>}
   {(!d.casePlan&&!rounds?questions:[]).map(q=>{const open=!request&&openTurn===q.id,turn=d.inquiry?.turns.find(t=>t.id===q.id);return <div className={'consult-pair '+(open?'is-open':'')} key={q.id} ref={node=>{if(node)pairs.current.set(q.id,node);else pairs.current.delete(q.id);}}>
    <button className="consult-choice" aria-expanded={open} aria-controls={'answer-'+q.id} onClick={()=>choose(q.id,q.asked)}><ChatCircle size={21}/><span><small>{open?'医师问':q.asked?'已问 · 点击回看':'想了解'}</small>{q.question}</span>{q.asked?<Check size={19}/>:<ArrowRight size={19}/>}</button>
    {open&&<div className="consult-reply" id={'answer-'+q.id} role="region" aria-label={c.name+'回答：'+q.question}><small>{c.name}回答</small><p>{turn?.answer??q.answer}</p><div className="consult-reply-status"><Check size={15}/>{q.id==='concern'?'这份顾虑已保留':'问答与线索已记入本次病案'}</div>{q.id==='concern'&&!d.careConversations?.some(t=>t.id==='concern')&&<button className="consult-link" onClick={()=>update(g=>recordCareConversation(g,'concern'))}>回应这份顾虑 <ArrowRight size={16}/></button>}{q.id==='concern'&&d.careConversations?.some(t=>t.id==='concern')&&<p className="consult-care-response">您：{d.careConversations.find(t=>t.id==='concern')!.doctor}</p>}</div>}
   </div>;})}
   {!rounds&&<details className="visit-optional-nav"><summary>{isXiaohongshu?'回看患者自述（可选）':guided?'回听患者自述（可选）':'检查与回听（可选）'}</summary>{!guided&&<div className="consult-section-label consult-exam-label"><b>接下来，看看身体的表现</b></div>}
   {!guided&&(['tongue','pulse'] as const).map(kind=>{const open=request===kind,title=kind==='tongue'?'请伸出舌头，让我看看':d.pulseCompleted?'切诊已完成 · 查看采样记录':'请把手伸出来，我来看看脉';return <div className={'consult-pair '+(open?'is-open':'')} key={kind} ref={node=>{if(node)pairs.current.set(kind,node);else pairs.current.delete(kind);}}><button className="consult-choice" aria-expanded={open} onClick={()=>prompt(kind)}>{kind==='tongue'?<BookOpen size={22}/>:<HandPalm size={22}/>}<span>{title}</span><ArrowRight size={19}/></button>{open&&<div className="consult-reply"><small>{c.name}回答</small><p>{kind==='tongue'?'好的，我张嘴给您看看。':'好，我把手伸出来。'}</p><button className="consult-primary" onClick={()=>{stop();kind==='tongue'?onObserve('tongue'):onRoute('pulseReady');}}>{kind==='tongue'?'查看舌象':d.pulseCompleted?'查看已完成的采样':'开始诊脉'} <ArrowRight size={19}/></button></div>}</div>;})}
   <button className="consult-link" onClick={()=>{stop();onRoute('listen');}}><SpeakerHigh size={18}/>{isXiaohongshu?'回看患者自述与文字记录':'回听患者自述与记录语音'}</button></details>}
 </ConsultationFrame>;
}
