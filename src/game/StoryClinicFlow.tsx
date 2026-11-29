import { isXiaohongshu } from '../h5/channel';
import {storyExamFor,storyExamChoice,storyQuestionOptions} from './story-exam-pilot';
import type {Clue} from './content';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Check} from '@phosphor-icons/react';
import ConsultationFrame from './ConsultationFrame';
import InquiryRound from './InquiryRound';
import ClinicDecisionFrame,{DecisionFeedback} from './ClinicDecisionFrame';
import {playGameSound} from './game-audio';
import {recordedStoryCase,storyEvidenceReady,type StoryCase,type StoryProgress,type StoryAction} from './story-clinic';
type Base={c:StoryCase;s:StoryProgress;act:(a:StoryAction)=>boolean};
const labels=['A','B','C'];
/** Every option is a real question this patient can answer; the score is about which
 *  thread it opens, never about spotting a rude or careless sentence. */
export {storyQuestionOptions} from './story-exam-pilot';
export function StoryConsultation({c,s,act,clueCount,onRecord,clues=[]}:{clueCount:number;clues?:Clue[];onRecord:()=>void}&Base){
 const index=s.round??0,q=c.questions[index],answered=s.read.includes(index),selected=s.answerChoices?.[index],correct=index%3===selected;
 const pilot=storyExamFor(c.id),partial=s.partial?.includes(index),choice=selected===undefined?undefined:storyExamChoice(c.id,index,selected);
 const options=storyQuestionOptions(c,index),picked=selected===undefined?undefined:options[selected],history=s.read.filter(i=>i!==index),recorded=(i:number)=>clues.find(f=>f.id==='story-note-'+i);
 const feedback=useRef<HTMLDivElement>(null),pending=useRef(false);
 useEffect(()=>{if(visibleOutcome()&&pending.current){feedback.current?.scrollIntoView({block:'nearest'});pending.current=false;}},[s,index]);
 const visibleOutcome=()=>answered;
 const something=<div className="qinghe-inquiry-progress" aria-live="polite"><span>第 {index+1} 轮 / 共 {c.questions.length} 轮</span><strong>已记线索 {s.read.length} 项</strong></div>;
 const priority=c.urgent?<section className="clinical-sheet" data-testid="story-emergency-priority">
  {!s.help?<><p>来访者的情况突然加重。请先紧急求援，不须先问诊或检查。</p>
   <button className="clinical-next story-emergency" type="button" onClick={()=>act({type:'help'})}>暂停问诊，立即求援 <ArrowRight size={19}/></button></>:
   <>
    <DecisionFeedback status="correct" label="已发出求援" message="交接首句已带上当前的变化，不用补问才能交接。"/>
    <p><strong>交接首句：</strong>{c.urgentQuote}</p>
    <div className="clinical-options story-decision-options">{c.handoff?.map((h,i)=><button type="button" key={h.key} aria-pressed={s.handoff===i} onClick={()=>act({type:'handoff',index:i})}>{h.label}</button>)}</div>
    {s.handoff!==null&&<p>{c.handoff?.[s.handoff]?.detail}</p>}
    <details><summary>回看已知经过（可选）</summary>{c.questions.map((q,i)=><article key={i}><button className="consult-choice" type="button" aria-expanded={s.read.includes(i)} onClick={()=>act({type:'read',index:i})}>{q.prompt}</button>{s.read.includes(i)&&<p>“{q.answer}”</p>}</article>)}</details>
   </>}
 </section>:undefined;
 return <ConsultationFrame name={c.name} portrait={c.portrait} quote={c.urgent?c.urgentQuote??c.opening:c.opening} clueCount={clueCount}
  layout="case-plan-consultation qinghe-inquiry-consultation" priority={priority} onRecord={!c.urgent||s.help?onRecord:undefined}>
  {!c.urgent&&<>{something}<InquiryRound key={index} title={pilot?.turns[index].topic??q.prompt} options={options} patient={c.name} feedback={feedback}
   choice={answered?{question:!partial&&recorded(index)&&recorded(index)!.detail!==q.note?'当时保存的本轮回答':selected===undefined?q.prompt:options[selected].question,answer:recorded(index)?.title??(partial?choice?.answer??(picked as {answer?:string}|undefined)?.answer??q.answer:q.answer),points:partial?5:correct||selected===undefined?10:5,
    label:partial?'先记到这里':!pilot&&!correct&&selected!==undefined?'先记录原话，不替来访者下结论':'问答已记入病案',feedback:partial?'这句问到一部分。再补一句，把剩下的说清。':correct||selected===undefined||pilot?(recorded(index)?.detail??q.note):'这句预设了结论。患者原话照实记录；'+q.note}:undefined}
   onAnswer={key=>{pending.current=true;if(act({type:'answer',index,choice:labels.indexOf(key)}))playGameSound('inquiry');else pending.current=false;}}
   history={history.length>0&&<details className="qinghe-inquiry-history"><summary>回看前 {history.length} 轮问答</summary>{history.map(i=><article key={i}><h3>{recorded(i)&&recorded(i)!.detail!==c.questions[i].note?'当时保存的第 '+(i+1)+' 条回答':c.questions[i].prompt}</h3><p>“{recorded(i)?.title??c.questions[i].answer}”</p></article>)}</details>}/>
   <details className="visit-optional-nav"><summary>本案资料与未采集项</summary><p>{c.premise}</p><p>{c.tongue.reason} 不生成未采集的脉象。</p></details></>}
 </ConsultationFrame>;
}
export function StoryDecision({c,s,act,onRecord,onBack,clues=[]}:Base&{clues?:Clue[];onRecord:()=>void;onBack:()=>void}){
 const material=recordedStoryCase(c,clues),pair=material.evidenceMode==='pair',verified=storyEvidenceReady(c,s),seen=s.evidence!==null;
 const reviewing=s.stage==='evidence'&&!!material.evidence;
 const isEpisode=reviewing&&c.id==='story-liang-tang'&&material===c, isQuote=reviewing&&c.id==='story-jiang-fu'&&material===c;
 const highShelf=c.id==='story-shen-yanzhi',isPosture=reviewing&&(highShelf||c.id==='story-tian-maizhi')&&material===c;
 const photoClock=reviewing&&c.id==='story-wen-ling'&&material===c;
 const displayKinds=isPosture?(highShelf?['头上高架','身前桌面','眼前的物件']:['尚未确认','台下 · 缝制','台上 · 举偶']):photoClock?['上午 · 试鞋时','旁人的解释','周末 · 同一双鞋']:['广播','午休','换岗'];
 const selected=reviewing?(s.evidence?.map(i=>material.evidence?.[i]?.label).filter(Boolean)??[]):[];
 return <ClinicDecisionFrame name={c.name}>
  <div className="clinical-sheet">
   <span className="small-label">{c.name} · 本次接诊</span><h3>{reviewing?material.evidencePrompt??'核对本次记录':'把患者说的记下来'}</h3>
   {(isQuote||isEpisode||isPosture||photoClock)&&<p className="muted">{photoClock?'只核对照片拍摄的时段和她的原话。本次没有可核对的脚踝照片。':isPosture?'只比她已经做过的动作，不请患者重做；没收录手部、舌或脉图。':isQuote?'这里只核本人怎么说；未采集舌、脉和气味资料。':'数清有几阵、每阵响几下是两件事；没有录音、舌或脉的检查资料。'}</p>}
   {reviewing&&<div className={'story-decision-options'+(isEpisode||isPosture||photoClock?' story-episode-options':'')} data-testid={isEpisode?'story-episode-sort':isQuote?'story-direct-quote':isPosture?'story-posture-compare':photoClock?'story-photo-context':undefined}>{material.evidence!.map((e,i)=><button type="button" key={i} aria-pressed={pair?s.picked.includes(i):s.evidence?.includes(i)??false} onClick={()=>act({type:'evidence',index:i})}>{(isEpisode||isPosture||photoClock)&&<small>{displayKinds[i]}</small>}{e.label}</button>)}</div>}
   {isEpisode&&verified&&<p role="status" className="choice-basis" data-testid="story-episode-split"><strong>这次分开记：</strong>广播中一阵（记得五下）；午休一阵（声数未知）。换岗单独留下，不计作发作。</p>}
   {reviewing&&pair&&<button type="button" className="clinical-next" disabled={s.picked.length!==2} onClick={()=>act({type:'verify'})}>核对这两条 <ArrowRight size={19}/></button>}
   {isPosture&&verified&&<p role="status" className="choice-basis" data-testid="story-posture-split"><strong>姿势对照：</strong>{highShelf?'轻的空罐要举高，他说不舒服；较重的釉坯只在身前平移，那次做到了。':'坐着低位缝，她没留意到紧；高举维持时，她说左手两根发紧。没有实测时长。'}</p>}
   {reviewing&&seen&&<div className={'diagnosis-choice-feedback '+(verified?'correct':'review')}>
    <DecisionFeedback status={verified?'correct':'review'} label={verified?'已核对这部分记录':'这条还解释不了本案'}
     message={verified?s.evidence?.map(i=>material.evidence?.[i]?.feedback).filter(Boolean).join(' ')||'已核对患者说的经过。':pair?'再对照患者说的两段经过。':material.evidence?.[s.evidence?.[0]??-1]?.feedback??''}/>
   </div>}
   <div className="choice-basis" data-testid="story-close-summary">
    <b>{verified?'即将收进病案':'患者已经说清的经过'}</b>
    {selected.length>0&&verified&&<p>{selected.join('；')}</p>}
    {s.read.map(i=><p key={i}>{clues.find(f=>f.id==='story-note-'+i)?.detail??c.questions[i].note}</p>)}
    {verified&&<p>按本次所见留档，没确认的部分不写成结论。</p>}
   </div>
   <button type="button" className="clinical-back" onClick={onRecord}>查看本次病案</button>
   <button type="button" className="clinical-next" disabled={!verified} onClick={()=>act({type:'archive'})}>确认结案 · 查看当诊反馈 <ArrowRight size={19}/></button>
  </div>
  <button type="button" className="clinical-back" onClick={onBack}>{s.stage==='plan'?'回看判断依据':'回看问诊'}</button>
 </ClinicDecisionFrame>;
}
const AUDIO_ART=import.meta.env.BASE_URL+'assets/game/story-observation/';
const STORY_VOICE_CLIPS=[
 {label:'片段一 · 短句',file:'shen-short.mp3',caption:'「我先在这里歇一会儿。」'},
 {label:'片段二 · 较长的一段',file:'shen-long.mp3',caption:'「今晚的风从河岸吹过，远处的灯一盏一盏……」［停顿］「等一下，我先停会儿。」'},
] as const;
const STORY_NIGHT_CLIPS=[
 {label:'片段一 · 纪师傅自己的回忆',file:'ji-self.mp3',caption:'「我后半夜咳醒了，坐起来看了一下钟。再早的事，我睡着，不知道。」'},
 {label:'片段二 · 同屋看到和听到的事',file:'ji-witness.mp3',caption:'「那阵我看见他坐起来了。更早的时候隔着帘，只听见有咳嗽声，我没看见是谁。」'},
] as const;
export function StoryVoiceEvidence({c,act,onBack}:Pick<Base,'c'|'act'>&{onBack:()=>void}){
 const [heard,setHeard]=useState<number[]>([]),[read,setRead]=useState<number[]>([]);
 const audio=useRef<Array<HTMLAudioElement|null>>([]);
 const night=c.id==='story-ji-hongsheng', clips=night?STORY_NIGHT_CLIPS:STORY_VOICE_CLIPS;
 const ready=read.length===clips.length||heard.length===clips.length;
 const mode=heard.length===clips.length?'played':'captions';
 const mark=(set:(v:(x:number[])=>number[])=>void,i:number)=>set(xs=>xs.includes(i)?xs:[...xs,i]);
 return <ClinicDecisionFrame name={c.name}>
  <div className="clinical-sheet" data-testid="story-voice-evidence">
   <h3>{isXiaohongshu?'对照两段口述':night?'听他和同屋怎么说':'听前后两段，留意哪里停住'}</h3><p>{isXiaohongshu?'通过文字对照两段虚构口述，查找本次线索。':night?'是两段虚构合成口述，不是当夜录音，没有播放未知的咳声。也可只读字幕。':'声音为本机合成的虚构演绎，不是患者录音。也可只读字幕，声音大小不说明不适程度。'}</p>
   <div className="story-voices">{clips.map((a,i)=><article key={a.file}><b>{a.label}</b>
    {!isXiaohongshu&&<audio ref={el=>{audio.current[i]=el;}} controls preload="none" src={AUDIO_ART+a.file} aria-label={a.label}
     onPlay={()=>audio.current.forEach((el,j)=>{if(i!==j)el?.pause();})} onEnded={()=>mark(setHeard,i)}/>}
    <details onToggle={e=>{if(e.currentTarget.open)mark(setRead,i);}}><summary>读片段{['一','二'][i]}字幕</summary><p>{a.caption}</p></details></article>)}</div>
   <button type="button" className="clinical-next" disabled={!ready} onClick={()=>act({type:'reviewStoryAudio',mode})}>记录听读对照 · 核对依据 <ArrowRight size={19}/></button>
   <button type="button" className="clinical-back" onClick={()=>act({type:'observeStory',marked:false})}>暂未对照 · 保留缺口</button>
  </div><button type="button" className="clinical-back" onClick={onBack}>回看问诊</button>
 </ClinicDecisionFrame>;
}
export function StorySourceContrast({c,clues,act,onBack}:Pick<Base,'c'|'act'>&{clues:Clue[];onBack:()=>void}){
 const [read,setRead]=useState<number[]>([]);
 const cards=c.sourceCards??[];
 const ready=cards.length>0&&read.length===cards.length&&cards.every(card=>clues.some(f=>f.id==='story-note-'+card.questionIndex&&f.title.trim()));
 return <ClinicDecisionFrame name={c.name} sourceReview>
   <div className="clinical-sheet" data-testid="story-source-contrast">
    <h3>回看两段原话</h3><p>两段是这次保存的虚构人物口述。没有能核对的局部图、舌象或脉象；不靠半身照代替检查。</p>
    <div className="story-voices">{cards.map((card,i)=>{
      const f=clues.find(clue=>clue.id==='story-note-'+card.questionIndex);
      const original=f&&f.detail!==c.questions[card.questionIndex]?.note;
      return <article key={card.questionIndex}><details onToggle={e=>{if(e.currentTarget.open)setRead(old=>old.includes(i)?old:[...old,i]);}}>
        <summary>{original?'旧病案 · 第 '+(card.questionIndex+1)+' 轮口述':card.label}</summary>
        <p>{f?'“'+f.title+'”':'本段原话未采集。'}</p>{f&&<small>{f.detail}</small>}
      </details></article>;
    })}</div>
    <button type="button" className="clinical-next" disabled={!ready} onClick={()=>act({type:'reviewStorySources'})}>收好两段口述 · 核对依据 <ArrowRight size={19}/></button>
    <button type="button" className="clinical-back" onClick={()=>act({type:'observeStory',marked:false})}>暂未对照 · 保留缺口</button>
   </div>
   <button type="button" className="clinical-back" onClick={onBack}>回看问诊</button>
 </ClinicDecisionFrame>;
}
export function StoryRecord({c,s,clues=[]}:{c:StoryCase;s:StoryProgress;clues?:Clue[]}){
 const chief=clues.find(f=>f.id==='chief')?.title??(c.urgent?c.urgentQuote:c.opening);
 return <section className="clinical-sheet"><h3>{c.name} · {c.urgent?'分流记录':'本次病案'}</h3><p>“{chief}”</p>
  {s.read.length>0?<ul>{s.read.map(i=><li key={i}><strong>{clues.some(f=>f.id==='story-note-'+i&&f.detail!==c.questions[i].note)&&!s.partial?.includes(i)?'当时保存的第 '+(i+1)+' 条回答':c.questions[i].prompt}</strong><p>“{clues.find(f=>f.id==='story-note-'+i)?.title??c.questions[i].answer}”</p><small>{clues.find(f=>f.id==='story-note-'+i)?.detail??c.questions[i].note}</small></li>)}</ul>:<p>本次还未补问。</p>}
  {s.sourceReview&&<p>已读两段虚构口述 · 无局部、舌、脉资料</p>}
  {s.audioReview&&<p>{clues.find(f=>f.id==='story-audio-review')?.title??'已记录试听对照'} · 虚构声音</p>}
  {s.observation&&<p>{clues.find(f=>f.id==='story-observation')?.title??'望诊记录已保留'} · 舌象未采集</p>}{s.pulseSegments!==undefined&&<p>切脉模拟 {s.pulseSegments}/9 段 · 无可核对的病例脉象</p>}
  {c.urgent&&s.receipt&&<p><Check size={18}/>已求援、已交接；不判断患者疗效。</p>}
 </section>;
}
