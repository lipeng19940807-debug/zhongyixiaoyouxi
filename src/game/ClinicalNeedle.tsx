import SourceLink from '../h5/SourceLink';
import {ArrowRight,Check,Sparkle,Target} from '@phosphor-icons/react';
import {clinicalCase,clinicalNeedleBasis,clinicalNeedleRule,QINGHE_NEEDLE,sourceById,type ClinicalNeedleReport} from './clinical';
import {CareAction,CareScene} from './CareScene';
import {clinicalNeedleBlock,clinicalNeedleEligibility,getCase,purchaseCost,startClinicalNeedleTiming,toggleClinicalNeedlePoint,type Draft,type Game,type Shot} from './model';
import {validNeedleTimingReading} from './needle-timing';
import {acupointInfo,hasNeedleRecord,NEEDLE_TECHNIQUES,needleMasterBonuses,recommendedTechniqueFor,type NeedleTechnique} from './acupoint-guide';
import '../clinical-needle.css';

const ART = import.meta.env.BASE_URL + 'assets/game/';

export function ClinicalNeedleEntry({draft,onOpen,onInquiry,onDiagnosis}:{draft:Draft;onOpen:()=>void;onInquiry:()=>void;onDiagnosis:()=>void}){
 const rule=clinicalNeedleRule(draft.caseId);
 if(!rule)return null;
 const isQinghe=rule.id===QINGHE_NEEDLE.id;
 const isNeedlePrimary=(clinicalCase(draft.caseId)?.rules.length??0)===0;
 const issue=clinicalNeedleEligibility(draft),needsInquiry=!clinicalNeedleBasis(draft.caseId,draft.clues);
 const fixedInquiry=needsInquiry&&!!draft.qingheInquiry;
 return <section className={'clinical-needle-entry'+(isNeedlePrimary?' is-primary':'')} aria-label="针灸方案">
  <div>
   <Target size={22} aria-hidden="true"/>
   <h3>{isNeedlePrimary?'推荐路线 · 铜人针灸':'针灸 · 经络通调'}</h3>
   <span className="needle-entry-badge">{isNeedlePrimary?'经络痹痛优选':'可选路线'}</span>
  </div>
  <p>{fixedInquiry?'本次没有问出完整的饭后变化，这个病例的针灸研习需要这条线索。':issue??(isNeedlePrimary?'本例偏重经络气机阻滞，走针灸可直通经络、起效明快且无需高价汤药。':isQinghe?'方药偏重补益脏腑；也可选择铜人配穴（三穴候气），从经络角度调理胃气。':'既可用方药调理脏腑，也可走铜人配穴疏通经络，可按你的思路择一施治。')}</p>
  {!fixedInquiry&&<button type="button" onClick={issue?(needsInquiry?onInquiry:onDiagnosis):onOpen}>
   {issue?(needsInquiry?(isQinghe?'补问饭后变化':'回看问诊'):'返回核对辨证'):'进入铜人配穴'} <ArrowRight size={19} aria-hidden="true"/>
  </button>}
 </section>;
}

type Point=ClinicalNeedleReport['points'][number];
export function ClinicalNeedleRecord({basis,points,shots,technique,masterNote}:{basis:string;points:readonly Point[];shots:readonly Shot[];technique?:NeedleTechnique;masterNote?:boolean}){
 const tech=technique?NEEDLE_TECHNIQUES[technique]:undefined;
 return <div className="clinical-needle-record">
  <section>
   <h4>配穴与手法依据</h4>
   <p>本轮配穴 · {points.map(point=>`${point.name}（${acupointInfo(point.id,point.name).zone}）`).join(' · ')}</p>
   {tech?<p>施针手法 · <strong>{tech.name}</strong>（{tech.rule}）</p>:<p>施针手法 · 未记录手法（旧病案保留原记录）</p>}
   <p>患者线索 · {basis}</p>
   {masterNote&&<p className="needle-master-note"><Sparkle size={14} weight="fill"/> 程莘农点拨：选穴贵精不贵多，得气贵守不贵急，气至病所方为佳。</p>}
  </section>
  <section><h4>铜人候气记录</h4><ol>
   {points.map(point=>{
    const shot=shots.find(item=>item.target===point.id);
    const detail=validNeedleTimingReading(shot)?shot.direction==='center'?'温润得气':(shot.direction==='early'?'略早 ':'略晚 ')+Math.abs(shot.signedTimingMs)+' 毫秒':'待施针';
    return <li key={point.id}><b>{point.name} <small>{acupointInfo(point.id,point.name).zone}</small></b><span>{shot?.grade??'待施针'} · {detail}</span></li>;
   })}
  </ol></section>
 </div>;
}

type PlanProps={
 game:Game;
 review?:boolean;
 technique:NeedleTechnique;
 onTechniqueChange:(next:NeedleTechnique)=>void;
 update:(fn:(state:Game)=>Game)=>boolean;
 onBack:()=>void;
 onRestock:()=>void;
 onRestockAndStart?:()=>void;
 onLeave:()=>void;
 onCommit:()=>void;
};

export default function ClinicalNeedlePlan({game,review=false,technique,onTechniqueChange,update,onBack,onRestock,onRestockAndStart,onLeave,onCommit}:PlanProps){
 const d=game.draft!,rule=clinicalNeedleRule(d.caseId)!,issue=clinicalNeedleBlock(game,review);
 const isQinghe=rule.id===QINGHE_NEEDLE.id;
 const basis=clinicalNeedleBasis(d.caseId,d.clues)?.title??'本次问诊线索待核对。';
 const count=rule.points.length,complete=d.shots.length===count,shortCount=Math.max(0,count-game.stock.needle),short=shortCount>0;
 const points=d.targets.map(id=>rule.options.find(point=>point.id===id)!);
 const bonuses=needleMasterBonuses(game);
 const deficiency=clinicalCase(d.caseId)?.eight.strength[0];
 const suggestedTech=recommendedTechniqueFor(deficiency);
 const restockCost=purchaseCost('needle',shortCount);
 const canOneTapRestock=!review&&short&&d.targets.length===count&&(!issue||issue.includes('耗材不足'))&&game.cash>=restockCost;
 const selectedGuides=d.targets.map(id=>acupointInfo(id,rule.options.find(o=>o.id===id)?.name));
 const remainingNeeded=Math.max(0,count-d.targets.length);

 const primaryLabel=review
  ?'确认针灸方案 · 结案'
  :complete
   ?'核对本轮候气记录'
   :remainingNeeded>0
    ?`还需再选 ${remainingNeeded} 穴（已选 ${d.targets.length}/${count}）`
    :canOneTapRestock
     ?`补齐银针（${restockCost}文）并开始施针`
     :d.shots.length
      ?'继续铜人施针'
      :`开始铜人施针 · ${NEEDLE_TECHNIQUES[technique].short}`;

 const handlePrimary=()=>{
  if(review){onCommit();return;}
  if(canOneTapRestock&&onRestockAndStart){onRestockAndStart();return;}
  update(startClinicalNeedleTiming);
 };

 return <CareScene title={review?'核对针灸记录':'铜人配穴'} subtitle={getCase(d.caseId).name+' · 经络教学模拟'} onBack={onBack}>
  <section className="care-board clinical-needle-board">
   <div className="care-scroll clinical-needle-scroll" tabIndex={0} aria-label={review?'本轮选穴和候气记录':'铜人配穴与手法选择'}>
    {review?<ClinicalNeedleRecord basis={basis} points={points} shots={d.shots} technique={technique} masterNote={bonuses.masterNote}/>:<>
     <div className="needle-copper-stage" aria-label="教学铜人穴位图">
      <div className="needle-copper-figure">
       <img src={ART+'light3d/copper-model.webp'} alt="教学铜人经络示意" draggable={false}/>
       <svg className="needle-meridian-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {selectedGuides.length>=2&&selectedGuides.slice(0,-1).map((from,idx)=>{
         const to=selectedGuides[idx+1];
         return <line key={from.id+'-'+to.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y}/>;
        })}
       </svg>
       {rule.options.map(option=>{
        const guide=acupointInfo(option.id,option.name);
        const selIdx=d.targets.indexOf(option.id);
        const selected=selIdx>=0;
        return <button key={option.id} type="button" className={'needle-copper-pin'+(selected?' selected':'')} style={{left:`${guide.x}%`,top:`${guide.y}%`}} disabled={d.shots.length>0||(!selected&&d.targets.length===count)} aria-pressed={selected} aria-label={`${option.name}（${guide.zone}）`} onClick={()=>update(g=>toggleClinicalNeedlePoint(g,option.id))}>
         <i>{selected?selIdx+1:''}</i>
         {selected&&<span>{option.name}</span>}
        </button>;
       })}
      </div>
      <div className="needle-stage-summary">
       <h2>为本例配 {count} 穴</h2>
       <p className="needle-stage-basis">{basis}</p>
       <p className="clinical-needle-count" aria-live="polite">
        已配 <strong>{d.targets.length} / {count}</strong> 穴{d.shots.length>0?` · 已施针 ${d.shots.length} 穴`:''}
       </p>
       {bonuses.unlockedNames.length>0&&<p className="needle-bonus-tag"><Sparkle size={13} weight="fill"/> {bonuses.unlockedNames.join(' · ')}</p>}
       {!hasNeedleRecord(game)&&<p className="needle-first-hint">第一次施针：选穴后按所选手法操作；补法需按住穴位候气。</p>}
      </div>
     </div>

     <div className="clinical-needle-options" role="group" aria-label="选穴候选">
      {rule.options.map(point=>{
       const guide=acupointInfo(point.id,point.name);
       const selected=d.targets.includes(point.id);
       const isMain=rule.points[0]===point.id;
       return <button key={point.id} type="button" aria-pressed={selected} disabled={d.shots.length>0||(!selected&&d.targets.length===count)} onClick={()=>update(g=>toggleClinicalNeedlePoint(g,point.id))}>
        <div className="needle-opt-copy">
         <div className="needle-opt-title">
          <strong>{point.name}</strong>
          <small>{guide.zone}{bonuses.meridianHint?` · ${guide.meridian}`:''}</small>
          {bonuses.meridianHint&&isMain&&<em className="needle-main-pill">主穴</em>}
         </div>
         <span className="needle-opt-role">{guide.role}</span>
        </div>
        {selected&&<Check size={19} aria-hidden="true"/>}
       </button>;
      })}
     </div>

     <div className="needle-technique-box" role="group" aria-label="选择补泻手法">
      <div className="needle-technique-head">
       <strong>施针手法</strong>
       <small>{deficiency?`本例辨为「${deficiency}」，参考：${NEEDLE_TECHNIQUES[suggestedTech].short}`:'虚证宜补、实证宜泻、夹杂平调'}</small>
      </div>
      <div className="needle-technique-grid">
       {(['bu','ping','xie'] as const).map(key=>{
        const t=NEEDLE_TECHNIQUES[key];
        const active=technique===key;
        return <button key={key} type="button" className={'needle-tech-btn'+(active?' active':'')} aria-pressed={active} disabled={d.shots.length>0} onClick={()=>onTechniqueChange(key)}>
         <b>{t.short}</b>
         <small>{key==='bu'?'缓按候气':key==='xie'?'疾刺透邪':'和平调畅'}</small>
        </button>;
       })}
      </div>
      <p className="needle-tech-tip">{NEEDLE_TECHNIQUES[technique].cue}</p>
     </div>

     {rule.sources.length>0&&<details className="clinical-needle-source"><summary>查看本例配穴参考</summary>{isQinghe&&<p>公开资料将足三里、中脘、内关列为餐后不适常用配穴示例，本例以这三穴作为教学配穴。</p>}
      {rule.sources.map(id=>{const source=sourceById(id);return <SourceLink key={id} href={source.url} target="_blank" rel="noreferrer">{source.title}</SourceLink>;})}
     </details>}
    </>}
    <p className="clinical-needle-note">本轮为教学铜人配穴与候气模拟，非现实针刺操作指导。</p>
   </div>
   <footer className="care-board-footer clinical-needle-footer">
    <p className="clinical-needle-stock">银针库存 {game.stock.needle} 份 · 本轮需 {count} 份{short?`（缺 ${shortCount} 份）`:''}</p>
    {issue&&!canOneTapRestock&&<p role="status" className="clinical-needle-status">{issue}</p>}
    {short&&!canOneTapRestock&&<CareAction quiet disabled={game.cash<restockCost} onClick={onRestock}>补齐银针 · {restockCost}文</CareAction>}
    <CareAction disabled={!!issue&&!canOneTapRestock} onClick={handlePrimary}>{primaryLabel}</CareAction>
    <CareAction quiet onClick={onLeave}>返回方案选择</CareAction>
   </footer>
  </section>
 </CareScene>;
}
