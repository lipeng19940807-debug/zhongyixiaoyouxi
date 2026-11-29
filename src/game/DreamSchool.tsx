import SourceLink from '../h5/SourceLink';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, Leaf, Check, HandPalm, BookOpen, Drop, Fire, X } from '@phosphor-icons/react';
import * as Dialog from '@radix-ui/react-dialog';
import { type Game, getMaster } from './model';
import { SKILLS, DREAM_NEEDLE_BEATS, freshBrew, brewTick, brewCaption, recordDreamAttempt, recordDreamNeedleBeat, nextDreamRound, type DreamSession } from './dream';
import PulseGame from './PulseGame';
import NeedleTimingGame, { NeedleBeatLog, type TimingAttempt } from './NeedleTimingGame';
import NeedleRecognition from './NeedleRecognition';
import {playGameSound} from './game-audio';
import { DREAM_NEEDLE_POINT, hasDreamAcupointReward, type DreamAcupointChoice } from './dream-acupoint';
import '../dream.css';
const ART=import.meta.env.BASE_URL+'assets/game/';
// CSS custom-property URLs resolve against the stylesheet, so use a document-absolute URL.
const CSS_ART=new URL(ART,document.baseURI).href;
const NEEDLE_TARGETS=Array.from({length:DREAM_NEEDLE_BEATS},(_,index)=>({
 id:'st36-beat-'+(index+1),label:'足三里',x:DREAM_NEEDLE_POINT.x,y:DREAM_NEEDLE_POINT.y,
}));
type Props={game:Game;session:DreamSession;onChange:(fn:(s:DreamSession)=>DreamSession)=>boolean;onIdentifyNeedle:(choice:DreamAcupointChoice)=>boolean;onExit:()=>void;onComplete:()=>void;tone:()=>void};
function Action({children,onClick,disabled=false,secondary=false}:{children:ReactNode;onClick:()=>void;disabled?:boolean;secondary?:boolean}){return <button type="button" className={'dream-action '+(secondary?'secondary':'')} disabled={disabled} onClick={onClick}>{children}</button>}
export default function DreamSchool({game,session:s,onChange,onIdentifyNeedle,onExit,onComplete,tone}:Props){
 const [demo,setDemo]=useState(false),[showChart,setShowChart]=useState(false),[assist,setAssist]=useState(game.settings.needleAssist),[pulseAssist,setPulseAssist]=useState(game.settings.pulseAssist),[feedback,setFeedback]=useState(''),[pourHold,setPourHold]=useState(false);
 const latest=useRef(s),callbacks=useRef({onChange});latest.current=s;callbacks.current={onChange};
 const cfg=SKILLS[s.skill],teacher=getMaster(s.masterId),guided=s.round==='guided';
 const body=useRef<HTMLDivElement>(null),chartTrigger=useRef<HTMLButtonElement>(null),demoTrigger=useRef<HTMLButtonElement>(null);
 const recognizedNeedle=hasDreamAcupointReward(game);
 const needleTiming=s.skill==='needle'&&['ready','active'].includes(s.phase)&&(s.needle.reason||s.needle.shots.length>0);
 const needleDone=s.needle.shots.length>=DREAM_NEEDLE_BEATS;
 const timingOwnsPause=needleTiming&&!needleDone&&!s.paused&&!demo&&!showChart;
 const roundRecord=s.attempts.find(a=>a.round===s.round);
 const needleReadings=(s.phase==='feedback'&&Array.isArray(roundRecord?.shots)?roundRecord.shots:s.needle.shots).map(shot=>shot?.timing);
 useEffect(()=>{setFeedback('');},[s.round]);
 useEffect(()=>{setFeedback('');},[s.brew.stage]);
 useLayoutEffect(()=>{if(s.skill==='needle')body.current?.scrollTo({top:0,behavior:'instant'});},[s.skill,s.phase,s.round,needleTiming]);
 useLayoutEffect(()=>{
  if(needleTiming&&!s.paused&&!demo&&!showChart){
   body.current?.scrollTo({top:0,behavior:'instant'});
   body.current?.querySelector<HTMLButtonElement>(needleDone?'.timing-next':'.timing-point.current')?.focus({preventScroll:true});
  }
 },[needleTiming,needleDone,s.paused,demo,showChart]);
 function change(fn:(n:DreamSession)=>void){return onChange(x=>{fn(x);return x;});}
 function pause(){setPourHold(false);return s.paused||change(n=>{n.paused=true;});}
 useEffect(()=>{
  if(timingOwnsPause)return;
  const suspend=()=>{setPourHold(false);if(!latest.current.paused)callbacks.current.onChange(n=>({...n,paused:true}));};
  const hide=()=>{if(document.hidden)suspend();};
  document.addEventListener('visibilitychange',hide);window.addEventListener('blur',suspend);
  return()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('blur',suspend);};
 },[timingOwnsPause]);
 useEffect(()=>{if(s.skill!=='decoction'||s.phase!=='active'||s.paused||demo)return;if(!(s.brew.stage==='heat'||((s.brew.stage==='water'||s.brew.stage==='pour')&&pourHold)))return;const timer=setInterval(()=>{callbacks.current.onChange(n=>({...n,brew:brewTick(n.brew,.25,pourHold)}));},250);return()=>clearInterval(timer);},[s.skill,s.phase,s.paused,demo,pourHold,s.brew.stage]);
 function saveNeedleBeat({error,signedTimingMs,direction,grade}:TimingAttempt){
  return onChange(n=>recordDreamNeedleBeat(n,s.needle.shots.length,{
   x:DREAM_NEEDLE_POINT.x,y:DREAM_NEEDLE_POINT.y,error,timing:{signedTimingMs,direction,grade},
  }));
 }
 function finishAttempt(){try{onChange(recordDreamAttempt);}catch{} }
 function startAttempt(){change(n=>{n.phase='active';n.paused=false;});}
 function retry(){change(n=>{n.phase='ready';n.paused=false;n.brew=freshBrew();n.needle={identified:false,reason:false,shots:[]};n.pulse={layer:n.pulse.layer,elapsed:0,ids:[]};});setFeedback('');}
 const heading=<header className="dream-header"><button type="button" aria-label="暂存并回研习" onClick={()=>{if(pause())onExit();}}><ArrowLeft size={22}/></button><div><h1>{cfg.title}</h1><small>梦境 · {teacher.name}{s.skill==='decoction'?'药房':s.skill==='needle'?'讲习所':'诊室'}</small></div>{needleTiming?<span className="dream-header-spacer" aria-hidden="true"/>:<button type="button" aria-label="暂停学习" onClick={pause}><Pause size={22}/></button>}</header>;
 if(s.skill==='pulse'&&s.phase==='active'&&!s.paused&&!demo){return <div className="dream-pulse-live"><PulseGame key={s.id+s.round+s.pulse.layer} game={{...game,settings:{...game.settings,pulseAssist}}} teaching={{teacher:teacher.name,guided,sample:s.pulse}} tone={tone} onSave={(elapsed,_hits,ids,difficulty)=>change(n=>{n.pulse={...n.pulse,elapsed,ids,difficulty};})} onPause={pause} onFinish={()=>{change(n=>{n.pulse.elapsed=9;n.phase='ready';});}}/><button className="dream-pulse-help" onClick={()=>{pause();setDemo(true);}}>请师父再示范</button></div>}
 const firstImage=s.skill==='pulse'?'dream/pulse-teacher.png':'dream/'+cfg.scene;
 return <section className={'dream-school dream-'+s.skill} data-needle-timing={needleTiming||undefined} style={{'--dream-paper':`url("${CSS_ART}pulse/paper-background.webp")`} as CSSProperties}>
 {heading}<div className="dream-body" ref={body}>
 {s.phase==='intro'&&<><div className="dream-arrival"><img src={ART+firstImage} alt={teacher.name+'所在的梦中诊室'}/><span>{teacher.era} · 原创梦境</span></div><div className="dream-story"><small>{s.mode==='visit'?'本次访师已赴约':s.mode==='review'?'已学重温':'免费试练 · 不记师承'}</small><h2>走近师父的诊台</h2><p>{cfg.task}</p><div className="dream-journey"><span>看示范</span><ArrowRight/><span>跟着做</span><ArrowRight/><span>独立试</span></div><Action onClick={()=>change(n=>{n.phase='ready';})}>我来试一段 <ArrowRight size={20}/></Action></div></>}
 {(s.phase==='ready'||s.phase==='active')&&<>
 {!needleTiming&&<div className="dream-round"><span>{guided?'跟着师父做':'自己试一轮'}</span><span>{s.mode==='visit'?'本次访师内免费重试':'梦中材料 · 免费练习'}</span></div>}
 {s.skill==='decoction'&&<>
 <div className="brew-steps">{['核对药包','浸润','控火','收药'].map((label,i)=><span className={['check','water','heat','pour'][i]===s.brew.stage?'current':''} key={label}>{label}</span>)}</div>
 <div className={'brew-scene heat-'+(s.brew.heat>70?'high':s.brew.boiled?'simmer':'low')}><img src={ART+'dream/'+(s.brew.off||s.brew.heat<36?'brewing-cold.png':s.brew.heat<70?'brewing-simmer.png':'brewing-scene.png')} alt="张仲景在灶边观察陶锅里的药汤"/><p className="teacher-words">{s.brew.stage==='check'?'先核药名与克数，再下锅。':s.brew.stage==='water'?'按住倾水，松手停住。':s.brew.stage==='pour'?'熄火了，再慢慢收药。':brewCaption(s.brew)}</p><div className="brew-status"><span><Drop/>水位 <b>{s.brew.water<20?'偏少':s.brew.water>70?'偏多':'尚足'}</b></span><span><Fire/>火候 <b>{s.brew.off?'已熄':s.brew.heat>70?'偏旺':s.brew.boiled&&s.brew.heat>=36?'微沸':'未沸'}</b></span></div><div className="brew-note">芍药甘草汤 · 教学药包<br/>白芍 15g · 炙甘草 15g</div></div>
 <div className="dream-workbench">
 {s.brew.stage==='check'&&<><h3>{s.brew.checked.length===2?'药包核对完成 · 下一步浸润':'把两味药包对上方笺'}</h3><p className="dream-small">拖到方笺，或点药包核对。克数沿用游戏方谱。</p><div className="herb-packages">{['白芍 15g','炙甘草 15g','陈皮 10g'].map(h=><button key={h} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',h)} aria-pressed={s.brew.checked.includes(h)} onClick={()=>{if(h==='陈皮 10g'){setFeedback('这味不在本次教学方笺里，先留在案头。');return;}change(n=>{if(!n.brew.checked.includes(h))n.brew.checked.push(h);});setFeedback('药名与克数已核对');}}>{h}{s.brew.checked.includes(h)&&<Check size={18}/>}</button>)}</div><div className="prescription-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const h=e.dataTransfer.getData('text/plain');if(!['白芍 15g','炙甘草 15g'].includes(h)){setFeedback('这味不在教学方笺里。');return;}change(n=>{if(!n.brew.checked.includes(h))n.brew.checked.push(h);});}}><BookOpen size={21}/>方笺 · 已核 {s.brew.checked.length}/2 味</div><Action disabled={s.brew.checked.length!==2} onClick={()=>change(n=>{n.phase='active';n.brew.stage='water';})}>药签已对上，开始浸润</Action></>}
 {s.brew.stage==='water'&&<><h3>{s.brew.water>=45&&s.brew.water<=65?'浸润水位合适 · 下一步起火':'看水位，松手就停'}</h3><p>{guided?'师父的标线：45—65 格':'观察状态，让药材充分浸润，别溢出'} · {s.brew.water<45?'尚未浸润':s.brew.water<=65?'水位合适':'水位偏多'}</p><progress aria-label="浸润水位" value={s.brew.water} max={100}/><HoldButton label="按住倾水" holding={pourHold} setHolding={setPourHold}/><div className="dream-two"><Action secondary onClick={()=>change(n=>{n.brew.water=0;})}>重新量水</Action><Action disabled={s.brew.water<45||s.brew.water>65} onClick={()=>{setPourHold(false);change(n=>{n.brew.stage='heat';});}}>水位合适，起火</Action></div></>}
 {s.brew.stage==='heat'&&<><h3>{s.brew.stable>=12?'微沸已守足 · 下一步熄火收药':'轻拖风门，调节火力'}</h3><label className="fire-label" htmlFor="dream-fire"><span>文火</span><span>{s.brew.fire}%</span><span>武火</span></label><input id="dream-fire" aria-label="风门火力" type="range" min="0" max="100" value={s.brew.fire} disabled={s.brew.off} onChange={e=>{const fire=Number(e.target.value);change(n=>{n.brew.fire=fire;n.brew.adjustments++;});}}/><p>{brewCaption(s.brew)}</p><progress aria-label="守住微沸进度" value={s.brew.stable} max={12}/><p className="dream-small">{guided?'起沸后收火，等细泡稳下来。':'火候有响应延迟，看清变化再调。'} · 微沸已守 {Math.floor(s.brew.stable)}/12 段</p>{s.brew.stable>=12&&<Action onClick={()=>change(n=>{n.brew.fire=0;n.brew.off=true;n.brew.stage='pour';})}>熄火，准备收药</Action>}</>}
 {s.brew.stage==='pour'&&<><h3>{s.brew.poured>=45&&s.brew.poured<=65?'收药量已合适 · 下一步听点拨':'按住收药，松手停在适量'}</h3><progress aria-label="收药量" value={s.brew.poured} max={100}/><p>{s.brew.poured<45?'药液正在慢慢汇入':s.brew.poured<=65?'已经适量，可以收好':'盛得偏多，重练这一段'}</p><HoldButton label="按住倾倒" holding={pourHold} setHolding={setPourHold}/><div className="dream-two"><Action secondary onClick={()=>change(n=>{n.brew.poured=0;})}>重练收药</Action><Action disabled={s.brew.poured<45||s.brew.poured>65} onClick={()=>{setPourHold(false);onChange(n=>recordDreamAttempt({...n,brew:{...n.brew,stage:'done'}}));}}>收妥，听师父点拨</Action></div></>}
 {s.brew.stage==='burned'&&<><h3>这一锅要停下重做</h3><p>火旺太久或水已耗尽。补水不能把煎焦的药变回合格；梦中重做不耗药柜材料。</p><Action onClick={retry}>重新核药与备水</Action></>}
 </div></>}
 {s.skill==='needle'&&<>
 <div className={'dream-workbench'+(needleTiming?' dream-needle-timing':'')}>
 {!needleTiming?<NeedleRecognition identified={s.needle.identified&&recognizedNeedle} rewarded={recognizedNeedle}
 onGuess={onIdentifyNeedle}
 onContinue={()=>change(n=>{n.needle.reason=true;n.phase='active';})}/>:<>
 <NeedleTimingGame targets={NEEDLE_TARGETS} completed={s.needle.shots.length} attempts={needleReadings} assist={assist} onAssist={()=>setAssist(v=>!v)}
 beginner={guided||game.visits.length<3} title={guided?'跟师 · 三拍时机':'独立练习 · 三拍时机'} teaching repeatedPoint
 paused={s.paused||demo||showChart} onPause={pause} onAttempt={saveNeedleBeat} onFinish={finishAttempt}/>
 </>}
 <div className="dream-needle-tools"><button type="button" className="dream-text-button" ref={chartTrigger} aria-haspopup="dialog" onClick={()=>setShowChart(true)}><BookOpen size={18}/>查阅图谱依据</button>
 <button type="button" className="dream-demo-button" ref={demoTrigger} aria-haspopup="dialog" onClick={()=>setDemo(true)}><Play size={20}/>请师父示范</button></div></div>
 </>}
 {s.skill==='pulse'&&<><img className="dream-teacher-banner" src={ART+'dream/pulse-teacher.png'} alt="岳美中在诊台前示范搭脉"/><div className="dream-workbench"><h2>{s.pulse.elapsed>=9?'这一段留下了什么':'先准备，再落指'}</h2><p>入门依次寸、关、尺，每次只操作一轨、先学轻点；后续才逐步加入保持、短滑和多轨。</p><div className="dream-layer">{['浅','中','深'].map(layer=><button key={layer} aria-pressed={s.pulse.layer===layer} onClick={()=>change(n=>{n.pulse={layer,elapsed:0,ids:[]};})}>{layer}层</button>)}</div><button className="dream-text-button" aria-pressed={pulseAssist} onClick={()=>setPulseAssist(v=>!v)}><Leaf size={18}/>观察辅助 · {pulseAssist?'已开启':'已关闭'}</button><p>本段关注：位、率。律、力等其余维度仍待观察。</p>{s.pulse.elapsed>=9?<><div className="dream-sample-list">{Array.from({length:9},(_,i)=><span key={i} className={s.pulse.ids.includes(i)?'sampled':''}>{i+1}{s.pulse.ids.includes(i)?' 已采':' 缺口'}</span>)}</div><p>已采 {s.pulse.ids.length}/9 段；示范不会代填缺口。</p><div className="dream-two"><Action secondary onClick={()=>change(n=>{n.pulse.elapsed=0;n.pulse.ids=[];})}>再采一段（可选）</Action><Action disabled={!s.pulse.ids.length} onClick={finishAttempt}>带着片段听点拨</Action></div></>:<Action onClick={startAttempt}>{s.pulse.elapsed>0?'继续这一段':'开始9秒采样'} <Play size={20}/></Action>}</div></>}
 {feedback&&<p className="dream-feedback" role="status">{feedback}</p>}
 {s.skill!=='needle'&&<button className="dream-demo-button" onClick={()=>{setPourHold(false);setDemo(true);}}><Play size={20}/>请师父示范</button>}
 </>}
 {s.phase==='feedback'&&<div className="dream-story dream-feedback-page"><img className="dream-master-face" src={ART+'master-'+s.masterId+'.jpg'} alt={teacher.name}/><small>{teacher.name} · 针对这一轮的点拨</small><h2>{guided?'跟做的这一段，收好了':'这回，是你自己看清的'}</h2>{s.skill==='needle'?<NeedleBeatLog readings={needleReadings} total={DREAM_NEEDLE_BEATS}/>:<p>{roundRecord?.summary}</p>}<blockquote>{s.skill==='decoction'?'“火候随着汤面走。你已经走过核药、浸润、收火与收药；下一锅还要看当时的变化。”':s.skill==='needle'?'“看清亮点再落指，早了就多等一点，晚了下次提前。选穴依据留在图谱里。”':'“采到的片段留下，没采清的就写待确认。多练一段，也不必编成完整的脉象。”'}</blockquote>{s.skill==='pulse'&&<p className="dream-small">师父演示：同一谱面9段。你的独立采样：{s.pulse.ids.length}段。其余 {9-s.pulse.ids.length} 段待补采。</p>}<Action onClick={()=>guided?onChange(nextDreamRound):onComplete()}>{guided?'收起提示，自己试一轮':s.mode==='visit'?'收好领悟，醒来回馆':'收好这次练习'}<ArrowRight size={20}/></Action><Action secondary onClick={retry}>再练这一轮（可选）</Action></div>}
 {s.phase==='done'&&<div className="dream-story"><h2>本次学习已完成 · 札记已收好</h2><p>{cfg.insight}。下一步：返回研习，或回医馆应用所学。</p><Action onClick={onExit}>学习已完成 · 返回研习</Action></div>}
 <p className="dream-footnote">梦中练习不耗库存 · 不重复领取诊断经验</p>
 </div>
 {s.paused&&!demo&&<div className="dream-modal"><div><Pause size={30}/><h2>先歇一歇</h2><p>{s.skill==='decoction'?'阶段与已完成的动作已保留，后台不继续烧药。':'已完成的片段和落点保留，回到准备后继续。'}</p><Action onClick={()=>change(n=>{n.paused=false;})}>继续学习</Action><Action secondary onClick={onExit}>暂存回研习</Action></div></div>}
 {showChart&&<Dialog.Root open onOpenChange={setShowChart}>
  <Dialog.Overlay className="dream-modal">
   <Dialog.Content onCloseAutoFocus={event=>{event.preventDefault();if(!needleTiming)chartTrigger.current?.focus({preventScroll:true});}}>
    <BookOpen size={30} aria-hidden="true"/>
    <Dialog.Title>足三里 · 足阳明胃经</Dialog.Title>
    <Dialog.Description>从铜人的膝盖往下找，留意小腿前外侧。认穴圈记录所选部位，亮点训练靶记录点击时机。</Dialog.Description>
    <div className="dream-acupoint-sources">
     <SourceLink href="https://iris.who.int/bitstream/handle/10665/353407/9789290613831-eng.pdf" target="_blank" rel="noreferrer">WHO 穴位定位标准</SourceLink>
     <SourceLink href="https://wjw.beijing.gov.cn/bmfw_20143/jkzs/jksh/202403/t20240321_3595754.html" target="_blank" rel="noreferrer">北京市卫健委定位资料</SourceLink>
    </div>
    <Action onClick={()=>setShowChart(false)}>对照好，回练习</Action>
   </Dialog.Content>
  </Dialog.Overlay>
 </Dialog.Root>}
 {demo&&s.skill==='needle'&&<Dialog.Root open onOpenChange={setDemo}><Dialog.Overlay className="dream-demo-overlay">
  <Dialog.Content className="dream-needle-demo" aria-describedby={undefined} onCloseAutoFocus={event=>{event.preventDefault();if(!needleTiming)demoTrigger.current?.focus({preventScroll:true});}}>
   <Dialog.Title className="dream-needle-demo-title">师父示范 · 足三里</Dialog.Title>
   <NeedleDemonstration onClose={()=>setDemo(false)}/>
  </Dialog.Content>
 </Dialog.Overlay></Dialog.Root>}
 {demo&&s.skill!=='needle'&&<div className="dream-demo-overlay">{s.skill==='pulse'?<PulseGame game={game} teaching={{teacher:teacher.name,guided:true,demo:true,sample:{layer:s.pulse.layer,elapsed:0,ids:[]}}} tone={tone} onSave={()=>{}} onFinish={()=>setDemo(false)} onPause={()=>setDemo(false)}/>:<BrewDemonstration onClose={()=>setDemo(false)}/>}</div>}
 </section>;
}
function HoldButton({label,holding,setHolding}:{label:string;holding:boolean;setHolding:(b:boolean)=>void}){return <button type="button" className={'dream-action hold-button '+(holding?'holding':'')} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);if(!holding)playGameSound('brew-pour');setHolding(true);}} onPointerUp={()=>setHolding(false)} onPointerCancel={()=>setHolding(false)} onLostPointerCapture={()=>setHolding(false)} onKeyDown={e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();setHolding(true);}}} onKeyUp={e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();setHolding(false);}}} onBlur={()=>setHolding(false)}><HandPalm size={22}/>{holding?'松手就停':label}</button>}
function NeedleDemonstration({onClose}:{onClose:()=>void}){
 const [attempts,setAttempts]=useState<TimingAttempt[]>([]);
 return <NeedleTimingGame teaching demonstration repeatedPoint title="师父示范 · 三拍时机" targets={NEEDLE_TARGETS}
  completed={attempts.length} attempts={attempts} assist={false} beginner
  onAttempt={attempt=>{setAttempts(earlier=>[...earlier,attempt]);return true;}} onFinish={onClose} onPause={onClose}/>;
}
function BrewDemonstration({onClose}:{onClose:()=>void}){
 const [step,setStep]=useState(0),[running,setRunning]=useState(true);useEffect(()=>{if(!running)return;const t=setInterval(()=>setStep(x=>{if(x>=2)setRunning(false);return Math.min(3,x+1);}),1800);return()=>clearInterval(t);},[running]);
 const words=['先核对药包：白芍15g、炙甘草15g。','倾水浸润。松手停水，再看药材状态。','汤面起沸后收小风门，等细泡稳下来。','守住微沸后熄火，再慢慢倾倒收药。'];
 return <div className="dream-demonstration"><header><h2>师父做一段</h2><button aria-label="结束示范" onClick={onClose}><X size={24}/></button></header><div className="demo-scene"><img src={ART+'dream/brewing-scene.png'} alt="师父示范场景"/><div className="demo-caption">{words[step]}</div></div><label className="demo-slider">示范风门 <input aria-label="示范风门" type="range" readOnly value={step<2?80:step===2?38:0}/></label><div className="dream-demo-steps">{words.map((_,i)=><button aria-label={'看第'+(i+1)+'步'} aria-pressed={step===i} key={i} onClick={()=>{setRunning(false);setStep(i);}}>{i+1}</button>)}</div><div className="dream-two"><Action secondary onClick={()=>{if(step===3)setStep(0);setRunning(x=>!x);}}>{running?'暂停示范':'播放示范'}</Action><Action onClick={onClose}>我来动手</Action></div><p>示范不算你的操作，也不消耗访师次数。</p></div>;
}
