import DirectTreatmentResult from './DirectTreatmentResult';
import {bookingDate} from './followup-booking';
import {planFeedback,planTarget} from './three-patient-plan';
import {ArrowRight,BookOpen,CheckCircle,Clock,Sparkle,Users} from '@phosphor-icons/react';
import type {CSSProperties} from 'react';
import {coursePreview} from './care-progress';
import {getCase,recipeSummary,type Game,type Visit} from './model';
import {patientReaction,treatmentAmounts,treatmentOutcome} from './treatment-result';
import '../treatment-result.css';

const ART=import.meta.env.BASE_URL+'assets/game/';
const CSS_ART=new URL(ART,document.baseURI).href;

type Props={
 game:Game;
 visit:Visit;
 nextLabel:string;
 onRecord:()=>void;
 onNext:()=>void;
 onDetail:()=>void;
 onStudy:()=>void;
 onCloseDay?:()=>void;
};

/**
 * Read-only "看诊反馈" sheet. Rewards were already written by commitVisit;
 * this page only projects the sealed visit so reopening cannot pay twice.
 */
export default function TreatmentResultScene(props:Props){
 if(props.visit.directResult)return <DirectTreatmentResult {...props}/>;
 return <HistoricalTreatmentResult {...props}/>;
}
function HistoricalTreatmentResult({game,visit,nextLabel,onRecord,onNext,onDetail,onStudy}:Props){
 const clinical=getCase(visit.caseId);
 const plan=visit.casePlan?planFeedback(visit):undefined;
 const appointment=!game.singleVisitResults&&game.careTimeline?.appointments.find(a=>a.visitId===visit.id&&['scheduled','due','checked-in'].includes(a.status));
 const target=planTarget(visit);
 const preview=coursePreview(game,visit);
 const outcome=treatmentOutcome(preview.state);
 const reaction=patientReaction(visit,outcome);
 const amounts=treatmentAmounts(visit);
 const report=visit.clinicalReport;
 const clues=plan?(visit.care?.basis??[]).map((title,index)=>({id:String(index),title,kind:'已记入病案'})):visit.clues.filter(clue=>clue.id!=='chief').slice(-2);
 const decision=visit.route==='formula'
  ? `${visit.formulaName??'方药'} · ${recipeSummary(visit.recipe)}`
  : visit.route==='needle'
   ? `针灸 · ${report?.needle?.points.map(point=>point.name).join('、')??'选穴记录'}`
   : '继续观察 · 未开具方药';
 const matchLabel=report?.needle?'选穴与操作已保存':report?.matched?'方证相合':report?'仍有待核对':'旧案记录';
 return <section className="treatment-result-scene" data-tone={outcome.tone} data-state={preview.state} data-testid="treatment-result" data-text-size={game.settings.largeText>100?'large':'normal'} style={{'--treatment-paper':`url("${CSS_ART}pulse/paper-background.webp")`,'--treatment-plaque':`url("${CSS_ART}light3d/title-plaque-v1.webp")`} as CSSProperties}>
  <div className="treatment-hero">
   <img className="treatment-hero-art" src={ART+clinical.portrait} alt={clinical.name+'的病例插画'} onError={event=>{event.currentTarget.style.visibility='hidden';}}/>
   <div className="treatment-hero-shade" aria-hidden="true"/>
   <div className="treatment-plaque"><h1>看诊反馈</h1></div>
   <div className="treatment-patient"><strong>{clinical.name}</strong><span>{clinical.initial?'初诊':'复诊'}</span></div>
   {!plan&&<div className="treatment-outcome-badge" data-tone={outcome.tone}>
    <small>初步反馈</small><strong>{outcome.title}</strong></div>}
  </div>

  <div className="treatment-scroll">
   <article className="treatment-paper" aria-label="看诊反馈">
    {plan&&<div className="case-plan-outcome" data-tone={outcome.tone}><strong>{plan.title}</strong><small>{visit.casePlan?.action==='archive'?'已核对并归档':plan.detail}</small></div>}
    <div className="treatment-kicker"><Clock size={17}/><span>本次接诊已封存 · 游戏推演，不等于真实疗效</span>{!plan&&<b>{matchLabel}</b>}</div>
    {!plan&&<p className="treatment-outcome-detail">{outcome.detail}</p>}

    <section className="treatment-block" aria-labelledby="treatment-clues-title">
     <div className="treatment-section-title" id="treatment-clues-title"><SearchMark/><span>本次发现的线索</span></div>
     <div className="treatment-list">{clues.length?clues.map(clue=><div className="treatment-list-row" key={clue.id}><CheckCircle size={18} weight="fill"/><span><b>{clue.title}</b><small>{clue.kind}</small></span></div>):<p className="treatment-muted">本次没有单独保存线索；以病案中的主诉与记录为准。</p>}</div>
    </section>

    <section className="treatment-block" aria-labelledby="treatment-decision-title">
     <div className="treatment-section-title" id="treatment-decision-title"><BowlMark/><span>本次的决策</span></div>
     <div className="treatment-list">
      <div className="treatment-list-row"><CheckCircle size={18} weight="fill"/><span><b>{decision}</b><small>{report?.summary??visit.note}</small></span></div>
      <div className="treatment-list-row"><CheckCircle size={18} weight="fill"/><span><b>按约定记录变化，未把预测写成已治愈</b><small>{visit.route==='observe'?'本次未开方，后续变化不能归因于药物。':'这里只展示结案时的记录和游戏推演。'}</small></span></div>
     </div>
    </section>

    <section className="treatment-reaction" aria-labelledby="treatment-reaction-title">
     <div className="treatment-reaction-head" id="treatment-reaction-title"><Users size={18}/><span>患者反应</span><small>{plan?'本次约定':reaction.source}</small></div>
     <blockquote className={reaction.quote?'is-quote':''}>{plan?'“'+plan.reply+'”':<>{reaction.quote?'“':''}{reaction.text}{reaction.quote?'”':''}</>}</blockquote>
    </section>


    {plan&&appointment&&<div className="treatment-plan-target"><b><Clock size={18}/>下次要核对</b><span>{target?.label}</span>{appointment&&<strong>{bookingDate(appointment.dueDay)} · 已约复诊</strong>}</div>}
    {visit.casePlan?.partial&&<div className="treatment-plan-target"><b>经量待下一周期核对</b><span>本次观察已归档，可在病案中回看。</span></div>}
    {!plan&&<div className="treatment-future"><Sparkle size={17}/><span>{preview.links.some(link=>!link.ok)?'仍有待核对：'+preview.links.filter(link=>!link.ok).map(link=>link.label).join('、'):'本次记录已收好；复诊时仍以新记录核对。'}</span></div>}
    <button type="button" className="treatment-detail-link" onClick={onDetail}>查看历史复盘 <ArrowRight size={18}/></button>
    {visit.casePlan&&visit.caseId==='clinic-qinghe'&&<button className="treatment-detail-link" onClick={onStudy}>用感悟去书房看一节经典 <BookOpen size={18}/></button>}
   </article>
  </div>

  <footer className="treatment-footer">
   <div className="treatment-settlement-strip" aria-label="本次真实结算">
    <div><small>诊金</small><b>{amounts.incomeLabel}</b><em>{amounts.feeNote}</em></div>
    <div><small>医德</small><b>{amounts.virtueLabel}</b><em>{amounts.virtueNote}</em></div>
    <div><small>感悟</small><b>{amounts.insightLabel}</b><em>已入账</em></div>
    <p>已写入账本 · 刷新/重开不重复</p>
   </div>
   <div className="treatment-actions">
    <button type="button" className="treatment-button secondary" onClick={onRecord}><BookOpen size={20}/><span>查看病历</span></button>
    <button type="button" className="treatment-button primary" onClick={onNext}><span>{nextLabel}</span><ArrowRight size={20}/></button>
   </div>
  </footer>
 </section>;
}

function SearchMark(){return <span className="treatment-mark" aria-hidden="true">⌕</span>;}
function BowlMark(){return <span className="treatment-mark" aria-hidden="true">◒</span>;}
