import {ClipboardText,Eye} from '@phosphor-icons/react';
import type {ReactNode} from 'react';
import '../consultation.css';
const ART=import.meta.env.BASE_URL+'assets/game/';
type Props={name:string;portrait:string;quote:string;clueCount:number;layout?:string;meter?:ReactNode;voice?:ReactNode;priority?:ReactNode;onRecord?:()=>void;onObserve?:()=>void;fallback?:string;children:ReactNode};
export default function ConsultationFrame({name,portrait,quote,clueCount,layout='',meter,voice,priority,onRecord,onObserve,fallback,children}:Props){
 const art=<div className="consult-portrait">
  <img src={ART+portrait} alt={name+'坐在诊台旁，可观察神情'} onError={e=>{if(fallback&&e.currentTarget.src!==fallback)e.currentTarget.src=fallback;}} draggable={false}
   decoding="async" fetchPriority="high"
   role={onObserve?'button':undefined} tabIndex={onObserve?0:undefined} onClick={onObserve}
   onKeyDown={onObserve?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onObserve();}}:undefined}/>
  {onRecord&&<button className="consult-record" onClick={onRecord} aria-label="查看本次病案"><ClipboardText size={20}/>病案 · {clueCount}</button>}
  {onObserve&&<button className="consult-observe" onClick={onObserve}><Eye size={18}/>观察患者</button>}
 </div>;
 return <section className={'consultation '+layout} data-shared-clinic-frame="consultation">
  {meter}{!priority&&art}
  <div className="consult-intro"><div><small>{name} · 来访时说</small><p>“{quote}”</p></div>{voice}</div>
  {priority}
  <div className="consult-actions">{children}</div>
  {priority&&art}
 </section>;
}
