import {useId,useLayoutEffect,useRef,useState} from 'react';
import {ArrowRight,BookOpen,CheckCircle,Leaf,ArrowCounterClockwise} from '@phosphor-icons/react';
import {AXES} from './clinical';
import {clinicalReview,beginReviewPractice,chooseReviewPractice,reviewPracticeFeedback,type ReviewPractice} from './clinical-review';
import type {Visit} from './model';
import '../clinical-review.css';

// Keying the local session to the visit prevents one patient's practice carrying into another.
export default function ClinicalReview({visit}:{visit:Visit}){
 return <ReviewSession key={visit.id} visit={visit}/>;
}
function ReviewSession({visit}:{visit:Visit}){
 const review=clinicalReview(visit),[practice,setPractice]=useState<ReviewPractice|null>(null);
 const id=useId(),trigger=useRef<HTMLButtonElement>(null),practiceHeading=useRef<HTMLHeadingElement>(null);
 const opened=!!practice;
 useLayoutEffect(()=>{if(opened){practiceHeading.current?.scrollIntoView({block:'nearest'});practiceHeading.current?.focus({preventScroll:true});}},[opened,practice?.axis]);
 if(!review)return <aside className="clinical-review clinical-review-unavailable"><h3>八纲复盘</h3><p>这份旧案没有封存八纲参考，保留当时记录，不用新版答案补判。</p></aside>;
 const active=practice?review.axes.find(axis=>axis.axis===practice.axis)!:undefined;
 const feedback=active&&practice?.touched.includes(active.axis)?reviewPracticeFeedback(active,practice.choices[active.axis]??''):undefined;
 const close=()=>{setPractice(null);trigger.current?.focus({preventScroll:true});};
 return <section className="clinical-review" aria-labelledby={id+'-title'}>
  <header className="clinical-review-heading"><BookOpen size={21} aria-hidden="true"/><h3 id={id+'-title'}>八纲对照 · 看懂再试</h3><span>参考写在旁边</span></header>
  <p className="clinical-review-intro">{!review.hasReference?'这份记录未留下可用参考，先保留原判断。':review.differences?'有 '+review.differences+' 组和参考不同，看看线索，再试一次就好。':review.axes.some(axis=>!axis.hasReference)?'已保存的参考可逐项对照，没有参考的部分先保留。':'这次的八纲与封存参考一致，也可以随时再练练。'}</p>
  {!review.sameRevision&&<p className="clinical-review-caution">这是旧版封存参考，不套用新版病例，也不重算原得分。</p>}
  <div className="clinical-review-list">{review.axes.map(axis=><article className="clinical-review-row" key={axis.axis} data-state={!axis.hasReference||axis.evidence!=='complete'?'waiting':axis.matches?'match':'review'}>
   <div className="clinical-review-row-title"><h4>{axis.name}</h4><span>{!axis.hasReference?'未留参考':axis.evidence==='incomplete'?'依据待补':axis.evidence==='archived'?'旧案参考':axis.matches?'与参考一致':'再看这一组'}</span></div>
   <dl className="clinical-review-comparison"><div><dt>我的原判断</dt><dd>{axis.choice}</dd></div><div><dt>{axis.evidence==='archived'?'当时封存参考':'本例参考'}</dt><dd>{axis.accepted.join(' / ')||'未保存'}</dd></div></dl>
   {axis.basis.length>0&&<details className="clinical-review-evidence"><summary>看看已记录依据 · {axis.basis.length}条</summary><ul>{axis.basis.map(text=><li key={text}>{text}</li>)}</ul></details>}
   {axis.evidence==='incomplete'&&<p className="clinical-review-gap">{axis.missing.length?'原案还缺：'+axis.missing.join('、')+'。':'原案未保存足够依据。'}上面是病例编写参考，不代表当时已证实。</p>}
   {!axis.basis.length&&axis.evidence==='archived'&&<p className="clinical-review-gap">旧案未留下可核对的本项依据，只保留当时参考。</p>}
  </article>)}</div>
  <p className="clinical-review-disclaimer"><Leaf size={17} aria-hidden="true"/>游戏研习参考，不是现实诊疗结论。</p>
  {review.hasReference&&<button ref={trigger} type="button" className="clinical-review-start" aria-expanded={opened} aria-controls={id+'-practice'} onClick={()=>opened?close():setPractice(beginReviewPractice(review.axes))}><ArrowCounterClockwise size={20} aria-hidden="true"/>{opened?'收起小练习':'重新判断 · 小练习'}</button>}
  <p className="clinical-review-preserved">练习不改原记录、原得分，也不重复结算奖励。</p>
  {practice&&active&&<div className="clinical-review-practice" id={id+'-practice'}>
   <h4 ref={practiceHeading} tabIndex={-1}>重新想一想 · 只作练习</h4>
   <nav aria-label="复盘练习维度" className="clinical-review-tabs">{review.axes.map(axis=><button type="button" key={axis.axis} aria-current={axis.axis===active.axis?'step':undefined} onClick={()=>setPractice({...practice,axis:axis.axis})}>{axis.name}{practice.touched.includes(axis.axis)&&<small>已试</small>}</button>)}</nav>
   <fieldset><legend>{active.name} · 现在你会怎么选？</legend><div className="clinical-review-options">{AXES.find(axis=>axis.id===active.axis)!.choices.map(choice=><button type="button" key={choice} aria-pressed={practice.choices[active.axis]===choice} onClick={()=>setPractice(state=>chooseReviewPractice(state!,active.axis,choice))}>{choice}</button>)}</div></fieldset>
   <p className="clinical-review-practice-reference">{active.evidence==='archived'?'当时封存参考':'本例参考'}：<b>{active.accepted.join(' / ')||'未保存'}</b></p>
   <div className="clinical-review-feedback" role="status" aria-live="polite" data-match={feedback?.matches??false}>{feedback?<>{feedback.matches&&<CheckCircle size={19} aria-hidden="true"/>}{feedback.text}</>:'点一个选项就能核对，没有新分数，也不用全部改对。'}</div>
   <div className="clinical-review-practice-actions"><button type="button" onClick={close}>收好练习</button><button type="button" onClick={()=>setPractice({...practice,axis:review.axes[(review.axes.indexOf(active)+1)%review.axes.length].axis})}>看看下一组 <ArrowRight size={16} aria-hidden="true"/></button></div>
  </div>}
  <p className="clinical-review-followup">这里只复盘本次判断，不要求患者再次到诊。</p>
 </section>;
}
