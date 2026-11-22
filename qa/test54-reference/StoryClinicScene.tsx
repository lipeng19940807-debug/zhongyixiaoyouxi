import {useEffect,useRef,type ReactNode} from 'react';
import GameImage from './GameImage';
import {storyEvidenceReady,type StoryAction,type StoryCase,type StoryProgress} from './story-clinic';
import '../story-clinic.css';

type Props={c:StoryCase;progress:StoryProgress;onAction:(a:StoryAction)=>boolean;review?:boolean};
const ART=import.meta.env.BASE_URL+'assets/game/';

export default function StoryClinicScene({c,progress:s,onAction,review=false}:Props){
 const announcement=useRef<HTMLDivElement>(null),focus=useRef(false);
 const send=(a:StoryAction)=>{focus.current=a.type!=='read';if(!onAction(a))focus.current=false;};
 useEffect(()=>{if(focus.current){announcement.current?.focus({preventScroll:true});focus.current=false;}},[s]);
 const art=<GameImage src={ART+c.portrait} className="story-clinic-portrait" alt={c.name+'的虚构角色立绘'}/>;
 const verified=storyEvidenceReady(c,s),pair=c.evidenceMode==='pair';
 const qList=c.questions.map((q,i)=><div key={i} className="story-clinic-question">
  {review?<strong>{q.prompt}</strong>:<button type="button" className="story-clinic-option" aria-expanded={s.read.includes(i)} aria-controls={'story-reply-'+i} onClick={()=>send({type:'read',index:i})}>{q.prompt}</button>}
  {s.read.includes(i)&&<div id={'story-reply-'+i}><blockquote>「{q.answer}」</blockquote><p className="story-clinic-note">线索 {i+1} · {q.note}</p></div>}
 </div>);
 let notice:ReactNode=null;
 if(c.urgent&&s.help)notice=<p>已发出紧急求援。请把现在的变化先交接，不用补完问答。</p>;
 if(!c.urgent&&s.evidence)notice=verified
  ?<p>依据已核对：{s.evidence.map(i=>c.evidence?.[i]?.feedback).filter(Boolean).join(' ')}</p>
  :<p>{pair?'两条线索还不能组成所需对照，可取消错误项再核对。':c.evidence?.[s.evidence[0]]?.feedback}</p>;
 if(!c.urgent&&s.decision!==null&&s.decision!==c.accepted)notice=<p>{c.wrong[s.decision]||'再对照已核实的线索。'}</p>;
 const live=<div className="story-clinic-feedback" ref={announcement} role="status" tabIndex={-1}>{notice}</div>;
 return <section className="story-clinic" aria-label={c.name+' · '+c.title} data-story-case={c.id}>
  <header className="story-clinic-heading"><span>第 {c.day} 日来访 · {c.category}</span><h2>{c.name}｜{c.title}</h2></header>
  {!c.urgent&&art}
  <p className="story-clinic-note">虚构教学情境，不作为现实诊疗建议。</p>
  <blockquote>「{c.urgent?c.urgentQuote??c.opening:c.opening}」</blockquote>
  {review?<section className="story-clinic-panel">
   <h3>{c.urgent?'已求援并收到交接回执':'当诊反馈 · 已归档'}</h3>
   {c.urgent?<><p>交接首句：{c.urgentQuote}</p>{s.handoff!==null&&<p>{c.handoff?.[s.handoff]?.detail}</p>}<p>分流已完成，患者结局未判定。没有进入普通诊疗。</p></>
     :<><p>本次选择：{c.options[c.accepted]}</p><p>{c.feedback}</p></>}
   <details><summary>回看这次留下的线索</summary>{s.read.length?qList.filter((_,i)=>s.read.includes(i)):<p>交接优先，未要求补问。</p>}</details>
   {!c.urgent&&<p className="story-clinic-note">本案无自动复诊，不提供处方或疗效判定。</p>}
  </section>:c.urgent?<section className="story-clinic-panel story-clinic-urgent">
   {!s.help?<><p>情况突然加重。先紧急求援，再交接；不需要完成舌诊、问诊或治疗操作。</p>
    <button type="button" className="story-clinic-action urgent" onClick={()=>send({type:'help'})}>暂停问诊，立即求援</button></>:
    <>{live}<p><strong>交接首句已自动带上：</strong>{c.urgentQuote}</p>
    <div className="story-clinic-options">{c.handoff?.map((h,i)=><button type="button" key={h.key} className="story-clinic-option" aria-pressed={s.handoff===i} onClick={()=>send({type:'handoff',index:i})}>{h.label}</button>)}</div>
    {s.handoff!==null&&<p>{c.handoff?.[s.handoff]?.detail}</p>}
    <button type="button" className="story-clinic-action" disabled={s.handoff===null} onClick={()=>send({type:'receipt'})}>确认收到交接回执</button>
    <details><summary>可选：回看已知经过（不阻拦交接）</summary>{qList}</details></>}
  </section>:<>
   <p>{c.premise}</p>
   <section className="story-clinic-panel"><h3>听清经过</h3><p className="story-clinic-note">已阅读 {s.read.length}／{c.questions.length} 条，任意顺序。</p>{qList}</section>
   {c.evidence&&<section className="story-clinic-panel"><h3>核对依据</h3><p>{c.evidencePrompt}</p>
    <div className="story-clinic-options">{c.evidence.map((e,i)=><button type="button" className="story-clinic-option" key={i} disabled={s.read.length!==c.questions.length}
     aria-pressed={pair?s.picked.includes(i):s.evidence?.includes(i)??false} onClick={()=>send({type:'evidence',index:i})}>{e.label}</button>)}</div>
    {pair&&<><p className="story-clinic-note">已选 {s.picked.length}／2；再点已选卡可取消。</p>
     <button type="button" className="story-clinic-action" disabled={s.picked.length!==2} onClick={()=>send({type:'verify'})}>核对这两条</button></>}
    {s.evidence&&<p className="story-clinic-note">回看 · {s.evidence.map(i=>'线索 '+((c.evidence?.[i]?.source??0)+1)).join('、')}</p>}
   </section>}
   <section className="story-clinic-panel"><h3>选择下一步</h3><p>{verified?'选择符合已有线索与来访者边界的方案。':'先听完关键经过并核对依据。'}</p>
    <div className="story-clinic-options">{c.options.map((text,i)=><button type="button" className="story-clinic-option" key={i} disabled={!verified} aria-pressed={s.decision===i} onClick={()=>send({type:'decision',index:i})}>{text}</button>)}</div>
    {live}
   </section>
   <details><summary>这次没做舌诊</summary><p className="story-clinic-note">{c.tongue.reason}</p></details>
  </>}
  {c.urgent&&art}
 </section>;
}
