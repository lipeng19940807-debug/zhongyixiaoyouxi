import React, {useEffect, useMemo, useRef, useState} from 'react';
import {RotateCcw, ZoomIn} from 'lucide-react';
import {
  ACUPOINTS,
  ACUPOINT_LIST,
  BODY_REGIONS,
  MERIDIAN_GROUPS,
  type AcupointGuide,
  type BodyRegionId,
} from '../data/acupunctureData';

interface CopperFigureProps {
  selectedIds: string[];
  maxPicks: number;
  activeRegion: BodyRegionId;
  onRegionChange: (region: BodyRegionId) => void;
  activeMeridian: string;
  onMeridianChange: (meridian: string) => void;
  focusedPointId: string | null;
  onFocusPoint: (id: string) => void;
  onTogglePoint: (id: string) => void;
  hintPointIds?: string[];
  masteredIds?: string[];
  accentHex: string;
  limitNotice: string | null;
}

function parseViewBox(vb: string): [number, number, number, number] {
  const parts = vb.split(' ').map(Number);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 100, parts[3] || 80];
}

export function CopperFigure({
  selectedIds,
  maxPicks,
  activeRegion,
  onRegionChange,
  activeMeridian,
  onMeridianChange,
  focusedPointId,
  onFocusPoint,
  onTogglePoint,
  hintPointIds = [],
  masteredIds = [],
  accentHex,
  limitNotice,
}: CopperFigureProps) {
  const targetRegion =
    BODY_REGIONS.find((r) => r.id === activeRegion) ?? BODY_REGIONS[0];

  // Smoothly interpolate SVG viewBox for fluid H5 region magnification
  const [animatedVb, setAnimatedVb] = useState<[number, number, number, number]>(() =>
    parseViewBox(targetRegion.viewBox),
  );
  const currentVbRef = useRef<[number, number, number, number]>(animatedVb);

  useEffect(() => {
    const target = parseViewBox(targetRegion.viewBox);
    const start = [...currentVbRef.current] as [number, number, number, number];
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      currentVbRef.current = target;
      setAnimatedVb(target);
      return;
    }

    const duration = 260;
    const t0 = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      // Cubic ease-out
      const ease = 1 - Math.pow(1 - p, 3);
      const next: [number, number, number, number] = [
        start[0] + (target[0] - start[0]) * ease,
        start[1] + (target[1] - start[1]) * ease,
        start[2] + (target[2] - start[2]) * ease,
        start[3] + (target[3] - start[3]) * ease,
      ];
      currentVbRef.current = next;
      setAnimatedVb(next);
      if (p < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [targetRegion.viewBox]);

  const hintSet = useMemo(() => new Set(hintPointIds), [hintPointIds]);
  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);
  const isZoomed = activeRegion !== 'all';

  const visiblePoints = useMemo(() => {
    return ACUPOINT_LIST.filter((pt) => {
      const meridianMatch =
        activeMeridian === '全部经络' || pt.meridian === activeMeridian;
      return meridianMatch;
    });
  }, [activeMeridian]);

  const meridianPolylines = useMemo(() => {
    return MERIDIAN_GROUPS.filter(
      (g) => activeMeridian === '全部经络' || g.name === activeMeridian,
    ).map((group) => {
      const coords = group.pointIds
        .map((id) => ACUPOINTS[id])
        .filter((p): p is AcupointGuide => Boolean(p))
        .map((p) => `${p.x},${p.y}`)
        .join(' ');
      return {
        name: group.name,
        coords,
        highlighted: activeMeridian === group.name,
      };
    });
  }, [activeMeridian]);

  const focusedPoint = focusedPointId ? ACUPOINTS[focusedPointId] : null;
  const viewBoxStr = animatedVb.map((v) => v.toFixed(2)).join(' ');
  // Keep markers & labels optically crisp regardless of zoom level
  const zoomScale = animatedVb[2] / 100;
  const baseRadius = isZoomed ? 1.55 : 1.75;
  const hitRadius = Math.max(3.1, 4.4 * zoomScale);

  return (
    <div className="flex flex-col h-full">
      {/* Top Region Zoom Bar (Touch-friendly segmented controls) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#4A3A2A]/12">
        <div
          role="tablist"
          aria-label="铜人分区缩放"
          className="flex items-center gap-1 p-1 rounded-xl bg-[#EDE6D8]/85 overflow-x-auto max-w-full"
        >
          {BODY_REGIONS.map((region) => {
            const active = activeRegion === region.id;
            return (
              <button
                key={region.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onRegionChange(region.id)}
                className={`min-h-10 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2C6B54] ${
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

        {/* Meridian Filter */}
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="meridian-select" className="sr-only">
            按经络筛选
          </label>
          <select
            id="meridian-select"
            value={activeMeridian}
            onChange={(e) => onMeridianChange(e.target.value)}
            className="min-h-10 rounded-lg border border-[#4A3A2A]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs sm:text-sm text-[#231D17] focus:border-[#2C6B54] focus:outline-none cursor-pointer"
          >
            <option value="全部经络">全部经络（29穴）</option>
            {MERIDIAN_GROUPS.map((group) => (
              <option key={group.name} value={group.name}>
                {group.name}（{group.pointIds.length}）
              </option>
            ))}
          </select>

          {isZoomed && (
            <button
              type="button"
              onClick={() => onRegionChange('all')}
              aria-label="重置全身视角"
              className="inline-flex items-center justify-center min-h-10 min-w-10 rounded-lg border border-[#4A3A2A]/18 bg-[#FDFBF7] text-[#65584B] hover:text-[#231D17] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Bronze Copper Figure Stage */}
      <div className="relative mt-3 flex-1 min-h-[370px] sm:min-h-[430px] rounded-2xl border border-[#4A3A2A]/14 bg-gradient-to-b from-[#F4EEE1] via-[#EFE7D6] to-[#E9DFC9] overflow-hidden select-none">
        {/* Subtle top-left orientation caption (unboxed text) */}
        <div className="pointer-events-none absolute top-3 left-4 z-10 flex items-center gap-2 text-xs text-[#65584B]">
          <span>{targetRegion.label}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            已选 {selectedIds.length}/{maxPicks}
          </span>
        </div>

        {/* Quick zoom cue when in full view */}
        {!isZoomed && (
          <div className="pointer-events-none absolute top-3 right-4 z-10 hidden sm:flex items-center gap-1.5 text-xs text-[#65584B]">
            <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            <span>点上方部位可放大密穴</span>
          </div>
        )}

        <svg
          viewBox={viewBoxStr}
          className="w-full h-full min-h-[370px] sm:min-h-[430px] touch-manipulation"
          role="group"
          aria-label="二十九穴铜人经络图"
        >
          <defs>
            <linearGradient id="bronzeBody" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D6C6A9" />
              <stop offset="48%" stopColor="#BFA882" />
              <stop offset="100%" stopColor="#9A8360" />
            </linearGradient>
            <radialGradient id="bronzeHighlight" cx="44%" cy="30%" r="60%">
              <stop offset="0%" stopColor="#EFE5D0" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#8C7350" stopOpacity="0" />
            </radialGradient>
            <filter id="softGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="0.9" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle scholarly grid hairlines */}
          <g stroke="#7A6548" strokeOpacity="0.09" strokeWidth="0.25">
            <line x1="50" y1="10" x2="50" y2="85" strokeDasharray="1.2 1.4" />
            <line x1="20" y1="28.5" x2="80" y2="28.5" />
            <line x1="20" y1="55.5" x2="80" y2="55.5" />
            <line x1="20" y1="61.2" x2="80" y2="61.2" />
          </g>

          {/* Anatomical Bronze Copper Figure Silhouette calibrated to exact ACUPOINTS (x, y) */}
          <g>
            {/* Head & Hair Bun */}
            <ellipse
              cx="50"
              cy="12.2"
              rx="2.3"
              ry="1.4"
              fill="url(#bronzeBody)"
              stroke="#7E6747"
              strokeWidth="0.35"
            />
            <ellipse
              cx="50"
              cy="18.6"
              rx="5.4"
              ry="6.1"
              fill="url(#bronzeBody)"
              stroke="#7E6747"
              strokeWidth="0.4"
            />
            {/* Neck */}
            <path
              d="M46.9 23.6 L46.4 26.8 L53.6 26.8 L53.1 23.6 Z"
              fill="url(#bronzeBody)"
              stroke="#7E6747"
              strokeWidth="0.35"
            />
            {/* Torso, Shoulders, Outstretched Arms & Hands */}
            <path
              d="
                M46.4 26.6
                C41 26.8, 35.8 27.2, 33.4 29.4
                C31.5 31.3, 30.8 36.2, 30.2 41.2
                C29.6 45.4, 28.6 48.8, 28.0 51.6
                C27.6 53.6, 29.3 54.6, 30.8 53.8
                C31.8 53.2, 32.3 50.6, 33.2 47.2
                C34.2 43.2, 35.5 38.6, 37.6 34.4
                L38.8 35.0
                L39.6 46.8
                C39.8 50.2, 39.2 52.8, 39.2 55.2
                L60.8 55.2
                C60.8 52.8, 60.2 50.2, 60.4 46.8
                L61.2 35.0
                L62.4 34.4
                C64.5 38.6, 65.8 43.2, 66.8 47.2
                C67.7 50.6, 68.2 53.2, 69.2 53.8
                C70.7 54.6, 72.4 53.6, 72.0 51.6
                C71.4 48.8, 70.4 45.4, 69.8 41.2
                C69.2 36.2, 68.5 31.3, 66.6 29.4
                C64.2 27.2, 59 26.8, 53.6 26.6
                Z
              "
              fill="url(#bronzeBody)"
              stroke="#7E6747"
              strokeWidth="0.4"
              strokeLinejoin="round"
            />
            {/* Pelvis & Both Legs down to Ankles/Feet */}
            <path
              d="
                M39.2 54.8
                C39.2 58.6, 39.6 61.8, 39.6 64.5
                C39.5 68.6, 39.2 72.4, 39.0 76.2
                C38.8 78.2, 37.6 79.4, 38.2 80.5
                C39.2 81.4, 43.6 81.2, 44.4 79.5
                C44.9 78.2, 44.8 74.6, 45.4 70.2
                C46.0 65.8, 46.8 62.6, 48.4 59.0
                L50.0 57.6
                L51.6 59.0
                C53.2 62.6, 54.0 65.8, 54.6 70.2
                C55.2 74.6, 55.1 78.2, 55.6 79.5
                C56.4 81.2, 60.8 81.4, 61.8 80.5
                C62.4 79.4, 61.2 78.2, 61.0 76.2
                C60.8 72.4, 60.5 68.6, 60.4 64.5
                C60.4 61.8, 60.8 58.6, 60.8 54.8
                Z
              "
              fill="url(#bronzeBody)"
              stroke="#7E6747"
              strokeWidth="0.4"
              strokeLinejoin="round"
            />
            {/* Subtle bronze sculptural sheen & anatomical markings */}
            <ellipse cx="50" cy="40" rx="11" ry="13" fill="url(#bronzeHighlight)" />
            <g stroke="#7C6445" strokeOpacity="0.3" strokeWidth="0.28" fill="none">
              <path d="M43 30.8 Q50 32.5 57 30.8" />
              <path d="M45 36.2 Q50 37.6 55 36.2" />
              <circle cx="50" cy="46.2" r="0.7" />
              <path d="M41.2 61.0 Q44 62.2 46.5 61.0" />
              <path d="M53.5 61.0 Q56 62.2 58.8 61.0" />
            </g>
          </g>

          {/* Meridian connecting lines */}
          <g fill="none">
            {meridianPolylines.map((line) => (
              <polyline
                key={line.name}
                points={line.coords}
                stroke={line.highlighted ? accentHex : '#5E4B35'}
                strokeOpacity={line.highlighted ? 0.65 : 0.16}
                strokeWidth={line.highlighted ? 0.55 : 0.28}
                strokeDasharray={line.highlighted ? 'none' : '0.9 1.1'}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* Interactive 29 Acupoint Nodes */}
          {visiblePoints.map((pt) => {
            const selectedIdx = selectedIds.indexOf(pt.id);
            const isSelected = selectedIdx !== -1;
            const isFocused = focusedPointId === pt.id;
            const isHint = hintSet.has(pt.id);
            const isMastered = masteredSet.has(pt.id);
            const inActiveRegion =
              activeRegion === 'all' || pt.region === activeRegion;

            const r = isSelected
              ? baseRadius * 1.25 * zoomScale
              : isFocused
                ? baseRadius * 1.1 * zoomScale
                : baseRadius * zoomScale;

            return (
              <g
                key={pt.id}
                role="button"
                tabIndex={0}
                aria-label={`${pt.name}，${pt.meridian}，${isSelected ? `已选第${selectedIdx + 1}穴` : '点击选取'}`}
                aria-pressed={isSelected}
                onClick={() => {
                  onFocusPoint(pt.id);
                  onTogglePoint(pt.id);
                }}
                onMouseEnter={() => onFocusPoint(pt.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onFocusPoint(pt.id);
                    onTogglePoint(pt.id);
                  }
                }}
                style={{cursor: 'pointer', opacity: inActiveRegion ? 1 : 0.35}}
                className="outline-none"
              >
                {/* Invisible generous touch hitbox */}
                <circle cx={pt.x} cy={pt.y} r={hitRadius} fill="transparent" />

                {/* Optional teaching hint ring (only when hints enabled) */}
                {isHint && !isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={r * 1.75}
                    fill="none"
                    stroke={accentHex}
                    strokeOpacity="0.65"
                    strokeWidth={0.45 * zoomScale}
                    strokeDasharray={`${0.9 * zoomScale} ${0.7 * zoomScale}`}
                  />
                )}

                {/* Focus halo */}
                {(isFocused || isSelected) && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={r * 1.55}
                    fill={isSelected ? accentHex : '#2C6B54'}
                    fillOpacity={isSelected ? 0.2 : 0.14}
                  />
                )}

                {/* Primary Acupoint Dot */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={r}
                  fill={
                    isSelected
                      ? accentHex
                      : isMastered
                        ? '#EFE6D1'
                        : '#FDFBF7'
                  }
                  stroke={isSelected ? '#FDFBF7' : isMastered ? '#2C6B54' : '#5E4B35'}
                  strokeWidth={(isSelected ? 0.45 : 0.35) * zoomScale}
                  filter={isSelected ? 'url(#softGlow)' : undefined}
                />

                {/* Sequence Number inside selected acupoint */}
                {isSelected && (
                  <text
                    x={pt.x}
                    y={pt.y + 0.55 * zoomScale}
                    textAnchor="middle"
                    fontSize={1.85 * zoomScale}
                    fontWeight="700"
                    fill="#FDFBF7"
                    className="pointer-events-none select-none font-mono"
                  >
                    {selectedIdx + 1}
                  </text>
                )}

                {/* Acupoint Name Label: always visible when zoomed, selected, or focused */}
                {(isZoomed || isSelected || isFocused || isHint) && (
                  <text
                    x={pt.x + (pt.x > 51 ? r + 0.9 * zoomScale : -(r + 0.9 * zoomScale))}
                    y={pt.y + 0.65 * zoomScale}
                    textAnchor={pt.x > 51 ? 'start' : 'end'}
                    fontSize={(isZoomed ? 2.15 : 2.35) * zoomScale}
                    fontWeight={isSelected || isFocused ? '600' : '500'}
                    fill={isSelected ? '#231D17' : '#3E3328'}
                    paintOrder="stroke"
                    stroke="#F4EEE1"
                    strokeWidth={0.7 * zoomScale}
                    strokeLinejoin="round"
                    className="pointer-events-none select-none"
                  >
                    {pt.name}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Inline selection limit toast inside stage bottom */}
        {limitNotice && (
          <div
            role="status"
            aria-live="polite"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-2 rounded-lg bg-[#231D17] text-[#FDFBF7] text-xs font-medium shadow-sm whitespace-nowrap"
          >
            {limitNotice}
          </div>
        )}
      </div>

      {/* Focused Acupoint Quick Readout Strip (unboxed, clean hairline separator) */}
      <div className="mt-3 pt-3 border-t border-[#4A3A2A]/12 min-h-[76px]">
        {focusedPoint ? (
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="font-serif-display text-base font-semibold text-[#231D17]">
                  {focusedPoint.name}
                </span>
                <span className="text-xs text-[#65584B]">
                  {focusedPoint.zone} · {focusedPoint.meridian}
                </span>
              </div>
              <span className="text-xs text-[#2C6B54] font-medium">
                {focusedPoint.role}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#65584B]">
              刺法与边界：{focusedPoint.safetyNote}
            </p>
          </div>
        ) : (
          <div className="text-xs leading-relaxed text-[#65584B] pt-1">
            {targetRegion.hint}。点击任意穴位可查看归经、功用与安全边界，并加入施针顺序。
          </div>
        )}
      </div>
    </div>
  );
}
