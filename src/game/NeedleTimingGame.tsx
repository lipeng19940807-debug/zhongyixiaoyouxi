import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, CheckCircle, Leaf, Pause, Sparkle, Target, X } from '@phosphor-icons/react';
import { needleTimingConfig, needleTimingPhase, needleTimingReading, validNeedleTimingReading, type NeedleTimingReading } from './needle-timing';
import { NEEDLE_TECHNIQUES, type NeedleTechnique } from './acupoint-guide';
import { playGameSound } from './game-audio';
import '../needle-timing.css';

export type TimingTarget = { id: string; label: string; x: number; y: number; zone?: string; role?: string };
export type TimingAttempt = NeedleTimingReading & { target: string; error: number; timingMs: number };
type BeatReadings = readonly (NeedleTimingReading | undefined)[];
type Props = {
  targets: TimingTarget[];
  completed: number;
  onAttempt: (a: TimingAttempt) => boolean;
  onFinish: () => void;
  onPause: () => boolean | void;
  assist: boolean;
  onAssist?: () => void;
  beginner?: boolean;
  title?: string;
  teaching?: boolean;
  demonstration?: boolean;
  image?: string | null;
  imageAlt?: string;
  repeatedPoint?: boolean;
  attempts?: BeatReadings;
  paused?: boolean;
  technique?: NeedleTechnique;
  masterBonus?: boolean;
  firstNeedleHint?: boolean;
  modeLabel?: string;
};

const GUIDE_TAP = '看穴位气环由暗变亮，在最亮的一刻轻点得气。';
const GUIDE_HOLD = '按住亮起的穴位保持约半秒，待暖金光环聚满即得气。';

export function NeedleBeatLog({ readings, total }: { readings: BeatReadings; total: number }) {
  return <ol className="timing-beat-log" aria-label="逐拍时机记录">
    {Array.from({ length: total }, (_, index) => {
      const reading = readings[index];
      const saved = index < readings.length;
      const known = validNeedleTimingReading(reading);
      const detail = known
        ? reading.direction === 'center' ? '对上峰值' : (reading.direction === 'early' ? '早 ' : '晚 ') + Math.abs(reading.signedTimingMs) + ' 毫秒'
        : saved ? '旧记录未记早晚' : index === readings.length ? '当前亮点' : '等上一拍';
      return <li key={index} data-state={saved ? 'recorded' : index === readings.length ? 'current' : 'waiting'}>
        <span>第 {index + 1} 拍</span>
        <strong>{known ? reading.grade : saved ? '已记录' : '待点击'}</strong>
        <small>{detail}</small>
      </li>;
    })}
  </ol>;
}

/** Clinical and apprenticeship screens share the same brightness clock and hit windows. */
export default function NeedleTimingGame({
  targets, completed, onAttempt, onFinish, onPause, assist, onAssist,
  beginner = true, title = '铜人施针 · 候气得气', teaching = false, demonstration = false, image, imageAlt,
  repeatedPoint = false, attempts = [], paused = false, technique = 'ping', masterBonus = false, firstNeedleHint = false, modeLabel,
}: Props) {
  const isHoldMode = !repeatedPoint && !teaching && !demonstration && technique === 'bu';
  const holdTargetMs = NEEDLE_TECHNIQUES.bu.holdMs ?? 420;
  const [elapsed, setElapsed] = useState(0);
  const [holdRatio, setHoldRatio] = useState(0);
  const [feedback, setFeedback] = useState(isHoldMode ? GUIDE_HOLD : GUIDE_TAP);
  const [failedAt, setFailedAt] = useState<number | null>(null);
  const [burstId, setBurstId] = useState<string | null>(null);
  const start = useRef(performance.now());
  const clock = useRef(0);
  const holdStart = useRef<number | null>(null);
  const locked = useRef(-1);
  const suspended = useRef(false);
  const callbacks = useRef({ onAttempt, onPause });
  callbacks.current = { onAttempt, onPause };
  const effectiveAssist = assist || masterBonus;
  const config = needleTimingConfig(effectiveAssist, beginner, technique);
  const phase = needleTimingPhase(elapsed, config);
  const current = targets[completed], done = !current;

  function pause() {
    if (suspended.current) return;
    suspended.current = true;
    holdStart.current = null;
    setHoldRatio(0);
    if (callbacks.current.onPause() === false) suspended.current = false;
  }

  useEffect(() => {
    start.current = performance.now();
    clock.current = 0;
    holdStart.current = null;
    suspended.current = false;
    locked.current = -1;
    setElapsed(0);
    setHoldRatio(0);
  }, [completed, effectiveAssist, paused, technique]);

  function commitAttempt(attempt: TimingAttempt, isPerfect: boolean) {
    if (!callbacks.current.onAttempt(attempt)) {
      locked.current = -1;
      setFailedAt(completed);
      return;
    }
    playGameSound(isPerfect ? 'needle-center' : 'needle-recorded');
    try { navigator.vibrate?.(isPerfect ? 18 : 10); } catch { /* ignore */ }
    setFailedAt(null);
    setBurstId(attempt.target + '-' + completed);
    setFeedback(isPerfect
      ? `${current?.label ?? '穴位'} 温润得气 · 已记下。`
      : `${current?.label ?? '穴位'} ${attempt.grade} · 继续下一穴。`);
  }

  useEffect(() => {
    if (done || paused) return;
    let raf = 0;
    const tick = (now: number) => {
      if (suspended.current) return;
      clock.current = now - start.current;
      setElapsed(clock.current);
      if (isHoldMode && holdStart.current !== null && locked.current !== completed && current) {
        const heldMs = now - holdStart.current;
        const ratio = Math.min(1, heldMs / holdTargetMs);
        setHoldRatio(ratio);
        if (heldMs >= holdTargetMs) {
          holdStart.current = null;
          locked.current = completed;
          setHoldRatio(0);
          const attempt: TimingAttempt = {
            target: current.id,
            grade: '正好',
            direction: 'center',
            signedTimingMs: 0,
            timingMs: 0,
            error: 0,
          };
          commitAttempt(attempt, true);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    const hide = () => { if (document.hidden) pause(); };
    raf = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', hide);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [completed, done, effectiveAssist, paused, isHoldMode, holdTargetMs, current?.id]);

  function tap() {
    if (!current || paused || suspended.current || locked.current === completed) return;
    locked.current = completed;
    const result = needleTimingPhase(clock.current, config);
    const reading = needleTimingReading(result);
    const attempt = { target: current.id, timingMs: Math.abs(reading.signedTimingMs), error: result.distanceMs / 40, ...reading };
    commitAttempt(attempt, result.grade === '正好');
  }

  function handlePointerDown() {
    if (!isHoldMode || !current || paused || suspended.current || locked.current === completed) return;
    holdStart.current = performance.now();
    setHoldRatio(0.05);
    setFeedback(`正在轻按 ${current.label} 候气…`);
  }

  function handlePointerRelease() {
    if (!isHoldMode || holdStart.current === null || !current || locked.current === completed) return;
    const heldMs = performance.now() - holdStart.current;
    holdStart.current = null;
    setHoldRatio(0);
    if (heldMs >= holdTargetMs * 0.65) {
      locked.current = completed;
      const diff = Math.round(holdTargetMs - heldMs);
      const attempt: TimingAttempt = {
        target: current.id,
        grade: '接近',
        direction: 'early',
        signedTimingMs: -diff,
        timingMs: diff,
        error: diff / 40,
      };
      commitAttempt(attempt, false);
    } else {
      setFeedback(`候气未足，请按住 ${current.label} 保持约半秒再松手。`);
    }
  }

  useEffect(() => { if (demonstration && !done && phase.phase >= .5) tap(); }, [demonstration, done, phase.phase, completed]);

  function marker(target: TimingTarget, index: number, key = target.id) {
    const past = index < completed;
    const label = repeatedPoint && !past ? target.label + ' · 第 ' + (index + 1) + ' 拍' : target.label;
    const isCurrentHold = !past && isHoldMode;
    return <button
      type="button"
      key={key}
      className={'timing-point ' + (past ? 'done' : 'current') + (isCurrentHold ? ' is-hold' : '')}
      disabled={past || paused || demonstration}
      style={{
        left: target.x + '%',
        top: target.y + '%',
        opacity: repeatedPoint || past || isCurrentHold ? 1 : Math.max(0.45, phase.brightness),
        ['--hold-ratio' as string]: isCurrentHold ? String(holdRatio) : '0',
      }}
      data-zone={past ? undefined : isCurrentHold ? (holdRatio > 0 ? '正好' : '接近') : phase.grade}
      data-technique={technique}
      aria-label={(past ? '已完成 ' : isCurrentHold ? '按住候气 ' : '点击当前目标 ') + label}
      onClick={isCurrentHold ? undefined : tap}
      onPointerDown={isCurrentHold ? handlePointerDown : undefined}
      onPointerUp={isCurrentHold ? handlePointerRelease : undefined}
      onPointerCancel={isCurrentHold ? handlePointerRelease : undefined}
      onPointerLeave={isCurrentHold ? handlePointerRelease : undefined}
      onKeyDown={isCurrentHold ? (e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } }) : undefined}
    >
      {past ? <CheckCircle size={40} weight="fill" /> : isCurrentHold ? (
        <span className="timing-hold-ring" aria-hidden="true">
          <svg viewBox="0 0 56 56">
            <circle className="track" cx="28" cy="28" r="24" />
            <circle className="fill" cx="28" cy="28" r="24" strokeDasharray={150.8} strokeDashoffset={150.8 * (1 - holdRatio)} />
          </svg>
          <Target size={32} weight="fill" />
        </span>
      ) : <Target size={repeatedPoint ? 46 : 52} weight="fill" style={repeatedPoint ? { opacity: phase.brightness } : undefined} />}
      <span className="timing-point-label">{target.label}</span>
    </button>;
  }

  const anchor = current ?? targets.at(-1);
  // The repeated-point crop follows the selected acupoint instead of assuming 足三里.
  const cropHeight = 580;
  const cropTop = Math.max(0, Math.min(1844 - cropHeight, (anchor?.y ?? 65) / 100 * 1844 - cropHeight / 2));
  const art = image === null ? null : <img
    src={image ?? import.meta.env.BASE_URL + 'assets/game/light3d/copper-model.webp'}
    alt={imageAlt ?? '用于铜人配穴候气练习的教学铜人'}
    width={repeatedPoint ? 853 : undefined}
    height={repeatedPoint ? 1844 : undefined}
    draggable={false}
  />;
  const recent = attempts[completed - 1];
  const status = failedAt === completed
    ? '这次记录未提交，材料与进度保持原样，请重试。'
    : demonstration ? done ? '三拍示范结束，可以回到练习。' : '看师父在亮点最亮的一刻轻点。'
    : done ? repeatedPoint ? '三拍已收好，可以逐拍回看。' : '本组穴位均已施针完毕，下一步核对记录并结案。'
    : repeatedPoint ? recent ? '第 ' + completed + ' 拍' + recent.grade + '。继续轻点同一处。' : '同一处练三拍。亮点最亮时，轻点一下。'
    : feedback;

  return <section className={'needle-timing' + (repeatedPoint ? ' needle-timing--repeated' : '')} data-technique={technique} aria-label={title}>
    <header className="timing-header">
      <h2>{title}</h2>
      <button type="button" disabled={paused} aria-label={demonstration ? '结束针灸示范' : '暂停针灸操作'} onClick={pause}>
        {demonstration ? <X size={24} /> : <Pause size={24} />}
      </button>
    </header>
    <div className="timing-meta">
      <span>
        {modeLabel ?? (demonstration ? '师父演示' : teaching ? '梦境练习' : NEEDLE_TECHNIQUES[technique].name)}
        {masterBonus && !teaching && !demonstration ? ' · 承淡安候气加成' : ''}
      </span>
      <strong>已完成 {Math.min(completed, targets.length)} / {targets.length}</strong>
    </div>
    <div className="timing-copper" data-plate={image === null ? 'board' : 'copper'} style={repeatedPoint ? {'--timing-crop-top': cropTop, '--timing-crop-height': cropHeight} as CSSProperties : undefined}>
      {repeatedPoint ? <div className="timing-image-origin">{art}{anchor && marker(anchor, Math.min(completed, targets.length - 1), 'repeated-point')}</div>
        : <>
          {art}
          {!done && targets.length >= 2 && (
            <svg className="timing-meridian-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {targets.slice(0, -1).map((from, i) => {
                const to = targets[i + 1];
                return <line key={from.id + '-' + to.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={i < completed ? 'done' : ''} />;
              })}
            </svg>
          )}
          {targets.slice(0, completed + 1).map((target, index) => marker(target, index, index + target.id))}
        </>}
      {!done && <div className="timing-cue" key={burstId ?? 'cue'}>
        {isHoldMode
          ? (holdRatio > 0 ? `正在候气 ${Math.round(holdRatio * 100)}%…` : `按住「${current.label}」约半秒候气`)
          : phase.grade === '正好'
            ? (technique === 'xie' ? '气聚峰值 · 轻点透邪！' : '就是现在 · 轻点得气！')
            : phase.phase < .5 ? `等待「${current.label}」渐亮…` : '等待下一拍…'}
      </div>}
    </div>
    <p className="timing-feedback" role="status" aria-live="polite">{status}</p>
    {repeatedPoint && <NeedleBeatLog readings={attempts} total={targets.length} />}
    <footer className="timing-footer">
      {done
        ? <button type="button" className="timing-next" onClick={onFinish}>{demonstration ? '回到练习' : '核对本轮记录'} <ArrowRight size={22} /></button>
        : !repeatedPoint && <p>
            {isHoldMode ? `按住铜人上的「${current.label}」不松手，等暖金光环聚满` : `在铜人上的「${current.label}」最亮时轻点一下`}
            {current.role && <><br /><small>{current.role}</small></>}
          </p>}
      {onAssist && !done && !isHoldMode && <button type="button" className="timing-assist" role="switch" aria-checked={assist} disabled={paused} onClick={onAssist}><Leaf size={20} />宽容时机 · {assist ? '已开' : '已关'}</button>}
      {isHoldMode && firstNeedleHint && !done && <small className="timing-first-hint">第一次用补法：按住穴位约半秒，等暖金光环聚满再松手。</small>}
      {masterBonus && !done && <small className="timing-bonus-note"><Sparkle size={13} weight="fill" /> 已获承淡安点拨，候气窗口更从容</small>}
      <small>教学铜人配穴与候气模拟 · 非现实针刺操作</small>
    </footer>
  </section>;
}
