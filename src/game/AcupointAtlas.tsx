import {useState} from 'react';
import {ArrowRight,CheckCircle,Crosshair,MapPin,Sparkle} from '@phosphor-icons/react';
import NeedleTimingGame,{type TimingAttempt} from './NeedleTimingGame';
import {ACUPOINT_LIST,acupointInfo,acupointsByZone,hasNeedleRecord,learnedAcupointIds} from './acupoint-guide';
import type {Game} from './model';
import './acupoint-atlas.css';

const ART=import.meta.env.BASE_URL+'assets/game/light3d/';
const BEATS=3;

/** Read-only atlas plus free timing practice. Never writes a visit, stock or reward. */
export default function AcupointAtlas({game}:{game:Game}){
 const learned=new Set(learnedAcupointIds(game));
 const [selected,setSelected]=useState(ACUPOINT_LIST.find(point=>learned.has(point.id))?.id??'st36');
 const [practice,setPractice]=useState<string|null>(null);
 const [attempts,setAttempts]=useState<TimingAttempt[]>([]);
 const point=acupointInfo(selected),known=learned.has(point.id),groups=acupointsByZone();
 const targets=Array.from({length:BEATS},(_,index)=>({id:point.id+'-beat-'+(index+1),label:point.name,x:point.x,y:point.y,zone:point.zone,role:point.role}));
 const start=(id:string)=>{setSelected(id);setAttempts([]);setPractice(id);};
 if(practice){
  return <section className="acupoint-atlas atlas-practice" aria-label={point.name+'试手练针'}>
   <div className="atlas-practice-head"><span className="small-label">试手练针 · 不扣耗材</span><h2>{point.name}</h2><p>{point.zone} · {point.meridian} · 三拍候气</p></div>
   <NeedleTimingGame key={practice} targets={targets} completed={attempts.length} attempts={attempts} assist={game.settings.needleAssist}
    teaching repeatedPoint title={'试手练针 · '+point.name} modeLabel="图谱试手" beginner
    onAttempt={attempt=>{setAttempts(earlier=>[...earlier,attempt]);return true;}}
    onFinish={()=>{setAttempts([]);setPractice(null);}} onPause={()=>{setPractice(null);}}/>
   <p className="atlas-practice-note">练习只保留在本页，不发奖励、不写病案、不消耗银针。</p>
  </section>;
 }
 return <section className="acupoint-atlas" aria-label="铜人穴位图谱">
  <div className="atlas-summary">
   <div><span className="small-label">铜人穴位图谱</span><h2>已习得 <strong>{learned.size}</strong> / {ACUPOINT_LIST.length} 穴</h2><p>由已结案的针灸病案推导；旧病案未记录穴位则不追补。</p></div>
   <div className="atlas-master-tag"><Sparkle size={16} weight="fill"/><span>读名医故事可解锁经络与配穴提示</span></div>
  </div>
  {!hasNeedleRecord(game)&&<p className="atlas-first-hint">还没有针灸结案记录。可以先点选穴位，试手三拍候气；第一次临床施针时再看补法提示。</p>}
  <div className="atlas-board">
   <div className="atlas-copper">
    <img src={ART+'copper-model.webp'} alt="教学铜人经络示意" draggable={false}/>
    {ACUPOINT_LIST.map(item=><button key={item.id} type="button" className={'atlas-dot'+(item.id===selected?' selected':'')+(learned.has(item.id)?' learned':'')} style={{left:item.x+'%',top:item.y+'%'}} aria-label={item.name+'，'+item.zone+(learned.has(item.id)?'，已习得':'')} aria-pressed={item.id===selected} onClick={()=>setSelected(item.id)}><i/></button>)}
    <div className="atlas-legend"><span><i className="learned"/>已习得</span><span><i/>未习得</span></div>
   </div>
   <aside className="atlas-detail" aria-live="polite">
    <span className="atlas-detail-zone">{point.zone}</span>
    <h3>{point.name}{known&&<CheckCircle size={19} weight="fill" aria-label="已习得"/>}</h3>
    <dl><div><dt>归经</dt><dd>{point.meridian}</dd></div><div><dt>白话功效</dt><dd>{point.role}</dd></div></dl>
    <p className="atlas-caution">图谱用于认穴与节奏练习，不是现实针刺定位或治疗建议。</p>
    <button type="button" className="atlas-practice-button" onClick={()=>start(point.id)}><Crosshair size={20}/>试手练针 · 三拍<ArrowRight size={18}/></button>
   </aside>
  </div>
  <div className="atlas-zones">{groups.map(group=><section key={group.zone} className="atlas-zone" aria-label={group.zone}><h3>{group.zone}<small>{group.points.length} 穴</small></h3><div>{group.points.map(item=><button key={item.id} type="button" aria-pressed={item.id===selected} className={'atlas-zone-point'+(item.id===selected?' active':'')+(learned.has(item.id)?' learned':'')} onClick={()=>setSelected(item.id)}><MapPin size={14}/><span>{item.name}</span><small>{item.meridian}</small>{learned.has(item.id)&&<CheckCircle size={14} weight="fill" aria-hidden="true"/>}</button>)}</div></section>)}</div>
 </section>;
}
