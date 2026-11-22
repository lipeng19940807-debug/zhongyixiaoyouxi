import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../qa/test-build/model.js';
import {DOCTOR_COMICS} from '../qa/test-build/doctor-comics.js';
import {COMIC_EXPERIENCE,comicRewardId,useComicReading} from '../qa/test-build/comic-reading.js';
import {COMIC_PROGRESS_KEY,COMIC_LEGACY_OWNER_KEY,comicProgressKey,bindLegacyComicOwner,emptyProgress,loadComicProgress,saveComicProgress} from '../src/game/comic-progress.ts';
const game=()=>useComicReading({...m.createGame(),route:'masters'});
const proof=(g,story=DOCTOR_COMICS[0])=>({version:1,clinicId:g.comicClinicId,storyId:story.id,assetDirectory:story.assetDirectory,loadedPages:story.pages.map((_,index)=>index),lastPage:story.pages.length-1,endReached:true});
const memory=()=>{const data=new Map();return {data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};};

test('seven complete stories grant only the existing experience, once per clinic',()=>{
 let g=game();const before=structuredClone(g);
 assert.equal(DOCTOR_COMICS.length,7);assert.equal(COMIC_EXPERIENCE,20);
 for(const story of DOCTOR_COMICS){
  const next=m.completeDoctorComic(g,proof(g,story));
  assert.equal(next.xp-g.xp,20);
  assert.equal(m.completeDoctorComic(next,proof(next,story)),next);
  g=next;
 }
 assert.equal(g.xp,140);assert.equal(m.level(g),2);assert.equal(m.dailyClinicCapacity(g).limit,2);
 assert.equal(g.learning.entries.filter(entry=>entry.source==='comic').length,7);
 for(const key of ['cash','stock','masterUses','lesson','lessons','nodes','allocations','day','period'])assert.deepEqual(g[key],before[key]);
 assert.equal(g.learning.insight,before.learning.insight);assert.equal(g.learning.virtue,before.learning.virtue);
 assert.ok(m.validateSave(g));
 assert.equal(m.restoreSave(JSON.stringify(g)).learning.claimed.filter(id=>id.startsWith('comic-xp:')).length,7);
});

test('four stories raise level 2, incomplete or foreign completion cannot grant',()=>{
 let g=game();for(const story of DOCTOR_COMICS.slice(0,4))g=m.completeDoctorComic(g,proof(g,story));
 assert.equal(g.xp,80);assert.equal(m.level(g),2);
 for(const patch of [{clinicId:crypto.randomUUID()},{loadedPages:[0,1,11]},{loadedPages:Array(12).fill(11)},{assetDirectory:'another-image-set'},{lastPage:10},{endReached:false},{version:2}])assert.throws(()=>m.completeDoctorComic(g,{...proof(g),...patch}));
 assert.throws(()=>m.completeDoctorComic({...g,route:'home'},proof(g)));
});

test('retired teaching routes exit to directory without changing old lessons or book practice',()=>{
 const seed=m.createGame();seed.learning.virtue=4;
 const old=m.startLesson(seed,'cheng'),original=structuredClone(old);
 for(const route of ['masters','master','lessonConfirm','dream','lessonDone','needle','pause']){
  const restored=useComicReading({...old,route},true);
  assert.equal(restored.route,'masters');assert.equal(restored.practice,'none');assert.equal(restored.comicLegacyReading,true);
  for(const key of ['cash','learning','stock','masterUses','lesson','lessons','dreamSessions','nodes','xp'])assert.deepEqual(restored[key],original[key]);
  assert.ok(m.validateSave(restored));
 }
 const book={...old,route:'needleSelect',practice:'book'};
 assert.equal(useComicReading(book,true).route,'needleSelect');
 assert.equal(useComicReading(book,true).practice,'book');
 const clinical={...old,route:'needle',practice:'none'};
 assert.equal(useComicReading(clinical,true).route,'needle');
});

test('legacy progress belongs to migrated A, new B starts empty and A resumes unchanged',()=>{
 const storage=memory(),id=DOCTOR_COMICS[0].id;
 const old={...emptyProgress(),page:11,visited:Array.from({length:12},(_,index)=>index),choices:{old:['one']},collected:true,seconds:40};
 saveComicProgress(id,old,storage);const original=storage.getItem(COMIC_PROGRESS_KEY);
 const a=useComicReading({...m.createGame(),route:'home'},true),scopeA={clinicId:a.comicClinicId,adoptLegacy:true};
 assert.equal(bindLegacyComicOwner(scopeA,storage),true);
 const b=game(),scopeB={clinicId:b.comicClinicId};
 assert.notEqual(scopeA.clinicId,scopeB.clinicId);
 assert.deepEqual(loadComicProgress(id,storage,scopeB).progress,emptyProgress());
 assert.equal(saveComicProgress(id,{...emptyProgress(),page:1,visited:[0,1]},storage,scopeB),true);
 assert.equal(storage.getItem(COMIC_LEGACY_OWNER_KEY),scopeA.clinicId);
 assert.deepEqual(loadComicProgress(id,storage,scopeA).progress,old);
 assert.equal(saveComicProgress(id,old,storage,{...scopeA,fromLegacy:true}),true);
 assert.equal(storage.getItem(COMIC_PROGRESS_KEY),original);
 assert.deepEqual(loadComicProgress(id,storage,scopeA).progress,old);
 assert.equal(loadComicProgress(id,storage,scopeB).progress.page,1);
 const c=game(),scopeC={clinicId:c.comicClinicId,adoptLegacy:true};
 assert.equal(bindLegacyComicOwner(scopeC,storage),false);
 assert.deepEqual(loadComicProgress(id,storage,scopeC).progress,emptyProgress());
 assert.equal(saveComicProgress(id,old,storage,{...scopeC,fromLegacy:true}),false);
 assert.ok(storage.getItem(comicProgressKey(scopeA)));
});

test('first completion refuses failed storage and retries once; claimed rewards persist across tabs',()=>{
 const before=game(),after=m.completeDoctorComic(before,proof(before)),oldRaw=JSON.stringify(before),storage=memory();
 storage.setItem(m.SAVE_KEY,oldRaw);let refuse=true;const set=storage.setItem;
 storage.setItem=(key,value)=>{if(refuse&&key===m.SAVE_KEY)throw Error('拒写');set(key,value);};
 assert.throws(()=>m.saveGame(storage,after,oldRaw),/拒写/);
 assert.equal(storage.getItem(m.SAVE_KEY),oldRaw);
 refuse=false;m.saveGame(storage,after,oldRaw);
 const loaded=m.restoreSave(storage.getItem(m.SAVE_KEY));
 assert.equal(loaded.xp,20);assert.equal(loaded.learning.claimed.filter(id=>id===comicRewardId(DOCTOR_COMICS[0].id)).length,1);
 assert.equal(m.completeDoctorComic(loaded,proof(loaded)),loaded);
 assert.throws(()=>m.saveGame(storage,after,oldRaw),/另一页面/);
});
