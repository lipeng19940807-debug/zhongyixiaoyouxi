import InquiryRound from './InquiryRound';
import {useEffect,useLayoutEffect,useRef} from 'react';
import {answerScoredInquiry,getCase,type Game} from './model';
import {playGameSound} from './game-audio';
import {inquiryTurnId,scoredInquiryMaxScore,scoredInquiryOf,scoredInquiryOutcome,scoredInquiryRounds,scoredInquiryScore,type ScoredInquiry as InquiryState} from './qinghe-inquiry';
import '../qinghe-inquiry.css';

export function ScoredInquiryProgress({caseId,inquiry}:{caseId:string;inquiry:InquiryState}){
 const total=scoredInquiryRounds(caseId)!.length;
 const round=Math.min(inquiry.awaitingNext?inquiry.answers.length:inquiry.answers.length+1,total);
 return <div className="qinghe-inquiry-progress" aria-live="polite">
  <span>第 {round} 轮 / 共 {total} 轮</span>
  <strong data-testid="qinghe-inquiry-score">问诊 {scoredInquiryScore(caseId,inquiry)} / {scoredInquiryMaxScore}</strong>
 </div>;
}

type Props={game:Game;update:(fn:(g:Game)=>Game)=>boolean;onInteract:()=>void};
// "没留意/说不准" is an honest non-answer; repeating it as "已知" would read as if it held information.
const NO_FINDING=/没留意|说不准|记不清|说不清|不详|未留意|没比较过|没问过|没注意/;
export default function ScoredInquiry({game,update,onInteract}:Props){
 const draft=game.draft!,inquiry=scoredInquiryOf(draft)!,caseId=draft.caseId;
 const rounds=scoredInquiryRounds(caseId)!;
 const index=Math.min(inquiry.awaitingNext?inquiry.answers.length-1:inquiry.answers.length,rounds.length-1);
 const round=rounds[index];
 const chosen=inquiry.answers[index];
 const outcome=chosen&&scoredInquiryOutcome(caseId,index,chosen);
 const turn=draft.inquiry?.turns.find(item=>item.id===inquiryTurnId(caseId,index));
 // Carry the most recent answer that actually recorded something, so each round reads as a follow-up.
 const known=[...inquiry.answers.slice(0,index)].reverse()
  .map((key,i)=>scoredInquiryOutcome(caseId,index-1-i,key))
  .find(item=>item?.clue&&!NO_FINDING.test(item.answer));
 const context=index>0?(known?.answer??draft.clues.find(clue=>clue.id==='chief')?.title):draft.clues.find(clue=>clue.id==='chief')?.title;
 const heading=useRef<HTMLHeadingElement>(null);
 const feedback=useRef<HTMLDivElement>(null);
 const showFeedback=useRef(!!outcome);
 const lastIndex=useRef(index);
 const answerCount=inquiry.answers.length;
 const previousAnswer=useRef({visitId:draft.id,count:answerCount});
 useEffect(()=>{
  const previous=previousAnswer.current;
  previousAnswer.current={visitId:draft.id,count:answerCount};
  if(previous.visitId===draft.id&&answerCount===previous.count+1)playGameSound('inquiry');
 },[draft.id,answerCount]);
 useLayoutEffect(()=>{
  if(index!==lastIndex.current)heading.current?.closest('.h5-scroll')?.scrollTo({top:0});
  if(showFeedback.current&&outcome)feedback.current?.scrollIntoView({block:'nearest'});
  lastIndex.current=index;
  showFeedback.current=false;
 },[index,outcome]);
 return <InquiryRound
  title={round.title} options={round.options} patient={getCase(caseId).name} heading={heading} feedback={feedback}
   context={context}
  choice={outcome?{question:turn?.question??outcome.question,answer:turn?.answer??outcome.answer,points:outcome.points,
   label:(outcome.points===10?'完整线索':outcome.points===5?'部分线索':'未挖出新线索')+' +'+outcome.points+' 分',feedback:outcome.feedback}:undefined}
  onAnswer={key=>{onInteract();showFeedback.current=true;if(!update(g=>answerScoredInquiry(g,index,key as typeof round.options[number]['key'])))showFeedback.current=false;}}
  history={index>0&&<details className="qinghe-inquiry-history">
   <summary>回看前 {index} 轮问答</summary>
   {inquiry.answers.slice(0,index).map((key,i)=>{
    const earlier=scoredInquiryOutcome(caseId,i,key)!;
    const original=draft.inquiry?.turns.find(item=>item.id===inquiryTurnId(caseId,i));
    return <article key={i}><h3>{rounds[i].title} · +{earlier.points} 分</h3><p>{original?.question??earlier.question}</p><p>“{original?.answer??earlier.answer}”</p></article>;
   })}
  </details>}/>;
}
