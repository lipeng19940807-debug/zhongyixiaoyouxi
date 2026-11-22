import {CheckCircle,WarningCircle,Question,Clock} from '@phosphor-icons/react';
import type {ReactNode,Ref} from 'react';
import '../clinical.css';
export function DecisionFeedback({status,label,message,target}:{status:'correct'|'review'|'waiting'|'deferred'|'unselected';label?:string;message:string;target?:Ref<HTMLDivElement>}){
 const Icon=status==='correct'?CheckCircle:status==='review'?WarningCircle:status==='deferred'?Clock:Question;
 return <div className={status!=='unselected'?'choice-status':undefined} ref={target} role="status" aria-atomic="true">
  {status!=='unselected'&&<><strong><Icon size={22} aria-hidden="true"/>{label}</strong><p>{message}</p></>}
 </div>;
}
export default function ClinicDecisionFrame({name,children,sourceReview=false}:{name:string;children:ReactNode;sourceReview?:boolean}){
 return <section className="clinical-diagnosis" data-shared-clinic-frame="decision">
  <div className="clinical-desk"><img src={import.meta.env.BASE_URL+'assets/game/light3d/diagnostic-desk.webp'} alt="诊桌上的病案和纸笺"/><div><span>接诊 {sourceReview?1:2} / 3 · {name}</span><h2>{sourceReview?'复核患者说的经过':'从已有线索形成判断'}</h2></div></div>
  {children}
 </section>;
}
