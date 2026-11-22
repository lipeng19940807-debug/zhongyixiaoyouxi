import {ChatCircle,CheckCircle,MagnifyingGlass} from '@phosphor-icons/react';
import type {ReactNode,Ref} from 'react';
import '../qinghe-inquiry.css';
type Props={title:string;options:readonly {key:string;question:string}[];choice?:{question:string;answer:string;label:string;feedback:string;points:number};patient:string;onAnswer:(key:string)=>void;heading?:Ref<HTMLHeadingElement>;feedback?:Ref<HTMLDivElement>;history?:ReactNode;context?:string};
export default function InquiryRound({title,options,choice,patient,onAnswer,heading,feedback,history,context}:Props){
 return <section className="qinghe-inquiry-round" aria-labelledby="qinghe-round-title" data-shared-inquiry-round>
  <h2 id="qinghe-round-title" ref={heading}>{title}</h2>
  {choice?<div className="qinghe-inquiry-outcome" ref={feedback} data-testid="qinghe-inquiry-outcome" aria-live="polite">
   <div className="qinghe-inquiry-selected"><b>你问</b><span>{choice.question}</span></div>
   <div className="qinghe-inquiry-reply"><b><ChatCircle size={18}/>{patient}说</b><p>{choice.answer}</p></div>
   <div className="qinghe-inquiry-feedback" data-points={choice.points}><strong>{choice.points?<CheckCircle size={21}/>:<MagnifyingGlass size={21}/>} {choice.label}</strong><p>{choice.feedback}</p></div>
  </div>:<>
   {context&&<p className="qinghe-inquiry-prompt" data-testid="inquiry-context">已知：{context}</p>}
    <p className="qinghe-inquiry-prompt">选一句你想问的话。</p>
   <div className="qinghe-inquiry-options" aria-label="本轮的三种问法">
    {options.map(o=><button key={o.key} type="button" data-testid={'qinghe-inquiry-option-'+o.key} onClick={()=>onAnswer(o.key)}><b>{o.key}</b><span>{o.question}</span></button>)}
   </div>
  </>}
  {history}
 </section>;
}
