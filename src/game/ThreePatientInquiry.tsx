import {ArrowRight,ChatCircle,Check} from '@phosphor-icons/react';
import {useLayoutEffect,useRef,useState} from 'react';
import {ask,type Game} from './model';
import {playGameSound} from './game-audio';
import {planEvidence,planQuestions,threePlan} from './three-patient-plan';
import '../three-patient.css';

type Props={game:Game;update:(fn:(g:Game)=>Game)=>boolean;onInteract:()=>void};
export default function ThreePatientInquiry({game,update,onInteract}:Props){
 const draft=game.draft!,plan=threePlan(draft.caseId)!;
 const [open,setOpen]=useState(draft.inquiry?.current??'');
 const openedAnswer=useRef<HTMLDivElement>(null);
 const focusAnswer=useRef(false);
 const questions=planQuestions(draft.caseId);
 const ordered=[...questions.filter(q=>plan.featured.includes(q.id)).sort((a,b)=>plan.featured.indexOf(a.id)-plan.featured.indexOf(b.id)),...questions.filter(q=>!plan.featured.includes(q.id))];
 const asked=ordered.filter(q=>draft.questions.includes(q.id));
 const remaining=ordered.filter(q=>!draft.questions.includes(q.id));
 const first=draft.questions.find(id=>ordered.some(q=>q.id===id));
 const evidence=planEvidence(draft);
 useLayoutEffect(()=>{
  if(focusAnswer.current)openedAnswer.current?.scrollIntoView({block:'nearest'});
  focusAnswer.current=false;
 },[open,asked.length]);
 const row=(q:typeof questions[number],recorded:boolean)=>{
  const turn=draft.inquiry?.turns.find(t=>t.id===q.id);
  const expanded=recorded&&open===q.id;
  return <div key={q.id} className={'consult-pair'+(expanded?' is-open':'')} ref={expanded?openedAnswer:undefined}>
   <button className="consult-choice" type="button" aria-expanded={expanded} aria-controls={expanded?'case-answer-'+q.id:undefined} onClick={()=>{
    onInteract();
    if(!recorded&&!update(g=>ask(g,q.id)))return;
    if(!recorded)playGameSound('inquiry');
    focusAnswer.current=open!==q.id;
    setOpen(open===q.id?'':q.id);
   }}><ChatCircle size={20}/><span>{q.question}{recorded&&<small>已记录 · 点开回看</small>}</span>{recorded?<Check size={18}/>:<ArrowRight size={18}/>}</button>
   {expanded&&<div className="consult-reply" id={'case-answer-'+q.id}><p>{turn?.answer??q.answer}</p><div className="consult-reply-status"><Check size={16}/>已记入本次病案</div></div>}
  </div>;
 };
 return <section className="case-plan-inquiry" aria-labelledby="case-plan-inquiry-title">
  <div className="case-plan-heading"><h2 id="case-plan-inquiry-title">{plan.heading}</h2><p>{plan.prompt}</p></div>
  {remaining.length>0&&<div className="case-plan-questions" aria-label="还可问的问题">{remaining.map(q=>row(q,false))}</div>}
  {asked.length>0&&<div className="case-plan-recorded" aria-label="已记录的问答">{asked.map(q=>row(q,true))}</div>}
  {draft.caseId==='clinic-qinghe'&&asked.length<2&&<details className="visit-optional-nav"><summary>首次问诊怎么做</summary><p>点一个问题，把患者原话记下来。问完主要问题，可以继续补问或观察患者。</p></details>}
  {draft.caseId==='clinic-wind'&&first&&<div className="case-plan-evidence" role="status">
   <b>{first==='general'?'汗出与遇风':'发热经过'}</b>
   <p>{evidence.missing.length===0?'两条关键记录已齐，接下来观察患者。':first==='general'?'已经记下汗出时吹风的感觉。还可追问什么时候开始发热。':'写下了发热开始的时间。还可对照汗出时遇风的感受。'}</p>
  </div>}
  {draft.caseId==='clinic-blood'&&asked.length>0&&<div className="case-plan-evidence" role="status"><b>近况与周期是两份记录</b><p>现在可以核查头晕与心悸。经量变化要与该次周期记录对照。</p></div>}
 </section>;
}
