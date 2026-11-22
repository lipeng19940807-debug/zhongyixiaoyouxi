import {ArrowLeft,ArrowRight,ArrowCounterClockwise,Check,ClipboardText,Info,Leaf,Lock,Pulse} from '@phosphor-icons/react';
import type {CSSProperties} from 'react';
import {getCase,type Game} from './model';
import {pulseSamplingResult} from './pulse';
import {PULSE_DIMENSIONS,PULSE_RESULT_NOTE,pulseResultView} from './pulse-findings';
import {PULSE_REFERENCE_SCORE} from './pulse';
import PulseWaveform from './PulseWaveform';
import '../pulse-result.css';

const ART=import.meta.env.BASE_URL+'assets/game/';
const CSS_ART=new URL(ART,document.baseURI).href;

type Props={illustrationOnly?:boolean;game:Game;onBack:()=>void;onRetry:()=>void;onRecord:()=>void};

/**
 * Full-screen pulse finding sheet. It is a read-only presentation of the
 * already saved sampling result; retry/record are the only state transitions.
 */
export default function PulseResultScene({game,onBack,onRetry,onRecord,illustrationOnly=false}:Props){
 const draft=game.draft!,clinical=getCase(draft.caseId);
 const sampling=pulseSamplingResult(draft.pulseHits);
 const view=pulseResultView(clinical.pulse.title,sampling.hits);
 const first=draft.diagnosticRun?.pulse?.first;
 const firstScore=first?pulseSamplingResult(first.hits).score:sampling.score;
 const attempts=draft.diagnosticRun?.pulse?.attempts??1;
 const locks=Math.min(3,view.remaining);
 if(illustrationOnly)return <section className="pulse-result-scene" data-testid="story-pulse-result" style={{'--result-paper':`url("${CSS_ART}pulse/paper-background.webp")`,'--result-plaque':`url("${CSS_ART}light3d/title-plaque-v1.webp")`} as CSSProperties}>
  <div className="pulse-result-hero"><img className="pulse-result-hero-art" src={ART+'pulse/wrist-banner.webp'} alt="切脉练习的游戏插画"/><div className="pulse-result-hero-shade" aria-hidden="true"/>
   <header className="pulse-result-header"><button className="pulse-result-icon" type="button" onClick={onBack} aria-label="返回本次接诊"><ArrowLeft size={24}/></button><div className="pulse-result-plaque"><h1>诊脉结果</h1></div><span className="pulse-result-header-space"/><div className="pulse-result-patient"><strong>{clinical.name}</strong><span>初诊</span></div></header>
  </div>
  <div className="pulse-result-scroll"><article className="pulse-result-paper" aria-label="本案的模拟采样"><div className="pulse-result-ornament">模拟采样 · {sampling.hits}/9 段</div>
   <div className="pulse-result-note"><Leaf size={18}/><span>这里记的是游戏落指次数。本例没有可核对的脉象，保留为未采得，不写正常或异常，也不计入后续判断。</span></div>
  </article></div>
  <footer className="pulse-result-actions"><button type="button" className="pulse-result-button secondary" onClick={onRetry}><ArrowCounterClockwise size={20}/><span>再采一次</span></button>
   <button type="button" className="pulse-result-button primary" onClick={onRecord}><ClipboardText size={20}/><span>记下缺口 · 核对依据</span><ArrowRight size={20}/></button></footer>
 </section>;
 return <section className="pulse-result-scene" data-clarity={view.clarity} data-usable={view.usable} data-identified={view.visible.length} data-text-size={game.settings.largeText>100?'large':'normal'} data-testid="pulse-result" style={{'--result-paper':`url("${CSS_ART}pulse/paper-background.webp")`,'--result-plaque':`url("${CSS_ART}light3d/title-plaque-v1.webp")`} as CSSProperties}>
  <div className="pulse-result-hero">
   <img className="pulse-result-hero-art" src={ART+'pulse/wrist-banner.webp'} alt="暖光诊室内，医师正在为患者搭脉"/>
   <div className="pulse-result-hero-shade" aria-hidden="true"/>
   <header className="pulse-result-header">
    <button className="pulse-result-icon" type="button" onClick={onBack} aria-label="返回本次接诊"><ArrowLeft size={24}/></button>
    <div className="pulse-result-plaque"><h1>诊脉结果</h1></div>
    <span className="pulse-result-header-space" aria-hidden="true"/>
   <div className="pulse-result-patient"><strong>{clinical.name}</strong><span>{clinical.initial?'初诊':'复诊'}</span></div>
   </header>
  </div>

  <div className="pulse-result-scroll">
   <article className="pulse-result-paper" aria-label="诊脉结果">
    <section className="pulse-result-block pulse-wave-block" aria-labelledby="pulse-wave-title">
     <div className="pulse-result-ornament" id="pulse-wave-title"><span aria-hidden="true"/>脉象波形<span aria-hidden="true"/></div>
     <div className="pulse-wave-frame"><PulseWaveform caseId={draft.caseId} profile={view.all} clarity={view.clarity} reduceMotion={game.settings.reduceMotion}/></div>
     <div className="pulse-wave-caption"><span className={`pulse-quality-dot q-${view.clarity}`} aria-hidden="true"/><p>本次读到的波形：<b>{view.clarityLabel}</b>。波形为游戏化示意，不是医学测量。</p></div>
    </section>

    <section className="pulse-result-block" aria-labelledby="pulse-found-title">
     <div className="pulse-result-ornament" id="pulse-found-title"><span aria-hidden="true"/>{view.usable?'辨得脉象':'略见脉象 · 待核对'}<span aria-hidden="true"/></div>
     <div className="pulse-found-layout">
      {view.visible.length?<div className="pulse-seal-row">{view.visible.map(item=><div className="pulse-seal" key={item.id} data-dimension={item.id}><span className="pulse-seal-value">{item.value}</span><span className="pulse-seal-label">{item.name}</span>{view.usable?<Check size={15} weight="bold" className="pulse-seal-check"/>:<span className="pulse-seal-check" aria-hidden="true">?</span>}</div>)}</div>:<div className="pulse-found-empty"><Pulse size={25}/><b>本轮未看清明确脉象</b><small>已保留操作记录，脉象不入推荐；可重诊或带缺口继续。</small></div>}
     </div>
     <p className="pulse-found-summary">{view.summary}</p>
     <div className="pulse-eight-progress" aria-label={`八维中${view.usable?'已辨':'待核对'}${view.visible.length}维`}>
      {PULSE_DIMENSIONS.map(item=><span key={item.id} className={view.visible.some(found=>found.id===item.id)?'is-found':''} title={view.visible.some(found=>found.id===item.id)?'已辨':'尚待辨识'} aria-hidden="true"/>)}
      <small>八维 · {view.usable?'已辨':'待核对'} {view.visible.length} / 8</small>
     </div>
    </section>

    <section className="pulse-result-block pulse-locked-block" aria-labelledby="pulse-locked-title">
     <div className="pulse-result-ornament muted" id="pulse-locked-title"><span aria-hidden="true"/>暂未辨明<span aria-hidden="true"/></div>
     <div className="pulse-lock-row">
      {Array.from({length:locks},(_,index)=><div className="pulse-lock" key={index}><Lock size={19}/><span>尚未辨明</span></div>)}
     </div>
     <p className="pulse-locked-note">{view.remaining?`本次还有 ${view.remaining} 维没有形成可读线索；未辨内容不显示数值，也不提前计入推荐。`:'本次已辨明全部可读维度；仍需与望闻问合参。'}</p>
    </section>

    <div className="pulse-result-note"><Leaf size={18} weight="duotone"/><span>{PULSE_RESULT_NOTE}</span></div>

    <details className="pulse-result-evidence">
     <summary><Info size={17}/>本次采样记录 <span>{sampling.score}分 · {sampling.hits}/9段</span></summary>
     <div className="pulse-evidence-grid">
      <div><small>本轮采集</small><b>{sampling.score} 分</b><span>{sampling.usable?'可作辨证参考':'未达 80 分，脉象不入推荐'}</span></div>
      <div><small>首次 / 重诊</small><b>{firstScore} / {sampling.score}</b><span>第 {attempts} 次</span></div>
     </div>
     <p>得分只表示采样完成度，不是脉率或医学准确率。重诊会保留首次表现，不能靠重采刷满分。</p>
     <p>当前门槛：{PULSE_REFERENCE_SCORE} 分及以上才把本例脉象纳入辨证与方剂推荐。</p>
    </details>
   </article>
  </div>

  <footer className="pulse-result-actions">
   <button type="button" className="pulse-result-button secondary" onClick={onRetry}><ArrowCounterClockwise size={20}/><span>重新诊脉</span></button>
   <button type="button" className="pulse-result-button primary" onClick={onRecord}><ClipboardText size={20}/><span>记入病历</span><ArrowRight size={20}/></button>
  </footer>
 </section>;
}
