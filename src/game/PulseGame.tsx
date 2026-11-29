import { gameDeviceStorage } from '../h5/channel';
import {clinicalCase} from './clinical';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, ArrowRight, Pause, Leaf, Pulse, ClipboardText, Play, ArrowCounterClockwise, CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { getCase,visitTask,level, type Game } from './model';
import { pulseSamplingResult,PULSE_REFERENCE_SCORE,PULSE_DURATION, PULSE_HOLD_MS, PULSE_WINDOW, nextPulseNote, pulseGestureComplete, pulseNotePosition, restoredPulseSamples, pulseChart, activePulseLanes, choosePulseDifficulty,completedPulseVisits, PULSE_DIFFICULTY_LABELS, type PulseDifficulty } from './pulse';
import '../pulse.css';
import '../pulse-light3d.css';
import '../pulse-feedback.css';
import { holdProgress, pulseNoteDisplayPosition, pulseReleaseFeedback, shouldReportPulseMiss, type PulseFeedbackKind } from './pulse-feedback';
import { PULSE_GUIDE_KEY, hasSeenPulseGuide, rememberPulseGuide } from './local-markers.js';

const ART = import.meta.env.BASE_URL + 'assets/game/pulse/';
// CSS custom-property URLs resolve against the stylesheet, so use a document-absolute URL.
const CSS_ART=new URL(ART,document.baseURI).href;
const SCENE = import.meta.env.BASE_URL + 'assets/game/light3d/';
const CSS_ROOM = new URL(SCENE + 'pulse-room-v1.webp', document.baseURI).href;
const PULSE_ART = {
  track: SCENE + 'pulse-track-jade-v1.webp',
  pad: SCENE + 'pulse-pad-jade-v1.webp',
  orb: ART + 'note-orb.webp',
} as const;
type PulseArt = keyof typeof PULSE_ART;
const loadedPulseArt = new Set<PulseArt>();
const pendingPulseArt = new Map<PulseArt, Promise<boolean>>();

function warmPulseArt(kind: PulseArt) {
  if (loadedPulseArt.has(kind)) return Promise.resolve(true);
  const pending = pendingPulseArt.get(kind);
  if (pending) return pending;
  const load = new Promise<boolean>(resolve => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') await img.decode();
        resolve(img.naturalWidth > 0);
      } catch { resolve(false); }
    };
    img.onerror = () => resolve(false);
    img.src = PULSE_ART[kind];
  }).then(ok => {
    pendingPulseArt.delete(kind);
    if (ok) loadedPulseArt.add(kind);
    return ok;
  });
  pendingPulseArt.set(kind, load);
  return load;
}

// The rhythm uses visible DOM marks immediately while its artwork loads.
function usePulseArt(enabled = true) {
  const [ready, setReady] = useState(() => new Set(loadedPulseArt));
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const kinds: PulseArt[] = ['orb', 'track', 'pad'];
    for (const kind of kinds) void warmPulseArt(kind).then(ok => {
      if (active && ok) setReady(ready => ready.has(kind) ? ready : new Set([...ready, kind]));
    });
    return () => { active = false; };
  }, [enabled]);
  return ready;
}

function PulseSprite({ready,kind,className=''}:{ready:ReadonlySet<PulseArt>;kind:PulseArt;className?:string}){
  const [failed,setFailed]=useState(false);
  return ready.has(kind)&&!failed
    ? <img className={className} src={PULSE_ART[kind]} alt="" draggable={false} onError={()=>setFailed(true)}/>
    : <i className={['pulse-' + kind + '-fallback', className].filter(Boolean).join(' ')} aria-hidden="true"/>;
}

function PulseHoldMark({className=''}:{className?:string}){
  return <i className={['pulse-hold-mark',className].filter(Boolean).join(' ')} aria-hidden="true"/>;
}

function PulseMeter({value,max,label,className=''}:{value:number;max:number;label:string;className?:string}){
  return <div className={['pulse-stable-meter',className].filter(Boolean).join(' ')} role="progressbar"
    aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(max,Math.floor(value))}>
    <span aria-hidden="true" style={{transform:'scaleX('+Math.min(1,Math.max(0,value/max))+')'}}/>
  </div>;
}

const LANES = ['寸', '关', '尺'];
const HOLD_HINT = `按住约 ${Math.ceil(PULSE_HOLD_MS / 100) / 10} 秒再松手`;
/** Permanent tutorial key; the temporary QA namespace is migrated by local-markers. */
export const GUIDE_KEY = PULSE_GUIDE_KEY;
type GuideLevel = 'tap' | 'gestures';
const seenGuides = new Set<GuideLevel>();

// Tutorial acknowledgement is local UI state, separate from the clinic save.
function hasSeenGuide(level: GuideLevel) {
  if (seenGuides.has(level)) return true;
  try { return hasSeenPulseGuide(gameDeviceStorage(), level); }
  catch { return false; }
}

function rememberGuide(level: GuideLevel) {
  const covered: GuideLevel[] = level === 'gestures' ? ['tap', 'gestures'] : ['tap'];
  for (const kind of covered) {
    seenGuides.add(kind);
    try { rememberPulseGuide(gameDeviceStorage(), kind); }
    catch { /* Session acknowledgement is enough to continue playing. */ }
  }
}

function PulseGuide({first, hold, slide, assisted, art, onBack}: {
  first: boolean; hold: boolean; slide: boolean; assisted: boolean; art: ReadonlySet<PulseArt>; onBack: () => void;
}) {
  return <Dialog.Overlay className="pulse-guide-overlay">
    <Dialog.Content className="pulse-guide" onPointerDownOutside={event => event.preventDefault()}>
      <Dialog.Title>切脉玩法</Dialog.Title>
      <Dialog.Description>{assisted ? '稳定观察已开启。所有音符抵达金线时，都只需轻点对应触区。' : '等音符抵达金线，在它所在轨道下方的触区落指。'}</Dialog.Description>
      <ul className="pulse-guide-list">
        <li><span className="pulse-guide-note" aria-hidden="true"><PulseSprite ready={art} kind="orb"/></span><div><b>{assisted?'所有音符 · 轻点':'圆珠 · 轻点'}</b><p>抵线时点一下，再松手。</p></div></li>
        {hold&&<li><span className="pulse-guide-note guide-note-hold" aria-hidden="true"><PulseHoldMark/></span><div><b>无箭头长条 · 长按</b><p>抵线时{HOLD_HINT}。</p></div></li>}
        {slide&&<li><span className="pulse-guide-note guide-note-slide" aria-hidden="true"><PulseHoldMark className="guide-note-tail"/><PulseSprite ready={art} kind="orb"/><ArrowRight size={20} weight="bold"/></span><div><b>带箭头音符 · 短滑</b><p>抵线时按住，向左或向右滑一小段，再松手。</p></div></li>}
      </ul>
      <Dialog.Close className="pulse-guide-confirm">{first?'知道了，开始采样':'继续采样'}</Dialog.Close>
      <button className="pulse-guide-back" type="button" onClick={onBack}>先回准备页</button>
    </Dialog.Content>
  </Dialog.Overlay>;
}

type Props = {
  game: Game;
  teaching?: {teacher:string;guided:boolean;demo?:boolean;sample:{layer:string;elapsed:number;ids:number[];difficulty?:PulseDifficulty}};
  onSave: (elapsed: number, hits: number, ids: number[], difficulty?:PulseDifficulty) => void;
  onFinish: (hits: number) => void;
  onPause: () => void;
  onNavigate?: (route: string) => void;
  tone: () => void;
};
type Gesture = { pointer: number; note: number; start: number; x: number; maxX: number };

export default function PulseGame({ game, teaching, onSave, onFinish, onPause, onNavigate, tone }: Props) {
  const initial = teaching?.sample.elapsed ?? game.draft?.pulseElapsed ?? 0;
  // Dream lessons use their own progression; never inherit an in-progress clinical draft's mode.
  const clinicalMode = game.draft?.pulseDifficulty ?? (initial>0?'full':choosePulseDifficulty(completedPulseVisits(game.visits),level(game),clinicalCase(game.draft?.caseId??game.selectedCase)?.difficulty??(game.selectedCase.startsWith('routine-')?4:game.selectedCase.includes('follow')?2:1)));
  const teachingMode = choosePulseDifficulty(completedPulseVisits(game.visits),level(game));
  const mode = useRef<PulseDifficulty>(teaching?.sample.difficulty ?? (teaching?teachingMode:clinicalMode)).current;
  const notes = useRef(pulseChart(mode)).current;
  const initialHits = teaching ? teaching.sample.ids.length : game.draft?.pulseHits ?? 0;
  const assisted = game.settings.pulseAssist;
  const showHold = !assisted && notes.some(note => note.type === 'hold');
  const showSlide = !assisted && notes.some(note => note.type === 'slide');
  const guideLevel: GuideLevel = showHold || showSlide ? 'gestures' : 'tap';
  const [guide, setGuide] = useState<'first' | 'review' | null>(() => !teaching?.demo && initial === 0 && initialHits === 0 && !hasSeenGuide(guideLevel) ? 'first' : null);
  const elapsedRef = useRef(initial), hitsRef = useRef(initialHits);
  const samplesRef = useRef(restoredPulseSamples(teaching?.sample.ids ?? game.draft?.pulseSampleIds, initial, initialHits, notes));
  const gestures = useRef(new Map<number,Gesture>()), inputs = useRef(new Map<number,number>()), ended = useRef(false);
  const callbacks = useRef({ onSave, onFinish, onPause, tone });
  callbacks.current = { onSave, onFinish, onPause, tone };
  const countdownMs = useRef(initial>0?0:2000);
  const [countdown,setCountdown]=useState(Math.ceil(countdownMs.current/1000));
  const art = usePulseArt();
  const [elapsed, setElapsed] = useState(initial), [hits, setHits] = useState(initialHits);
  const [pressedLanes, setPressedLanes] = useState<number[]>([]);
  const lanes = activePulseLanes(mode,elapsed);
  const inputWindow=mode==='sequential'?.62:PULSE_WINDOW;
  const laneGestures=new Map([...gestures.current.values()].map(g=>[notes.find(n=>n.id===g.note)!.lane,g]));
  const [feedback, setFeedback] = useState<{key:number; lane:number; kind:PulseFeedbackKind; text:string; at:number}[]>([]);
  const feedbackSequence = useRef(0);
  const [instruction, setInstruction] = useState('音符抵达金线时，在下方落指');
  const missedRef=useRef(new Set<number>());


  function clearInputs(){gestures.current.clear();inputs.current.clear();setPressedLanes([]);}
  function save() { if(teaching?.demo)return; callbacks.current.onSave(elapsedRef.current, hitsRef.current, [...samplesRef.current],mode); }
  function pause() {
    if (ended.current) return;
    ended.current = true; clearInputs();
    save(); callbacks.current.onPause();
  }
  function finish() {
    if (ended.current) return;
    ended.current = true; clearInputs();
    save(); callbacks.current.onFinish(hitsRef.current);
  }
  function changeGuide(open: boolean) {
    if (open) {
      clearInputs();

      setGuide('review');
    } else {
      rememberGuide(guideLevel);
      setGuide(null);
    }
  }
  useEffect(() => {
    if (guide) return;
    let frame = 0, previous = performance.now();
    const readyUntil = previous + countdownMs.current;
    let lastCountdown = Math.ceil(countdownMs.current / 1000);
    const tick = (now: number) => {
      if (ended.current) return;
      countdownMs.current = Math.max(0, readyUntil - now);
      if(countdownMs.current>0){const remaining=Math.ceil(countdownMs.current/1000);if(remaining!==lastCountdown){lastCountdown=remaining;setCountdown(remaining);}previous=now;frame=requestAnimationFrame(tick);return;}
      if(lastCountdown){lastCountdown=0;setCountdown(0);}
      const delta = Math.min((now - previous) / 1000, .06); previous = now;
      elapsedRef.current = Math.min(PULSE_DURATION, elapsedRef.current + delta);
      setElapsed(elapsedRef.current);
      if(teaching?.demo)for(const note of notes)if(note.time<=elapsedRef.current&&!samplesRef.current.has(note.id))success(note.id);
      if(!teaching?.demo)for(const note of notes)if(shouldReportPulseMiss(note.id,note.time,elapsedRef.current,inputWindow,samplesRef.current,missedRef.current,[...gestures.current.values()].map(g=>g.note))){missedRef.current.add(note.id);report(note.lane,'miss','漏采一拍 · 未计入');}
      if (elapsedRef.current >= PULSE_DURATION) { finish(); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); };
  }, [guide]);
  useEffect(() => {
    const hide = () => { if (document.hidden) pause(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); };
  }, []);

  function report(lane:number,kind:PulseFeedbackKind,text:string) {
    const at=performance.now();
    setFeedback(previous=>[...previous.filter(f=>at-f.at<2200),{key:++feedbackSequence.current,lane,kind,text,at}]);
    setInstruction(text);
  }
  function success(noteId: number) {
    if (ended.current || samplesRef.current.has(noteId)) return;
    const note = notes.find(n => n.id === noteId)!;
    samplesRef.current.add(noteId); hitsRef.current += 1; setHits(hitsRef.current);
    report(note.lane,'success',teaching?.demo?'示范完成 · 不计采样':assisted?'轻点成功 +1段':note.type==='hold'?'长按成功 +1段':note.type==='slide'?'短滑成功 +1段':'轻点成功 +1段');
    save(); callbacks.current.tone();
  }
  function begin(lane: number, pointer: number, x: number) {
    if (teaching?.demo || ended.current || guide || countdown>0 || inputs.current.has(pointer) || [...inputs.current.values()].includes(lane) || !activePulseLanes(mode,elapsedRef.current).includes(lane)) return;
    inputs.current.set(pointer,lane);setPressedLanes([...inputs.current.values()]);
    const note=nextPulseNote(lane,elapsedRef.current,samplesRef.current,notes,inputWindow);
    if(!note||Math.abs(note.time-elapsedRef.current)>inputWindow){setInstruction('等音符抵达金线，在对应轨道落指');return;}
    if(game.settings.pulseAssist||note.type==='tap')success(note.id);
    else {gestures.current.set(pointer,{pointer,note:note.id,start:performance.now(),x,maxX:0});setInstruction(note.type==='hold'?HOLD_HINT:'向左或向右短滑，再松手');}
  }
  function release(pointer:number,x:number,keyboard=false){
    const gesture=gestures.current.get(pointer);inputs.current.delete(pointer);gestures.current.delete(pointer);setPressedLanes([...inputs.current.values()]);
    if(!gesture)return;const note=notes.find(n=>n.id===gesture.note)!;
    if(pulseGestureComplete(note,performance.now()-gesture.start,keyboard&&note.type==='slide'?20:Math.max(gesture.maxX,Math.abs(x-gesture.x))))success(note.id);
    else {missedRef.current.add(note.id);const outcome=pulseReleaseFeedback(note.type);report(note.lane,outcome.kind,outcome.text);}
  }
  function pointerDown(lane:number,e:PointerEvent<HTMLButtonElement>){
    if(guide)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);begin(lane,e.pointerId,e.clientX);
  }
  function cancel(pointer:number){const gesture=gestures.current.get(pointer);gestures.current.delete(pointer);inputs.current.delete(pointer);setPressedLanes([...inputs.current.values()]);if(gesture){const note=notes.find(n=>n.id===gesture.note)!;missedRef.current.add(note.id);report(note.lane,'cancel','操作已取消 · 未计入');}}
  function keyDown(lane:number,e:KeyboardEvent<HTMLButtonElement>){
    const pointer=-lane-1;
    if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();begin(lane,pointer,0);}
    if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&gestures.current.has(pointer)){e.preventDefault();release(pointer,20,true);}
  }
  function navigate(route: string) {
    if (ended.current || !onNavigate) return;
    ended.current = true; clearInputs();
    save(); onNavigate(route);
  }
  const patient = getCase(game.draft?.caseId ?? game.selectedCase);
  const legend = <><b className="pulse-difficulty-label">{assisted?'稳定观察 · 所有音符只需轻点':mode==='sequential'?'寸 → 关 → 尺 · 每次只轻点一轨':PULSE_DIFFICULTY_LABELS[mode]}</b><span><PulseSprite ready={art} kind="orb"/>轻点</span>{showHold&&<span className="legend-hold"><PulseHoldMark/>长按</span>}{showSlide&&<span className="legend-slide"><PulseSprite ready={art} kind="orb"/><ArrowRight size={17} />短滑</span>}</>;
  return <Dialog.Root open={!!guide} onOpenChange={changeGuide}><section data-text-size={game.settings.largeText > 100 ? "large" : "normal"} onContextMenu={event=>event.preventDefault()} onDragStart={event=>event.preventDefault()} className={"pulse-screen light3d-pulse pulse-feedback-screen"+(teaching?" teaching-pulse":" clinical-pulse")} data-pulse-mode={mode} data-pulse-elapsed={elapsed.toFixed(3)} data-guide-open={!!guide} aria-label="寸关尺音游诊脉" style={{ '--pulse-room': `url("${CSS_ROOM}")`, '--pulse-button': `url("${CSS_ART}finish-button.webp")` } as CSSProperties}>
    <header className="pulse-header">
      <button type="button" className="pulse-header-button" aria-label="返回并暂存诊脉" onClick={pause}><ArrowLeft size={24} weight="light" /></button>
      <div className="pulse-hanging-title"><h1>{teaching?'随师切脉':'切脉'}</h1></div>
      <button type="button" className="pulse-header-button" aria-label="暂停切脉" onClick={pause}><Pause size={23} /></button>
    </header>
    <div className="pulse-meta"><div><strong>{teaching?.teacher??patient.name}</strong>{teaching&&<span className="pulse-layer">{teaching.sample.layer}层</span>}</div><div className="pulse-time"><span>{Math.min(9, Math.floor(elapsed))} / 9 秒</span><PulseMeter value={elapsed} max={PULSE_DURATION} label="诊脉采样进度" className="pulse-time-meter"/></div></div>
    <div className="pulse-scene-window pulse-feedback-window">
      <p className="pulse-live-hint">{countdown>0?'先静候一拍，再跟着玉珠落指':gestures.current.size?'按住看进度，提示到时后松手':'音符抵达金线时落指 · 已采 '+hits+' / 9段'}</p>
      <div className="pulse-feedback-history" aria-label="最近采样反馈">{feedback.filter(f=>performance.now()-f.at<2200).slice(-3).map(f=><div key={f.key} className={'pulse-outcome '+f.kind} role="status">{f.kind==='success'?<CheckCircle weight="fill" size={18}/>:<WarningCircle size={18}/>}<b>{LANES[f.lane]}</b><span>{f.text}</span></div>)}</div>
    </div>
    {teaching&&<p className="dream-pulse-guide">{teaching.demo?"师父示范 · 不计入你的采样":teaching.guided?"淡环引拍 · 跟着这一拍落指":"独立采样 · 没看清的留着再采"}</p>}
    <div className="pulse-score" data-countdown={countdown>0} data-scroll-drag="ignore" aria-label={PULSE_DIFFICULTY_LABELS[mode]} style={{'--visible-lanes':lanes.length} as CSSProperties}>
      <div className="pulse-track-surfaces" aria-hidden="true">{lanes.map(i=><div key={i} className={'lane-'+i}><PulseSprite ready={art} kind="track"/></div>)}</div>
      <div className="pulse-lane-labels" aria-hidden="true">{lanes.map(i=>{const name=LANES[i];return <div className={'paper-lane lane-' + i} key={name}><h2>{name}</h2></div>;})}</div>
      <div className="pulse-playfield">
        {lanes.map(lane=>{const name=LANES[lane];return <div className={'paper-track lane-' + lane} key={name}>
          <div className="paper-track-line" />
          {notes.filter(n => n.lane === lane && !samplesRef.current.has(n.id)).map(n => {
            const y = pulseNoteDisplayPosition(pulseNotePosition(n.time, elapsed), n.type==='hold' && laneGestures.get(lane)?.note===n.id);
            return y >= -40 && y <= 125 ? <div key={n.id} className="pulse-note-motion" style={{ transform:'translate3d(0,'+y+'%,0)' }}>
              <div className={'paper-note ' + n.type} data-note-id={n.id} data-note-type={n.type}>
                {teaching?.guided&&<span className="dream-ghost-ring" aria-hidden="true" />}
                {n.type === 'slide' && <PulseHoldMark className="paper-slide-tail"/>}
                {n.type==='hold'?<PulseHoldMark/>:<PulseSprite ready={art} kind="orb"/>}
                {n.type === 'slide' && <ArrowRight className="paper-slide-arrow" size={21} weight="bold" />}
              </div>
            </div> : null;
          })}
        </div>;})}
      </div>
      <div className="paper-judge-line" aria-hidden="true" />
      <div className="pulse-gesture-progress" aria-live="polite">{lanes.map(lane=>{const gesture=laneGestures.get(lane);const note=gesture?notes.find(n=>n.id===gesture.note):undefined;const progress=gesture?holdProgress(performance.now()-gesture.start,PULSE_HOLD_MS):0;return <div key={lane}>{gesture&&<div className={'pulse-hold-status '+(progress===100?'ready':'')} data-hold-progress={progress}>{note?.type==='hold'?<><strong>{progress===100?'已到时 · 松手收采':'按住中 '+progress+'%'}</strong><PulseMeter value={progress} max={100} label={LANES[lane]+'长按进度'}/></>:<strong>向左右短滑，再松手</strong>}</div>}</div>;})}</div>
      {!guide&&countdown>0&&<div className="pulse-countdown" role="status"><b>{countdown}</b><span>{guideLevel==='tap'?'静候一拍，音符抵线时轻点':'看准金线，按对应手势采样'}</span></div>}
      <div className="paper-pads">{lanes.map(lane=>{const name=LANES[lane];return <button type="button" key={name} className={'paper-pad lane-' + lane + (pressedLanes.includes(lane) ? ' pressed' : '')} aria-label={'采样' + name} aria-describedby="pulse-input-help" onPointerDown={e => pointerDown(lane, e)} onPointerMove={e => { const gesture=gestures.current.get(e.pointerId);if(gesture)gesture.maxX=Math.max(gesture.maxX,Math.abs(e.clientX-gesture.x)); }} onPointerUp={e => release(e.pointerId, e.clientX)} onPointerCancel={e => cancel(e.pointerId)} onLostPointerCapture={e => cancel(e.pointerId)} onKeyDown={e => keyDown(lane, e)} onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(-lane-1, 0); } }}><PulseSprite ready={art} kind="pad"/><span>{name}</span></button>;})}</div>
    </div>
    {teaching?.demo?<div className="pulse-legend" id="pulse-input-help">{legend}</div>:<Dialog.Trigger type="button" className="pulse-legend pulse-guide-trigger" id="pulse-input-help" aria-label="玩法说明">{legend}<span className="pulse-guide-link">玩法说明</span></Dialog.Trigger>}
    <div className="paper-evidence" aria-label="本段观察进度">
      <div className={hits >= 2 ? 'clear' : ''}><span className="paper-evidence-icon"><Leaf size={29} weight={hits >= 2 ? "fill" : "light"} /></span><span><strong>已采 {hits} 段</strong><small>{hits>=2?'片段已保存':'看准金线落指'}</small></span></div>
      <div className={'rate ' + (hits >= 4 ? 'clear' : '')}><span className="paper-evidence-icon"><Pulse size={29} weight="light" /></span><span><strong>{mode==='sequential'||mode==='gestures'?'正在采'+LANES[lanes[0]]:'按轨落指'}</strong><small>{mode==='sequential'||mode==='gestures'?(lanes[0]<2?'接着采'+LANES[lanes[0]+1]:'本轮最后一轨'):'点按 · 保持 · 短滑'}</small></span></div>
    </div>
    <footer className="pulse-footer"><button type="button" className="pulse-finish-button" onClick={teaching?finish:pause} disabled={!!teaching&&!teaching.demo&&elapsed<9}><span>{teaching?.demo?"结束示范":teaching?"收起记录":"暂存并返回"}</span><ArrowRight size={28} weight="light" /></button><p>{teaching?.demo?"演示片段":"已采"}{hits}段 · 未观察不补写</p></footer>
    {guide&&<PulseGuide first={guide==='first'} hold={showHold} slide={showSlide} assisted={assisted} art={art} onBack={pause}/>}
    <div className="visually-hidden">键盘：回车或空格轻点，按住后松开完成保持；按住后按左右方向键短滑。</div>
    <div className="visually-hidden" role="status" aria-live="polite">{instruction}</div>
  </section></Dialog.Root>;
}


function PulseNavigation({onRoute}:{onRoute:(route:string)=>void}) {
  return <nav className="pulse-navigation" aria-label="四诊切换">{[['observe','望'],['listen','闻'],['ask','问'],['pulseReady','切']].map(([route,label])=><button key={route} type="button" aria-current={label==='切'?'page':undefined} onClick={()=>{if(label!=='切')onRoute(route);}}>{label}</button>)}</nav>;
}

/** Preparation and saved results share the clinical screen's paper, navigation and wrist scene. */
export function PulseStation({game,result=false,onRoute,onAssist,onStart}:{game:Game;result?:boolean;onRoute:(route:string)=>void;onAssist:()=>void;onStart:()=>void}) {
  const d=game.draft!,c=getCase(d.caseId),medical=clinicalCase(d.caseId),continuing=d.pulseElapsed>0;const difficulty=d.pulseDifficulty??(continuing?'full':choosePulseDifficulty(completedPulseVisits(game.visits),level(game),medical?.difficulty??(d.caseId.startsWith('routine-')?4:d.caseId.includes('follow')?2:1)));result=result||!!d.pulseCompleted;const next=visitTask(game),sampling=pulseSamplingResult(d.pulseHits),first=pulseSamplingResult(d.diagnosticRun?.pulse?.first.hits??d.pulseHits),full=sampling.usable;
  const art = usePulseArt(!result);
  useEffect(()=>{document.querySelector('.pulse-station-container')?.scrollTo({top:0});},[result]);
  return <section className="pulse-screen pulse-station light3d-pulse-station pulse-continuous-station" data-pulse-mode={difficulty} data-text-size={game.settings.largeText>100?'large':'normal'} style={{'--pulse-paper':`url("${CSS_ART}paper-background.webp")`,'--pulse-button':`url("${CSS_ART}finish-button.webp")`} as CSSProperties}>
    <header className="pulse-header"><button className="pulse-header-button" aria-label="返回本次接诊" onClick={()=>onRoute('visit')}><ArrowLeft size={24}/></button><div className="pulse-hanging-title"><h1>{result?'采样札记':'切脉'}</h1></div><button className="pulse-header-button" aria-label="查看本次病案" onClick={()=>onRoute('evidence')}><ClipboardText size={23}/></button></header>
    {!d.storyProgress&&<details className="visit-optional-nav"><summary>回看其他四诊（可选）</summary><PulseNavigation onRoute={onRoute}/></details>}
    <div className="pulse-meta"><div><strong>{c.name}</strong></div><span className="pulse-station-status">{result?'采样记录':continuing?'已暂存 · 可继续':'准备采样'}</span></div>

    <div className="pulse-station-content">
      {result?<>
        <div className={'pulse-result-score '+(full?'usable':'lost')} aria-label="切脉采集评分"><span className="pulse-score-label">本轮采集得分</span><div><strong>{sampling.score}</strong><span>分</span></div><b>{full?'采集达标 · 脉象线索已获得':'采集未达标 · 脉象线索未获得'}</b><p>{PULSE_REFERENCE_SCORE}分及以上可用于后续推荐</p><meter min={0} max={100} low={PULSE_REFERENCE_SCORE} high={PULSE_REFERENCE_SCORE} optimum={100} value={sampling.score} aria-label="本轮切脉得分"/><small>成功 {sampling.hits}/{sampling.total} 段 · 漏采 {sampling.missed} 段</small></div>
        <div className={'pulse-reference-state '+(full?'usable':'lost')} role="status"><h3>{full?'可用于辨证与方剂推荐':'本次推荐缺少切脉参考'}</h3><p>{full?c.pulse.title:'这次没有获得可靠的脉象线索，可用其他已记录的线索继续判断，脉象保留待核对。'}</p></div>
        <details className="pulse-source"><summary>得分怎么算？</summary><p>每个音符在有效时机采到、并完成所需手势，计1段。得分＝成功段数÷9×100，取整数。8段为89分，7段为78分。</p><p>这是游戏采集成绩，不是患者脉率或医学准确率。</p></details>
        <p className="pulse-honest">首次 {first.score}分 · 当前 {sampling.score}分。重采可补回线索，首次表现仍计入结案成绩。</p>

      </>:<>
        <div className="pulse-station-heading"><small>放松手臂，静候脉动</small><h2>{continuing?'从刚才那一拍继续':'指下有节，心中有数'}</h2><p>{continuing?`已采 ${d.pulseHits} 段 · 进度 ${d.pulseElapsed.toFixed(1)} / 9 秒`:difficulty==='sequential'?'先寸、再关、再尺，每次只有一条轨道，只需轻点。':'音符落到金线时，在对应的轨道落指。'}</p></div>
        {(!game.settings.pulseAssist||difficulty==='sequential')&&<div className="pulse-lesson-gestures">{(difficulty==='sequential'?['先采寸','再采关','最后尺']:['轻点','长按','短滑']).map((label,i)=><div key={label} className={'lane-'+i}>{difficulty!=='sequential'&&i===1?<PulseHoldMark/>:<PulseSprite ready={art} kind="orb"/>}{difficulty!=='sequential'&&i===2&&<ArrowRight size={23}/>}<b>{label}</b><small>{difficulty==='sequential'?'一轨一轨来，只需轻点':['玉珠抵线时轻触',HOLD_HINT,'抵线后向左右短滑再松手'][i]}</small></div>)}</div>}
        <button className="pulse-assist" role="switch" aria-checked={game.settings.pulseAssist} onClick={onAssist}><Leaf size={24}/><span><b>稳定观察</b><small>轻触逐段采样，成长资格相同</small></span><strong>{game.settings.pulseAssist?'已开':'已关'}</strong></button>
      </>}
    </div>
    <footer className="pulse-footer"><button className="pulse-finish-button" onClick={result&&next.route!=='pulseReady'?()=>onRoute(next.route):onStart}><span>{result?(next.route==='pulseReady'?'查看采样安排':!sampling.usable&&next.route==='diagnose'?'带缺口继续 · 辨证':'下一步：'+next.label):continuing?'继续采样':'开始采样'}</span>{result?<ArrowRight size={26}/>:<Play size={25}/>}</button>{result&&next.route!=='pulseReady'&&<button className="pulse-retry" onClick={onStart}><ArrowCounterClockwise size={19}/>{sampling.usable?'再采一段（可选）':'重新采脉 · 争取80分'}</button>}<p>{result?'未观察不补写 · 与望、闻、问一同合参':'一轮 9 秒 · 可随时暂停或切换四诊'}</p></footer>
  </section>;
}
