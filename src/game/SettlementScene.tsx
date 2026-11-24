import TreatmentScoreSummary from './TreatmentScoreSummary';
import {planFeedback} from './three-patient-plan';
import FollowupBooking from './FollowupBooking';
import ClinicalReview from './ClinicalReview';
import {ClinicalNeedleRecord} from './ClinicalNeedle';
import {needleMasterBonuses} from './acupoint-guide';
import {bookingDate} from './followup-booking';
import {useRef,useState} from 'react';
import {SealCheck,ClipboardText,YinYang,Leaf,BookOpen,Coins,Moon,CalendarBlank,CheckCircle,Envelope,Clock,ArrowRight,CaretDown} from '@phosphor-icons/react';
import {MATERIALS} from './content';
import {clinicalCase,DIGEST_RECHECK_CASE,patternById} from './clinical';
import {getCase,recipeWeight,recipeSummary,type Game,type Visit} from './model';
import {coursePreview,verifiedRecovery,observationArchived,followupBookingBlock,openPatientMessage} from './care-progress';
import {CareScene,CareAction,HerbArt} from './CareScene';
import GameImage from './GameImage';
import {directTreatmentSummary,treatmentAmounts,prescriptionEvidenceMissing} from './treatment-result';
import '../settlement.css';
import '../course-preview.css';
export const gameDate=bookingDate;
type Props={game:Game;visit:Visit;update:(fn:(g:Game)=>Game)=>boolean;onNext:()=>void;onHome:()=>void;onRecord:()=>void;nextLabel:string};
export default function SettlementScene({game:g,visit:v,update,onNext,onHome,onRecord,nextLabel}:Props){
 const bookingTrigger=useRef<HTMLDivElement>(null);
 const [calendar,setCalendar]=useState(false),[details,setDetails]=useState(false);
 const t=g.careTimeline,a=t?.appointments.find(a=>a.visitId===v.id),recovered=t?.messages.some(m=>m.visitId===v.id&&m.kind==='recovered')||verifiedRecovery(v);
 const observationClosed=observationArchived(v),preview=coursePreview(g,v);
 const needle=v.clinicalReport?.needle;
 const virtue=v.rewards?.virtue??0,amounts=treatmentAmounts(v);
 const restraintBonus=v.followupRecord?.observationClosed&&virtue>0?1:0;
 const growthVirtue=v.growthBonus?.virtue??0;
 const recoveryBonus=Math.max(0,virtue-restraintBonus-growthVirtue);
 const keptAppointment=!g.singleVisitResults&&a&&['scheduled','due','checked-in'].includes(a.status);
 const c=getCase(v.caseId),r=v.settlementReport,icons=[ClipboardText,YinYang,Leaf,BookOpen];
 const prior=v.caseId===DIGEST_RECHECK_CASE?g.visits.find(x=>x.id===v.followupRecord?.previousVisitId):undefined;
 const previousPattern=patternById(prior?.clinical?.pattern??'');
 const currentPattern=patternById(v.clinical?.pattern??'');
 const canBook=!followupBookingBlock(g,v);
 const direct=v.directResult;
 const directSummary=direct?directTreatmentSummary(v,preview.state,preview.goals,t?.courses.find(course=>course.visitId===v.id)?.root):undefined;

 return <CareScene title="本次诊疗复盘" subtitle={c.name+' · 已结案'} onBack={onHome} variant="settlement">
  <article className="settlement-scroll" aria-label="诊疗医案" tabIndex={0}>
   {r?.version===3&&<TreatmentScoreSummary score={r} outcome={directSummary?.title??preview.title}/>}
   <section className={'course-preview course-'+preview.state} aria-label={needle?'针灸研习后续':'封存病程推演'}>
    <div className="course-kicker"><Leaf size={18}/><span>结案即时反馈</span><b>{needle?'游戏教学模拟':'游戏推演 · 非真实疗效'}</b></div>
    <h2>{directSummary?.title??(g.singleVisitResults&&needle?'针灸研习已结案':preview.title)}</h2>
    <p className="course-explanation">{directSummary?.result??(g.singleVisitResults&&needle?'选穴依据与模拟操作已保存，可直接查看得失，无需再次复诊。':preview.explanation)}</p>
    {!g.singleVisitResults&&preview.days!==null&&!['observation','observe'].includes(preview.state)&&<div className="course-timing"><span>本次结案</span><span className="course-timing-line" aria-hidden="true"/><strong>{preview.days}个游戏日后<small>预设核对时点</small></strong></div>}
    {preview.goals.length>0&&<div className="course-goals">{preview.goals.map(goal=><div className="course-goal" key={goal.label}><b>{goal.label}</b><p>{goal.before}</p><ArrowRight size={17} aria-hidden="true"/><strong>{v.simulation?.kind==='formula'?`游戏推演改善 ${v.simulation.improvement}%`:goal.after}</strong><small>{v.simulation?.kind==='formula'?'本次病例脚本推演':goal.confirmed?'本次复诊已记录':preview.state==='recovered'?'预计变化，尚非回访事实':direct&&preview.state==='partial'?'恢复目标尚未达成':'未确认改善'}</small></div>)}</div>}
    <p className="course-footnote">{g.singleVisitResults?'本次已结案，无需等待或再次复诊。回看不重复发放奖励。':'核对时点取自历史封存病程，不等于恢复日。查看推演不推进日历，不发放回访奖励。'}</p>
   </section>
   <section className="settlement-section course-relationship">
    <h3 className="settlement-section-title">这个结果，与我的方案有什么关系？</h3>
    <p className="settlement-note">{v.route==='formula'?v.formulaName+' · '+recipeSummary(v.recipe):v.route==='observe'?'本次安排：继续观察，未开具方药。':'本次安排：按已保存的针灸记录核对。'}</p>
    {preview.links.map(link=><div className="course-link" key={link.label} data-supported={link.ok}>{link.ok?<CheckCircle size={19}/>:<Clock size={19}/>}<div><b>{link.label}</b><p>{link.label==='八纲判断'&&!link.ok?'有几组值得再看，参考答案和小练习在下面。':link.text}</p></div></div>)}
    {(!v.casePlan||!!v.clinicalReport?.eight.length)&&<ClinicalReview visit={v}/>}
    {!preview.links.length&&<p className="settlement-note">本例未保存医学评估，不对旧案重新评分或补推药效。</p>}
    {preview.basis.length>0&&<details className="course-detail"><summary>查看本次已封存的判断依据</summary>{preview.basis.map(basis=><p key={basis}>{basis}</p>)}</details>}
    {preview.doseIssues.length>0&&<details className="course-detail"><summary>{prescriptionEvidenceMissing(v)?'查看加味依据待补充项':'查看配伍与克数待核对项'}</summary>{preview.doseIssues.map(issue=><p key={issue}>{issue.replace(/^([^：]+)：/,(_,id:string)=>(MATERIALS.find(m=>m.id===id)?.name??id)+'：')}</p>)}</details>}
    <p className="course-footnote">{needle?'选穴依据和点击时机各自保留，后续变化仍有不确定性。':v.simulation?.version===2?'游戏按本次实际方剂、配伍与克数区间选择病程分支；诊察和判断的得失记录在综合评分中。加量不等于更快恢复。仅供游戏研习，不能作为现实诊疗建议。':'游戏按整体方证、依据与克数区间选择病程分支，不计算单味药的独立疗效。加量不等于更快恢复。仅供游戏研习，不能作为现实诊疗建议。'}</p>
   </section>

   {!v.casePlan&&r?.version!==3&&<><h3 className="course-score-heading">本次研习得分 <small>评分不等于疗效</small></h3>
   <section className="settlement-overview">
    <div className="settlement-total">
     <strong>{r?.total??'—'}</strong>
     <span>{r?.total!=null?'分':'未评分'}</span>
    </div>
    <div className="settlement-conclusion">
     <h2>{needle?(r?.matched?'选穴与辨证已核对':'选穴已收好'):observationClosed?'观察安排已核对':r?.matched&&!(v.route==='observe'&&v.followupRecord&&!v.followupRecord.verified)?'方证相合':r?'仍有待核对':'旧案记录'}</h2>
     <p>{r?.total===null?'资料不足，暂不能完整评分':r?v.diagnosticRun?'首次操作与当前判断共同计分':'本例教学评分':'保留当时记录，不补写得分'}</p>
    </div>
   </section></>}
   {v.casePlan&&!v.simulation&&<section className="settlement-section"><h3 className="settlement-section-title">{planFeedback(v).title}</h3><p>{g.singleVisitResults?planFeedback(v).detail.replace('待复诊核对','本次结果已呈现').replace('下次复诊','历史病程'):planFeedback(v).detail}</p>{v.diagnosticRun?.pulse&&<p>诊脉采样 {v.diagnosticRun.pulse.latest.hits}/9 段</p>}{v.clinicalReport?.eight.length!==0&&<p>八纲保留本次填写的判断，可在病案中回看。</p>}</section>}
   {previousPattern&&currentPattern&&<section className="settlement-section settlement-revision">
    <h3 className="settlement-section-title">{previousPattern.id===currentPattern.id?'本次保留上次判断':'本次修订了判断'}</h3>
    <p>初诊 · {previousPattern.name}</p>
    <p>复诊 · {currentPattern.name}</p>
    <p className="settlement-note">三天饭后记录已归入本次病案。初诊仍可回看。</p>
   </section>}
   {r&&r.version!==3&&<section className="settlement-section">
    <h3 className="settlement-section-title">评分明细</h3>
    {r.items.map((item,i)=>{
     const Icon=icons[i],title=observationClosed&&item.id==='formula'?'观察安排':item.title;
     return <details key={item.id} className="settlement-score-row" data-partial={item.score<item.max}>
      <summary>
       <Icon className="settlement-score-icon" size={20} aria-hidden="true"/>
       <b className="settlement-score-name">{title}</b>
       <progress aria-label={title} value={item.score} max={item.max}/>
       <strong className="settlement-score-value">{item.score}<small>/{item.max}</small></strong>
       <CaretDown className="settlement-caret" size={16} aria-hidden="true"/>
      </summary>
      <p className="settlement-note">{item.reason}</p>
     </details>;
    })}
   </section>}
   <section className="settlement-section">
    <h3 className="settlement-section-title">{v.route==='formula'?'本次方药':'本次处置'}</h3>
    <div className="settlement-prescription">
     {v.route==='formula'&&<HerbArt id={v.recipe.chenpi?'chenpi':'renshen'}/>}
     <b>{v.route==='formula'?v.formulaName:v.route==='observe'?'继续观察':'针灸记录'}</b>
     {v.route==='formula'&&<strong>{recipeWeight(v.recipe)} <small>g</small></strong>}
     {needle&&<strong>{v.recipe.needle} <small>份针具</small></strong>}
    </div>
    {needle&&<ClinicalNeedleRecord basis={needle.basis} points={needle.points} shots={v.shots} technique={needle.technique} masterNote={needleMasterBonuses(g).masterNote}/>}
   </section>
   {observationClosed?<section className="settlement-section">
    <h3 className="settlement-section-title">本次复诊已归档</h3>
    {v.followupRecord?.comparisons?.map(item=><p key={item.label} className="settlement-note"><b>{item.label}</b> · {item.after}</p>)}
    <p className="settlement-note">{keptAppointment?'原有预约按已定日期保留。':'本次观察结案，当前无需再次约期。'}</p>
    <p className="settlement-note">{v.note}</p>
    {restraintBonus>0&&<p className="settlement-note">克制用药 · 医德 +{restraintBonus}</p>}
    {recoveryBonus>0&&<p className="settlement-note">复诊目标好转 · 医德 +{recoveryBonus}</p>}
   </section>:null}
   <dl className="settlement-rewards" aria-label="结案所得">
    <div><dt><Coins size={17} aria-hidden="true"/>诊金</dt><dd>+{v.income}文</dd>{amounts.incomeBefore!==undefined&&<small className="growth-reward-receipt">原约定 {amounts.incomeBefore} 文</small>}{!v.ineffectiveSettlement&&!!v.growthBonus?.fee&&<small className="growth-reward-receipt">医术加成 +{v.growthBonus.fee} 文</small>}</div>
    <div><dt><BookOpen size={17} aria-hidden="true"/>感悟</dt><dd>+{v.rewards?.insight??0}</dd>{amounts.insightBefore!==undefined&&<small className="growth-reward-receipt">原可得 {amounts.insightBefore}</small>}</div>
    <div><dt><Moon size={17} aria-hidden="true"/>医德</dt><dd>{virtue?'+'+virtue:g.singleVisitResults?'本次未新增':observationClosed?'—':recovered?'已核对':'待回访'}</dd>{!!v.growthBonus?.virtue&&<small className="growth-reward-receipt">有据处置 +{v.growthBonus.virtue}</small>}</div>
   </dl>
   {amounts.settlementNote&&<p className="settlement-note" data-testid="ineffective-settlement-note">{amounts.settlementNote}</p>}
   <button type="button" className="settlement-detail-toggle" onClick={()=>setDetails(!details)} aria-expanded={details}>
    <BookOpen size={19} aria-hidden="true"/><span>{needle?'查看针具与完整病案':observationClosed?'查看观察依据与病案':'查看本次方药与得失'}</span><CaretDown className="settlement-caret" size={16} aria-hidden="true"/>
   </button>
   {details&&<div className="settlement-details">
    <p>{needle?'本次针灸耗材 '+v.recipe.needle+' 份。':recipeSummary(v.recipe)||'本次未开具方药。'}</p>
    {!observationClosed&&<p>库存成本 {v.cost}文，结案时已扣库存，材料不重复扣现金。</p>}
    <p>{clinicalCase(v.caseId)?.differential??v.note}</p>
    <button type="button" className="settlement-record-link" onClick={onRecord}>回看完整病案</button>
   </div>}
   {!g.singleVisitResults&&a&&<p className="settlement-appointment">
    <CalendarBlank size={18} aria-hidden="true"/>{a.status==='cancelled-recovered'?'已恢复 · 本次预约已取消':a.status==='completed'?'复诊已完成':a.status==='checked-in'?'复诊已开始':gameDate(a.dueDay)+' · 已约'+a.days+'日后复诊'}
   </p>}
  </article>
  <footer className="settlement-actions">
   {canBook?<><div ref={bookingTrigger}><CareAction onClick={()=>setCalendar(true)}>{a?'修改复诊时间':'商量复诊时间'}</CareAction></div><CareAction quiet onClick={onNext}>{nextLabel}</CareAction></>:<><CareAction onClick={onNext}>{nextLabel}</CareAction><CareAction quiet onClick={onHome}>收好记录 · 回诊所</CareAction></>}
  </footer>
  {calendar&&canBook&&<FollowupBooking game={g} visit={v} update={update} onClose={()=>setCalendar(false)} onNext={()=>{setCalendar(false);onNext();}} onRestoreFocus={()=>bookingTrigger.current?.querySelector('button')?.focus({preventScroll:true})} nextLabel={nextLabel}/>}
 </CareScene>;
}
export function CareDiary({game:g,update,onHome,onVisit}:{game:Game;update:Props['update'];onHome:()=>void;onVisit:(id:string)=>void}){
 const t=g.careTimeline,active=t?.appointments.filter(a=>['scheduled','due','checked-in'].includes(a.status))??[],unbooked=g.visits.filter(v=>!t?.appointments.some(a=>a.visitId===v.id)&&!followupBookingBlock(g,v));
 return <CareScene title="病案与来信" subtitle={gameDate(g.day)+' · 游戏时间'} onBack={onHome} mail><section className="care-board"><div className="care-scroll diary-content"><h2><Envelope size={26}/>患者来信</h2>{g.singleVisitResults&&<p className="care-source-note">每次看诊结束直接显示结果，无需等待或再次复诊。旧预约仅作存档，不再占用候诊名额；已开始的接诊进度仍保留。</p>}{t?.messages.length?t.messages.map(m=><button className="care-diary-row" key={m.id} onClick={()=>update(s=>openPatientMessage(s,m.id))}><Envelope size={26}/><span><b>{m.name} · {m.kind==='recovered'?'报平安':'近况记录'}</b><small>{gameDate(m.day)} · {m.read?'已读':'未读'}</small></span><ArrowRight size={20}/></button>):<p className="care-empty">还没有来信。推进营业时间后，患者近况会送到这里。</p>}<h2><CalendarBlank size={26}/>{g.singleVisitResults?'旧预约存档':g.directResults?'已有复诊预约':'复诊日历'}</h2>{active.map(a=><button className="care-diary-row" key={a.id} onClick={()=>onVisit(a.visitId)}><Clock size={26}/><span><b>{getCase(a.root).name}</b><small>{gameDate(a.dueDay)} · {g.singleVisitResults?'已停止自动到诊 · 原记录保留':a.status==='checked-in'?'已到诊':a.dueDay<=g.day?'已到约期':'已登记'}</small></span><ArrowRight size={20}/></button>)}{!active.length&&<p className="care-empty">暂无预约记录。</p>}{unbooked.length>0&&<><h2>尚未约期</h2>{unbooked.map(v=><button className="care-diary-row" key={v.id} onClick={()=>onVisit(v.id)}><ClipboardText size={25}/><span><b>{getCase(v.caseId).name}</b><small>从最近病案商量7～30日后复诊</small></span><ArrowRight size={20}/></button>)}</>}{t?.pendingAdvance&&<p className="care-source-note">此前营业费已结算，可逐日继续至原定日期 {gameDate(t.pendingAdvance.targetDay)}，不重复收费。</p>}</div><div className="care-board-footer"><CareAction onClick={onHome}>回诊所 · 继续经营</CareAction></div></section></CareScene>;
}
export function PatientMail({game:g,onHome,onRecord}:{game:Game;onHome:()=>void;onRecord:(id:string)=>void}){
 const m=g.careTimeline?.messages.find(m=>m.id===g.careTimeline?.selectedMessage),a=g.careTimeline?.appointments.find(a=>a.id===m?.cancelledAppointment);
 const keptAppointment=g.careTimeline?.appointments.some(a=>a.visitId===m?.visitId&&['scheduled','due','checked-in'].includes(a.status));
 return <CareScene title="一封平安信" subtitle={m?gameDate(m.day)+' · '+m.name:'患者来信'} onBack={onHome} mail><section className="care-board patient-letter"><div className="care-scroll letter-content">{m?<><div className="letter-heading"><GameImage className="care-avatar" src={import.meta.env.BASE_URL+'assets/game/'+m.portrait} alt={m.name} compact/><div><span>来自 {m.name}</span><h2>{m.kind==='recovered'?'小大夫，给你报个平安':'这段日子的近况'}</h2></div></div><blockquote>{m.text}</blockquote><h3>新回访记录</h3>{m.goals.map(goal=><div className="letter-goal" key={goal.label}>{m.kind==='recovered'?<CheckCircle size={24}/>:<Clock size={24}/>}<span><b>{goal.label}</b><small>{goal.after}</small></span></div>)}<div className={'letter-result '+(m.kind==='recovered'?'good':'pending')}><SealCheck size={48}/><h2>{m.kind==='recovered'?'本例回访目标已达成':'变化尚待核对'}</h2><p>{g.singleVisitResults?'历史来信原文保留；现在无需再次复诊。':a?'原约 '+gameDate(a.dueDay)+'，因恢复取消。':m.kind==='recovered'?'本次不需要再来复诊。':keptAppointment?'已有预约继续保留。':'患者的近况已记入来信。'}</p></div><div className="care-rewards"><span><Moon size={24}/>医德 <b>{m.virtue?'+'+m.virtue:'未新增'}</b></span><small>已记录 · 回看不重复领取</small></div><button className="care-detail-button" onClick={()=>onRecord(m.visitId)}>回看这份病案 <ArrowRight size={19}/></button><p className="care-disclaimer">游戏编写的回访剧情，与结案时的预测分别保存。</p></>:<p>这封信暂时没有找到，可返回日历查看。</p>}</div><div className="care-board-footer"><CareAction onClick={onHome}>收好来信 · 回诊所</CareAction></div></section></CareScene>;
}
