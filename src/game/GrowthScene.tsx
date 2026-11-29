import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, BookOpen, CaretRight, CheckCircle, Gear, Lock, Plant, Scroll, X } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { dismissKeyboard } from '../h5';
import { ACUPUNCTURE_ENABLED, BOOKS, GROWTH } from './content';
import type { LearningEntry } from './learning';
import { availableGrowth, growthReady, level, nextThreshold, type Game } from './model';
import '../growth-scene.css';

export type GrowthIntent = { id: string; expectedAllocation: number };
export type GrowthResult =
  | { kind: 'saved' | 'unchanged' }
  | { kind: 'failed'; message: string }
  | { kind: 'conflict'; points: number | null };

type Props = {
  game: Game;
  onAllocate: (intent: GrowthIntent) => GrowthResult | Promise<GrowthResult>;
  onBack: () => void;
  onSettings: () => void;
  fromSettlement: boolean;
};

type Sheet = { kind: 'records' } | { kind: 'allocation'; intent: GrowthIntent };
const ART = import.meta.env.BASE_URL + 'assets/game/';
const BRANCH_ART: Record<string, string> = {
  diagnosis: 'light3d/book-sand-v1.webp',
  formula: 'light3d/herb-chenpi-v1.webp',
  needle: 'inventory/needle-v1.webp',
  communication: 'light3d/book-indigo-v1.webp',
};
const UNLOCK_PATH: Record<string, string> = {
  diagnosis: '读懂内经选读第 1 节',
  formula: '读懂伤寒入门第 3 节',
  needle: '完成承淡安正式课',
  communication: '读懂精诚专题第 1 节',
};
const BRANCH_HINT: Record<string, string> = {
  diagnosis: '对照病案的前后变化',
  formula: '有依据地调整药味',
  needle: '逐点对照依据与落点',
  communication: '整理顾虑与待核对事项',
};
const BRANCH_DETAIL: Record<string, string> = {
  diagnosis: '在病案中对照症状出现的时点与前后变化。',
  formula: '比较药味在方中的分工，按本次依据考虑加减。',
  needle: '把每个目标的选择依据与实际落点放在一起回顾。',
  communication: '整理患者顾虑、已有线索和下一次待核对的事项。',
};
const CURRENCY = { insight: '感悟', virtue: '医德', experience: '经验' } as const;
const CHAPTERS = new Map(BOOKS.flatMap(book => book.units.map((unit, i) => [book.id + '-' + i, { book: book.short, title: unit.title }] as const)));
const HISTORY_KEY = 'clinicGrowthSheet';

function entryTitle(entry: LearningEntry) {
  const chapter = entry.source === 'reading' ? CHAPTERS.get(entry.ref) : undefined;
  if (chapter && entry.id === 'read-xp:' + entry.ref && entry.title === '读懂 ' + chapter.title) return '读懂 · ' + chapter.title;
  if (chapter && entry.id === 'read-cost:' + entry.ref && entry.title === `研读 ${chapter.book} · ${chapter.title}`) return '研读 · ' + chapter.title;
  return entry.title;
}

function BranchArt({ id }: { id: string }) {
  return <span className="growth-emblem" aria-hidden="true"><img alt="" draggable={false} src={ART + BRANCH_ART[id]} /></span>;
}

function LearningRecords({ entries }: { entries: LearningEntry[] }) {
  const byDay = new Map<number, LearningEntry[]>();
  for (const entry of entries) {
    const group = byDay.get(entry.day);
    if (group) group.push(entry);
    else byDay.set(entry.day, [entry]);
  }
  return <div className="growth-sheet-scroll growth-records" aria-label="学习流水" tabIndex={0}>
    {byDay.size === 0 ? <div className="growth-records-empty"><Scroll size={32} aria-hidden="true" /><h3>还没有学习记录</h3><p>完成一次接诊或研读，新的学习收支会记在这里。</p></div> :
      Array.from(byDay).sort(([a], [b]) => b - a).map(([day, group]) => <section className="growth-record-day" key={day}>
        <h3><span>第 {day} 日</span></h3>
        <ul>{group.map(entry => <li key={entry.id}>
          <span className="growth-entry-title">{entryTitle(entry)}</span>
          <b className="growth-entry-amount" data-income={entry.amount > 0}>{entry.amount < 0 ? '−' : entry.amount > 0 ? '+' : ''}{Math.abs(entry.amount)} {CURRENCY[entry.currency]}</b>
        </li>)}</ul>
      </section>)}
  </div>;
}

export default function GrowthScene({ game, onAllocate, onBack, onSettings, fromSettlement }: Props) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [result, setResult] = useState<GrowthResult | null>(null);
  const [conflict, setConflict] = useState<{ points: number | null } | null>(null);
  const [receipt, setReceipt] = useState('');
  const activeSheet = useRef<Sheet | null>(null);
  const historyEntry = useRef<string | null>(null);
  const submitting = useRef(false);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const scene = useRef<HTMLElement>(null);
  const scroll = useRef<HTMLElement>(null);
  const scrollTop = useRef(0);
  const sheetTitle = useRef<HTMLHeadingElement>(null);
  const confirmBody = useRef<HTMLDivElement>(null);
  const rank = level(game);
  const needed = nextThreshold(game) - game.xp;
  // The current level spans the same 80, 120, 160… thresholds as level().
  const levelWidth = 80 + 40 * (rank - 1);
  const points = Math.max(0, availableGrowth(game));
  const entries = game.learning?.entries.slice(0, 15) ?? [];
  const branch = sheet?.kind === 'allocation' ? GROWTH.find(item => item.id === sheet.intent.id) : undefined;
  const canSubmit = sheet?.kind === 'allocation' && !!branch && result?.kind !== 'conflict' && result?.kind !== 'unchanged' &&
    sheet.intent.expectedAllocation === game.allocations.length && growthReady(game, branch.id) && points > 0;

  useEffect(() => {
    const frame = scene.current?.closest('.game-safe-frame');
    const preventNativeMenu = (event: Event) => event.preventDefault();
    const events = ['contextmenu', 'selectstart', 'dragstart'];
    events.forEach(event => frame?.addEventListener(event, preventNativeMenu));
    return () => events.forEach(event => frame?.removeEventListener(event, preventNativeMenu));
  }, []);

  useEffect(() => {
    if (!receipt) return;
    const timer = window.setTimeout(() => setReceipt(''), 4200);
    return () => window.clearTimeout(timer);
  }, [receipt]);

  useEffect(() => {
    function onBack() {
      if (historyEntry.current === null || window.history.state?.[HISTORY_KEY] === historyEntry.current) return;
      historyEntry.current = null;
      if (activeSheet.current) {
        activeSheet.current = null;
        setSheet(null);
      }
    }
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  function openSheet(next: Sheet, trigger: HTMLButtonElement) {
    if (activeSheet.current || historyEntry.current !== null) return;
    dismissKeyboard();
    returnFocus.current = trigger;
    scrollTop.current = scroll.current?.scrollTop ?? 0;
    // A same-URL history entry lets browser Back dismiss just this layer.
    try {
      const token = String(performance.now());
      window.history.pushState({ ...window.history.state, [HISTORY_KEY]: token }, '');
      historyEntry.current = token;
    } catch { /* Close and Escape still work in a host that disallows pushState. */ }
    setReceipt('');
    setResult(null);
    activeSheet.current = next;
    setSheet(next);
  }

  function closeSheet() {
    if (!activeSheet.current) return;
    activeSheet.current = null;
    setSheet(null);
    if (historyEntry.current !== null && window.history.state?.[HISTORY_KEY] === historyEntry.current) window.history.back();
    else historyEntry.current = null;
  }

  async function confirmAllocation() {
    const current = activeSheet.current;
    if (current?.kind !== 'allocation' || !branch || !canSubmit || submitting.current) return;
    submitting.current = true;
    try {
      const outcome = await onAllocate(current.intent);
      if (outcome.kind === 'saved') {
        closeSheet();
        setReceipt('已记录：' + branch.name.split('：').at(-1));
      } else {
        if (confirmBody.current) confirmBody.current.scrollTop = 0;
        if (outcome.kind === 'conflict') {
          setConflict(outcome);
          sheetTitle.current?.focus({ preventScroll: true });
        }
        setResult(outcome);
      }
    } finally {
      submitting.current = false;
    }
  }

  const problem = result?.kind === 'conflict' ?
    '另一页面已更新医馆，当前页未扣点。重新打开游戏可核对最新进度。' : sheet?.kind === 'allocation' && branch ?
    !growthReady(game, branch.id) ? '这项知识尚未解锁，请返回选择。' :
      points <= 0 ? '目前没有可分配的成长点，请返回查看。' :
        result?.kind === 'unchanged' || sheet.intent.expectedAllocation !== game.allocations.length ? '分配状态已变化，请返回后重新选择。' :
          result?.kind === 'failed' ? result.message : '' : '';
  const shownPoints = result?.kind === 'conflict' ? result.points : points;
  const summaryPoints = conflict ? conflict.points : points;

  return <>
    <section className="growth-scene" ref={scene}>
      <div className="growth-window" aria-hidden="true"><img src={ART + 'light3d/study-room-v2.webp'} alt="" draggable={false} /></div>
      <header className="growth-header">
        <button type="button" className="growth-icon-button growth-back" aria-label="返回上一页" onClick={onBack}><ArrowLeft size={24} aria-hidden="true" /></button>
        <h1 id="growth-title">医术成长</h1>
        <button type="button" className="growth-icon-button" aria-label="操作设置" onClick={onSettings}><Gear size={25} aria-hidden="true" /></button>
      </header>
      <main ref={scroll} className="growth-scroll" aria-labelledby="growth-title">
        <div className="growth-paper">
          <section className="growth-summary" aria-label="医术等级、成长点与经验">
            <div className="growth-summary-line">
              <h2>医术 <b>{rank}</b> 级</h2>
              <span className="growth-points">{conflict ? '最新可分配' : '可分配'} {summaryPoints === null ? '待核对' : <><b>{summaryPoints}</b> 点</>}</span>
            </div>
            <div className="growth-experience"><span>本级经验</span><b>{levelWidth - needed} / {levelWidth}</b></div>
            <progress className="growth-progress" aria-label="本级经验" value={levelWidth - needed} max={levelWidth} />
          </section>

          <section className="growth-group" aria-labelledby="growth-choices">
            <h2 className="growth-rule-title" id="growth-choices"><Plant size={19} aria-hidden="true" />选择成长</h2>
            {(() => {
              const visibleGrowth = ACUPUNCTURE_ENABLED ? GROWTH : GROWTH.filter(item => item.id !== 'needle');
              return <>
                {conflict ? <p className="growth-choice-note">另一页面已更新医馆。本页保留原记录，请重新打开游戏核对最新进度。</p> :
                  points === 0 ? <p className="growth-choice-note">暂无可分配点数，距 {rank + 1} 级还差 <b>{needed}</b> 经验。</p> :
                  !visibleGrowth.some(item => growthReady(game, item.id)) && <p className="growth-choice-note">已有成长点。先回「研习」，读懂相关章节来解锁方向。</p>}
                <ul className="growth-choices">
                  {visibleGrowth.map(item => {
                const unlocked = growthReady(game, item.id);
                const count = game.allocations.filter(id => id === item.id).length;
                const available = !conflict && unlocked && points > 0;
                return <li key={item.id}>
                  <button type="button" className="growth-choice" data-available={available} data-new={available && !count} data-locked={!unlocked}
                    aria-disabled={!available || undefined} aria-haspopup={available ? 'dialog' : undefined} tabIndex={available ? 0 : -1}
                    onClick={available ? event => openSheet({ kind: 'allocation', intent: { id: item.id, expectedAllocation: game.allocations.length } }, event.currentTarget) : undefined}>
                    <BranchArt id={item.id} />
                    <span className="growth-choice-copy"><strong>{item.name.replace('：', ' · ')}</strong><span>{unlocked ? BRANCH_HINT[item.id] : UNLOCK_PATH[item.id] + '可解锁'}</span></span>
                    <span className="growth-choice-badges">
                      {count > 0 && <span>已选 {count} 次</span>}
                      {!unlocked ? <span><Lock size={14} weight="fill" aria-hidden="true" />未解锁</span> :
                        !count && <span>{available ? '可选择' : conflict ? '待核对' : '待分配'}</span>}
                    </span>
                    {available && <CaretRight className="growth-choice-arrow" size={17} weight="bold" aria-hidden="true" />}
                  </button>
                </li>;
              })}
            </ul></>;
            })()}
          </section>

          <section className="growth-group" aria-labelledby="growth-resources">
            <h2 className="growth-rule-title" id="growth-resources"><Plant size={19} aria-hidden="true" />学习资源</h2>
            <div className="growth-resources">
              <div><span className="growth-resource-icon" aria-hidden="true"><BookOpen size={25} weight="duotone" /></span><span><b>感悟 {game.learning?.insight ?? 0}</b><span>接诊后积累，<wbr />用于开启经典章节</span></span></div>
              <div><span className="growth-resource-icon" aria-hidden="true"><Plant size={25} weight="duotone" /></span><span><b>医德 {game.learning?.virtue ?? 0}</b><span>随复诊核对积累，<wbr />用于正式拜师</span></span></div>
            </div>
            <button type="button" className="growth-records-button" aria-haspopup="dialog" onClick={event => openSheet({ kind: 'records' }, event.currentTarget)}>
              <Scroll size={24} weight="duotone" aria-hidden="true" /><strong>最近学习记录</strong><span>查看</span><CaretRight size={17} weight="bold" aria-hidden="true" />
            </button>
            <p className="growth-learning-note">首次读懂一节经典 +50 经验，首次读完一篇名医故事 +20 经验。回顾不重复获得。</p>
          </section>
          {fromSettlement && <button className="growth-postpone" type="button" onClick={onBack}>稍后决定 · 返回本次结案</button>}
        </div>
      </main>
      <div className="growth-receipt" role="status" aria-live="polite">{receipt && <span><CheckCircle size={20} weight="fill" aria-hidden="true" />{receipt}</span>}</div>
    </section>

    {sheet && <Dialog.Root open onOpenChange={open => { if (!open) closeSheet(); }}>
      <Dialog.Overlay className="growth-overlay">
        <Dialog.Content className={'growth-sheet growth-sheet--' + sheet.kind}
          onOpenAutoFocus={event => { event.preventDefault(); sheetTitle.current?.focus({ preventScroll: true }); }}
          onCloseAutoFocus={event => {
            event.preventDefault();
            if (scroll.current) scroll.current.scrollTop = scrollTop.current;
            returnFocus.current?.focus({ preventScroll: true });
          }}>
          <header className="growth-sheet-header">
            <Dialog.Title ref={sheetTitle} tabIndex={-1}>{sheet.kind === 'records' ? '学习记录' : '确认成长'}</Dialog.Title>
            <Dialog.Close asChild><button type="button" className="growth-icon-button" aria-label={sheet.kind === 'records' ? '关闭学习记录' : '关闭成长确认'}><X size={25} aria-hidden="true" /></button></Dialog.Close>
            {sheet.kind === 'records' && <Dialog.Description>{entries.length ? `最近 ${entries.length} 条 · 按游戏日` : '按游戏日记录学习收支'}</Dialog.Description>}
          </header>
          {sheet.kind === 'records' ? <LearningRecords entries={entries} /> : branch && <>
            <div className="growth-sheet-scroll growth-confirm-body" ref={confirmBody}>
              {problem && <p className="growth-problem" role="alert">{problem}</p>}
              <div className="growth-confirm-branch"><BranchArt id={branch.id} /><div><h3>{branch.name.replace('：', ' · ')}</h3><Dialog.Description>{BRANCH_DETAIL[branch.id]}</Dialog.Description></div></div>
              <div className="growth-balance" aria-live="polite"><span>{result?.kind === 'conflict' ? '最新存档可用点数' : '可用成长点'}</span><b>{shownPoints === null ? '待核对' : canSubmit ? `${shownPoints} → ${shownPoints - 1}` : shownPoints}</b></div>
              <p className="growth-confirm-note">只使用 1 点成长，经验、感悟、医德和铜钱保持不变。</p>
            </div>
            <footer className="growth-sheet-actions">
              <Dialog.Close asChild><button type="button" className="growth-cancel">返回选择</button></Dialog.Close>
              <button type="button" className="growth-confirm" disabled={!canSubmit} onClick={event => { if (event.detail <= 1) confirmAllocation(); }}>{result?.kind === 'failed' ? '重试保存' : '确认分配'}</button>
            </footer>
          </>}
        </Dialog.Content>
      </Dialog.Overlay>
    </Dialog.Root>}
  </>;
}
