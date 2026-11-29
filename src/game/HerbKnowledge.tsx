import SourceLink from '../h5/SourceLink';
import {ArrowLeft,ArrowRight,BookOpen,Info,Leaf,Target} from '@phosphor-icons/react';
import type {Material} from './content';
import {HERB_KNOWLEDGE,HERB_KNOWLEDGE_DISCLAIMER,HERB_KNOWLEDGE_REVIEWED,materialFormulaUses} from './herb-knowledge';
import MaterialArt from './MaterialArt';
import '../herb-knowledge.css';

/** Read-only learning: never buys, alters a recipe, or writes a patient record. */
export default function HerbKnowledge({material,stock,onPurchase,onAtlas,onClose}:{material:Material;stock:number;onPurchase?:()=>void;onAtlas?:()=>void;onClose:()=>void}){
 const entry=HERB_KNOWLEDGE[material.id],formulas=materialFormulaUses(material.id),isHerb=material.id!=='needle';
 return <article className="herb-knowledge">
  <button type="button" className="herb-knowledge-back" onClick={onClose}><ArrowLeft size={20}/>回药柜</button>
  <header className="herb-knowledge-identity">
   <MaterialArt id={material.id} className="herb-knowledge-art" decorative/>
   <div><h2 data-sheet-start tabIndex={-1}>{material.name}</h2><p>{!entry?material.desc:isHerb?(material.id==='bingtang'?'食品与本草文化':'传统中医理论 · 科普研习'):'器具辨识 · 游戏说明'}</p><span>现有 {stock}{material.unit}</span></div>
  </header>
  {isHerb&&entry&&<section className="herb-knowledge-section"><h3><Leaf size={20}/>传统药性</h3><dl className="herb-property-grid"><div><dt>性味</dt><dd>{entry.natureFlavor}</dd></div><div><dt>归经</dt><dd>{entry.meridians}</dd></div></dl><p className="herb-knowledge-caption">性味、归经属于传统理论分类，不等同现代药理或解剖学。</p></section>}
  {entry?<section className="herb-knowledge-section"><h3>{isHerb?'传统常见用途':'认识这件器具'}</h3><p>{entry.summary}</p><div className="herb-knowledge-caution"><Info size={19}/><p>{entry.boundary}</p></div></section>:<p className="herb-knowledge-caption">药材小识待核对。</p>}
  <section className="herb-knowledge-section"><h3>在游戏里</h3>{formulas.length?<><p>以下已收录方谱包含这味材料，可用于认识配伍分工。</p><ul className="herb-formula-list">{formulas.map(f=><li key={f.id}>{f.name}</li>)}</ul><p className="herb-knowledge-caption">这是游戏方谱目录，不代表适合当前患者；仍需结合本例已采资料判断。</p></>:<p>{isHerb?'暂无收录方谱。':'在针灸练习中作为耗材计数，不能当作内服药材使用。'}</p>}</section>
  {isHerb&&entry&&<details className="herb-source-details"><summary><BookOpen size={20}/>资料来源与边界<span aria-hidden="true">⌄</span></summary><p>依据公开资料整理，非统一药典版本，未作执业中药师逐条审稿。</p>{entry.sourceNote&&<p>{entry.sourceNote}</p>}<ul>{entry.sources.map(source=><li key={source.url}><SourceLink href={source.url} target="_blank" rel="noopener noreferrer">{source.publisher}<ArrowRight size={16}/></SourceLink><small>{source.verified}。{source.status}。</small></li>)}</ul><p className="herb-knowledge-caption">资料核对：{HERB_KNOWLEDGE_REVIEWED}。外部来源将在新页面打开。</p></details>}
  <p className="herb-knowledge-disclaimer">{isHerb?HERB_KNOWLEDGE_DISCLAIMER:'仅为游戏器具说明，不作为现实针灸操作指导。'}</p>
  <footer className="herb-knowledge-actions">{onPurchase&&<button type="button" className="wood-action" onClick={onPurchase}>进入采购<ArrowRight size={21}/></button>}{onAtlas&&<button type="button" className="wood-action secondary" onClick={onAtlas}><Target size={20}/>去铜人图谱 · 试手练针</button>}<small>科普非用药建议 · 查看知识不扣钱</small></footer>
 </article>;
}
