import {storyCase} from './story-clinic';
import TreatmentScoreSummary from './TreatmentScoreSummary';
import {requiredInquiryFacts,scoredInquiryMaxScore,scoredInquiryOf,scoredInquiryScore} from './qinghe-inquiry';
import {ArrowRight,BookOpen,CheckCircle,MagnifyingGlass} from '@phosphor-icons/react';
import type {CSSProperties} from 'react';
import {coursePreview} from './care-progress';
import {getCase,visitClinicGrowth,trialComplete,TRIAL_LAST_DAY,type Game,type Visit} from './model';
import {DIRECT_RESULT_NOTICE,directTreatmentFeedback,directTreatmentSummary,settlementReasoning,treatmentAmounts} from './treatment-result';
import '../treatment-result.css';

const ART=import.meta.env.BASE_URL+'assets/game/';
const CSS_ART=new URL(ART,document.baseURI).href;
type Props={game:Game;visit:Visit;nextLabel:string;onRecord:()=>void;onNext:()=>void;onDetail:()=>void;onStudy:()=>void;onCloseDay?:()=>void};

export default function DirectTreatmentResult({game,visit,nextLabel,onRecord,onNext,onDetail,onStudy,onCloseDay}:Props){
 const patient=getCase(visit.caseId);
 const story=visit.storyProgress&&storyCase(visit.caseId),storyRecord=story&&visit.storyProgress;
 const preview=story?{state:'story',goals:[]}:coursePreview(game,visit);
 const result=story?{tone:'good',label:story.urgent?'紧急分流':'当诊反馈',title:story.urgent?'已求援并收到交接回执':'当诊反馈 · 已归档',
  result:story.urgent?'分流已完成，未进入普通诊疗。患者结果未知。':(visit.note||story.feedback),
  evidence:story.urgent?(storyRecord&&storyRecord.handoff!==null?story.handoff?.[storyRecord.handoff]?.detail:undefined):undefined,
  reaction:story.urgent?'交接首句：'+story.urgentQuote:'本次问诊与已核对的资料已写入病案。'}:directTreatmentSummary(visit,preview.state,preview.goals,game.careTimeline?.courses.find(course=>course.visitId===visit.id)?.root);
 const feedback=story?[]:directTreatmentFeedback(visit);
 // Cleared facts come from the case source; the component owns the module graph, not the pure helper.
 const reasoning=story?undefined:settlementReasoning(visit,requiredInquiryFacts(visit.caseId,!!scoredInquiryOf(visit)).length);
 const amounts=treatmentAmounts(visit),inquiry=scoredInquiryOf(visit);
 const unlocked=visitClinicGrowth(game,visit);
 return <section className="treatment-result-scene direct-treatment-result" data-shared-clinic-frame="result" data-testid="treatment-result" data-tone={result.tone} data-state={preview.state} style={{'--treatment-paper':`url("${CSS_ART}pulse/paper-background.webp")`,'--treatment-plaque':`url("${CSS_ART}light3d/title-plaque-v1.webp")`} as CSSProperties}>
  <header className="treatment-hero">
   <img className="treatment-hero-art" src={ART+patient.portrait} alt={patient.name+'的病例插画'} draggable={false}/>
   <div className="treatment-hero-shade" aria-hidden="true"/>
   <div className="treatment-plaque"><h1>本次看诊结果</h1></div>
   <div className="treatment-patient"><strong>{patient.name}</strong><span>{patient.initial?'初诊':'复诊'}</span></div>
  </header>
  <div className="direct-result-scroll">
   <article className="treatment-paper direct-result-paper">
    {visit.settlementReport?.version===3?<TreatmentScoreSummary score={visit.settlementReport} outcome={result.title}/>:<h2>{result.title}</h2>}
    <div className="direct-result-outcome"><span>{result.label}</span><p>{result.result}</p></div>
    {trialComplete(game)&&visit.id===game.lastVisitId&&<p className="direct-result-evidence" data-testid="trial-end-receipt">第{TRIAL_LAST_DAY}日 · 试玩已结束。所有来访记录已保留，可继续回看。</p>}
    {result.evidence&&<p className="direct-result-evidence">{result.tone==='pending'?<MagnifyingGlass size={19}/>:<CheckCircle size={19} weight="fill"/>}{result.evidence}</p>}
    <p className="direct-result-evidence" data-testid="instant-result-notice">{story?(story.urgent?'本案只记录求援与交接，不推定患者结果。':'本次记录已保存。没有确认的方面仍保留为未知。'):visit.clinicalReport?.needle?'本次已结案，无需等待游戏日或再次复诊。针灸定性反馈仅为教学脚本推演，不代表现实疗效，也不是现实针刺指导。':DIRECT_RESULT_NOTICE}</p>
    {reasoning&&<section className="settlement-reasoning" data-testid="settlement-reasoning" data-evidence-tone={reasoning.evidence.tone}>
     <h3>这次为什么是这个结果</h3>
     <div className="settlement-reasoning-row">
      <b>{reasoning.verdict.title}</b>
      <p>{reasoning.verdict.text}</p>
      <small>{reasoning.verdict.rule}</small>
     </div>
     <div className="settlement-reasoning-row" data-testid="settlement-evidence">
      <b>你手里的依据 {reasoning.evidence.collected}/{reasoning.evidence.total}</b>
      <p>{reasoning.evidence.label}</p>
      <small>{reasoning.evidence.detail}</small>
     </div>
     {reasoning.uncertainty.length>0&&<div className="settlement-reasoning-row" data-testid="settlement-uncertainty">
      <b>仍然不确定的地方</b>
      <ul>{reasoning.uncertainty.map(item=><li key={item}>{item}</li>)}</ul>
     </div>}
    </section>}
    {feedback.length>0&&!reasoning&&<div data-testid="instant-result-feedback"><h3>这次哪里需要改进</h3><ul>{feedback.map(item=><li key={item}>{item}</li>)}</ul></div>}
    <p className="direct-result-reaction"><b>{story?story.urgent?'交接记录':'本次处理':'患者反应'}</b><span>{result.reaction}</span></p>
    <dl className="direct-result-rewards" data-virtue={amounts.virtue!==0} aria-label="本次已入账">
     <div><dt>诊金</dt><dd>{amounts.incomeLabel}</dd>{amounts.incomeBefore!==undefined&&<small className="growth-reward-receipt">原约定 {amounts.incomeBefore} 文</small>}{!visit.ineffectiveSettlement&&!!visit.growthBonus?.fee&&<small className="growth-reward-receipt">医术加成 +{visit.growthBonus.fee} 文</small>}</div>
     <div><dt>感悟</dt><dd>{amounts.insight>0?amounts.insightLabel:'本次未新增'}</dd>{amounts.insightBefore!==undefined&&<small className="growth-reward-receipt">原可得 {amounts.insightBefore}</small>}</div>
     {amounts.virtue!==0&&<div><dt>医德</dt><dd>{amounts.virtueLabel}</dd>{!!visit.growthBonus?.virtue&&<small className="growth-reward-receipt">有据处置 +{visit.growthBonus.virtue}</small>}</div>}
    </dl>
    {amounts.settlementNote&&<p className="outcome-settlement-note" data-testid="ineffective-settlement-note">{amounts.settlementNote}</p>}
    {unlocked&&<aside className="direct-result-case-unlock" data-testid="case-unlock-receipt">
     <BookOpen size={20} aria-hidden="true"/>
     <div>
      <strong>已开放进阶接诊</strong>
      <p>{unlocked.cases.map(c=>c.name).join('、')}{unlocked.waitingToday.length===0?' · 后续候诊':''}</p>
      {unlocked.waitingToday.length>0&&<p>今日可接诊 · {unlocked.waitingToday.map(c=>c.name).join('、')}</p>}
     </div>
    </aside>}
    {inquiry&&<p className="direct-result-evidence"><b>问诊得分</b> {scoredInquiryScore(visit.caseId,inquiry)} / {scoredInquiryMaxScore}</p>}
    <div className="direct-result-links">
     <button onClick={onDetail}>查看完整复盘 <ArrowRight size={16}/></button>
     {visit.caseId==='clinic-qinghe'&&<button onClick={onStudy}>去书房研读 <BookOpen size={16}/></button>}
    </div>
   </article>
  </div>
  <footer className="direct-result-footer treatment-actions">
   {onCloseDay&&<button className="direct-result-close-day" type="button" onClick={onCloseDay}>结束今日营业</button>}
   <button className="treatment-button secondary" type="button" onClick={onRecord}>查看病案</button>
   <button className="treatment-button primary" type="button" onClick={onNext}><span>{nextLabel}</span><ArrowRight size={19}/></button>
  </footer>
 </section>;
}
