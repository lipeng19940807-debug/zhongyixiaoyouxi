import {DOCTOR_COMICS} from './doctor-comics.js';
import type {Game} from './model.js';

export const COMIC_EXPERIENCE=20;
export type ComicCompletion={version:1;clinicId:string;storyId:string;assetDirectory:string;loadedPages:number[];lastPage:number;endReached:true};
const removedDreamRoutes=['master','lessonConfirm','dream','lessonDone'];
const practiceRoutes=['evidence','diagnose','route','needleSelect','needle','needleResult','pulse','pulseReady','pulseResult','pause'];
/** Exit retired dream teaching screens without rewriting their resource or skill history. */
export function useComicReading(g:Game,existingClinic=false):Game{
 const retired=removedDreamRoutes.includes(g.route)||['lesson','review'].includes(g.practice)&&practiceRoutes.includes(g.route)||g.route==='pause'&&g.returnTo==='dream';
 const catalog=g.route==='masters'||retired;
 if(g.comicClinicId&&!retired&&(!catalog||g.practice==='none'))return g;
 return {...g,...(catalog?{route:'masters',practice:'none' as const}:{}),comicClinicId:g.comicClinicId??crypto.randomUUID(),
  ...(!g.comicClinicId&&existingClinic?{comicLegacyReading:true as const}:{})};
}
export const comicRewardId=(id:string)=>'comic-xp:'+id;
export function validateComicCompletion(g:Game,proof:ComicCompletion){
 const story=DOCTOR_COMICS.find(story=>story.id===proof.storyId);
 if(!story||proof.version!==1||proof.clinicId!==g.comicClinicId||g.route!=='masters'||proof.assetDirectory!==story.assetDirectory||
  proof.lastPage!==story.pages.length-1||proof.endReached!==true||!Array.isArray(proof.loadedPages)||proof.loadedPages.length!==story.pages.length||
  new Set(proof.loadedPages).size!==story.pages.length||!proof.loadedPages.every(page=>Number.isInteger(page)&&page>=0&&page<story.pages.length))throw Error('本次漫画阅读记录尚未完整，或医馆已切换。请重新打开这一篇继续。');
 return story;
}
