import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  Hand,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ACUPOINTS,
  NEEDLE_TECHNIQUES,
  type NeedleTechnique,
} from '../data/acupunctureData';
import {
  getTimingConfig,
  sampleTimingPhase,
  type NeedlingSettings,
  type TimingAttempt,
} from '../engine/needleScoring';
import {
  playDeqiSound,
  playHoldIncomplete,
  triggerHaptic,
} from '../engine/needleAudio';

interface NeedleTimingStageProps {
  targetIds: string[];
  technique: NeedleTechnique;
  settings: NeedlingSettings;
  onComplete: (attempts: TimingAttempt[]) => void;
  onBackToSelect: () => void;
}

export function NeedleTimingStage({
  targetIds,
  technique,
  settings,
  onComplete,
  onBackToSelect,
}: NeedleTimingStageProps) {
  const techMeta = NEEDLE_TECHNIQUES[technique];
  const config = getTimingConfig(technique, settings);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [attempts, setAttempts] = useState<TimingAttempt[]>([]);
  const [paused, setPaused] = useState(false);

  // Live animation values
  const [elapsedMs, setElapsedMs] = useState(0);
  const [holdRatio, setHoldRatio] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [swipeDragPx, setSwipeDragPx] = useState(0);

  // Feedback state after each attempt
  const [lastAttempt, setLastAttempt] = useState<TimingAttempt | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    settings.assist ? techMeta.assistCue : techMeta.cue,
  );
  const [burstActive, setBurstActive] = useState(false);
  const [transitionLocked, setTransitionLocked] = useState(false);

  const startRef = useRef(performance.now());
  const clockRef = useRef(0);
  const holdStartRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{x: number; y: number; pointerId: number} | null>(
    null,
  );
  const swipeCommittedRef = useRef(false);
  const lockedIndexRef = useRef<number>(-1);
  const advanceTimerRef = useRef<number | null>(null);

  const currentPointId = targetIds[currentIndex];
  const currentPoint = currentPointId ? ACUPOINTS[currentPointId] : null;
  const phase = sampleTimingPhase(elapsedMs, config);

  const clearTimers = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  // Reset per-point clock whenever index or technique changes
  useEffect(() => {
    startRef.current = performance.now();
    clockRef.current = 0;
    holdStartRef.current = null;
    swipeStartRef.current = null;
    swipeCommittedRef.current = false;
    lockedIndexRef.current = -1;
    setElapsedMs(0);
    setHoldRatio(0);
    setIsHolding(false);
    setSwipeDragPx(0);
    setTransitionLocked(false);
    setBurstActive(false);
  }, [currentIndex, technique, settings.assist, settings.masterBonus]);

  const commitAttempt = useCallback(
    (attempt: TimingAttempt) => {
      if (lockedIndexRef.current === currentIndex) return;
      lockedIndexRef.current = currentIndex;
      holdStartRef.current = null;
      swipeStartRef.current = null;
      setIsHolding(false);
      setHoldRatio(technique === 'bu' ? 1 : 0);
      setSwipeDragPx(0);
      setTransitionLocked(true);
      setLastAttempt(attempt);
      setBurstActive(true);

      const isPerfect = attempt.grade === '正好';
      playDeqiSound(technique, attempt.grade, settings.muted);
      triggerHaptic(isPerfect ? [18, 28, 12] : 10, settings.haptics);

      if (isPerfect) {
        setStatusMessage(
          `${attempt.acupointName} · ${techMeta.deqiPhrase}，气感已记入病案。`,
        );
      } else {
        const directionHint =
          attempt.grade === '稍早'
            ? '进针略早，下穴稍候气环更亮'
            : '进针略晚，下穴见亮即动';
        setStatusMessage(`${attempt.acupointName} · ${attempt.grade}（${directionHint}）`);
      }

      const nextAttempts = [...attempts, attempt];
      setAttempts(nextAttempts);

      clearTimers();
      advanceTimerRef.current = window.setTimeout(() => {
        setBurstActive(false);
        if (currentIndex + 1 >= targetIds.length) {
          onComplete(nextAttempts);
        } else {
          setCurrentIndex((prev) => prev + 1);
          setStatusMessage(settings.assist ? techMeta.assistCue : techMeta.cue);
        }
      }, 680);
    },
    [
      attempts,
      currentIndex,
      onComplete,
      settings.assist,
      settings.haptics,
      settings.muted,
      targetIds.length,
      techMeta.assistCue,
      techMeta.cue,
      techMeta.deqiPhrase,
      technique,
    ],
  );

  // Main 60fps animation frame loop
  useEffect(() => {
    if (paused || transitionLocked || !currentPoint) return;

    let raf = 0;
    const tick = (now: number) => {
      const nextElapsed = now - startRef.current;
      clockRef.current = nextElapsed;
      setElapsedMs(nextElapsed);

      if (technique === 'bu' && holdStartRef.current !== null) {
        const heldMs = now - holdStartRef.current;
        const ratio = Math.min(1, heldMs / config.holdTargetMs);
        setHoldRatio(ratio);

        if (heldMs >= config.holdTargetMs) {
          commitAttempt({
            acupointId: currentPoint.id,
            acupointName: currentPoint.name,
            technique: 'bu',
            grade: '正好',
            signedTimingMs: 0,
            errorRatio: 0,
          });
          return;
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [commitAttempt, config.holdTargetMs, currentPoint, paused, technique, transitionLocked]);

  // Trigger a phase-based sample for Ping (tap) or Xie (swipe / assist tap)
  const triggerRhythmSample = useCallback(() => {
    if (!currentPoint || paused || transitionLocked) return;
    const sampled = sampleTimingPhase(clockRef.current, config);
    commitAttempt({
      acupointId: currentPoint.id,
      acupointName: currentPoint.name,
      technique,
      grade: sampled.grade,
      signedTimingMs: sampled.signedTimingMs,
      errorRatio: sampled.errorRatio,
    });
  }, [commitAttempt, config, currentPoint, paused, technique, transitionLocked]);

  // Keyboard support for desktop testing (Space / Enter)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || paused || transitionLocked || !currentPoint) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        // Avoid hijacking focus on buttons
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'SELECT' || tag === 'INPUT') return;
        e.preventDefault();
        if (technique === 'bu') {
          holdStartRef.current = performance.now();
          setIsHolding(true);
          setStatusMessage(`${currentPoint.name} · 正在候气，按住勿松…`);
        } else {
          triggerRhythmSample();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (technique === 'bu' && holdStartRef.current !== null && !transitionLocked) {
          const heldMs = performance.now() - holdStartRef.current;
          holdStartRef.current = null;
          setIsHolding(false);
          setHoldRatio(0);
          if (heldMs < config.holdTargetMs) {
            playHoldIncomplete(settings.muted);
            triggerHaptic(6, settings.haptics);
            setStatusMessage('候气未足 · 按住待暖金光环聚满再松手');
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    config.holdTargetMs,
    currentPoint,
    paused,
    settings.haptics,
    settings.muted,
    technique,
    transitionLocked,
    triggerRhythmSample,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (paused || transitionLocked || !currentPoint) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    if (technique === 'bu') {
      holdStartRef.current = performance.now();
      setIsHolding(true);
      setStatusMessage(`${currentPoint.name} · 稳守候气中，待暖金光环聚满…`);
      return;
    }

    if (technique === 'ping') {
      triggerRhythmSample();
      return;
    }

    // Xie (Quick Swipe down, or tap fallback when assist enabled)
    swipeStartRef.current = {x: e.clientX, y: e.clientY, pointerId: e.pointerId};
    swipeCommittedRef.current = false;
    setSwipeDragPx(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      technique !== 'xie' ||
      !swipeStartRef.current ||
      swipeCommittedRef.current ||
      paused ||
      transitionLocked
    ) {
      return;
    }

    const dy = e.clientY - swipeStartRef.current.y;
    const dx = e.clientX - swipeStartRef.current.x;
    const dist = Math.hypot(dx, dy);
    const downward = dy > 0 ? dy : dist * 0.65;
    setSwipeDragPx(Math.min(54, Math.max(0, downward)));

    if (downward >= config.swipeThresholdPx || dist >= config.swipeThresholdPx + 8) {
      swipeCommittedRef.current = true;
      triggerRhythmSample();
    }
  };

  const handlePointerUpOrCancel = () => {
    if (technique === 'bu' && holdStartRef.current !== null && !transitionLocked) {
      const heldMs = performance.now() - holdStartRef.current;
      holdStartRef.current = null;
      setIsHolding(false);
      setHoldRatio(0);
      if (heldMs < config.holdTargetMs) {
        playHoldIncomplete(settings.muted);
        triggerHaptic(6, settings.haptics);
        setStatusMessage('候气未足 · 按住约半秒至光环聚满即可自动得气');
      }
      return;
    }

    if (technique === 'xie' && swipeStartRef.current && !swipeCommittedRef.current) {
      swipeStartRef.current = null;
      setSwipeDragPx(0);
      if (config.allowTapForXie) {
        triggerRhythmSample();
      } else {
        playHoldIncomplete(settings.muted);
        triggerHaptic(6, settings.haptics);
        setStatusMessage('泻法需在亮峰顺势向下轻滑疾刺（开启辅助后可单点）');
      }
    }
  };

  const retryCurrentPoint = () => {
    clearTimers();
    startRef.current = performance.now();
    clockRef.current = 0;
    holdStartRef.current = null;
    swipeStartRef.current = null;
    lockedIndexRef.current = -1;
    setHoldRatio(0);
    setIsHolding(false);
    setSwipeDragPx(0);
    setTransitionLocked(false);
    setBurstActive(false);
    setStatusMessage(settings.assist ? techMeta.assistCue : techMeta.cue);
  };

  // Visual ring radius calculations
  const auraRadius =
    technique === 'bu'
      ? 72 - holdRatio * 34
      : 38 + (1 - phase.resonance) * 34;

  const needleDepthOffset =
    technique === 'bu'
      ? holdRatio * 28
      : burstActive
        ? 30
        : technique === 'xie'
          ? Math.min(26, swipeDragPx * 0.55)
          : phase.inSweetSpot
            ? 8
            : 0;

  // Map signedTimingMs (-500..+500) to 0%..100% for the live timing offset bar
  const offsetPercent = lastAttempt
    ? Math.max(
        4,
        Math.min(96, 50 + (lastAttempt.signedTimingMs / (config.cycleMs * 0.45)) * 46),
      )
    : 50;

  return (
    <div className="flex flex-col h-full">
      {/* Top Action & Sequence Rail */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#4A3A2A]/12">
        <button
          type="button"
          onClick={onBackToSelect}
          className="inline-flex items-center gap-1.5 min-h-10 px-3 py-1.5 text-xs sm:text-sm font-medium text-[#65584B] hover:text-[#231D17] rounded-lg hover:bg-[#EDE6D8]/70 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>重选穴位</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[#65584B]">
          <span className={`font-semibold ${techMeta.textClass}`}>
            {techMeta.name}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            第 {Math.min(currentIndex + 1, targetIds.length)}/{targetIds.length} 穴
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={retryCurrentPoint}
            aria-label="重置当前穴位节奏"
            className="inline-flex items-center justify-center min-h-10 min-w-10 rounded-lg border border-[#4A3A2A]/15 bg-[#FDFBF7] text-[#65584B] hover:text-[#231D17] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? '继续行针' : '暂停行针'}
            className="inline-flex items-center justify-center min-h-10 min-w-10 rounded-lg border border-[#4A3A2A]/15 bg-[#FDFBF7] text-[#65584B] hover:text-[#231D17] transition-colors cursor-pointer"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Sequence Stepper Strip */}
      <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
        {targetIds.map((id, idx) => {
          const pt = ACUPOINTS[id];
          const doneAttempt = attempts[idx];
          const isActive = idx === currentIndex;
          return (
            <div
              key={`${id}-${idx}`}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? `${techMeta.softBgClass} ${techMeta.borderClass} text-[#231D17] font-semibold`
                  : doneAttempt
                    ? 'border-[#2C6B54]/25 bg-[#F4F1E8] text-[#2C6B54]'
                    : 'border-[#4A3A2A]/10 bg-[#FDFBF7] text-[#8B7D6E]'
              }`}
            >
              <span className="font-mono tabular-nums">{idx + 1}.</span>
              <span>{pt?.name ?? id}</span>
              {doneAttempt && (
                <span className="font-mono tabular-nums opacity-85">
                  · {doneAttempt.grade}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Main Thumb-Zone Needling Target Pad */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        role="application"
        aria-label={`${currentPoint?.name ?? '穴位'}行针操作区，当前手法${techMeta.name}`}
        style={{touchAction: 'none'}}
        className="relative mt-3 flex-1 min-h-[340px] sm:min-h-[380px] rounded-2xl border border-[#4A3A2A]/16 bg-gradient-to-b from-[#F5EFE2] to-[#EBE2CF] flex flex-col items-center justify-between p-5 select-none overflow-hidden cursor-pointer"
      >
        {/* Top Acupoint Title & Meridian Info */}
        <div className="text-center z-10 pointer-events-none">
          <div className="font-serif-display text-2xl sm:text-3xl font-bold text-[#231D17]">
            {currentPoint?.name ?? '完成'}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#65584B]">
            {currentPoint?.zone} · {currentPoint?.meridian} · {currentPoint?.role}
          </p>
        </div>

        {/* Center Interactive Needle & Qi Ring SVG */}
        <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center pointer-events-none">
          <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
            {/* Static outer guide ring */}
            <circle
              cx="100"
              cy="108"
              r="72"
              fill="none"
              stroke="#65584B"
              strokeOpacity="0.16"
              strokeWidth="1.2"
            />

            {/* Sweet-spot target band */}
            <circle
              cx="100"
              cy="108"
              r="38"
              fill={
                (technique !== 'bu' && phase.inSweetSpot) || burstActive
                  ? techMeta.accentHex
                  : 'transparent'
              }
              fillOpacity={burstActive ? 0.24 : phase.inSweetSpot ? 0.14 : 0}
              stroke={techMeta.accentHex}
              strokeOpacity={
                technique === 'bu'
                  ? 0.45 + holdRatio * 0.5
                  : phase.inSweetSpot
                    ? 0.95
                    : 0.35
              }
              strokeWidth={phase.inSweetSpot || isHolding ? 2.4 : 1.4}
              strokeDasharray={technique === 'ping' ? '4 4' : 'none'}
            />

            {/* Dynamic breathing / gathering Qi Aura Ring */}
            <circle
              cx="100"
              cy="108"
              r={Math.max(12, auraRadius)}
              fill="none"
              stroke={techMeta.accentHex}
              strokeOpacity={
                technique === 'bu'
                  ? 0.35 + holdRatio * 0.65
                  : 0.28 + phase.resonance * 0.72
              }
              strokeWidth={
                technique === 'bu'
                  ? 2 + holdRatio * 3.5
                  : 1.8 + phase.resonance * 3
              }
            />

            {/* Hold Circular Progress Arc for Bu (补法) */}
            {technique === 'bu' && (
              <circle
                cx="100"
                cy="108"
                r="52"
                fill="none"
                stroke={techMeta.accentHex}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 52}`}
                strokeDashoffset={`${2 * Math.PI * 52 * (1 - holdRatio)}`}
                transform="rotate(-90 100 108)"
              />
            )}

            {/* Deqi Bloom Ring on Commit */}
            {burstActive && (
              <circle
                cx="100"
                cy="108"
                r="66"
                fill="none"
                stroke={techMeta.accentHex}
                strokeOpacity="0.5"
                strokeWidth="2.5"
              />
            )}

            {/* Acupoint Skin Center Mark */}
            <circle cx="100" cy="108" r="5" fill={techMeta.accentHex} />
            <circle cx="100" cy="108" r="2" fill="#FDFBF7" />

            {/* Xie Downward Swipe Guide Track */}
            {technique === 'xie' && !transitionLocked && (
              <g
                opacity={phase.inSweetSpot ? 0.95 : 0.42}
                transform={`translate(0, ${Math.min(18, swipeDragPx * 0.4)})`}
              >
                <line
                  x1="100"
                  y1="120"
                  x2="100"
                  y2="150"
                  stroke={techMeta.accentHex}
                  strokeWidth="2"
                  strokeDasharray="3 3"
                  strokeLinecap="round"
                />
                <path
                  d="M94 144 L100 151 L106 144"
                  fill="none"
                  stroke={techMeta.accentHex}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {/* Animated Silver Filiform Needle (Bronze Handle + Slender Shaft) */}
            <g
              style={{
                transform: `translateY(${needleDepthOffset - 22}px)`,
                transition: transitionLocked ? 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
              }}
            >
              {/* Bronze coil handle */}
              <rect
                x="97.8"
                y="14"
                width="4.4"
                height="26"
                rx="2.2"
                fill="#A67B43"
                stroke="#6D4D24"
                strokeWidth="0.9"
              />
              {/* Handle grip texture */}
              <line x1="98.3" y1="20" x2="101.7" y2="20" stroke="#E8D2A6" strokeWidth="0.8" />
              <line x1="98.3" y1="26" x2="101.7" y2="26" stroke="#E8D2A6" strokeWidth="0.8" />
              <line x1="98.3" y1="32" x2="101.7" y2="32" stroke="#E8D2A6" strokeWidth="0.8" />
              {/* Slender silver needle shaft */}
              <line
                x1="100"
                y1="40"
                x2="100"
                y2="98"
                stroke="#4B5563"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <line
                x1="99.5"
                y1="40"
                x2="99.5"
                y2="95"
                stroke="#F3F4F6"
                strokeWidth="0.6"
              />
            </g>
          </svg>
        </div>

        {/* Bottom Gesture Cue & Live Feedback Line */}
        <div className="w-full max-w-sm text-center space-y-2 z-10 pointer-events-none">
          <div className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-[#231D17]">
            {technique === 'bu' ? (
              <Hand className="w-4 h-4 text-[#B87B1E]" />
            ) : technique === 'xie' ? (
              <ArrowDown className="w-4 h-4 text-[#1F6E7A]" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#2C6B54]" />
            )}
            <span>
              {technique === 'bu'
                ? isHolding
                  ? `候气聚满 ${Math.round(holdRatio * 100)}%`
                  : `按住此处 ${(config.holdTargetMs / 1000).toFixed(2)} 秒候气`
                : technique === 'ping'
                  ? phase.inSweetSpot
                    ? '气环正亮 · 立即轻点！'
                    : '待松绿气环聚亮时轻点'
                  : phase.inSweetSpot
                    ? config.allowTapForXie
                      ? '峰顶正亮 · 下滑或轻点疾刺！'
                      : '峰顶正亮 · 顺势向下轻滑！'
                    : config.allowTapForXie
                      ? '待青玉亮峰时下滑或轻点'
                      : '待青玉亮峰时顺势向下轻滑'}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#65584B] min-h-[2.25rem]">
            {statusMessage}
          </p>
        </div>

        {/* Pause Veil */}
        {paused && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setPaused(false);
            }}
            className="absolute inset-0 z-20 bg-[#231D17]/45 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 text-[#FDFBF7]"
          >
            <p className="font-serif-display text-lg font-semibold">行针已暂停</p>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="min-h-11 px-5 py-2 rounded-lg bg-[#FDFBF7] text-[#231D17] text-sm font-semibold cursor-pointer"
            >
              继续施针
            </button>
          </div>
        )}
      </div>

      {/* Real-Time Timing Offset Ruler (Calibrates player rhythm between acupoints) */}
      <div className="mt-3 pt-3 border-t border-[#4A3A2A]/12">
        <div className="flex items-center justify-between text-xs text-[#65584B] mb-2">
          <span>上次落针节奏标尺</span>
          <span className="font-mono tabular-nums text-[#231D17]">
            {lastAttempt
              ? `${lastAttempt.acupointName} · ${lastAttempt.grade} (${lastAttempt.signedTimingMs > 0 ? '+' : ''}${lastAttempt.signedTimingMs}ms)`
              : '尚未落针 · 桌面端亦可用空格键试手'}
          </span>
        </div>

        <div className="relative h-5 flex items-center">
          <div className="w-full h-1.5 rounded-full bg-[#E5DEC9] overflow-hidden relative">
            {/* Center green sweet zone */}
            <div className="absolute left-[38%] right-[38%] top-0 bottom-0 bg-[#2C6B54]/30" />
            <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-0.5 bg-[#2C6B54]" />
          </div>
          {lastAttempt && (
            <div
              style={{left: `${offsetPercent}%`}}
              className={`absolute -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[#FDFBF7] shadow-xs transition-all duration-150 ${
                lastAttempt.grade === '正好' ? 'bg-[#2C6B54]' : 'bg-[#B87B1E]'
              }`}
            />
          )}
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#8B7D6E] mt-1">
          <span>稍早</span>
          <span>正好得气</span>
          <span>稍晚</span>
        </div>
      </div>
    </div>
  );
}
