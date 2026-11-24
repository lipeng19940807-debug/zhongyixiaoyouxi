import {useArrivalCue} from './arrival-cue';
import { ArrowRight, BookOpen, Broom, CalendarBlank, ClipboardText, Coins, Gear, GraduationCap, House, Leaf, Moon, Storefront, Users } from '@phosphor-icons/react';
import { type availableCases, dayInMonth, hasLowCommonStock, level, month, visitTask, getCase, pendingStage, trialFinished, trialDay, type Game } from './model';
import { clinicBrand, facilityDiscountLabel } from './clinic-facilities';

type Props={game:Game;queue:ReturnType<typeof availableCases>;onRoute:(route:string)=>void;onContinue:()=>void;onClean:()=>void;cleaned:boolean;onCreed:()=>void};
export default function ClinicHome({game:g,queue,onRoute,onContinue,onClean,cleaned,onCreed}:Props){
 const date={...g,day:trialDay(g)},done=trialFinished(g);
 const stage=pendingStage(g),task=visitTask(g),waitingCount=queue.length,name=g.draft?getCase(g.draft.caseId).name:queue[0]?.name;
 const brand=clinicBrand(g.facilities);
 const discountTag=facilityDiscountLabel(g.facilities);
 const lowStockAlert=g.assistant==='库存提醒'&&hasLowCommonStock(g);
 useArrivalCue(g.day, queue.filter(patient=>patient.id!==g.draft?.caseId).map(patient=>patient.id), g.settings.sfx, g);
 return <section className="trainee-home" aria-label={`中医练习生 · ${brand.name}`}>
  <img className="trainee-room" src={import.meta.env.BASE_URL+'assets/game/'+brand.sceneFile} alt={`${brand.name}，门口、药柜、书架与诊桌`} draggable={false}/>
  <header className="trainee-home-header"><div><span>{brand.name}{brand.tier>1?` · Lv.${brand.tier}`:''}</span><h1>中医练习生</h1></div><button aria-label="游戏设置" onClick={()=>onRoute('settings')}><Gear size={24}/></button></header>
  <div className="trainee-resources"><button onClick={()=>onRoute('ledger')}><Coins size={21} weight="fill"/>{g.cash}<small>文</small></button><button onClick={()=>onRoute('growth')}><GraduationCap size={22}/><small>医术</small>{level(g)}<small>级</small></button><button onClick={()=>onRoute('closeDay')}><CalendarBlank size={19}/><small>第{month(date)}月{dayInMonth(date)}日</small></button></div>
  <div className="home-learning-resources"><button onClick={()=>onRoute('library')}><Leaf size={16}/>感悟 {g.learning?.insight??0}</button><button onClick={()=>onRoute('masters')}><Moon size={16}/>医德 {g.learning?.virtue??0}</button><button onClick={()=>onRoute('upgrade')}><House size={16}/>改善 {g.facilities.length}/8</button></div>
  <button className="home-care-diary" onClick={()=>onRoute('records')}><ClipboardText size={21}/><span>历史病案</span></button>
  <button className={"room-hotspot room-door"+(waitingCount?" room-door-waiting":"")} onClick={()=>onRoute('queue')} aria-label={waitingCount?`${waitingCount}人待接诊或未完成，打开候诊簿`:'打开候诊簿'}><Users size={22} aria-hidden="true"/><span>{waitingCount?<><strong>候诊簿 · {waitingCount}人</strong><small>待接诊和未完成 <ArrowRight size={13} aria-hidden="true"/></small></>:'候诊簿'}</span></button>
  <button className={"room-hotspot room-cabinet"+(lowStockAlert?" has-stock-alert":"")} onClick={()=>onRoute('inventory')}><Storefront size={22}/><span>药柜{discountTag?` · ${discountTag}`:''}{lowStockAlert?<em className="home-alert-dot" aria-label="库存偏低"/>:null}</span></button>
  <button className="room-hotspot room-books" onClick={()=>onRoute('library')}><BookOpen size={22}/><span>书房</span></button>
  <button className="room-hotspot room-clean" onClick={onClean} disabled={cleaned}><Broom size={22}/><span>{cleaned?'已整理':'整理诊所'}</span></button>
  <button className="home-creed-seal" onClick={onCreed}><Leaf size={18}/><span>大医精诚</span></button>
  <div className="trainee-task"><div className="trainee-task-title"><ClipboardText size={22}/><span>{done?'试玩已结束':g.draft?name+' · '+task.label:name?name+'来访了':stage?'进阶病例 · 等待医术提升':'今日已接待完'}</span></div><p>{done?'仍可回看病案、书房和名医故事。':g.draft?task.detail:name?'先听听哪里不舒服，再慢慢了解。':stage?'下一阶段需医术'+stage.required+'级，带上感悟去书房。':'整理诊所、改善医馆，或结束今日营业。'}</p><button className="game-button primary" onClick={onContinue}>{done?'查看试玩总结':g.draft?'继续这次接诊':name?'去接诊':stage?'去书房提升医术':'结束今日营业'}<ArrowRight size={22}/></button><button className="home-dream-link" onClick={()=>onRoute('masters')}><Moon size={17}/>名医故事</button></div>
 </section>;
}
