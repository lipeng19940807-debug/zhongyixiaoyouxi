import {ArrowRight,Check,Target} from '@phosphor-icons/react';
import {clinicalNeedleBasis,clinicalNeedleRule,QINGHE_NEEDLE,sourceById,type ClinicalNeedleReport} from './clinical';
import {CareAction,CareScene} from './CareScene';
import {clinicalNeedleBlock,clinicalNeedleEligibility,getCase,purchaseCost,startClinicalNeedleTiming,toggleClinicalNeedlePoint,type Draft,type Game,type Shot} from './model';
import {validNeedleTimingReading} from './needle-timing';
import '../clinical-needle.css';

export function ClinicalNeedleEntry({draft,onOpen,onInquiry,onDiagnosis}:{draft:Draft;onOpen:()=>void;onInquiry:()=>void;onDiagnosis:()=>void}){
 const rule=clinicalNeedleRule(draft.caseId);
 if(!rule)return null;
 const isQinghe=rule.id===QINGHE_NEEDLE.id;
 const issue=clinicalNeedleEligibility(draft),needsInquiry=!clinicalNeedleBasis(draft.caseId,draft.clues);
 const fixedInquiry=needsInquiry&&!!draft.qingheInquiry;
 return <section className="clinical-needle-entry" aria-label="针灸方案">
  <div><Target size={23} aria-hidden="true"/><h3>针灸 · 本例研习</h3></div>
  <p>{fixedInquiry?'本次没有问出完整的饭后变化，这个病例的针灸研习需要这条线索。':issue??(isQinghe?'按已记录的饭后不适选择三穴，再做一轮亮点时机模拟。':'结合本次线索和辨证选择穴位，再做一轮亮点时机模拟。')}</p>
  {!fixedInquiry&&<button type="button" onClick={issue?(needsInquiry?onInquiry:onDiagnosis):onOpen}>
   {issue?(needsInquiry?(isQinghe?'补问饭后变化':'回看问诊'):'返回核对辨证'):'选择针灸方案'} <ArrowRight size={19} aria-hidden="true"/>
  </button>}
 </section>;
}

type Point=ClinicalNeedleReport['points'][number];
export function ClinicalNeedleRecord({basis,points,shots}:{basis:string;points:readonly Point[];shots:readonly Shot[]}){
 return <div className="clinical-needle-record">
  <section><h4>选穴依据</h4><p>本例研习参考 · {points.map(point=>point.name).join('、')}</p><p>患者原话 · {basis}</p></section>
  <section><h4>模拟点击记录</h4><ol>
   {points.map(point=>{
    const shot=shots.find(item=>item.target===point.id);
    const detail=validNeedleTimingReading(shot)?shot.direction==='center'?'对上峰值':(shot.direction==='early'?'早 ':'晚 ')+Math.abs(shot.signedTimingMs)+' 毫秒':'待记录';
    return <li key={point.id}><b>{point.name} <small>{point.id}</small></b><span>{shot?.grade??'待点击'} · {detail}</span></li>;
   })}
  </ol></section>
 </div>;
}

type PlanProps={game:Game;review?:boolean;update:(fn:(state:Game)=>Game)=>boolean;onBack:()=>void;onRestock:()=>void;onLeave:()=>void;onCommit:()=>void};
export default function ClinicalNeedlePlan({game,review=false,update,onBack,onRestock,onLeave,onCommit}:PlanProps){
 const d=game.draft!,rule=clinicalNeedleRule(d.caseId)!,issue=clinicalNeedleBlock(game,review);
 const isQinghe=rule.id===QINGHE_NEEDLE.id;
 const basis=clinicalNeedleBasis(d.caseId,d.clues)?.title??'本次问诊线索待核对。';
 const count=rule.points.length,complete=d.shots.length===count,short=game.stock.needle<count;
 const points=d.targets.map(id=>rule.options.find(point=>point.id===id)!);
 return <CareScene title={review?'核对针灸记录':'本例选穴'} subtitle={getCase(d.caseId).name+' · 教学模拟'} onBack={onBack}>
  <section className="care-board clinical-needle-board">
   <div className="care-scroll clinical-needle-scroll" tabIndex={0} aria-label={review?'本轮选穴和点击记录':'本例选穴与参考'}>
    {review?<ClinicalNeedleRecord basis={basis} points={points} shots={d.shots}/>:<>
     <h2>为本例选 {count} 穴</h2>
     <p>{isQinghe?'回看患者的饭后感受，再选出本题参考的三个穴位。':'结合本次记录与所辨证候，选出本例的研习方案。'}</p>
     <blockquote>{basis}</blockquote>
     <p className="clinical-needle-count" aria-live="polite">已选 {d.targets.length} / {count}{d.shots.length>0?' · 已保存 '+d.shots.length+' 次点击':''}</p>
     <div className="clinical-needle-options" role="group" aria-label="选穴候选">
      {rule.options.map(point=>{
       const selected=d.targets.includes(point.id);
       return <button key={point.id} type="button" aria-pressed={selected} disabled={d.shots.length>0||!selected&&d.targets.length===count} onClick={()=>update(g=>toggleClinicalNeedlePoint(g,point.id))}>
        <span>{point.name} <small>{point.id}</small></span>{selected&&<Check size={20} aria-hidden="true"/>}
       </button>;
      })}
     </div>
     {rule.sources.length>0&&<details className="clinical-needle-source"><summary>查看本例研习参考</summary>{isQinghe&&<p>公开资料将这三个穴位列为餐后不适相关研究中的常用选穴。本题以足三里、中脘、内关作为研习示例。</p>}
      {rule.sources.map(id=>{const source=sourceById(id);return <a key={id} href={source.url} target="_blank" rel="noreferrer">{source.title}</a>;})}
     </details>}
    </>}
    <p className="clinical-needle-note">本轮为游戏选穴和点击练习，确认后立即显示本次练习结果。</p>
   </div>
   <footer className="care-board-footer clinical-needle-footer">
    <p className="clinical-needle-stock">库存 {game.stock.needle} 份 · 结案一次扣 {count} 份</p>
    {issue&&<p role="status" className="clinical-needle-status">{issue}</p>}
    {short&&<CareAction quiet disabled={game.cash<purchaseCost('needle',count-game.stock.needle)} onClick={onRestock}>补齐本轮耗材 · {purchaseCost('needle',count-game.stock.needle)}文</CareAction>}
    <CareAction disabled={!!issue} onClick={review?onCommit:()=>update(startClinicalNeedleTiming)}>{review?'确认针灸方案 · 结案':complete?'核对本轮记录':d.shots.length?'继续点击练习':'开始点击练习'}</CareAction>
    <CareAction quiet onClick={onLeave}>返回方案选择</CareAction>
   </footer>
  </section>
 </CareScene>;
}
