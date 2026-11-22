import {pulseSamplingResult} from './pulse';
import GameImage from './GameImage';
import {ArrowLeft,ArrowRight,BookOpen,CaretDown,Check,Eye,HandPalm} from '@phosphor-icons/react';
import {clinicalCase,DIGEST_RECHECK_CASE,patternById,type FollowupOutcome} from './clinical';
import {getCase,visitTask,type Game} from './model';
import {inquiryProgress} from './dialogue';
import InquiryChoices,{InquiryMeter} from './InquiryChoices';
import '../learning-room.css';
import '../followup-review.css';
const ART=import.meta.env.BASE_URL+'assets/game/';
export default function FollowupReview({game,onChange,onRoute}:{game:Game;onChange:(f:(g:Game)=>Game)=>boolean;onRoute:(r:string,extra?:Partial<Game>)=>void}){
 const d=game.draft!,c=clinicalCase(d.caseId)!,f=c.revisit!,previous=game.visits.find(v=>v.id===d.previousVisitId),previousCase=previous?clinicalCase(previous.caseId):undefined,comparisons=f.comparisons.map(item=>({...item,before:previousCase?.revisit?.comparisons.find(old=>old.label===item.label)?.after??item.before}));
 const progress=inquiryProgress(c.info,d.clues),recorded=progress.requiredRemaining===0;
 const recheck=d.caseId===DIGEST_RECHECK_CASE;
 const prior=patternById(previous?.clinical?.pattern??'');
 const diary=progress.questions.find(q=>q.id==='digest'&&q.recorded);
 const select=(choice:FollowupOutcome)=>onChange(g=>({...g,draft:{...g.draft!,followupOutcome:choice}}));
 return <section className="followup-review followup-paper-screen">
  <header className="followup-header">
   <button className="followup-back" aria-label="暂存复诊并回医馆" onClick={()=>onRoute('home')}><ArrowLeft size={24}/></button>
   <div><h1>患者复诊</h1><p>{c.info.name} · 第{f.round}次复诊</p></div>
  </header>
  <div className="followup-paper">
   <div className="followup-patient">
    <GameImage className="followup-avatar" src={ART+c.info.portrait} alt={c.info.name+'带来复诊记录'} compact retryable={false}/>
    <p className="followup-quote">“{c.info.quote}”</p>
   </div>

   <section className="followup-section followup-comparison" aria-labelledby="followup-comparison-title">
    <div className="followup-section-heading"><span aria-hidden="true">01</span><h2 id="followup-comparison-title">对照上次与本次</h2></div>
    <div className="followup-dates"><span>上次 第{previous?.day??'—'}日 · {previous?getCase(previous.caseId).name:'旧记录'}</span><span>本次 第{game.day}日 · 患者新记录</span></div>
    {recheck&&prior&&<aside className="followup-recheck-note"><h3>初诊判断 · {prior.name}</h3><p>她把初诊之后才记下的饭后变化带来了。对照记录后，你可以保留或修订上次的判断。</p></aside>}
    <div className="followup-comparison-list">{comparisons.map(item=><article className="followup-comparison-item" key={item.label}>
     <h3>{item.label}</h3>
     <div className="followup-comparison-pair"><section className="followup-before"><small>上次</small><p>{item.before}</p></section><section className="followup-current"><small>本次</small><p>{item.after}</p></section></div>
    </article>)}</div>
    {previous?.diagnosticRun&&<details className="followup-prior-record">
     <summary><span><strong>查看上次评分与待核对记录</strong><small>得分 {previous.settlementReport?.total??'未评分'}{previous.diagnosticRun.pulse&&<> · 采脉 {pulseSamplingResult(previous.diagnosticRun.pulse.latest.hits).score}分</>}</small></span><CaretDown size={20}/></summary>
     <div className="followup-prior-content"><p>上次得分 {previous.settlementReport?.total??'未评分'}{previous.settlementReport?.total!=null?' / 100':''} · 本次调整另计，上次得分保留。</p>
      {previous.diagnosticRun.pulse&&<p>上次采脉 {pulseSamplingResult(previous.diagnosticRun.pulse.latest.hits).score}分 · {previous.diagnosticRun.pulse.latest.hits}/9 段{pulseSamplingResult(previous.diagnosticRun.pulse.latest.hits).usable?'，已达参考门槛。':'，未获脉象线索，可重新采脉。'}</p>}
      {(previous.observationMarks??[]).filter(m=>m.status!=='matched').map(m=><p key={m.id}>待核对所见：{m.feature||'暂不确定'}（保留原记录）</p>)}
      <p>依据这次的新表现重新观察、辨证和调整方案，不用把上次的选择改成标准答案。</p>
     </div>
    </details>}
   </section>

   <section className="followup-section followup-inquiry" aria-labelledby="followup-inquiry-title">
    <div className="followup-section-heading"><span aria-hidden="true">02</span><h2 id="followup-inquiry-title">问清本次变化</h2></div>
    <InquiryMeter progress={progress}/>
    <InquiryChoices key={d.id} game={game} progress={progress} update={onChange}/>
    {recheck&&diary&&<section className="followup-diary"><h3>三天饭后记录</h3><p>{diary.answer}</p></section>}
   </section>

   <section className="followup-section followup-judgment" aria-labelledby="followup-judgment-title">
    <div className="followup-section-heading"><span aria-hidden="true">03</span><h2 id="followup-judgment-title">记录你的判断</h2></div>
    <p className="followup-section-note">先记录变化，再继续辨证与安排。本次尚未结算医德。</p>
    <div className="followup-outcomes" role="group" aria-label="本次变化判断">{([['improved','有好转'],['unchanged','未见明显变化'],['uncertain','仍需核实']] as const).map(([id,label])=><button key={id} aria-pressed={d.followupOutcome===id} className={d.followupOutcome===id?'selected':''} onClick={()=>select(id)}><span className="followup-choice-mark" aria-hidden="true">{d.followupOutcome===id&&<Check size={16}/>}</span><span>{label}</span></button>)}</div>
   </section>

   <details className="followup-tools-fold"><summary><span>补充核对与上次病案<small>按需要查看</small></span><CaretDown size={20}/></summary>
    <div className="followup-check-tools"><button onClick={()=>onRoute('record',{selectedRecord:d.previousVisitId??null})}><BookOpen size={20}/><span>上次病案</span><ArrowRight size={18}/></button><button onClick={()=>onRoute('observe')}><Eye size={20}/><span>补充望诊</span><ArrowRight size={18}/></button><button onClick={()=>onRoute('pulseReady')}><HandPalm size={20}/><span>重新采脉</span><ArrowRight size={18}/></button></div>
   </details>
   <footer className="followup-footer"><button className="followup-continue" disabled={!recorded||!d.followupOutcome} onClick={()=>onRoute(visitTask(game).route)}>{!recorded?'先问清本次复诊情况':!d.followupOutcome?'先判断本次变化':'继续核对辨证与后续'}<ArrowRight size={20}/></button></footer>
  </div>
 </section>;
}
