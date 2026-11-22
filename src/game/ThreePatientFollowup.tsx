import {useState} from 'react';
import {ArrowLeft,ArrowRight,Check} from '@phosphor-icons/react';
import {clinicalCase} from './clinical';
import {finishCasePlan,reviewCasePlanNote,setCasePlanTarget,type Game} from './model';
import {planComparisons,planTarget,planTargets,threePlan,type PlanTarget} from './three-patient-plan';
import GameImage from './GameImage';

type Props={game:Game;onChange:(fn:(g:Game)=>Game)=>boolean;onRoute:(route:string,extra?:Partial<Game>)=>void};
export default function ThreePatientFollowup({game,onChange,onRoute}:Props){
 const d=game.draft!,c=clinicalCase(d.caseId)!,follow=c.revisit!,prior=game.visits.find(v=>v.id===d.previousVisitId);
 const config=threePlan(d.caseId)!;
 const [chooseTarget,setChooseTarget]=useState(false);
 const targets=planTargets(d.caseId).filter(target=>target.id!=='wind');
 const comparisons=planComparisons(game,d);
 const reviewed=d.casePlan?.reviewed??[];
 const ready=reviewed.length===comparisons.length;
 const improved=follow.outcome==='improved';
 const reversed=prior&&['energy','weather'].includes(planTarget(prior)?.id??'');
 return <section className="followup-review followup-paper-screen case-plan-followup">
  <header className="followup-header"><button className="followup-back" aria-label="暂存复诊并回医馆" onClick={()=>onRoute('home')}><ArrowLeft size={24}/></button><div><h1>{c.info.name} · 复诊</h1><p>第{follow.round}次复诊</p></div></header>
  <div className="case-plan-followup-hero"><GameImage src={import.meta.env.BASE_URL+'assets/game/'+c.info.portrait} alt={c.info.name+'带回随访手记'} retryable={false}/><strong>{c.info.name}</strong></div>
  <div className="followup-paper">
   <div className="case-plan-followup-day">第 {game.day} 日</div>
   <p className="case-plan-followup-quote">“{c.info.quote}”</p>
   <section className="case-plan-compare">
    <h2>对照上次记录</h2>
    {prior&&<p>第 {prior.day} 日的约定 · {planTarget(prior)?.label}</p>}
    {comparisons.map((item,index)=>{
     const checked=reviewed.includes(index);
     return <article key={item.label} className="followup-comparison-item">
      <h3>{item.label}</h3>
      <div className="followup-comparison-pair"><section><small>上次</small><p>{item.before}</p></section><section className="followup-current"><small>这次</small><p>{item.after}</p></section></div>
      <button className="case-plan-check" type="button" aria-pressed={checked} disabled={checked} onClick={()=>onChange(g=>reviewCasePlanNote(g,index))}>{checked?<Check size={16}/>:<ArrowRight size={16}/>} {checked?'已核对':'记下这条变化'}</button>
      {!improved&&<small>{config.diary[reversed?1-index:index]}</small>}
     </article>;
    })}
   </section>
   {follow.rootCaseId==='clinic-blood'&&<p className="case-plan-notice">经量尚待下一周期核对，可以和本次归档分开记录。</p>}
   {!ready&&<p className="case-plan-notice">先记下两条变化，再决定这次怎样收尾。</p>}
   {chooseTarget&&<fieldset className="case-plan-targets">
    <legend>下一次先核对什么？</legend>
    {targets.map(target=><label key={target.id}><input type="radio" name="case-plan-followup-target" checked={d.casePlan?.target===target.id} onChange={()=>onChange(g=>setCasePlanTarget(g,target.id as PlanTarget))}/>{target.label}</label>)}
   </fieldset>}
   <footer className="case-plan-followup-actions">
    {improved&&<button type="button" className="followup-continue" disabled={!ready} onClick={()=>onChange(g=>finishCasePlan(g,'archive'))}>{follow.rootCaseId==='clinic-blood'?'归档本次观察':'核对后归档'}</button>}
    <button type="button" className={'followup-continue'+(improved?' secondary':'')} disabled={!ready||chooseTarget&&!targets.some(target=>target.id===d.casePlan?.target)} onClick={()=>chooseTarget?onChange(g=>finishCasePlan(g,'observe')):setChooseTarget(true)}>{chooseTarget?'保存观察安排':improved?'继续补查':'记录缺口 · 继续观察'}</button>
    {!improved&&<button className="case-plan-check" disabled={!ready} onClick={()=>onChange(g=>finishCasePlan(g,'adjust'))}>调整处置 <ArrowRight size={18}/></button>}
   </footer>
   {prior&&<button className="case-plan-check" onClick={()=>onRoute('record',{selectedRecord:prior.id})}>查看上次病案 <ArrowRight size={17}/></button>}
  </div>
 </section>;
}
