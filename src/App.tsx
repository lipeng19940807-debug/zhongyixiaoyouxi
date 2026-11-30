/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ACUPOINTS,
  ACUPOINT_LIST,
  ACUPUNCTURE_CASES,
  BODY_REGIONS,
  NEEDLE_TECHNIQUES,
  type BodyRegionId,
  type NeedleTechnique,
} from './data/acupunctureData';
import {
  evaluateAcupunctureSession,
  type AcupunctureReviewReport,
  type NeedlingSettings,
  type TimingAttempt,
} from './engine/needleScoring';
import {playSelectTick, triggerHaptic} from './engine/needleAudio';
import {CopperFigure} from './components/CopperFigure';
import {NeedleTimingStage} from './components/NeedleTimingStage';
import {AcupunctureReview} from './components/AcupunctureReview';
import {H5SettingsSheet} from './components/H5SettingsSheet';

type AppMode = 'clinic' | 'practice' | 'atlas';
type SessionPhase = 'SELECTING' | 'NEEDLING' | 'REVIEW';

interface SavedProgress {
  completedCases: Record<string, {bestScore: number; efficacyTier: string}>;
  masteredPointIds: string[];
  settings: NeedlingSettings;
}

const STORAGE_KEY = 'tcm-trainee-h5-acupuncture-v1';
const CLINIC_DESK_ART =
  '/src/assets/images/tcm_acupuncture_studio_1796043748223.jpg';

const DEFAULT_SETTINGS: NeedlingSettings = {
  assist: false,
  masterBonus: false,
  muted: false,
  haptics: true,
  showHints: false,
  phonePreview: false,
};

function loadProgress(): SavedProgress {
  if (typeof window === 'undefined') {
    return {
      completedCases: {},
      masteredPointIds: [],
      settings: DEFAULT_SETTINGS,
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        completedCases: {},
        masteredPointIds: [],
        settings: DEFAULT_SETTINGS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      completedCases: parsed.completedCases ?? {},
      masteredPointIds: Array.isArray(parsed.masteredPointIds)
        ? parsed.masteredPointIds
        : [],
      settings: {...DEFAULT_SETTINGS, ...(parsed.settings ?? {})},
    };
  } catch {
    return {
      completedCases: {},
      masteredPointIds: [],
      settings: DEFAULT_SETTINGS,
    };
  }
}

export default function App() {
  const [saved, setSaved] = useState<SavedProgress>(() => loadProgress());
  const [mode, setMode] = useState<AppMode>('clinic');
  const [caseIndex, setCaseIndex] = useState(0);
  const [phase, setPhase] = useState<SessionPhase>('SELECTING');

  const [technique, setTechnique] = useState<NeedleTechnique>('xie');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeRegion, setActiveRegion] = useState<BodyRegionId>('all');
  const [activeMeridian, setActiveMeridian] = useState<string>('全部经络');
  const [focusedPointId, setFocusedPointId] = useState<string | null>('gb20');
  const [limitNotice, setLimitNotice] = useState<string | null>(null);

  const [reviewReport, setReviewReport] =
    useState<AcupunctureReviewReport | null>(null);
  const [cluesExpanded, setCluesExpanded] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deskArtFailed, setDeskArtFailed] = useState(false);

  // Atlas search state
  const [atlasQuery, setAtlasQuery] = useState('');
  const [atlasRegion, setAtlasRegion] = useState<BodyRegionId>('all');

  const settings = saved.settings;
  const activeCase = mode === 'clinic' ? ACUPUNCTURE_CASES[caseIndex] : null;
  const maxPicks = activeCase ? activeCase.maxPicks : 4;
  const techMeta = NEEDLE_TECHNIQUES[technique];

  // Persist local progress & settings
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [saved]);

  // Clear temporary inline limit toast
  useEffect(() => {
    if (!limitNotice) return;
    const t = window.setTimeout(() => setLimitNotice(null), 2200);
    return () => window.clearTimeout(t);
  }, [limitNotice]);

  const updateSettings = (patch: Partial<NeedlingSettings>) => {
    setSaved((prev) => ({
      ...prev,
      settings: {...prev.settings, ...patch},
    }));
  };

  const resetProgress = () => {
    setSaved({
      completedCases: {},
      masteredPointIds: [],
      settings: DEFAULT_SETTINGS,
    });
  };

  const switchCase = (nextIndex: number) => {
    setCaseIndex(nextIndex);
    setSelectedIds([]);
    setPhase('SELECTING');
    setReviewReport(null);
    setActiveRegion('all');
    setActiveMeridian('全部经络');
    const targetCase = ACUPUNCTURE_CASES[nextIndex];
    setFocusedPointId(targetCase.primaryAcupoints[0] ?? null);
  };

  const switchMode = (nextMode: AppMode) => {
    setMode(nextMode);
    if (nextMode === 'practice') {
      setPhase('SELECTING');
      setReviewReport(null);
      if (selectedIds.length === 0) {
        setSelectedIds(['li4', 'st36']);
        setFocusedPointId('li4');
      }
    } else if (nextMode === 'clinic') {
      setPhase('SELECTING');
      setReviewReport(null);
      setSelectedIds([]);
      setActiveRegion('all');
      setFocusedPointId(ACUPUNCTURE_CASES[caseIndex].primaryAcupoints[0] ?? null);
    }
  };

  const toggleAcupoint = (id: string) => {
    if (phase !== 'SELECTING') return;
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        playSelectTick(settings.muted);
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= maxPicks) {
        triggerHaptic(8, settings.haptics);
        setLimitNotice(`本轮最多选 ${maxPicks} 穴，请先取消一穴再替换`);
        return prev;
      }
      playSelectTick(settings.muted);
      triggerHaptic(8, settings.haptics);
      return [...prev, id];
    });
  };

  const handleStartNeedling = () => {
    if (selectedIds.length === 0) {
      setLimitNotice('请先在铜人上至少选取 1 个穴位');
      return;
    }
    setReviewReport(null);
    setPhase('NEEDLING');
  };

  const handleCompleteNeedling = (attempts: TimingAttempt[]) => {
    const report = evaluateAcupunctureSession(
      activeCase,
      selectedIds,
      technique,
      attempts,
    );
    setReviewReport(report);
    setPhase('REVIEW');

    // Record mastered acupoints & case best score
    setSaved((prev) => {
      const nextMastered = new Set(prev.masteredPointIds);
      for (const att of attempts) {
        if (att.grade === '正好') {
          nextMastered.add(att.acupointId);
        }
      }
      const nextCompleted = {...prev.completedCases};
      if (activeCase) {
        const existing = nextCompleted[activeCase.id];
        if (!existing || report.totalScore >= existing.bestScore) {
          nextCompleted[activeCase.id] = {
            bestScore: report.totalScore,
            efficacyTier: report.efficacyTier,
          };
        }
      }
      return {
        ...prev,
        completedCases: nextCompleted,
        masteredPointIds: Array.from(nextMastered),
      };
    });
  };

  const filteredAtlasPoints = useMemo(() => {
    const q = atlasQuery.trim();
    return ACUPOINT_LIST.filter((pt) => {
      const regionOk = atlasRegion === 'all' || pt.region === atlasRegion;
      const queryOk =
        !q ||
        pt.name.includes(q) ||
        pt.meridian.includes(q) ||
        pt.zone.includes(q) ||
        pt.role.includes(q);
      return regionOk && queryOk;
    });
  }, [atlasQuery, atlasRegion]);

  const practiceWithPoint = (id: string) => {
    const pt = ACUPOINTS[id];
    setMode('practice');
    setPhase('SELECTING');
    setReviewReport(null);
    setSelectedIds([id]);
    setFocusedPointId(id);
    setActiveRegion(pt?.region ?? 'all');
    setActiveMeridian('全部经络');
  };

  const isPhoneFrame = settings.phonePreview;
  const completedCount = Object.keys(saved.completedCases).length;

  return (
    <div className="min-h-screen bg-[#F6F2E9] text-[#231D17] flex flex-col">
      {/* Compact 3-Zone Top Bar (<= 56px height, strict mobile sticky budget) */}
      <header className="sticky top-0 z-40 h-14 bg-[#F6F2E9]/95 backdrop-blur-sm border-b border-[#4A3A2A]/14">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single text wordmark */}
          <span className="font-serif-display text-base sm:text-lg font-bold tracking-tight text-[#231D17] whitespace-nowrap shrink-0">
            中医练习生
          </span>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="针灸工坊模式"
            className="flex items-center gap-4 sm:gap-7 text-sm font-medium"
          >
            {(
              [
                {id: 'clinic', label: '病例行针'},
                {id: 'practice', label: '铜人试手'},
                {id: 'atlas', label: '二十九穴'},
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchMode(tab.id)}
                  className={`relative min-h-11 px-1 flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#2C6B54] font-semibold'
                      : 'text-[#65584B] hover:text-[#231D17]'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2C6B54] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single contextual action */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 min-h-10 px-3 sm:px-4 py-1.5 rounded-lg border border-[#4A3A2A]/18 bg-[#FDFBF7] text-xs sm:text-sm font-medium text-[#231D17] hover:bg-[#EDE6D8]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#2C6B54]" />
            <span className="hidden sm:inline">手感设置</span>
            <span className="sm:hidden">设置</span>
          </button>
        </div>
      </header>

      {/* Main Content Container (Supports full responsive desktop OR optional 390px H5 preview frame) */}
      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 ${
          mode !== 'atlas' && phase === 'SELECTING' ? 'pb-24 lg:pb-10' : 'pb-10'
        } ${
          isPhoneFrame
            ? 'max-w-[422px] my-4 rounded-[28px] border border-[#4A3A2A]/20 bg-[#F6F2E9] shadow-lg'
            : 'max-w-6xl'
        }`}
      >
        {/* MODE 1 & 2: Clinic Case Needling / Copper Figure Practice */}
        {mode !== 'atlas' ? (
          <div className="space-y-5">
            {/* Case Selector Strip (Clinic Mode) or Practice Header Strip */}
            {mode === 'clinic' ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="选择针灸病例"
                  className="flex items-center gap-2 overflow-x-auto pb-1"
                >
                  {ACUPUNCTURE_CASES.map((item, idx) => {
                    const active = idx === caseIndex;
                    const record = saved.completedCases[item.id];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => switchCase(idx)}
                        className={`min-h-11 px-3.5 py-2 rounded-xl border text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-[#2C6B54] bg-[#FDFBF7] text-[#231D17] shadow-xs'
                            : 'border-[#4A3A2A]/12 bg-[#F2ECE0] text-[#65584B] hover:text-[#231D17]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-medium">
                          <span>{item.patientName}</span>
                          <span className="text-[#8B7D6E]">·</span>
                          <span className="text-xs opacity-85">{item.syndromeType}</span>
                          {record && (
                            <Check
                              className="w-3.5 h-3.5 text-[#2C6B54] shrink-0"
                              aria-label="已完成"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="text-xs text-[#65584B] font-mono tabular-nums whitespace-nowrap shrink-0">
                  已结案 {completedCount}/{ACUPUNCTURE_CASES.length} · 得气熟穴{' '}
                  {saved.masteredPointIds.length}/29
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#4A3A2A]/12">
                <div>
                  <h1 className="font-serif-display text-xl sm:text-2xl font-bold text-[#231D17]">
                    铜人试手 · 三手法自由调校
                  </h1>
                  <p className="text-xs sm:text-sm text-[#65584B] mt-1">
                    任选 1–4 处穴位，对比补法（缓按候气）、平法（呼吸轻点）与泻法（亮峰下滑）的触控反馈。
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#65584B]">
                  已得气熟穴 {saved.masteredPointIds.length}/29
                </span>
              </div>
            )}

            {/* Primary 2-Column Responsive Workbench (collapses cleanly to 1-col in H5 / 390px preview) */}
            <div
              className={`grid grid-cols-1 gap-6 items-stretch ${
                isPhoneFrame ? '' : 'lg:grid-cols-12'
              }`}
            >
              {/* Primary Interactive Stage (Copper Figure -> Needling -> Review) */}
              <section
                aria-label="针灸主操作区"
                className={`${
                  isPhoneFrame ? '' : 'lg:col-span-7'
                } rounded-2xl border border-[#4A3A2A]/14 bg-[#FDFBF7] p-4 sm:p-5 flex flex-col`}
              >
                {phase === 'SELECTING' && (
                  <CopperFigure
                    selectedIds={selectedIds}
                    maxPicks={maxPicks}
                    activeRegion={activeRegion}
                    onRegionChange={setActiveRegion}
                    activeMeridian={activeMeridian}
                    onMeridianChange={setActiveMeridian}
                    focusedPointId={focusedPointId}
                    onFocusPoint={setFocusedPointId}
                    onTogglePoint={toggleAcupoint}
                    hintPointIds={
                      settings.showHints && activeCase
                        ? activeCase.primaryAcupoints
                        : []
                    }
                    masteredIds={saved.masteredPointIds}
                    accentHex={techMeta.accentHex}
                    limitNotice={limitNotice}
                  />
                )}

                {phase === 'NEEDLING' && (
                  <NeedleTimingStage
                    targetIds={selectedIds}
                    technique={technique}
                    settings={settings}
                    onComplete={handleCompleteNeedling}
                    onBackToSelect={() => setPhase('SELECTING')}
                  />
                )}

                {phase === 'REVIEW' && reviewReport && (
                  <AcupunctureReview
                    report={reviewReport}
                    clinicalCase={activeCase}
                    onRetryNeedling={() => {
                      setReviewReport(null);
                      setPhase('NEEDLING');
                    }}
                    onAdjustSelection={() => {
                      setReviewReport(null);
                      setPhase('SELECTING');
                    }}
                    onNextCase={
                      activeCase
                        ? () =>
                            switchCase((caseIndex + 1) % ACUPUNCTURE_CASES.length)
                        : undefined
                    }
                  />
                )}
              </section>

              {/* Companion Clinical & Technique Panel */}
              <aside
                aria-label="病案与补泻定法"
                className={`${
                  isPhoneFrame ? '' : 'lg:col-span-5'
                } flex flex-col gap-5`}
              >
                {/* Clinic Case Card (with generated warm studio desk art header) */}
                {activeCase && (
                  <div className="rounded-2xl border border-[#4A3A2A]/14 bg-[#FDFBF7] overflow-hidden">
                    <div className="relative h-28 sm:h-32 w-full bg-[#3A2F24] overflow-hidden">
                      {!deskArtFailed ? (
                        <img
                          src={CLINIC_DESK_ART}
                          alt="传统中医诊台宣纸卷与胡桃木毫针托盘"
                          referrerPolicy="no-referrer"
                          onError={() => setDeskArtFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#4A3B2B] to-[#2C3A31]" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1E1812]/88 via-[#1E1812]/42 to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 text-[#FDFBF7]">
                        <div className="text-xs text-[#E7DEC9] flex flex-wrap items-center gap-1.5">
                          <span>{activeCase.dayLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{activeCase.ageText}</span>
                        </div>
                        <h1 className="font-serif-display text-lg sm:text-xl font-bold leading-snug mt-0.5 text-balance">
                          {activeCase.patientName} · {activeCase.title}
                        </h1>
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 space-y-3">
                      <p className="text-sm leading-relaxed text-[#231D17]">
                        「{activeCase.chiefComplaint}」
                      </p>

                      <div className="pt-2 border-t border-[#4A3A2A]/10">
                        <button
                          type="button"
                          onClick={() => setCluesExpanded((v) => !v)}
                          aria-expanded={cluesExpanded}
                          className="w-full min-h-9 flex items-center justify-between text-xs font-medium text-[#65584B] hover:text-[#231D17] cursor-pointer"
                        >
                          <span>
                            四诊摘要与八纲 · {activeCase.syndromeSummary}
                          </span>
                          {cluesExpanded ? (
                            <ChevronUp className="w-4 h-4 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 shrink-0" />
                          )}
                        </button>

                        {cluesExpanded && (
                          <dl className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#4E4337]">
                            <div>
                              <dt className="inline font-semibold text-[#231D17]">
                                问诊：
                              </dt>
                              <dd className="inline">
                                {activeCase.fourExamClues.inquiry}
                              </dd>
                            </div>
                            <div>
                              <dt className="inline font-semibold text-[#231D17]">
                                望诊：
                              </dt>
                              <dd className="inline">
                                {activeCase.fourExamClues.observation}
                              </dd>
                            </div>
                            <div>
                              <dt className="inline font-semibold text-[#231D17]">
                                切脉：
                              </dt>
                              <dd className="inline">
                                {activeCase.fourExamClues.pulse}
                              </dd>
                            </div>
                          </dl>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Technique Selector (Differentiated Bu / Ping / Xie) */}
                <div className="rounded-2xl border border-[#4A3A2A]/14 bg-[#FDFBF7] p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-serif-display text-base font-semibold text-[#231D17]">
                      一、定补泻手法
                    </h2>
                    <span className="text-xs text-[#65584B]">
                      {phase === 'NEEDLING' ? '行针中已锁定' : '决定进针手势与节奏'}
                    </span>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="选择补平泻手法"
                    className="grid grid-cols-3 gap-2"
                  >
                    {(['bu', 'ping', 'xie'] as NeedleTechnique[]).map((id) => {
                      const item = NEEDLE_TECHNIQUES[id];
                      const active = technique === id;
                      const locked = phase === 'NEEDLING';
                      return (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={locked}
                          onClick={() => {
                            setTechnique(id);
                            playSelectTick(settings.muted);
                          }}
                          className={`min-h-[62px] rounded-xl border p-2.5 text-left transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                            active
                              ? `${item.softBgClass} ${item.borderClass}`
                              : 'border-[#4A3A2A]/12 bg-[#F6F2E9]/70 hover:bg-[#EDE6D8]/60'
                          }`}
                        >
                          <div
                            className={`font-serif-display text-sm font-semibold ${
                              active ? item.textClass : 'text-[#231D17]'
                            }`}
                          >
                            {item.short}
                          </div>
                          <div className="text-[11px] text-[#65584B] mt-0.5 leading-snug">
                            {id === 'bu'
                              ? '长按候气'
                              : id === 'ping'
                                ? '峰值轻点'
                                : settings.assist
                                  ? '下滑 / 轻点'
                                  : '亮峰下滑'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className={`rounded-xl border ${techMeta.borderClass} ${techMeta.softBgClass} px-3.5 py-2.5 text-xs leading-relaxed text-[#3A3128] space-y-1`}
                  >
                    <div className={`font-semibold ${techMeta.textClass}`}>
                      {techMeta.name}
                    </div>
                    <div>
                      {settings.assist
                        ? techMeta.assistGestureLabel
                        : techMeta.gestureLabel}
                    </div>
                    <div className="text-[#65584B]">{techMeta.rule}</div>
                  </div>
                </div>

                {/* Selected Acupoint Queue & Launch Primary Action */}
                <div className="rounded-2xl border border-[#4A3A2A]/14 bg-[#FDFBF7] p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-serif-display text-base font-semibold text-[#231D17]">
                      二、施针顺序与核对
                    </h2>
                    <span className="font-mono tabular-nums text-xs text-[#65584B]">
                      {selectedIds.length} / {maxPicks} 穴
                    </span>
                  </div>

                  {selectedIds.length === 0 ? (
                    <p className="text-xs leading-relaxed text-[#65584B] py-2">
                      请在铜人图谱上点选穴位（支持先按部位放大再点选），最多选取{' '}
                      {maxPicks} 穴。
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#4A3A2A]/10">
                      {selectedIds.map((id, idx) => {
                        const pt = ACUPOINTS[id];
                        return (
                          <li
                            key={id}
                            className="py-2 flex items-center justify-between gap-2 text-sm"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setFocusedPointId(id);
                                if (pt) setActiveRegion(pt.region);
                              }}
                              className="min-w-0 text-left flex items-baseline gap-2 cursor-pointer hover:text-[#2C6B54]"
                            >
                              <span className="font-mono tabular-nums text-xs font-semibold text-[#65584B]">
                                {idx + 1}.
                              </span>
                              <span className="font-serif-display font-semibold text-[#231D17]">
                                {pt?.name ?? id}
                              </span>
                              <span className="text-xs text-[#65584B] truncate">
                                {pt?.zone} · {pt?.role}
                              </span>
                            </button>

                            {phase === 'SELECTING' && (
                              <button
                                type="button"
                                onClick={() => toggleAcupoint(id)}
                                aria-label={`移除${pt?.name ?? id}`}
                                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#8B7D6E] hover:text-[#943121] hover:bg-[#F9EAE6] transition-colors shrink-0 cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {activeCase && (
                    <p className="text-[11px] leading-relaxed text-[#7A6C5D] pt-2 border-t border-[#4A3A2A]/10">
                      禁忌提示：{activeCase.contraindicationNote}
                    </p>
                  )}

                  {/* Primary Action CTA inside companion panel (Desktop & Phone Preview) */}
                  {phase === 'SELECTING' && (
                    <button
                      type="button"
                      onClick={handleStartNeedling}
                      disabled={selectedIds.length === 0}
                      className="w-full min-h-12 px-5 py-3 rounded-xl bg-[#2C6B54] text-sm sm:text-base font-semibold text-[#FDFBF7] hover:bg-[#235643] disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <span>
                        以「{techMeta.short}」开始施针（{selectedIds.length}/{maxPicks}）
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </aside>
            </div>
          </div>
        ) : (
          /* MODE 3: 29-Acupoint Reference Atlas */
          <section aria-label="二十九穴铜人图谱速查" className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#4A3A2A]/14">
              <div>
                <h1 className="font-serif-display text-2xl font-bold text-[#231D17]">
                  二十九穴铜人图谱与禁忌边界
                </h1>
                <p className="text-sm text-[#65584B] mt-1">
                  完整覆盖《中医练习生》v0.3.0 二十九处教学穴位；点击任一穴位可直接带入铜人试手。
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums text-[#65584B]">
                已得气熟穴 {saved.masteredPointIds.length} / 29
              </div>
            </div>

            {/* Search & Region Filter */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-[#8B7D6E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={atlasQuery}
                  onChange={(e) => setAtlasQuery(e.target.value)}
                  placeholder="搜索穴名、经络、部位或主治（如：风池、胃经、膝）"
                  className="w-full min-h-11 pl-10 pr-4 py-2 rounded-xl border border-[#4A3A2A]/18 bg-[#FDFBF7] text-sm text-[#231D17] placeholder:text-[#9A8C7D] focus:border-[#2C6B54] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EDE6D8]/80 overflow-x-auto">
                {BODY_REGIONS.map((region) => {
                  const active = atlasRegion === region.id;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => setAtlasRegion(region.id)}
                      className={`min-h-9 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FDFBF7] text-[#231D17] shadow-xs'
                          : 'text-[#65584B] hover:text-[#231D17]'
                      }`}
                    >
                      {region.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Atlas Cards Grid */}
            {filteredAtlasPoints.length === 0 ? (
              <div className="rounded-2xl border border-[#4A3A2A]/12 bg-[#FDFBF7] p-8 text-center text-sm text-[#65584B]">
                未找到匹配穴位，可清空搜索词后查看全部 29 穴。
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-4 ${
                  isPhoneFrame ? '' : 'sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {filteredAtlasPoints.map((pt) => {
                  const mastered = saved.masteredPointIds.includes(pt.id);
                  return (
                    <article
                      key={pt.id}
                      className="rounded-2xl border border-[#4A3A2A]/14 bg-[#FDFBF7] p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <h2 className="font-serif-display text-lg font-semibold text-[#231D17]">
                            {pt.name}
                          </h2>
                          <span className="text-xs text-[#65584B]">
                            {pt.zone} · {pt.meridian}
                          </span>
                        </div>
                        <p className="text-sm text-[#2C6B54] font-medium">
                          {pt.role}
                        </p>
                        <p className="text-xs leading-relaxed text-[#65584B]">
                          边界：{pt.safetyNote}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-[#4A3A2A]/10 flex items-center justify-between gap-2">
                        <span className="text-xs text-[#7A6C5D]">
                          {mastered ? '已在本机练成得气' : '尚未在试手中得气'}
                        </span>
                        <button
                          type="button"
                          onClick={() => practiceWithPoint(pt.id)}
                          className="inline-flex items-center gap-1 min-h-9 px-3 py-1.5 rounded-lg text-xs font-medium text-[#2C6B54] hover:bg-[#E9F2EE] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>带此穴试手</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Mobile H5 Sticky Thumb-Zone CTA Bar (Only on < lg when selecting acupoints) */}
      {!isPhoneFrame && mode !== 'atlas' && phase === 'SELECTING' && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FDFBF7]/95 backdrop-blur-sm border-t border-[#4A3A2A]/14 px-4 pt-2.5 pb-safe">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#231D17] truncate">
                {techMeta.short} · 已选 {selectedIds.length}/{maxPicks} 穴
              </div>
              <div className="text-[11px] text-[#65584B] truncate">
                {selectedIds.length > 0
                  ? selectedIds.map((id) => ACUPOINTS[id]?.name ?? id).join(' → ')
                  : '在铜人上点选穴位'}
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartNeedling}
              disabled={selectedIds.length === 0}
              className="min-h-11 px-4 py-2 rounded-xl bg-[#2C6B54] text-sm font-semibold text-[#FDFBF7] disabled:opacity-45 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <span>开始施针</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-[#4A3A2A]/12 py-5 px-4 sm:px-6 lg:px-8 text-center text-xs text-[#7A6C5D]">
        《中医练习生》针灸 H5 交互原型 · 病例与取穴仅作教学玩法模拟，不构成任何医疗诊断或治疗建议
      </footer>

      <H5SettingsSheet
        open={settingsOpen}
        settings={settings}
        onUpdate={updateSettings}
        onResetProgress={resetProgress}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
