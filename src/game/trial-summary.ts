import {ACUPOINT_LIST,learnedAcupointIds} from './acupoint-guide.js';
import {clinicBrand} from './clinic-facilities.js';
import {DOCTOR_COMICS} from './doctor-comics.js';
import {comicRewardId} from './comic-reading.js';
import {level,TRIAL_LAST_DAY,type Game} from './model.js';

export type TrialRank={id:string;title:string;detail:string};
export type TrialRecordSummary={
 total:number;formula:number;needle:number;observe:number;
 averageScore:number|null;scoredVisits:number;
 clinicName:string;facilityCount:number;level:number;virtue:number;
 comics:number;comicTotal:number;learnedPoints:number;pointTotal:number;
 rank:TrialRank;
};

/** All values are derived from the existing save. No summary field is persisted. */
export function trialRecordSummary(g:Game):TrialRecordSummary{
 const formula=g.visits.filter(v=>v.route==='formula').length;
 const needle=g.visits.filter(v=>v.route==='needle').length;
 const observe=Math.max(0,g.visits.length-formula-needle);
 const scores=g.visits.map(v=>v.settlementReport?.total).filter((n):n is number=>typeof n==='number');
 const averageScore=scores.length?Math.round(scores.reduce((sum,n)=>sum+n,0)/scores.length*10)/10:null;
 const claimed=new Set(g.learning?.claimed??[]);
 const comics=DOCTOR_COMICS.filter(comic=>claimed.has(comicRewardId(comic.id))).length;
 const learnedPoints=learnedAcupointIds(g).length;
 const virtue=g.learning?.virtue??0;
 return {
  total:g.visits.length,formula,needle,observe,averageScore,scoredVisits:scores.length,
  clinicName:clinicBrand(g.facilities).name,facilityCount:g.facilities.length,level:level(g),virtue,
  comics,comicTotal:DOCTOR_COMICS.length,learnedPoints,pointTotal:ACUPOINT_LIST.length,
  rank:trialRank({total:g.visits.length,formula,needle,level:level(g),virtue,comics,learnedPoints}),
 };
}
export function trialRank({total,formula,needle,level:medicalLevel,virtue,comics,learnedPoints}:{total:number;formula:number;needle:number;level:number;virtue:number;comics:number;learnedPoints:number}):TrialRank{
 if(total>=30&&medicalLevel>=4&&virtue>=12&&learnedPoints>=10&&comics>=4)return {id:'renxin',title:'仁心济世',detail:`第${TRIAL_LAST_DAY}日仍有人愿意敲门。你看过 ${total} 位来访者，也把学到的本事用在了人身上。`};
 if(total>=20&&formula>=4&&needle>=3&&medicalLevel>=3)return {id:'jianyao',title:'针药兼通',detail:`方药与铜人配穴都留下了完整记录，${total} 位来访者让这间小馆有了自己的治法。`};
 if(total>=10&&medicalLevel>=2)return {id:'xiaocheng',title:'杏林小成',detail:`从生疏到能独立完成 ${total} 次接诊，${TRIAL_LAST_DAY} 天的街坊日子已经留下了脉络。`};
 return {id:'chuli',title:'初立杏林',detail:`${TRIAL_LAST_DAY} 天里，你把每一次来访都收进了病案；小馆刚刚站稳，往后的路还长。`};
}
