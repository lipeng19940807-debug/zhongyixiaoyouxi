import SourceLink from '../h5/SourceLink';
import ClinicDecisionFrame,{DecisionFeedback} from './ClinicDecisionFrame';
import {prescriptionEvidenceMissing} from './treatment-result';
import {requiredInquiryFacts,scoredInquiryOf} from './qinghe-inquiry';
import {useLayoutEffect,useRef,useState,type Ref} from 'react';
import {ArrowRight,CheckCircle,Clock,Leaf,Lock,BookOpen,Question,Sparkle,WarningCircle} from '@phosphor-icons/react';
import {AXES,clinicalPatterns,clinicalCase,DIGEST_RECHECK_CASE,completeDecision,sourceById,patternById,type ClinicalDecision,type Axis} from './clinical';
import {caseDecisionComplete,getMaterial,type Game,type Visit} from './model';
import type {HerbId} from './content';
import {clinicalCourseComparison,clinicalGuidance,diagnosisChoiceEvidence,diagnosisChoiceFeedback,diagnosisFeedback,guidanceFactLabel,guidanceFactRoute,type ChoiceStatus} from './clinical-guidance';
import {playGameSound} from './game-audio';
import '../clinical.css';
import ClinicalReview from './ClinicalReview';
const AXIS_RESULT={
 correct:{label:'符合本例',icon:CheckCircle,description:'本次已记录的表现支持这一判断。'},
 review:{label:'需要调整',icon:WarningCircle,description:'当前记录不支持这个判断，可查看依据后再选。'},
 waiting:{label:'依据不足',icon:Question,description:'已有记录还不足以判断这一组。'},
 deferred:{label:'待辨 · 已保留',icon:Clock,description:'已保留你的待辨选择，可按目前记录继续。'},
} as const;
const AXIS_JUDGMENT_RESULT={
 correct:{label:'判断正确',icon:CheckCircle,description:'你的选择符合本例八纲判断。'},
 review:{label:'判断有误',icon:WarningCircle,description:'你的选择与本例八纲判断不符。'},
 deferred:{label:'待辨 · 未作判断',icon:Clock,description:'已保留待辨，本组未作判断。'},
} as const;
function AxisStatus({status}:{status:string}){
 const result=AXIS_JUDGMENT_RESULT[status as keyof typeof AXIS_JUDGMENT_RESULT];
 if(!result)return null;
 const Icon=result.icon;
 return <span className="axis-result-text"><Icon aria-hidden="true" size={20}/>{result.label}</span>;
}
type ChoiceFeedbackProps={
 kind:'pattern'|'method';
 status:ChoiceStatus;
 evidence:ReturnType<typeof diagnosisChoiceEvidence>;
 supplements:{id:string;label:string}[];
 onSupplement:(id:string)=>void;
 conflict?:boolean;
 feedbackRef?:Ref<HTMLDivElement>;
};
function ChoiceFeedback({kind,status,evidence,supplements,onSupplement,conflict,feedbackRef}:ChoiceFeedbackProps){
 const title=kind==='pattern'?'证候':'治法';
 const result=status==='unselected'?undefined:AXIS_RESULT[status];
 const label=status==='waiting'?'证据不足':status==='review'?(conflict?'与已提交证候不符':'与本例不符'):result?.label;
 const message=status==='waiting'?'目前的记录还不足以核对这个'+title+'，可保留判断继续。'
  :conflict?'已提交的治法与证候不对应。'
  :status==='correct'?'以下已记录的表现支持这个'+title+'。'
  :'本次记录未支持所选'+title+'。';
 return <div className={result?'diagnosis-choice-feedback '+status:undefined} data-testid={kind+'-choice-feedback'} data-status={status}>
  <DecisionFeedback status={status} label={label} message={message} target={feedbackRef}/>
  {result&&<>
   <div className="choice-basis">
    <b>本次已记录</b>
    {evidence.basis.length>0?<ul>{evidence.basis.slice(0,3).map(item=><li key={item}>{item}</li>)}</ul>:<p>暂无线索可供核对。</p>}
   </div>
   {status==='waiting'&&<div className="choice-gaps">
    <b>还缺</b>
    <p>{evidence.gaps.map(gap=>gap.label).join('、')}</p>
    {supplements.map(action=><button type="button" className="choice-feedback-action" key={action.id} onClick={()=>onSupplement(action.id)}>{action.label}<ArrowRight size={18} aria-hidden="true"/></button>)}
   </div>}
  </>}
 </div>;
}

function SubmittedChoice({kind,label}:{kind:'pattern'|'method';label:string}){
 return <div className="diagnosis-choice-submitted" data-testid={kind+'-choice-submitted'}>
  <Leaf size={18} aria-hidden="true"/><strong>{label}</strong>
  <small className="diagnosis-choice-selected">已提交</small><Lock size={18} aria-hidden="true"/>
 </div>;
}

function CourseComparison({game}:{game:Game}){
 const notes=clinicalCourseComparison(game);
 if(!notes)return null;
 return <details className="clinical-course-comparison" data-testid="course-comparison">
  <summary>
   <BookOpen size={20} aria-hidden="true"/><strong>病程对照</strong>
   <span className="course-expand" aria-hidden="true">展开</span>
   <span className="course-collapse" aria-hidden="true">收起</span>
  </summary>
  <p className="course-comparison-caption">本次已记录</p>
  <div className="course-comparison-columns">
   <section>
    <h4>起病与经过</h4>
    {notes.course?<p>{notes.course.clue.title}{notes.course.partial&&<small>部分记录 · 经过待补全</small>}</p>
     :<p className="course-missing">待补 · 尚未记下起病与经过</p>}
   </section>
   <section>
    <h4>伴随表现</h4>
    {notes.accompanying.length>0?<ul>{notes.accompanying.map(note=><li key={note.id}>
     {note.clue.title}{note.partial&&<small>部分记录 · 细节待补全</small>}
    </li>)}</ul>:<p className="course-missing">待补 · 尚未记下伴随表现</p>}
   </section>
  </div>
 </details>;
}

type Props={game:Game;onChange:(decision:ClinicalDecision)=>void;onContinue:()=>void;onObserve?:()=>void;onRoute:(route:string,extra?:Partial<Game>)=>void};
export function ClinicalDiagnosis({game,onChange,onContinue,onObserve,onRoute}:Props){
 const draft=game.draft!,c=clinicalCase(draft.caseId)!,decision=draft.clinical??{eight:{},pattern:'',method:''};
 const openPlan=!!draft.casePlan;
 const patterns=clinicalPatterns(c.id);
 const allAxes=AXES.every(a=>decision.eight[a.id]);
 const mustCompleteEight=!!c.info.initial;
 const firstMissing=AXES.find(a=>!decision.eight[a.id]);
 const [axis,setAxisState]=useState<Axis>(mustCompleteEight&&!allAxes?firstMissing?.id??'location':decision.view?.axis??'location');
 const [step,setStepState]=useState<'eight'|'pattern'>(mustCompleteEight&&!allAxes?'eight':decision.view?.step==='basis'?'pattern':decision.view?.step??(openPlan?'pattern':'eight'));
 const [editingAxis,setEditingAxis]=useState(false);
 const review=step==='eight'&&allAxes&&!editingAxis;
 const feedbackRef=useRef<HTMLDivElement>(null),reviewRef=useRef<HTMLDivElement>(null),changed=useRef(false),feedbackTarget=useRef('axis');
 const submitted=useRef({pattern:decision.pattern,method:decision.method});
 const setAxis=(next:Axis)=>{setEditingAxis(true);setAxisState(next);onChange({...decision,view:{axis:next,step}});};
 const setStep=(next:typeof step)=>{setEditingAxis(false);setStepState(next);onChange({...decision,view:{axis,step:next}});};
 const change=(next:ClinicalDecision)=>{
  feedbackTarget.current=next.method!==decision.method?'method':next.pattern!==decision.pattern?'pattern':'axis';
  changed.current=true;
  if(step==='eight'&&!allAxes&&AXES.every(a=>next.eight[a.id]))setEditingAxis(false);
  onChange({...next,view:{axis,step}});
 };
 useLayoutEffect(()=>{
  const before=submitted.current;
  if((!before.pattern&&decision.pattern)||(!before.method&&decision.method))playGameSound('inquiry');
  submitted.current={pattern:decision.pattern,method:decision.method};
  if(review)reviewRef.current?.scrollIntoView({block:'nearest'});
  else if(changed.current)feedbackRef.current?.scrollIntoView({block:'nearest',behavior:game.settings.reduceMotion?'instant':'smooth'});
  changed.current=false;
 },[review,decision.eight[axis],decision.pattern,decision.method]);
 const scored=scoredInquiryOf(draft);
 const required=scored?requiredInquiryFacts(c.id,true):undefined;
 const active=AXES.find(a=>a.id===axis)!,guide=clinicalGuidance(c.id,draft.clues,draft.diagnosticRun,required)!,feedback=diagnosisFeedback(c.id,decision,draft.clues,draft.diagnosticRun,required)!;
 const supplement=(id:string)=>{
  if(id==='revisit'){onRoute('revisit');return;}
  if(id==='inquiry-review'){onRoute('visit');return;}
  const {route,extra}=guidanceFactRoute(id,draft.id);
  onRoute(route,extra);
 };
 const evidence=diagnosisChoiceEvidence(game,guide),choices=diagnosisChoiceFeedback(c.id,decision,evidence);
 const missingIds=evidence.gaps.flatMap(gap=>gap.ids);
 const supplements=[...new Set(missingIds.map(id=>scored&&guidanceFactRoute(id,draft.id).route==='visit'&&id!=='revisit'?'inquiry-review':id))].map(id=>({
  id,label:id==='revisit'?'回看患者手记':id==='inquiry-review'?'回看三轮问诊':id==='pulse'?'补采切脉资料':'补充'+guidanceFactLabel(c.id,id),
 }));
 const prior=game.visits.find(v=>v.id===draft.previousVisitId)?.clinical?.pattern;
 const status=feedback.axes[axis].judgment;
 const result=AXIS_JUDGMENT_RESULT[status as keyof typeof AXIS_JUDGMENT_RESULT];
 const axisEvidence=guide.axes[axis];
 const axisLocked=!!decision.eight[axis];
 const nextAxis=AXES.slice(AXES.indexOf(active)+1).find(a=>!decision.eight[a.id])??AXES.find(a=>!decision.eight[a.id]);
 return <ClinicDecisionFrame name={c.info.name}>
  {c.id===DIGEST_RECHECK_CASE&&prior&&<aside className="clinical-guidance waiting">
   <h4>上次判断 · {patternById(prior)?.name}</h4>
   <p>把新的饭后记录放进来，你会保留上次判断，还是重新选？</p>
  </aside>}
  <nav className="clinical-steps clinical-decision-steps" aria-label="辨证步骤">{[['eight','八纲'],['pattern','证候治法']].map(([id,title],i)=><button key={id} aria-current={step===id?'step':undefined} disabled={id==='pattern'&&!allAxes&&(mustCompleteEight||!openPlan)} onClick={()=>setStep(id as typeof step)}><small>0{i+1}</small>{title}{openPlan&&!mustCompleteEight&&id==='eight'?'（可选）':''}</button>)}</nav>
  <CourseComparison key={draft.id} game={game}/>
  {review&&<div className="clinical-sheet axis-review" ref={reviewRef} data-testid="eight-axis-review">
   <h3>八纲已提交 {AXES.length} / {AXES.length}</h3>
   <div className="axis-review-list">
    {AXES.map(a=><button type="button" key={a.id} data-axis={a.id} data-status={feedback.axes[a.id].judgment} data-evidence={guide.axes[a.id].ready?'ready':'incomplete'} onClick={()=>setAxis(a.id)}>
     <b>{a.name}</b><span className="axis-review-choice">{decision.eight[a.id]}<small>{guide.axes[a.id].ready?'本组线索已齐':'本组线索尚未采齐'}</small></span>
     <AxisStatus status={feedback.axes[a.id].judgment}/><ArrowRight aria-hidden="true" size={18}/>
    </button>)}
   </div>
   {result&&<p className="axis-review-last" role="status"><b>{active.name}</b>{result.description}</p>}
   <p>点任一组回看。已提交的判断不能修改。</p>
   <button className="clinical-next" onClick={()=>setStep('pattern')}>下一步 · 证候与治法<ArrowRight size={19}/></button>
  </div>}
  {step==='eight'&&!review&&<div className="clinical-sheet axis-edit">
   <span className="small-label">先辨八纲 · 每次只做一组</span>
   <div className="clinical-axis-tabs">{AXES.map(a=><button type="button" key={a.id} className={axis===a.id?'active':''} aria-pressed={axis===a.id} onClick={()=>setAxis(a.id)}><b>{a.name}</b><small>{decision.eight[a.id]??'待选择'}</small></button>)}</div>
   <h3>{active.name} · 你如何判断？</h3>
   <p className="clinical-help">{active.help}</p>
   <p className="axis-submit-hint" id="axis-submit-hint">{axisLocked?<><Lock size={16} aria-hidden="true"/>本组已提交，不能改选。补充线索后仍保留本次判断。</>:'每组只可提交一次。选定即提交。'}</p>
   <div className="clinical-options" data-submitted={axisLocked}>{active.choices.map(v=><button type="button" key={v} data-eight-choice={v} disabled={axisLocked} aria-describedby="axis-submit-hint" aria-pressed={decision.eight[axis]===v} aria-label={v} data-judgment={decision.eight[axis]===v?status:undefined} className={decision.eight[axis]===v?'selected':''} onClick={()=>change({...decision,eight:{...decision.eight,[axis]:v}})}>
    <span>{v}</span>{decision.eight[axis]===v&&<small className="axis-choice-selected"><Lock size={12} aria-hidden="true"/>已提交 · {result?.label}</small>}
   </button>)}</div>
   <div className={result?'axis-feedback '+status:undefined} ref={feedbackRef} role="status" aria-atomic="true" data-testid="eight-axis-feedback" data-status={status}>
    {result&&<>
     <AxisStatus status={status}/><p>{status==='deferred'?result.description:<>你的“{decision.eight[axis]}”{status==='correct'?'符合':'与'}本例八纲判断{status==='correct'?'。':'不符。'}</>}</p>
     <div className="axis-evidence-status" data-testid="eight-axis-evidence" data-status={axisEvidence.ready?'ready':'incomplete'}>
      <b>{axisEvidence.ready?'本组线索已齐':'线索尚未采齐'}</b>
      <p>{axisEvidence.ready?'本次已采依据见下方记录。':'还缺：'+axisEvidence.missing.map(id=>guidanceFactLabel(c.id,id)).join('、')+'。已记录的线索仍保留。'}</p>
     </div>
    </>}
   </div>
   <details className="clinical-clues"><summary><Sparkle size={18}/>查看本组依据</summary>
    {guide.axes[axis].basis.map(f=><p key={f.id}>{f.title}</p>)}
    {guide.axes[axis].basis.length===0&&<p>还没有记录到这组可用的依据。</p>}
    {guide.axes[axis].ready?<p className="axis-recommendation">本例建议：<strong>{guide.axes[axis].choices.join(' / ')}</strong></p>:<p>依据不足，暂不能给出本组建议。</p>}
    {guide.axes[axis].missing.map(id=><button className="clinical-back" type="button" key={id} onClick={()=>supplement(id)}>{scored&&guidanceFactRoute(id,'').route==='visit'?'回看':'补充'}{guidanceFactLabel(c.id,id)}</button>)}
   </details>
   <button type="button" className="clinical-next" disabled={!decision.eight[axis]} onClick={()=>{if(allAxes)setEditingAxis(false);else if(nextAxis)setAxis(nextAxis.id);}}>
    {allAxes?'查看四组结果':nextAxis?'下一组 · '+nextAxis.name:'查看四组结果'}<ArrowRight size={19}/>
   </button>
  </div>}
  {step==='pattern'&&<div className="clinical-sheet diagnosis-choices">
   <details className="clinical-clues choice-records">
    <summary><Sparkle size={18} aria-hidden="true"/>查看本次记录</summary>
    {evidence.basis.map(item=><p key={item}>{item}</p>)}
    {evidence.basis.length===0&&<p>暂无线索可供核对。</p>}
   </details>
   <h3>哪组证候能解释本次表现？</h3>
   {decision.pattern?<SubmittedChoice kind="pattern" label={patternById(decision.pattern)?.name??decision.pattern}/>:<>
    <p className="clinical-help choice-submit-hint" id="pattern-submit-hint">每项只可提交一次。点选即提交。</p>
    <div className="clinical-patterns">
     {patterns.map(p=><button type="button" key={p.id} data-pattern-id={p.id} aria-describedby="pattern-submit-hint" onClick={()=>change({...decision,pattern:p.id})}><Leaf size={18} aria-hidden="true"/><span>{p.name}</span></button>)}
    </div>
   </>}
   <ChoiceFeedback kind="pattern" status={choices.pattern} evidence={evidence} supplements={supplements} onSupplement={supplement} feedbackRef={feedbackTarget.current==='pattern'?feedbackRef:undefined}/>
   <h3>对应的治法是？</h3>
   {!decision.pattern?<p className="clinical-help choice-submit-hint">提交证候后选择治法。</p>
    :decision.method?<SubmittedChoice kind="method" label={decision.method}/>:<>
     <p className="clinical-help choice-submit-hint" id="method-submit-hint">每项只可提交一次。点选即提交。</p>
     <div className="clinical-methods">
      {patterns.map(p=><button type="button" key={p.id} data-method-label={p.method} aria-describedby="method-submit-hint" onClick={()=>change({...decision,method:p.method})}><span>{p.method}</span></button>)}
     </div>
    </>}
   <ChoiceFeedback kind="method" status={decision.pattern?choices.method:'unselected'} evidence={evidence} supplements={supplements} onSupplement={supplement} conflict={choices.methodConflicts} feedbackRef={feedbackTarget.current==='method'?feedbackRef:undefined}/>
   <button className="clinical-next" disabled={!caseDecisionComplete(draft)} onClick={onContinue}>下一步 · 选择处置 <ArrowRight size={19}/></button>
  </div>}
  {onObserve&&(!mustCompleteEight||allAxes)&&<button className="clinical-back" onClick={onObserve}>暂缓用药，先观察</button>}
  {!openPlan&&<details className="clinical-sources"><summary><BookOpen size={17}/>本例编写依据</summary><p>{c.kind} · {c.authorship}</p>{c.sources.map(id=>{const source=sourceById(id);return <p key={id}><SourceLink href={source.url} target="_blank" rel="noreferrer">{source.title}</SourceLink><small>{source.scope}</small></p>;})}</details>}
 </ClinicDecisionFrame>;
}
export function ClinicalReportView({visit}:{visit:Visit}){
 const r=visit.clinicalReport;if(!r)return null;
 const doseIssue=(issue:string)=>{const [id,...rest]=issue.split('：');try{return getMaterial(id as HerbId)?.name?getMaterial(id as HerbId).name+'：'+rest.join('：'):issue;}catch{return issue;}};
 return <section className="clinical-sheet clinical-report"><span className="small-label">本次辨证复盘</span><h3>{r.needle?'选穴与点击已分别记录':r.matched?(visit.followupRecord?'本次变化与后续安排已核对':'方证与本例资料吻合'):'把待核对之处留在案头'}</h3><p>{r.summary}</p><ClinicalReview visit={visit}/><p>证候：{r.pattern?'一致':'需要重新对照'} · 治法：{r.method?'一致':'需要重新对照'} · 已记录依据：{r.evidence?'覆盖各维度':'尚未覆盖各维度'}</p>{r.missing.length>0&&<p>未采集：{r.missing.join('、')}</p>}{r.formula!==null&&<p>方药：{r.formula?(prescriptionEvidenceMissing(visit)?'配伍与克数符合本例，加味依据尚未记录':r.dose?'配伍与克数在本关研习范围':'克数或加味需核对'):'与已核对的本例方案不一致'}</p>}{r.doseIssues.map(x=><p key={x}>{doseIssue(x)}</p>)}{r.matchedRule&&<p>本次认可方案：{r.matchedRule}</p>}<p>{clinicalCase(visit.caseId)?.revision===r.caseRevision?clinicalCase(visit.caseId)?.differential:undefined}</p><details className="clinical-sources"><summary>查看依据与编写状态</summary><p>病例版本 {r.caseRevision} · 教学判定，尚未经执业中医逐案审稿。</p>{r.sources.map(id=>{const s=sourceById(id);return s?<p key={id}><SourceLink href={s.url} target="_blank" rel="noreferrer">{s.title}</SourceLink></p>:null;})}</details></section>;
}
