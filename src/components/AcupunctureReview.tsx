import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  NEEDLE_TECHNIQUES,
  type AcupunctureCase,
} from '../data/acupunctureData';
import type {AcupunctureReviewReport} from '../engine/needleScoring';

interface AcupunctureReviewProps {
  report: AcupunctureReviewReport;
  clinicalCase: AcupunctureCase | null;
  onRetryNeedling: () => void;
  onAdjustSelection: () => void;
  onNextCase?: () => void;
}

export function AcupunctureReview({
  report,
  clinicalCase,
  onRetryNeedling,
  onAdjustSelection,
  onNextCase,
}: AcupunctureReviewProps) {
  const techMeta = NEEDLE_TECHNIQUES[report.technique];

  const tierStyle =
    report.efficacyTier === '经络通畅'
      ? {
          icon: <CheckCircle2 className="w-5 h-5 text-[#2C6B54]" />,
          textClass: 'text-[#215441]',
          bgClass: 'bg-[#E9F2EE]',
          borderClass: 'border-[#2C6B54]/30',
        }
      : report.efficacyTier === '局部松缓'
        ? {
            icon: <Compass className="w-5 h-5 text-[#B87B1E]" />,
            textClass: 'text-[#8C5B12]',
            bgClass: 'bg-[#F8F0DF]',
            borderClass: 'border-[#B87B1E]/30',
          }
        : {
            icon: <AlertTriangle className="w-5 h-5 text-[#B53D2A]" />,
            textClass: 'text-[#943121]',
            bgClass: 'bg-[#F9EAE6]',
            borderClass: 'border-[#B53D2A]/30',
          };

  return (
    <div className="flex flex-col h-full justify-between gap-5">
      <div className="space-y-5">
        {/* Efficacy Outcome Header */}
        <div
          className={`rounded-2xl border ${tierStyle.borderClass} ${tierStyle.bgClass} p-5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {tierStyle.icon}
              <div>
                <p className="text-xs text-[#65584B]">
                  {clinicalCase
                    ? `${clinicalCase.patientName} · 针灸结案判定`
                    : '铜人试手 · 手感复盘'}
                </p>
                <h2
                  className={`font-serif-display text-2xl font-bold ${tierStyle.textClass}`}
                >
                  {report.efficacyTier}
                </h2>
              </div>
            </div>

            <div className="text-right">
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#231D17]">
                {report.totalScore}
                <span className="text-sm font-normal text-[#65584B]"> / 30 分</span>
              </div>
              <div className="text-xs text-[#65584B] mt-0.5">
                {report.feeText}
                {clinicalCase && ` · 医德 +${report.virtueDelta}`}
              </div>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[#3A3128]">
            {report.summaryLine}
          </p>
        </div>

        {/* 24 + 6 Structured Score Breakdown */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-[#4A3A2A]/12 bg-[#FDFBF7] p-3.5">
            <div className="text-xs text-[#65584B]">选穴配伍</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#231D17]">
              {report.acupointScore}
              <span className="text-xs font-normal text-[#8B7D6E]"> / 24</span>
            </div>
          </div>
          <div className="rounded-xl border border-[#4A3A2A]/12 bg-[#FDFBF7] p-3.5">
            <div className="text-xs text-[#65584B]">补泻定法</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#231D17]">
              {report.techniqueChoiceScore}
              <span className="text-xs font-normal text-[#8B7D6E]"> / 3</span>
            </div>
          </div>
          <div className="rounded-xl border border-[#4A3A2A]/12 bg-[#FDFBF7] p-3.5">
            <div className="text-xs text-[#65584B]">行针得气</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#231D17]">
              {report.techniqueExecutionScore}
              <span className="text-xs font-normal text-[#8B7D6E]"> / 3</span>
            </div>
          </div>
        </div>

        {/* Technique Rationale */}
        <div className="rounded-xl border border-[#4A3A2A]/12 bg-[#FDFBF7] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#65584B]">
            <span>手法与时机记录 · {techMeta.name}</span>
            <span className="font-mono tabular-nums">
              得气 {report.perfectCount}/{report.pointItems.length} · 均偏{' '}
              {report.averageAbsErrorMs}ms
            </span>
          </div>
          <p className="text-sm leading-relaxed text-[#231D17]">
            {report.techniqueFeedback}
          </p>
        </div>

        {/* Per-Acupoint Breakdown Table */}
        <div className="space-y-2">
          <h3 className="text-xs font-medium text-[#65584B]">逐穴取效与落针时机</h3>
          <div className="divide-y divide-[#4A3A2A]/10 rounded-xl border border-[#4A3A2A]/12 bg-[#FDFBF7]">
            {report.pointItems.map((item) => {
              const attempt = item.attempt;
              return (
                <div
                  key={item.acupointId}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-serif-display font-semibold text-[#231D17]">
                        {item.acupointName}
                      </span>
                      <span className="text-xs text-[#65584B] truncate">
                        {item.meridian}
                      </span>
                    </div>
                    <div className="text-xs text-[#65584B] mt-0.5">
                      {clinicalCase ? item.matchTier : '自由试手穴位'}
                      {attempt && (
                        <>
                          {' · '}
                          <span
                            className={
                              attempt.grade === '正好'
                                ? 'text-[#2C6B54] font-medium'
                                : 'text-[#8C5B12]'
                            }
                          >
                            {attempt.grade}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono tabular-nums text-xs">
                    {clinicalCase && (
                      <div className="font-semibold text-[#231D17]">
                        +{item.pointScore} 分
                      </div>
                    )}
                    {attempt && (
                      <div className="text-[#65584B]">
                        {attempt.signedTimingMs > 0 ? '+' : ''}
                        {attempt.signedTimingMs}ms
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Clinical Reasoning, Missed Points & Safety Boundary */}
        {clinicalCase && (
          <div className="rounded-xl border border-[#4A3A2A]/12 bg-[#F4EFE4] p-4 space-y-2.5 text-xs leading-relaxed text-[#4E4337]">
            <div>
              <span className="font-semibold text-[#231D17]">本例辨证与配伍思路：</span>
              {clinicalCase.clinicalReasoning}
            </div>
            {report.missedPrimaryNames.length > 0 && (
              <div>
                <span className="font-semibold text-[#8C5B12]">可补充的主穴：</span>
                {report.missedPrimaryNames.join('、')}
              </div>
            )}
            <div className="pt-2 border-t border-[#4A3A2A]/12 space-y-1">
              <div>
                <span className="font-semibold text-[#943121]">针刺禁忌边界：</span>
                {clinicalCase.contraindicationNote}
              </div>
              <div className="text-[#7A6C5D]">{clinicalCase.sourceNote}</div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="pt-3 border-t border-[#4A3A2A]/12 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onRetryNeedling}
          className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2.5 rounded-xl border border-[#4A3A2A]/20 bg-[#FDFBF7] text-sm font-medium text-[#231D17] hover:bg-[#EDE6D8]/70 transition-colors whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>原穴复针</span>
        </button>

        <button
          type="button"
          onClick={onAdjustSelection}
          className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2.5 rounded-xl border border-[#4A3A2A]/20 bg-[#FDFBF7] text-sm font-medium text-[#231D17] hover:bg-[#EDE6D8]/70 transition-colors whitespace-nowrap cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>调整选穴</span>
        </button>

        {onNextCase && (
          <button
            type="button"
            onClick={onNextCase}
            className="ml-auto inline-flex items-center justify-center gap-1.5 min-h-11 px-5 py-2.5 rounded-xl bg-[#2C6B54] text-sm font-semibold text-[#FDFBF7] hover:bg-[#235643] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>下一位来访者</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
