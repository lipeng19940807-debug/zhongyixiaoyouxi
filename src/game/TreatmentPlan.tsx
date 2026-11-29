import SourceLink from '../h5/SourceLink';
import {planEvidence,planTargets,type PlanTarget} from './three-patient-plan';
import {requiredInquiryFacts,scoredInquiryOf} from './qinghe-inquiry';
import {guidanceFactLabel} from './clinical-guidance';
import {playGameSound} from './game-audio';
import {useState,useRef,type ReactNode} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {dismissKeyboard} from '../h5';
import '../treatment-redesign.css';
import {CheckCircle,WarningCircle,Plus,Minus,ArrowCounterClockwise,Leaf,BookOpen,Coins,Check,ArrowLeft} from '@phosphor-icons/react';
import {ACUPUNCTURE_ENABLED,FORMULAS,MATERIALS,HERB_IDS,type HerbId} from './content';
import {clinicalCase,patternById} from './clinical';
import {formulaCandidates,treatmentFormulaGuidance,tentativeFormulas,treatmentEvaluation,recordedFacts} from './treatment-evaluation';
import {getCase,getMaterial,recipeWeight,chooseFormula,setCasePlanTarget,setHerbGrams,emptyStock,prescriptionShortage,buyPrescriptionShortage,visitFee,standardVisitFee,level,setVisitFee,feeLabel,canAffordRecipe,canConcludeFollowupWithObservation,type FeeChoice,type Game,type TreatmentUI} from './model';
import {CareScene,CareAction,HerbArt,FormulaArt} from './CareScene';
import {ClinicalNeedleEntry} from './ClinicalNeedle';
function PlanDialog({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 const restore=useRef(document.activeElement as HTMLElement|null);
 return <Dialog.Root open onOpenChange={open=>{if(!open){dismissKeyboard();onClose();}}}><Dialog.Overlay className="care-overlay plan-overlay"><Dialog.Content className="care-modal plan-modal" aria-describedby={undefined} onOpenAutoFocus={()=>dismissKeyboard()} onCloseAutoFocus={event=>{event.preventDefault();restore.current?.focus({preventScroll:true});}}><Dialog.Title>{title}</Dialog.Title>{children}</Dialog.Content></Dialog.Overlay></Dialog.Root>;
}
type Props={game:Game;update:(fn:(g:Game)=>Game)=>boolean;onBack:()=>void;onCommit:(route?:'observe',acceptMissingEvidence?:boolean)=>void;onObserve?:()=>void;onNeedle?:()=>void;onNeedleInquiry?:()=>void;onNeedleDiagnosis?:()=>void};
export default function TreatmentPlan({game:g,update,onBack,onCommit,onObserve,onNeedle,onNeedleInquiry,onNeedleDiagnosis}:Props){
 const d=g.draft!,c=getCase(d.caseId),medical=clinicalCase(d.caseId),candidates=formulaCandidates(d.caseId),f=FORMULAS.find(x=>x.id===d.formula),[drawer,setDrawer]=useState(false),[fee,setFee]=useState(false),[sources,setSources]=useState(false),[confirmMissing,setConfirmMissing]=useState(false);
 const rounds=scoredInquiryOf(d),required=requiredInquiryFacts(d.caseId,!!rounds);
 const ui=d.treatmentUI??{step:d.route==='formula'&&d.formula?'adjust':'select',selectedHerb:(f?Object.keys(f.recipe)[0]:'renshen') as HerbId,extras:[],recipes:{}} as TreatmentUI;
 const edit=(fn:(u:TreatmentUI)=>void)=>update(s=>{const n=structuredClone(s);n.draft!.treatmentUI??=structuredClone(ui);fn(n.draft!.treatmentUI!);return n;});
 const stage=ui.step,selected=ui.selectedHerb,ev=treatmentEvaluation(d,selected),plan=prescriptionShortage(g);
 const planMissing=d.casePlan&&!medical?.revisit?planEvidence(d).missing:[];
 const ready=d.casePlan?(medical?.revisit?d.casePlan.reviewed?.length===2:!planMissing.length):ev.ready;
 const choicesMatch=ev.report?.pattern&&ev.report.method&&patternById(d.clinical?.pattern??'')?.method===d.clinical?.method;
 const showCaseHints=!g.guidedExams||!medical||ready&&choicesMatch;
 const formulaGuide=treatmentFormulaGuidance(d);
 const recommended=formulaGuide.status==='recommended'?formulaGuide.formulas:[];
 const references=formulaGuide.status==='conditional'?formulaGuide.formulas:[];
 const tentative=d.casePlan||!showCaseHints||d.clinical?.pattern||d.clinical?.method?[]:tentativeFormulas(d.caseId,d.clues,d.diagnosticRun,required);
 const missing=d.route!=='formula'||medical?.revisit?[]:d.casePlan?planMissing:d.scoredInquiry?(ev.report?.missing??[]).map(id=>guidanceFactLabel(d.caseId,id)):[];
 const ids=f?[...new Set([...Object.keys(f.recipe) as HerbId[],...ui.extras,...HERB_IDS.filter(h=>d.recipe[h]>0)])]:[];
 const observeTargets=onObserve&&d.route==='observe'?planTargets(d.caseId):[];
 const canCommit=!!d.route&&(d.route==='observe'&&(!observeTargets.length||!!d.casePlan?.target)||d.route==='formula'&&canAffordRecipe(g,d.recipe)||d.route==='needle'&&d.shots.length===d.targets.length);
 const restore=()=>update(s=>{const n=structuredClone(s),x=n.draft!;x.treatmentUI??=structuredClone(ui);x.treatmentUI.undo={...x.recipe};x.recipe={...emptyStock(),...f!.recipe};x.treatmentUI!.lastChange='已恢复基础方';x.treatmentUI!.recipes[x.formula]={...x.recipe};return n;});
 const undo=()=>update(s=>{const n=structuredClone(s),x=n.draft!,old=x.treatmentUI!.undo;if(old){x.recipe={...old};x.treatmentUI!.undo=undefined;x.treatmentUI!.lastChange='已撤销上次加减';x.treatmentUI!.recipes[x.formula]={...x.recipe};}return n;});
 const [allFormulas,setAllFormulas]=useState(false);
 const visibleCandidates=tentative.length&&!allFormulas?candidates.filter(x=>tentative.includes(x.id)||x.id===d.formula):candidates;
 const observationReady=canConcludeFollowupWithObservation(g);
 const feeDraft=observationReady?{...d,route:'observe' as const}:d;
 const medicalLevel=level(g),standardFee=standardVisitFee(feeDraft,medicalLevel),baseFee=standardVisitFee(feeDraft);
 const selectMode=!observationReady&&stage==='select'&&d.route!=='needle'&&d.route!=='observe';
 const direction=showCaseHints&&ev.report?.formula;
 const range=ev.range,max=range?Math.max(range[1]+4,10,d.recipe[selected]):10;
 const needleOnly=ACUPUNCTURE_ENABLED&&selectMode&&candidates.length===0;
 return <CareScene title={observationReady?'本次复诊安排':needleOnly?'选择处置':selectMode?'以证选方':'处方加减'} subtitle={c.name+' · '+(selectMode?patternById(d.clinical?.pattern??'')?.name??'选一张方':observationReady||d.route==='observe'?'继续观察':f?.name??'本次方案')} onBack={()=>!observationReady&&stage==='adjust'&&d.route==='formula'?edit(u=>{u.step='select';}):onBack()}>
 <section className={'care-board treatment-board treatment-paper '+(selectMode?'formula-select-board':'formula-adjust-board')}>
  {observationReady?<>
   <div className="care-board-heading compact"><h2>本次资料支持先观察</h2><small>已核对本次变化和判断依据。</small></div>
   <div className="care-scroll care-explanation"><CheckCircle size={48}/><h3>不为结案而强行开药</h3><p>结案会封存这次记录。还没到观察时点的目标也会留在病案里。</p></div>
   <div className="care-board-footer">
    <div className="care-stock-line"><span>本次不配药</span><button onClick={()=>setFee(!fee)}><Coins size={15}/>{d.feeChoice&&d.feeChoice!=='standard'?'约定诊金 '+visitFee(feeDraft,medicalLevel):'标准诊金 '+standardFee}文</button></div>
    <CareAction onClick={()=>onCommit('observe')}>继续观察并结案</CareAction>
   </div>
  </>:selectMode?<><div className="care-board-heading"><span>从本次所见出发</span><h2>{needleOnly?'本次处置 · 针灸研习':'本次候选 · '+visibleCandidates.length+'方'}</h2><small>{recommended.length?'推荐可参考，加减由你定':references.length?'证治参考与缺失线索已分别列明，自主选方。':tentative.length?'资料有缺口，以下为待比较方向，不分推荐排名。由你决定处方。':'根据本次判断，选择处置方案。'}</small></div>
   <div className="care-scroll formula-candidates">
    {formulaGuide.status!=='none'&&<aside className={'formula-guidance '+formulaGuide.status} data-testid="formula-guidance" data-status={formulaGuide.status}>
     <h3><CheckCircle size={23} aria-hidden="true"/>证候、治法已对应</h3>
     <p className="formula-guidance-diagnosis">{formulaGuide.pattern} · {formulaGuide.method}</p>
     <div className="formula-guidance-directions"><b>{recommended.length?'推荐参考':'证治参考'}</b><strong>{formulaGuide.formulas.map(id=>FORMULAS.find(f=>f.id===id)?.name).join(' / ')}</strong></div>
     <p>{recommended.length?'本次必要线索已齐，按本例研习规则可参考以上方剂。':'以上为已提交证候、治法对应的参考方；本次线索尚未采齐，不代表方案已核对。'}</p>
     {references.length>0&&<p className="formula-guidance-gaps"><WarningCircle size={18} aria-hidden="true"/>还缺：{formulaGuide.missing.map(id=>guidanceFactLabel(d.caseId,id)).join('、')}</p>}
     <details className="formula-guidance-basis"><summary>查看本次依据与推荐理由</summary>
      <p>本例研习规则将“{formulaGuide.pattern}”及“{formulaGuide.method}”对应到以上方剂；选方、加减仍由你决定。</p>
      {formulaGuide.basis.length?formulaGuide.basis.map(fact=><p key={fact.id}>{fact.title}</p>):<p>本次还没有可用的必要线索记录。</p>}
     </details>
    </aside>}
    {ACUPUNCTURE_ENABLED&&onNeedle&&onNeedleInquiry&&<ClinicalNeedleEntry draft={d} onOpen={onNeedle} onInquiry={onNeedleInquiry} onDiagnosis={onNeedleDiagnosis??onBack}/>}{visibleCandidates.map(option=>{const picked=d.formula===option.id&&d.route==='formula',rec=recommended.includes(option.id),compare=tentative.includes(option.id),reference=references.includes(option.id),needs=medical?.rules.find(r=>r.formula===option.id)?.optional;return <button className={'formula-candidate formula-option '+(picked?'picked ':'')+(rec?'recommended':'')} key={option.id} data-formula-id={option.id} aria-pressed={picked} onClick={()=>update(s=>chooseFormula(s,option.id,true))}>
    <FormulaArt id={option.id} recipe={option.recipe}/>
    <span className="formula-option-copy"><strong className="formula-option-name">{option.name}</strong><span className="formula-option-meta">{rec?<em className="formula-option-badge">推荐</em>:compare?<em className="formula-option-badge comparison">待比较</em>:null}{reference&&<em className="formula-option-badge conditional">证治参考</em>}<small>{rec?(needs?'基础方 · 按兼证加味':'本例已核对的方剂方向'):reference?'对应已提交证治 · 线索待补':option.tag}</small></span></span>
    <span className="formula-option-state" aria-hidden="true">{picked?<CheckCircle size={24} weight="fill"/>:<Leaf size={24}/>}</span>
   </button>;})}
    {tentative.length>0&&<button className="care-inline-action" onClick={()=>setAllFormulas(!allFormulas)}>{allFormulas?'收起其他方剂':'查看其他方剂（可选）'}</button>}{recommended.length>0&&!d.casePlan&&<details className="care-details"><summary>看看推荐依据</summary>{recordedFacts(d.caseId,d.clues,d.diagnosticRun).map(x=><p key={x.id}>{x.title}</p>)}</details>}
   </div><div className="care-board-footer">{!needleOnly&&<><p className="care-status">{f?'已选 '+f.name+' · 克数由你来定':'先选一张方，再进入加减'}</p><CareAction disabled={!f||d.route!=='formula'} onClick={()=>edit(u=>{u.step='adjust';})}>选此方 · 去加减</CareAction></>}<CareAction quiet onClick={()=>d.casePlan?(onObserve??onBack)():update(s=>({...s,draft:{...s.draft!,route:'observe',recipe:emptyStock()}}))}>{d.casePlan&&!onObserve?'返回核对线索':'暂缓用药，继续观察'}</CareAction></div>
  </>:<>
   <div className="plan-scroll care-scroll" tabIndex={0} aria-label="处方与加减评估">
   <div className="care-board-heading compact"><h2>{d.route==='observe'?'本次继续观察':d.route==='needle'?'针灸操作已收好':f?.name+' · 自主加减'}</h2><small>{d.route==='formula'?'逐味调整，每次 1g · 点药名查看评估':'按实际记录确认结案，不重复操作。'}</small></div>
   {d.route==='formula'&&f?<>
    <div className="dose-list">{ids.map(id=><div className={'care-dose-row '+(selected===id?'selected '+(showCaseHints?(ev.doseState==='fit'?'fit':'needs-review'):''):'')} key={id}>
     <button className="care-herb-select" aria-pressed={selected===id} onClick={()=>edit(u=>{u.selectedHerb=id;})}><HerbArt id={id}/><span><strong>{getMaterial(id).name}</strong>{selected===id&&<small>{ev.properties?.text??('基础 '+(f.recipe[id]??0)+'g · 库存 '+g.stock[id]+'g')}</small>}</span></button>
     <div className="care-dose-controls"><button aria-label={'减少'+getMaterial(id).name+'1克'} disabled={!d.recipe[id]} onClick={()=>update(s=>setHerbGrams(s,id,d.recipe[id]-1))}><Minus size={20} weight="bold"/></button><label><input aria-label={getMaterial(id).name+'克数'} type="number" inputMode="numeric" min={0} max={999} step={1} value={d.recipe[id]} onFocus={()=>edit(u=>{u.selectedHerb=id;})} onChange={e=>update(s=>setHerbGrams(s,id,e.target.value===''?0:Number(e.target.value)))}/><span>g</span></label><button aria-label={'增加'+getMaterial(id).name+'1克'} disabled={d.recipe[id]>=999} onClick={()=>update(s=>setHerbGrams(s,id,d.recipe[id]+1))}><Plus size={20} weight="bold"/></button></div>
    </div>)}<button className="care-inline-action" onClick={()=>{setDrawer(true);playGameSound('drawer');}}><Plus size={18}/>据本次线索，加一味</button></div>
    {showCaseHints&&!d.casePlan&&<section className="care-evaluation" aria-label="实时配伍评估"><h3>{getMaterial(selected).name} · 当前评估</h3><div className="care-goals"><span>治法目标</span>{ev.goals.map(goal=><b key={goal.name} className={goal.ok?'good':'pending'}>{goal.name}{goal.ok?<Check size={16}/>:<WarningCircle size={16}/>}</b>)}</div><div className="care-goals"><span>配伍结构</span><b className={ev.structure?'good':'pending'}>{ev.structure?'基础方保留':'药味待核对'}{ev.structure?<Check size={16}/>:<WarningCircle size={16}/>}</b><button className="care-evidence-toggle" aria-label="查看配伍依据与药性出处" onClick={()=>setSources(!sources)} aria-expanded={sources}><BookOpen size={18}/></button></div>
     <div className="care-dose-caption"><strong>{getMaterial(selected).name}用量</strong><span>{range?'本关参考 '+range[0]+'～'+range[1]+'g':'暂无本例剂量规则'}</span></div>
     {range&&<div className="care-ruler" aria-label={'当前'+d.recipe[selected]+'克，本关参考'+range[0]+'至'+range[1]+'克'}><div className="ruler-track"><span className="ruler-reference" style={{left:range[0]/max*100+'%',width:(range[1]-range[0])/max*100+'%'}}/><span className={'ruler-marker '+(ev.doseState==='fit'?'good':'pending')} style={{left:Math.min(96,Math.max(4,d.recipe[selected]/max*100))+'%'}}>{d.recipe[selected]}g</span></div><div className="ruler-labels">{[0,range[0],range[1],max].map((n,i)=><span key={i} style={{left:n/max*100+'%'}}>{n}</span>)}</div></div>}
     <div className={'care-live-feedback '+(ev.doseState==='fit'&&ev.ready?'good':'pending')} role="status" aria-live="polite">{ev.doseState==='fit'&&ev.ready?<CheckCircle size={21}/>:<WarningCircle size={21}/>}<span><b>{ui.lastChange?.startsWith(getMaterial(selected).name)?ui.lastChange:'当前'+getMaterial(selected).name+' '+d.recipe[selected]+'g'}</b><small>{!ev.ready?'资料有缺口，配伍结论待复诊核对；可以保留本方结案':ev.doseState==='fit'?'在本关区间内，不必追求加满':range?(ev.doseState==='low'?'低于':'高于')+'本关参考区间，仍需调整':'此药暂无本例加减依据，请谨慎核对'}</small></span></div>
    </section>}
   </>:<div className="care-explanation"><CheckCircle size={48}/><h3>{d.route==='observe'?'暂缓用药，继续核对':'本轮操作已保存'}</h3><p>{d.route==='observe'?'本次资料与观察安排会如实保存在病案，恢复情况等待新的回访记录。':'操作记录与辨证分别评估，不以音游或落点成绩代替医学判断。'}</p></div>}
   {d.route==='formula'&&<>
    {showCaseHints&&!d.casePlan&&<details className="plan-fold"><summary>方剂与加减依据 <BookOpen size={18}/></summary><p>{medical?.differential??'旧案按原始资料保留。'}</p>{ev.report?.doseIssues.map(x=><p key={x}>{x.replace(/^([^：]+)：/,(_,id:string)=>(MATERIALS.find(m=>m.id===id)?.name??id)+'：')}</p>)}<p>本关克数仅为游戏研习规则，不是现实用药建议。</p><button className="care-inline-action" onClick={()=>setSources(true)}>查看出处与药性资料</button></details>}
    <div className="care-footer-tools"><button onClick={restore}><ArrowCounterClockwise size={15}/>恢复基础方</button><button disabled={!ui.undo} onClick={undo}>撤销加减</button></div>
    {plan.items.length>0&&<div className="plan-stock"><p>缺药 {plan.items.map(x=>getMaterial(x.id).name).join('、')}</p><button className="care-restock" disabled={g.cash<plan.cost} onClick={()=>update(s=>buyPrescriptionShortage(s,'plan-stock-'+d.id+'-'+s.transactions.length))}>一键补齐 · {plan.cost}文{g.cash<plan.cost?'（资金不足）':''}</button></div>}
   </>}
   {observeTargets.length>0&&<fieldset className="case-plan-targets">
    <legend>本次观察重点</legend>
    {observeTargets.map(target=><label key={target.id}><input type="radio" name="case-plan-target" checked={d.casePlan?.target===target.id} onChange={()=>update(s=>setCasePlanTarget(s,target.id as PlanTarget))}/>{target.label}</label>)}
   </fieldset>}
   {d.route!=='formula'&&<button className="care-inline-action" onClick={()=>update(s=>({...s,draft:{...s.draft!,route:null}}))}><ArrowLeft size={16}/>返回方案选择</button>}
   <p className={'care-status '+(ev.matched?'good':'pending')}>{d.route!=='formula'?'本次安排已收好':d.casePlan||!showCaseHints?'按本次判断确认，结案后可回看依据。':ev.matched?'本例方案已核对':!ev.ready?'资料仍待核对，可保留自己的判断结案':direction?'方剂方向可参考，克数或配伍待核对':'此方与本例资料待核对'}</p>
   </div>
   <div className="care-board-footer plan-confirm"><div className="care-stock-line"><span>{d.route==='formula'?'合计 '+recipeWeight(d.recipe)+'g · ':''}{d.route==='observe'?'本次不配药':plan.items.length&&d.route==='formula'?'缺药 '+plan.items.length+'味':'材料已齐'}</span><button onClick={()=>setFee(!fee)} aria-label="调整诊金"><Coins size={15}/>{d.feeChoice&&d.feeChoice!=='standard'?'约定诊金 '+visitFee(feeDraft,medicalLevel):'标准诊金 '+standardFee}文</button></div>
    <>{d.route==='formula'&&<p className="treatment-fee-note">治疗无效时按约定诊金的一半结算。</p>}</><CareAction disabled={!canCommit} onClick={()=>{dismissKeyboard();if(missing.length)setConfirmMissing(true);else onCommit();}}>{canCommit?'确认方案 · 查看推演':observeTargets.length?'先选一项观察重点':'先补齐药材，再确认'}</CareAction>
   </div>
  </>}
 </section>
 {confirmMissing&&<PlanDialog title="还有重要线索待核对" onClose={()=>setConfirmMissing(false)}>
  <p>这次还缺：{missing.join('、')}。{rounds?'可以先观察。':'可以回去补查或先观察。'}如果保留现在的方案，结案会明确标记仍待核对。</p>
  <CareAction onClick={()=>onCommit(undefined,true)}>明确保留缺口 · 结案</CareAction>
  <CareAction quiet onClick={onBack}>{rounds?'返回核对':'回去补查'}</CareAction>
  {onObserve&&<CareAction quiet onClick={()=>{setConfirmMissing(false);onObserve();}}>暂缓用药，继续观察</CareAction>}
 </PlanDialog>}
 {drawer&&<PlanDialog title="加一味，先看依据" onClose={()=>setDrawer(false)}>{showCaseHints&&ev.additions.map(a=><p key={a.id} className="care-source-note">{getMaterial(a.id).name}：{a.reason}</p>)}<small>加入时为0g，请自行决定克数。</small><div className="care-scroll extra-herbs">{MATERIALS.filter(m=>m.id!=='needle'&&!ids.includes(m.id as HerbId)).map(m=><button key={m.id} onClick={()=>{if(edit(u=>{u.extras.push(m.id as HerbId);u.selectedHerb=m.id as HerbId;u.lastChange='已加入'+m.name+'，请设置克数';}))setDrawer(false);}}><HerbArt id={m.id}/>{m.name}<Plus size={18}/></button>)}</div><CareAction quiet onClick={()=>setDrawer(false)}>返回处方</CareAction></PlanDialog>}
 {fee&&<PlanDialog title="诊金可以商量" onClose={()=>setFee(false)}>{standardFee>baseFee&&<p>标准诊金 {standardFee} 文（医术加成 +{standardFee-baseFee} 文）</p>}{(['standard','half','waived'] as FeeChoice[]).map(choice=><button className="care-choice" key={choice} aria-pressed={(d.feeChoice??'standard')===choice} onClick={()=>update(s=>setVisitFee(s,choice))}>{feeLabel(choice)} · {visitFee({...feeDraft,feeChoice:choice},medicalLevel)} 文</button>)}<CareAction onClick={()=>setFee(false)}>收好约定</CareAction></PlanDialog>}
 {sources&&<PlanDialog title="本次配伍依据" onClose={()=>setSources(false)}>
  <div className="care-scroll">
   <p>{ev.goals.map(goal=>goal.name+'：'+(goal.ok?'已核对':'待核对')).join('；')}。配伍结构：{ev.structure?'基础方保留':'药味待核对'}。</p>
   <p>{medical?.differential??'旧案按原始资料保留。'}</p>
   {ev.report?.doseIssues.map(x=><p key={x}>{x.replace(/^([^：]+)：/,(_,id:string)=>(MATERIALS.find(m=>m.id===id)?.name??id)+'：')}</p>)}
   {ev.properties&&<p>当前药味：{ev.properties.text}。性味不会随加减克数改变。<SourceLink href={ev.properties.source} target="_blank" rel="noreferrer">药材资料</SourceLink></p>}
   {f&&<p>{f.origin}</p>}
   {f?.doseNote&&<p>{f.doseNote}</p>}
   {!f?.doseNote&&<p>参考区间为本例游戏研习规则，不是现实用药建议。</p>}
   {f?.sources.map(x=><SourceLink key={x.url} href={x.url} target="_blank" rel="noreferrer">{x.title}</SourceLink>)}
  </div>
  <CareAction quiet onClick={()=>setSources(false)}>返回加减</CareAction>
 </PlanDialog>}
 </CareScene>;
}
