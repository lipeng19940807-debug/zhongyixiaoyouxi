import type {Game} from './model.js';
export type LearningCurrency='insight'|'virtue'|'experience';
export type LearningEntry={id:string;currency:LearningCurrency;amount:number;title:string;day:number;source:'visit'|'followup'|'reading'|'lesson'|'migration'|'ad'|'comic';ref:string};
export type LearningState={version:1;insight:number;virtue:number;lifetimeVirtue?:number;paidUnits:string[];claimed:string[];entries:LearningEntry[]};
export const newLearning=():LearningState=>({version:1,insight:0,virtue:0,paidUnits:[],claimed:[],entries:[]});
export const readInsightCost=(index:number)=>6+Math.min(4,index*2);
export const lessonVirtueCost=(master:string)=>({yue:2,cheng:2,sun:3,zhang:4,huangfu:5,chengn:6}[master]??3);
export const readingUnlocked=(g:Game,book:string,index:number)=>!g.learning||g.readUnits.includes(book+'-'+index)||g.learning.paidUnits.includes(book+'-'+index);
// Legacy journals hold only the latest 128 rows; overlapping records are lower bounds, not additive.
export function cumulativeVirtue(g:Pick<Game,'learning'|'visits'>):number{
 const s=g.learning;if(!s)return 0;
 const rows=s.entries.filter(e=>e.currency==='virtue');
 const journalGains=rows.reduce((n,e)=>n+Math.max(0,e.amount),0);
 const beforeVisibleSpends=s.virtue-rows.reduce((n,e)=>n+Math.min(0,e.amount),0);
 const archivedGains=g.visits.reduce((n,v)=>n+Math.max(0,v.rewards?.virtue??0),0);
 return Math.max(s.lifetimeVirtue??0,journalGains,beforeVisibleSpends,archivedGains);
}
export function learningChange(g:Game,entry:Omit<LearningEntry,'day'>):void{
 const state=g.learning;if(!state||state.claimed.includes(entry.id))return;
 if(!Number.isSafeInteger(entry.amount))throw Error('学习资源数量无效。');
 const cumulative=cumulativeVirtue(g);
 if(entry.currency==='experience'){if(g.xp+entry.amount<0)throw Error('医术经验不能为负数。');g.xp+=entry.amount;}
 else {const key=entry.currency;if(state[key]+entry.amount<0)throw Error(key==='insight'?'感悟不足，先完成一次接诊再来研读。':'医德不足，先完成有据诊疗或研习。');state[key]+=entry.amount;}
 state.lifetimeVirtue=cumulative+(entry.currency==='virtue'?Math.max(0,entry.amount):0);
 state.claimed.push(entry.id);state.entries.unshift({...entry,day:g.day});state.entries=state.entries.slice(0,128);
}
export function ensureLearning(g:Game):Game{
 if(g.learning)return g;
 const n=structuredClone(g);n.learning=newLearning();
 n.learning.paidUnits=[...n.readUnits];
 if(['read','readResult'].includes(n.route)&&n.books.includes(n.selectedBook)&&!n.learning.paidUnits.includes(n.selectedBook+'-'+n.unitIndex))n.learning.paidUnits.push(n.selectedBook+'-'+n.unitIndex);
 // Old recorded experience is preserved. Migration supplies thinking material, never claims old patients recovered.
 learningChange(n,{id:'learning-migration-v1',currency:'insight',amount:Math.min(80,n.visits.length*8),title:'旧馆学习衔接 · 接诊感悟补给',source:'migration',ref:'legacy'});
 return n;
}
export function validLearning(v:unknown):v is LearningState{
 const s=v as LearningState,strings=(x:unknown)=>Array.isArray(x)&&x.every(y=>typeof y==='string');
 return !!s&&s.version===1&&Number.isSafeInteger(s.insight)&&s.insight>=0&&Number.isSafeInteger(s.virtue)&&s.virtue>=0&&(s.lifetimeVirtue===undefined||Number.isSafeInteger(s.lifetimeVirtue)&&s.lifetimeVirtue>=s.virtue)&&strings(s.paidUnits)&&new Set(s.paidUnits).size===s.paidUnits.length&&strings(s.claimed)&&new Set(s.claimed).size===s.claimed.length&&Array.isArray(s.entries)&&s.entries.length<=128&&s.entries.every(e=>e&&typeof e.id==='string'&&['insight','virtue','experience'].includes(e.currency)&&Number.isSafeInteger(e.amount)&&typeof e.title==='string'&&Number.isSafeInteger(e.day)&&e.day>0&&['visit','followup','reading','lesson','migration','ad','comic'].includes(e.source)&&typeof e.ref==='string'&&s.claimed.includes(e.id));
}
