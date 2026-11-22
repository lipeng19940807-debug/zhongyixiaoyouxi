import type {ReactNode} from 'react';
import {useEffect,useLayoutEffect,useRef,useState,type PropsWithChildren} from 'react';
import {createPortal} from 'react-dom';
import {BookOpen,CaretDown,CaretUp,Compass,HandPointing,X} from '@phosphor-icons/react';
import {BottomSheet} from '../h5';
import {firstVisitLesson,type FirstVisitLesson,type FirstVisitTarget} from './first-visit-lesson';
import type {Game} from './model';
import '../first-visit-guide.css';

type RectBox = {left: number; top: number; width: number; height: number};

function isUsableTarget(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 4 && rect.height > 4;
}

function resolveGuideElement(target: FirstVisitTarget): HTMLElement | null {
  if (document.querySelector('[data-guide-detail-sheet]')) return null;
  const openDialogs = [...document.querySelectorAll('[role="dialog"]')].filter(isUsableTarget);
  if (openDialogs.length > 0) {
    if (!target.dialogSelector) return null;
    const topDialog = openDialogs[openDialogs.length - 1];
    return (
      [...topDialog.querySelectorAll(target.dialogSelector)].find(isUsableTarget) ??
      [...document.querySelectorAll(target.dialogSelector)].find(isUsableTarget) ??
      null
    );
  }
  const root = document.querySelector('.clinic-app') ?? document.body;
  return [...root.querySelectorAll(target.selector)].find(isUsableTarget) ?? null;
}

function GuidePointer({
  target,
  active,
  stepKey,
  reduceMotion,
}: {
  target?: FirstVisitTarget;
  active: boolean;
  stepKey: string;
  reduceMotion: boolean;
}) {
  const [box, setBox] = useState<RectBox | null>(null);
  const scrolledKey = useRef<string>('');

  useLayoutEffect(() => {
    if (!active || !target) {
      setBox(null);
      return;
    }

    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = resolveGuideElement(target);
      if (!el) {
        setBox(null);
        return;
      }
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (scrolledKey.current !== stepKey) {
        scrolledKey.current = stepKey;
        if (r.top < 48 || r.bottom > vh - 16) {
          el.scrollIntoView({block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth'});
        }
      }
      if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) {
        setBox(null);
        return;
      }
      setBox(prev =>
        prev &&
        Math.abs(prev.left - r.left) < 1 &&
        Math.abs(prev.top - r.top) < 1 &&
        Math.abs(prev.width - r.width) < 1 &&
        Math.abs(prev.height - r.height) < 1
          ? prev
          : {left: r.left, top: r.top, width: r.width, height: r.height},
      );
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(measure);
    };

    measure();
    const timer = window.setTimeout(schedule, 60);
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {childList: true, subtree: true, attributes: true});

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      observer.disconnect();
    };
  }, [active, target?.selector, target?.dialogSelector, target?.label, stepKey, reduceMotion]);

  if (!active || !target || !box || typeof document === 'undefined') return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const preferTop =
    target.placement === 'top' ||
    (target.placement !== 'bottom' && box.top + box.height + 54 > vh && box.top > 56);
  const centerX = Math.max(96, Math.min(vw - 96, box.left + box.width / 2));

  return createPortal(
    <div
      className="first-visit-pointer-layer"
      data-reduced-motion={reduceMotion ? 'true' : 'false'}
      aria-hidden="true"
    >
      <div
        className="first-visit-spotlight"
        style={{
          left: box.left - 3,
          top: box.top - 3,
          width: box.width + 6,
          height: box.height + 6,
        }}
      />
      <div
        className={'first-visit-finger ' + (preferTop ? 'is-above' : 'is-below')}
        data-testid="first-visit-pointer"
        style={
          preferTop
            ? {left: centerX, bottom: Math.max(8, vh - box.top + 8)}
            : {left: centerX, top: Math.min(vh - 48, box.top + box.height + 8)}
        }
      >
        <HandPointing size={21} weight="fill" aria-hidden="true" />
        <span>{target.label}</span>
      </div>
    </div>,
    document.body,
  );
}

function GuideDetailSheet({
  lesson,
  open,
  onOpenChange,
  textSize,
  onMute,
}: {
  lesson: FirstVisitLesson;
  open: boolean;
  onOpenChange: (value: boolean) => void;
  textSize: number;
  onMute: () => void;
}) {
  const details = lesson.steps?.length ? lesson.steps : lesson.tips;
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={`首诊引导（第 ${lesson.step}/${lesson.total} 步）· ${lesson.title}`}
    >
      <div
        className="first-visit-sheet"
        data-guide-detail-sheet="true"
        style={{fontSize: (14 * textSize) / 100}}
      >
        <p className="first-visit-sheet-lead">{lesson.hint}</p>
        <div className="first-visit-sheet-action">
          <b>这一步怎么做</b>
          <span>{lesson.action}</span>
        </div>
        {details.length > 0 && (
          <ol>
            {details.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        )}
        <button type="button" className="first-visit-dismiss" onClick={() => onOpenChange(false)}>
          知道了，继续接诊
        </button>
        <button
          type="button"
          className="first-visit-mute"
          onClick={() => {
            onOpenChange(false);
            onMute();
          }}
        >
          本次首诊先隐藏引导（可随时点“首诊引导”重开）
        </button>
      </div>
    </BottomSheet>
  );
}

function ObservationGuide({
  lesson,
  textSize,
  collapsed,
  muted,
  reduceMotion,
  onToggleCollapsed,
  onMute,
  onRestore,
  children,
}: {
  lesson: FirstVisitLesson;
  textSize: number;
  collapsed: boolean;
  muted: boolean;
  reduceMotion: boolean;
  onToggleCollapsed: () => void;
  onMute: () => void;
  onRestore: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function changeOpen(value: boolean) {
    setOpen(value);
    if (!value) requestAnimationFrame(() => trigger.current?.focus({preventScroll: true}));
  }
  const showBar = !muted && !collapsed;

  return (
    <div className={'first-visit-layout' + (showBar ? '' : ' is-single-row')}>
      {showBar && (
        <aside
          className="first-visit-hint first-visit-floating"
          data-testid="first-visit-floating-banner"
          aria-label={`首诊新手教学第 ${lesson.step} 步`}
        >
          <div className="first-visit-floating-copy">
            <div className="first-visit-floating-head">
              <span className="first-visit-badge">
                首诊 {lesson.step}/{lesson.total}
              </span>
              <b>{lesson.title}</b>
            </div>
            <p>{lesson.hint}</p>
          </div>
          <div className="first-visit-floating-actions">
            <button
              type="button"
              className="first-visit-mini-btn"
              onClick={() => changeOpen(true)}
              aria-label="查看本步详细说明"
            >
              详
            </button>
            <button
              type="button"
              className="first-visit-mini-btn"
              onClick={onToggleCollapsed}
              aria-label="收起望诊引导条"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}
      <div className="first-visit-viewport">
        {children}
        <button
          ref={trigger}
          type="button"
          className="first-visit-toggle first-visit-observe"
          data-testid="first-visit-observe-trigger"
          aria-label={`${lesson.title}教学（第 ${lesson.step}/${lesson.total} 步）`}
          aria-haspopup="dialog"
          onClick={() => {
            if (muted) onRestore();
            changeOpen(true);
          }}
        >
          <Compass size={17} aria-hidden="true" />
          <span>引导</span>
        </button>
      </div>
      <GuidePointer
        target={lesson.guideTarget}
        active={!muted && !open}
        stepKey={`${lesson.id}:${lesson.guideTarget?.selector ?? ''}:${lesson.guideTarget?.label ?? ''}`}
        reduceMotion={reduceMotion}
      />
      <GuideDetailSheet
        lesson={lesson}
        open={open}
        onOpenChange={changeOpen}
        textSize={textSize}
        onMute={onMute}
      />
    </div>
  );
}

export default function FirstVisitGuide({game, children}: PropsWithChildren<{game: Game}>) {
  const [collapsedStep, setCollapsedStep] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const lesson = firstVisitLesson(game);

  useEffect(() => {
    setDetailOpen(false);
  }, [lesson?.id]);

  if (!lesson) return <>{children}</>;

  const collapsed = collapsedStep === lesson.step;
  const toggleCollapsed = () => setCollapsedStep(collapsed ? null : lesson.step);

  if (lesson.mode === 'floating') {
    return (
      <ObservationGuide
        lesson={lesson}
        textSize={game.settings.largeText}
        collapsed={collapsed}
        muted={muted}
        reduceMotion={game.settings.reduceMotion}
        onToggleCollapsed={toggleCollapsed}
        onMute={() => setMuted(true)}
        onRestore={() => {
          setMuted(false);
          setCollapsedStep(null);
        }}
      >
        {children}
      </ObservationGuide>
    );
  }

  if (muted) {
    return (
      <>
        {children}
        <button
          type="button"
          className="first-visit-restore-pill"
          data-testid="first-visit-restore"
          onClick={() => {
            setMuted(false);
            setCollapsedStep(null);
          }}
        >
          <Compass size={16} aria-hidden="true" />
          <span>首诊指引 {lesson.step}/{lesson.total}</span>
        </button>
      </>
    );
  }

  return (
    <div className="first-visit-layout">
      <aside
        className={'first-visit-hint' + (collapsed ? ' is-collapsed' : '')}
        data-testid="first-visit-banner"
        data-step={lesson.step}
        aria-label="首诊新手教学"
      >
        <div className="first-visit-copy">
          <div className="first-visit-head">
            <span className="first-visit-badge">
              首诊 {lesson.step}/{lesson.total}
            </span>
            <b>{lesson.title}</b>
          </div>
          {!collapsed && <p id="first-visit-hint-copy">{lesson.hint}</p>}
        </div>
        <div className="first-visit-controls">
          <button
            type="button"
            className="first-visit-toggle first-visit-detail-btn"
            aria-label="查看本步详细指引"
            aria-haspopup="dialog"
            onClick={() => setDetailOpen(true)}
          >
            <BookOpen size={15} aria-hidden="true" />
            <span>详情</span>
          </button>
          <button
            type="button"
            className="first-visit-toggle"
            aria-controls="first-visit-hint-copy"
            aria-expanded={!collapsed}
            onClick={toggleCollapsed}
          >
            {collapsed ? (
              <>
                <CaretDown size={14} aria-hidden="true" />
                <span>展开</span>
              </>
            ) : (
              <>
                <CaretUp size={14} aria-hidden="true" />
                <span>收起</span>
              </>
            )}
          </button>
        </div>
      </aside>
      <div className="first-visit-viewport">{children}</div>
      <GuidePointer
        target={lesson.guideTarget}
        active={!muted && !detailOpen}
        stepKey={`${lesson.id}:${lesson.guideTarget?.selector ?? ''}:${lesson.guideTarget?.label ?? ''}`}
        reduceMotion={game.settings.reduceMotion}
      />
      <GuideDetailSheet
        lesson={lesson}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        textSize={game.settings.largeText}
        onMute={() => setMuted(true)}
      />
    </div>
  );
}
