import {useLayoutEffect,useRef,useState} from 'react';
import {playGameSound} from './game-audio';
import {ArrowRight,ChatCircle,Check,ClipboardText} from '@phosphor-icons/react';
import {DIGEST_RECHECK_CASE} from './clinical';
import {inquiryOptions,type inquiryProgress} from './dialogue';
import {ask,type Game} from './model';
import {nextRequiredInquiry,optionalMealGuidance} from './inquiry-flow';
import '../inquiry-choices.css';
import '../consultation-redesign.css';

type Progress=ReturnType<typeof inquiryProgress>;
const directions:Record<string,string>={course:'起病与经过',digest:'饮食与二便',general:'寒热与体力',associated:'兼症与处理'};
export function InquiryMeter({progress}:{progress:Progress}){return <div className="inquiry-meter" role="status" aria-live="polite"><b><ClipboardText size={17}/>问诊记录</b><span>必问 <strong>{progress.questions.filter(q=>!q.optional&&q.recorded).length}</strong> / {progress.questions.filter(q=>!q.optional).length} · 补充 {progress.questions.filter(q=>q.optional&&q.recorded).length}</span></div>;}
type Props={game:Game;progress:Progress;update:(fn:(g:Game)=>Game)=>boolean;onInteract?:()=>void};
export default function InquiryChoices({game,progress,update,onInteract}:Props){
 const d=game.draft!,{questions,requiredRemaining,optionalRemaining}=progress;
 const [direction,setDirection]=useState<string|undefined>(()=>nextRequiredInquiry(questions));
 const [lastAnswer,setLastAnswer]=useState<string|undefined>(d.inquiry?.current);
 const [hint,setHint]=useState('');
 const section=useRef<HTMLElement>(null),shouldReveal=useRef(false);
 // A successful global save retry may record the selected question after this component's callback returned false.
 const question=questions.find(q=>q.id===direction&&!q.recorded)??questions.find(q=>q.id===nextRequiredInquiry(questions));
 const mealGuidance=!requiredRemaining?optionalMealGuidance(questions):undefined;
 const last=questions.find(q=>q.id===(d.inquiry?.current??lastAnswer)&&q.recorded);
 const name=d.inquiry?.turns.find(t=>t.id===last?.id&&t.kind==='question');
 useLayoutEffect(()=>{if(!shouldReveal.current)return;shouldReveal.current=false;section.current?.scrollIntoView({block:'nearest',behavior:game.settings.reduceMotion?'instant':'smooth'});},[direction,lastAnswer,d.inquiry?.current,game.settings.reduceMotion]);
 const label=(q:Progress['questions'][number])=>q.optional?'饭后追问':d.caseId===DIGEST_RECHECK_CASE&&q.id==='digest'?'饭后记录':directions[q.id]??q.question;
 const choose=(id:string,optionHint?:string)=>{
  onInteract?.();
  if(!question)return;
  if(id!==question.id){setHint(optionHint??'这句没有补到当前线索，换一种问法试试。');return;}
  if(!update(g=>ask(g,id)))return;
  playGameSound('inquiry');
  setLastAnswer(id);setHint('');
  // Advance only after the real save succeeds. Optional questions are never answered automatically.
  setDirection(nextRequiredInquiry(questions,id));
  shouldReveal.current=true;
 };
 return <section ref={section} className="inquiry-choices inquiry-flow" aria-label="选择问法">
  {last&&<div className="inquiry-last-answer" role="status"><small><Check size={16}/>已记录 · {label(last)}</small><p>“{name?.answer??last.answer}”</p></div>}
  <div className="inquiry-choices-intro"><span className="inquiry-kicker">{question?(question.optional?'补充问询 · 可选':'第 '+(questions.filter(q=>!q.optional).findIndex(q=>q.id===question.id)+1)+' 问 / '+questions.filter(q=>!q.optional).length):'问诊小结'}</span><h2>{question?label(question):'关键问询已完成'}</h2><p>{question?(question.optional?'补问会记录患者原话，也可暂不追问继续诊察。':'选一句合适的问法，记录回答后自动进入下一题。'):optionalRemaining?'可以继续观察人物，也可以补问饭后变化。':'回答都已收好，可回看原话或按页底继续。'}</p></div>
  {mealGuidance&&<p className="inquiry-optional-guidance" id="optional-meal-guidance">{mealGuidance}</p>}
  {question&&<div className="inquiry-options">{inquiryOptions(d.caseId,question).map(option=><div className="inquiry-option" key={option.id}><button type="button" onClick={()=>choose(option.id,option.hint)}><ChatCircle size={20}/><span>{option.text}</span><ArrowRight size={18}/></button></div>)}</div>}
  {hint&&<p className="inquiry-retry" role="status">{hint}</p>}
  {!requiredRemaining&&optionalRemaining>0&&!question&&<button className="inquiry-optional" aria-describedby={mealGuidance?"optional-meal-guidance":undefined} onClick={()=>{setDirection(questions.find(q=>q.optional&&!q.recorded)?.id);setHint('');}}>补问饭后变化 <span>可选</span><ArrowRight size={18}/></button>}
  {question?.optional&&<button className="inquiry-skip" aria-describedby={mealGuidance?"optional-meal-guidance":undefined} onClick={()=>{setDirection(undefined);setHint('');}}>暂不追问，继续诊察</button>}
  {!!progress.collected&&<details className="inquiry-history"><summary>回看已记录的 {progress.collected} 条问答</summary>{questions.filter(q=>q.recorded).map(q=><div key={q.id}><b><Check size={14}/>{label(q)}</b><small>{q.question}</small><p>{d.inquiry?.turns.find(t=>t.id===q.id)?.answer??q.answer}</p></div>)}</details>}
 </section>;
}
