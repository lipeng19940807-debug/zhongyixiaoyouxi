import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle, Leaf, Pause, Target, X } from '@phosphor-icons/react';
import { needleTimingConfig, needleTimingPhase, needleTimingReading, validNeedleTimingReading, type NeedleTimingReading } from './needle-timing';
import {playGameSound} from './game-audio';
import '../needle-timing.css';

export type TimingTarget = { id: string; label: string; x: number; y: number };
export type TimingAttempt = NeedleTimingReading & { target: string; error: number; timingMs: number };
type BeatReadings = readonly (NeedleTimingReading | undefined)[];
type Props = { targets: TimingTarget[]; completed: number; onAttempt: (a: TimingAttempt) => boolean; onFinish: () => void;
  onPause: () => boolean | void; assist: boolean; onAssist?: () => void; beginner?: boolean; title?: string; teaching?: boolean;
  demonstration?: boolean; image?: string | null; imageAlt?: string; repeatedPoint?: boolean; attempts?: BeatReadings; paused?: boolean };

const GUIDE = '看亮点由暗变亮，在最亮的一刻轻点。';

export function NeedleBeatLog({readings,total}:{readings:BeatReadings;total:number}) {
  return <ol className="timing-beat-log" aria-label="逐拍时机记录">
    {Array.from({length:total},(_,index) => {
      const reading = readings[index];
      const saved = index < readings.length;
      const known = validNeedleTimingReading(reading);
      const detail = known
        ? reading.direction === 'center' ? '对上峰值' : (reading.direction === 'early' ? '早 ' : '晚 ') + Math.abs(reading.signedTimingMs) + ' 毫秒'
        : saved ? '旧记录未记早晚' : index === readings.length ? '当前亮点' : '等上一拍';
      return <li key={index} data-state={saved ? 'recorded' : index === readings.length ? 'current' : 'waiting'}>
        <span>第 {index+1} 拍</span>
        <strong>{known ? reading.grade : saved ? '已记录' : '待点击'}</strong>
        <small>{detail}</small>
      </li>;
    })}
  </ol>;
}

/** Clinical and apprenticeship screens share the same brightness clock and hit windows. */
export default function NeedleTimingGame({ targets, completed, onAttempt, onFinish, onPause, assist, onAssist,
  beginner = true, title = '针灸 · 看准这一拍', teaching = false, demonstration = false, image, imageAlt,
  repeatedPoint = false, attempts = [], paused = false }: Props) {
  const [elapsed, setElapsed] = useState(0), [feedback, setFeedback] = useState(GUIDE);
  const [failedAt, setFailedAt] = useState<number | null>(null);
  const start = useRef(performance.now()), clock = useRef(0), locked = useRef(-1), suspended = useRef(false);
  const callbacks = useRef({ onAttempt, onPause }); callbacks.current = { onAttempt, onPause };
  const config = needleTimingConfig(assist, beginner), phase = needleTimingPhase(elapsed, config);
  const current = targets[completed], done = !current;

  function pause() {
    if (suspended.current) return;
    suspended.current = true;
    if (callbacks.current.onPause() === false) suspended.current = false;
  }

  useEffect(() => { start.current = performance.now(); clock.current = 0; suspended.current = false; locked.current = -1; setElapsed(0); }, [completed, assist, paused]);
  useEffect(() => {
    if (done || paused) return;
    let raf = 0;
    const tick = (now: number) => { if (suspended.current) return; clock.current = now - start.current; setElapsed(clock.current); raf = requestAnimationFrame(tick); };
    const hide = () => { if (document.hidden) pause(); };
    raf = requestAnimationFrame(tick); document.addEventListener('visibilitychange', hide); window.addEventListener('blur', pause);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', pause); };
  }, [completed, done, assist, paused]);

  function tap() {
    if (!current || paused || suspended.current || locked.current === completed) return;
    locked.current = completed;
    const result = needleTimingPhase(clock.current, config);
    const reading = needleTimingReading(result);
    const attempt = { target: current.id, timingMs: Math.abs(reading.signedTimingMs), error: result.distanceMs / 40, ...reading };
    if (!callbacks.current.onAttempt(attempt)) {
      locked.current = -1;
      setFailedAt(completed);
      return;
    }
    playGameSound(result.grade === '正好' ? 'needle-center' : 'needle-recorded');
    setFailedAt(null);
    setFeedback(result.grade === '正好' ? '正好 · 这一点已记下。' : result.grade + ' · 本次时机已记录，继续下一点。');
  }

  useEffect(() => { if (demonstration && !done && phase.phase >= .5) tap(); }, [demonstration,done,phase.phase,completed]);

  function marker(target:TimingTarget,index:number,key=target.id) {
    const past = index < completed;
    const label = repeatedPoint && !past ? target.label + ' · 第 ' + (index+1) + ' 拍' : target.label;
    return <button type="button" key={key} className={'timing-point ' + (past ? 'done' : 'current')}
      disabled={past || paused || demonstration} style={{left:target.x+'%',top:target.y+'%',opacity:repeatedPoint || past ? 1 : phase.brightness}}
      data-zone={past ? undefined : phase.grade} aria-label={(past ? '已完成 ' : '点击当前目标 ') + label}
      onClick={tap}>
      {past ? <CheckCircle size={42} weight="fill"/> : <Target size={repeatedPoint ? 46 : 56} weight="fill" style={repeatedPoint ? {opacity:phase.brightness} : undefined}/>}
      <span>{target.label}</span>
    </button>;
  }

  const anchor = current ?? targets.at(-1);
  const art = image === null ? null : <img src={image ?? import.meta.env.BASE_URL + 'assets/game/light3d/copper-model.webp'}
    alt={imageAlt ?? '用于时机点击练习的教学铜人'} width={repeatedPoint ? 853 : undefined} height={repeatedPoint ? 1844 : undefined} draggable={false}/>;
  const recent = attempts[completed-1];
  const status = failedAt === completed
    ? '这次记录未提交，材料与进度保持原样，请重试。'
    : demonstration ? done ? '三拍示范结束，可以回到练习。' : '看师父在亮点最亮的一刻轻点。'
    : done ? repeatedPoint ? '三拍已收好，可以逐拍回看。' : '本组已完成。下一步收好记录，继续沟通或听师父点拨。'
    : repeatedPoint ? recent ? '第 '+completed+' 拍'+recent.grade+'。继续轻点同一处。' : '同一处练三拍。亮点最亮时，轻点一下。'
    : feedback;

  return <section className={'needle-timing'+(repeatedPoint ? ' needle-timing--repeated' : '')} aria-label={title}>
    <header className="timing-header"><h2>{title}</h2><button type="button" disabled={paused} aria-label={demonstration ? '结束针灸示范' : '暂停针灸操作'} onClick={pause}>{demonstration ? <X size={24}/> : <Pause size={24}/>}</button></header>
    <div className="timing-meta"><span>{demonstration ? '师父演示' : teaching ? '梦境练习' : '本次诊疗'} · {image === null ? '时机训练板' : '示意铜人'}</span><strong>已完成 {Math.min(completed, targets.length)} / {targets.length}</strong></div>
    <div className="timing-copper" data-plate={image === null ? 'board' : undefined}>
      {repeatedPoint ? <div className="timing-image-origin">{art}{anchor && marker(anchor,Math.min(completed,targets.length-1),'repeated-point')}</div>
        : <>{art}{targets.slice(0,completed+1).map((target,index) => marker(target,index,index+target.id))}</>}
      {!done && <div className="timing-cue">{phase.grade === '正好' ? '就是现在' : phase.phase < .5 ? '渐渐变亮…' : '等待下一拍…'}</div>}
    </div>
    <p className="timing-feedback" role="status" aria-live="polite">{status}</p>
    {repeatedPoint && <NeedleBeatLog readings={attempts} total={targets.length}/>}
    <footer className="timing-footer">
      {done ? <button type="button" className="timing-next" onClick={onFinish}>{demonstration ? '回到练习' : '收好本组记录'} <ArrowRight size={22}/></button> : !repeatedPoint && <p>直接轻点{image === null ? '时机板' : '铜人'}上的亮点<br/><small>不用按住，也不用瞄准松手</small></p>}
      {onAssist && !done && <button type="button" className="timing-assist" role="switch" aria-checked={assist} disabled={paused} onClick={onAssist}><Leaf size={20}/>宽容时机 · {assist ? '已开' : '已关'}</button>}
      <small>选点依据与点击时机分别记录 · 非现实针刺操作</small>
    </footer>
  </section>;
}
