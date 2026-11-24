import type {ReactNode} from 'react';
import {BookOpen,CaretDown} from '@phosphor-icons/react';
import {
 GROWTH_FEE_PERCENT, GROWTH_VIRTUE_BONUS, clinicalStagePreview, dailyClinicCapacity, level, readingClinicGrowth,
 type Game,
} from './model';
import './clinic-growth-panels.css';

const benefits=`标准诊金 +${GROWTH_FEE_PERCENT}% · 有据处置医德 +${GROWTH_VIRTUE_BONUS}`;

export function ClinicCapacity({game,children}:{game:Game;children?:ReactNode}){
 const {limit,finished,admitted}=dailyClinicCapacity(game);
 return <section className="clinic-capacity" aria-label="今日接诊额度">
  <div className="clinic-capacity-line">
   {game.trialMakeupCase?<h3>试玩补接 <strong>本次 1 位</strong></h3>:<h3>今日接诊 <strong aria-label={`已接 ${finished+admitted} 位，每日名额 ${limit} 位`}>{finished+admitted>limit?`旧版已接 ${finished+admitted} 位`:`${finished+admitted} / ${limit}`}</strong></h3>}
   <span>医术 {level(game)} 级</span>
  </div>
  {children}
 </section>;
}

export function ClinicGrowthPreview({game,onStudy}:{game:Game;onStudy:()=>void}){
 const preview=clinicalStagePreview(game),medicalLevel=level(game);
 const canGrow=medicalLevel<2;
 if(!canGrow&&!preview)return null;
 const xpRequired=preview?.stage===3?200:80;
 return <details className="clinic-growth-preview">
  <summary><BookOpen size={18} aria-hidden="true"/><span>医术成长与进阶条件</span><CaretDown size={16} className="clinic-growth-chevron" aria-hidden="true"/></summary>
  <div className="clinic-growth-content">
  {canGrow&&<>
   <h3>升到医术 2 级</h3><p>每日可接 2 位</p><p>{benefits}</p>
  </>}
  {preview&&<div className={canGrow?'clinic-growth-next with-divider':'clinic-growth-next'}>
   <h4>进阶接诊预告</h4>
   <p>{preview.cases.map(c=>c.name).join('、')} · 待开放</p>
   <p>已完成前序病例 {preview.completed} / {preview.total}</p>
   <p>需医术 {preview.stage} 级 · 经验 {Math.min(game.xp,xpRequired)} / {xpRequired}</p>
  </div>}
  {medicalLevel<(preview?.stage??2)&&<button type="button" className="game-button secondary clinic-growth-study" onClick={onStudy}>去书房研读</button>}
  </div>
 </details>;
}

export function ReadingGrowthReceipt({game,onQueue}:{game:Game;onQueue:()=>void}){
 const receipt=readingClinicGrowth(game);
 if(!receipt)return null;
 const preview=clinicalStagePreview(game);
 const unlockedNames=receipt.cases.map(c=>c.name);
 const sameUnlockedWaiting=receipt.addedSlot&&unlockedNames.length>0&&
  unlockedNames.length===receipt.waitingToday.length&&
  new Set(unlockedNames).size===new Set(receipt.waitingToday).size&&
  unlockedNames.every(name=>receipt.waitingToday.includes(name));
 return <section className="learning-paper reading-growth-receipt" aria-label={`医术升到 ${level(game)} 级`}>
  <h2>医术升到 {level(game)} 级</h2>
  {receipt.addedSlot&&<>
   <strong>每日可接 1 位 → 2 位</strong>
   <p>{benefits}</p>
   {!sameUnlockedWaiting&&<p>{receipt.waitingToday.length?`今日可接诊 · ${receipt.waitingToday.join('、')}`:'今日暂无待接诊患者'}</p>}
  </>}
  {receipt.cases.length>0&&<>
   <p className="reading-growth-cases">{sameUnlockedWaiting?'已开放进阶接诊，今日可接诊':'已开放进阶接诊'} · {unlockedNames.join('、')}</p>
   {!receipt.availableToday&&<p>后续候诊时可接待</p>}
  </>}
  {receipt.addedSlot&&!receipt.cases.length&&preview?.stage===2&&
   <p className="reading-growth-cases">入门病例 {preview.completed} / {preview.total} · 完成后开放{preview.cases.map(c=>c.name).join('、')}</p>}
  <button type="button" className="wood-action" onClick={onQueue}>查看候诊</button>
 </section>;
}
