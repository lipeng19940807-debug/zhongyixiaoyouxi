import {validNeedleTimingReading,type NeedleTimingReading} from './needle-timing.js';

// Dream practice is a separate simulation: no clinic inventory, fees or diagnosis XP.
export type DreamSkill='decoction'|'needle'|'pulse';
export type DreamMode='visit'|'trial'|'review';
export type DreamPhase='intro'|'ready'|'active'|'feedback'|'done';
export type BrewStage='check'|'water'|'heat'|'pour'|'done'|'burned';
export type BrewState={stage:BrewStage;checked:string[];water:number;fire:number;heat:number;stable:number;hot:number;boiled:boolean;poured:number;off:boolean;adjustments:number};
export type DreamShot={x:number;y:number;error:number;timing?:NeedleTimingReading};
export const DREAM_NEEDLE_BEATS=3;
export type DreamAttempt={round:'guided'|'independent';skill:DreamSkill;summary:string;sampleIds?:number[];layer?:string;shots?:DreamShot[]};
export type DreamSession={id:string;masterId:string;skill:DreamSkill;mode:DreamMode;phase:DreamPhase;round:'guided'|'independent';brew:BrewState;needle:{identified:boolean;reason:boolean;shots:DreamShot[]};pulse:{layer:string;elapsed:number;ids:number[];difficulty?:import('./pulse.js').PulseDifficulty};attempts:DreamAttempt[];paused:boolean};
export const SKILLS:Record<DreamSkill,{title:string;verb:string;teacher:string;place:string;scene:string;task:string;insight:string}>={
 decoction:{title:'随师煎药',verb:'煎药',teacher:'zhang',place:'张仲景药房',scene:'brewing-scene.png',task:'药房里，一份教学药包刚送到灶边。师父把风门让给你：“先核对药签，再看汤面，火候要随着变化走。”',insight:'煎药观察与药包核对'},
 needle:{title:'随师习针',verb:'针灸',teacher:'cheng',place:'承淡安讲习所',scene:'teaching-banner.png',task:'师父翻开图谱，指向铜人：“先认清穴位，再到同一个亮点练三拍。选点依据和时机表现分开回看。”',insight:'图谱依据与落点回看'},
 pulse:{title:'随师诊脉',verb:'脉诊',teacher:'yue',place:'岳美中诊室',scene:'teaching-banner.png',task:'来访者把手臂轻放脉枕。师父让你坐近：“别急着给脉象下结论。先跟这一拍，再自己采一段。”',insight:'分层采样与缺口对照'}
};
export const masterSkill=(id:string):DreamSkill=>id==='zhang'?'decoction':['cheng','huangfu','chengn'].includes(id)?'needle':'pulse';
export const freshBrew=():BrewState=>({stage:'check',checked:[],water:0,fire:75,heat:10,stable:0,hot:0,boiled:false,poured:0,off:false,adjustments:0});
export function newDream(id:string,masterId:string,skill:DreamSkill,mode:DreamMode):DreamSession{return {id,masterId,skill,mode,phase:'intro',round:'guided',brew:freshBrew(),needle:{identified:false,reason:false,shots:[]},pulse:{layer:'浅',elapsed:0,ids:[]},attempts:[],paused:false};}
export function brewTick(b:BrewState,dt:number,holding=false):BrewState{
 const n={...b};dt=Math.min(.5,Math.max(0,dt));
 if(n.stage==='water'&&holding)n.water=Math.min(100,n.water+dt*18);
 if(n.stage==='heat'){
  const target=n.off?0:n.fire*1.15;
  n.heat+= (target-n.heat)*Math.min(1,dt*.42);
  if(n.heat>=70)n.boiled=true;
  if(n.boiled&&n.heat>=36&&n.heat<=61&&!n.off)n.stable=Math.min(12,n.stable+dt);
  n.water=Math.max(0,n.water-dt*(n.heat>70?1.2:.3));
  n.hot=n.heat>86?n.hot+dt:Math.max(0,n.hot-dt);
  if(n.hot>=5||n.water<=4){n.stage='burned';n.fire=0;n.off=true;}
 }
 if(n.stage==='pour'&&holding)n.poured=Math.min(100,n.poured+dt*18);
 return n;
}
export const brewCaption=(b:BrewState)=>b.stage==='burned'?'这锅煎焦了，停火重做':b.off?'火已收住':b.heat>=70?'汤面已沸，试着把火收稳些':b.boiled&&b.heat>=36&&b.heat<=61?'细泡渐稳，守住这一段':b.boiled?'汤面渐静，火候偏弱':'还未起沸，先看汤面的变化';
function validDreamShot(shot:DreamShot):boolean{
 return !!shot&&Number.isFinite(shot.x)&&Number.isFinite(shot.y)&&Number.isFinite(shot.error)&&
  (shot.timing===undefined||validNeedleTimingReading(shot.timing));
}
export function recordDreamNeedleBeat(s:DreamSession,expected:number,shot:DreamShot&{timing:NeedleTimingReading}):DreamSession{
 if(s.skill!=='needle'||s.paused||!s.needle.reason||!['ready','active'].includes(s.phase)||
  expected!==s.needle.shots.length||expected>=DREAM_NEEDLE_BEATS||!validDreamShot(shot)){
  throw new Error('本拍还没记入，请在当前亮点重试。');
 }
 return {...s,phase:'active',needle:{...s.needle,shots:[...s.needle.shots,shot]}};
}
export function recordDreamAttempt(s:DreamSession):DreamSession{
 const n=structuredClone(s);
 if(s.skill==='decoction'&&s.brew.stage!=='done')throw new Error('先完成核药、浸润、控火与收药。');
 if(s.skill==='needle'&&(!s.needle.reason||s.needle.shots.length<DREAM_NEEDLE_BEATS))throw new Error('先对照依据，再完成三拍时机练习。');
 if(s.skill==='pulse'&&(s.pulse.elapsed<9||s.pulse.ids.length===0))throw new Error('请亲手采到至少一个片段，再看师父点拨。');
 const attempt:DreamAttempt={round:s.round,skill:s.skill,summary:s.skill==='decoction'?`核对2味药包；本轮调火${s.brew.adjustments}次，守住微沸，熄火收药。`:s.skill==='needle'?'图谱依据已对照，这一轮的记录可以逐拍回看。':`本段${s.pulse.layer}层，亲手采到${s.pulse.ids.length} / 9个片段。`};
 if(s.skill==='pulse'){attempt.sampleIds=[...s.pulse.ids];attempt.layer=s.pulse.layer;}
 if(s.skill==='needle')attempt.shots=structuredClone(s.needle.shots);
 n.attempts=n.attempts.filter(x=>x.round!==s.round).concat(attempt);n.phase='feedback';return n;
}
export function nextDreamRound(s:DreamSession):DreamSession{
 if(!s.attempts.some(a=>a.round==='guided'))throw new Error('先完成跟做。');
 return {...s,round:'independent',phase:'ready',paused:false,brew:freshBrew(),needle:{identified:false,reason:false,shots:[]},pulse:{layer:s.pulse.layer,elapsed:0,ids:[]}};
}
export function validDream(s:unknown):s is DreamSession{
 if(!s||typeof s!=='object')return false;const d=s as DreamSession;
 return typeof d.id==='string'&&typeof d.masterId==='string'&&d.skill in SKILLS&&['visit','trial','review'].includes(d.mode)&&['intro','ready','active','feedback','done'].includes(d.phase)&&['guided','independent'].includes(d.round)&&!!d.brew&&['check','water','heat','pour','done','burned'].includes(d.brew.stage)&&Array.isArray(d.brew.checked)&&['water','fire','heat','stable','hot','poured','adjustments'].every(k=>Number.isFinite(d.brew[k as keyof BrewState]))&&!!d.needle&&Array.isArray(d.needle.shots)&&d.needle.shots.every(validDreamShot)&&!!d.pulse&&['浅','中','深'].includes(d.pulse.layer)&&Number.isFinite(d.pulse.elapsed)&&Array.isArray(d.pulse.ids)&&d.pulse.ids.every(id=>Number.isInteger(id)&&id>=0&&id<9)&&Array.isArray(d.attempts);
}
