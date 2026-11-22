/** Reading belongs to this device, never to clinic resources or clinical records. */
export const COMIC_PROGRESS_KEY='qa-unified-test71-20261121:tcm-doctor-comic-reading-v1';
export type ComicProgress={page:number;visited:number[];choices:Record<string,string[]>;collected:boolean;seconds:number};
export type ComicShelf={version:1;stories:Record<string,ComicProgress>};
export const emptyProgress=():ComicProgress=>({page:0,visited:[],choices:{},collected:false,seconds:0});
export function parseComicShelf(raw:string|null):ComicShelf{
 const empty:ComicShelf={version:1,stories:{}};
 if(!raw)return empty;
 const v=JSON.parse(raw);
 if(v?.version!==1||!v.stories||typeof v.stories!=='object'||Array.isArray(v.stories))throw new Error('unsupported reading record');
 for(const [id,p] of Object.entries(v.stories) as [string,any][]){
  if(id.length>100||!p||!Number.isInteger(p.page)||p.page<0||p.page>11||!Array.isArray(p.visited)||!p.visited.every((n:any)=>Number.isInteger(n)&&n>=0&&n<12)||typeof p.collected!=='boolean'||!Number.isFinite(p.seconds)||p.seconds<0||!p.choices||typeof p.choices!=='object'||Array.isArray(p.choices))throw new Error('invalid reading record');
  for(const [key,a] of Object.entries(p.choices))if(key.length>100||!Array.isArray(a)||a.length>20||!a.every(x=>typeof x==='string'&&x.length<100))throw new Error('invalid choices');
  empty.stories[id]={...p,visited:[...new Set<number>(p.visited)],seconds:Math.min(p.seconds,360000)};
 }
 return empty;
}
export type ComicStorageScope={clinicId:string;adoptLegacy?:boolean;fromLegacy?:boolean};
export const comicProgressKey=(scope?:ComicStorageScope)=>scope?COMIC_PROGRESS_KEY+':clinic:'+scope.clinicId:COMIC_PROGRESS_KEY;
export const COMIC_LEGACY_OWNER_KEY=COMIC_PROGRESS_KEY+':legacy-owner-v1';
function readShelf(storage:Pick<Storage,'getItem'>,scope?:ComicStorageScope){
 const raw=storage.getItem(comicProgressKey(scope));
 if(raw!==null||!scope)return {shelf:parseComicShelf(raw),legacy:false};
 const owner=scope.adoptLegacy?storage.getItem(COMIC_LEGACY_OWNER_KEY):null;
 if(scope.adoptLegacy&&(!owner||owner===scope.clinicId)){
  const old=storage.getItem(COMIC_PROGRESS_KEY);
  return {shelf:parseComicShelf(old),legacy:old!==null};
 }
 return {shelf:parseComicShelf(null),legacy:false};
}
export function bindLegacyComicOwner(scope:ComicStorageScope,storage:Pick<Storage,'getItem'|'setItem'>):boolean{
 if(!scope.adoptLegacy)return true;
 try{
  const raw=storage.getItem(COMIC_PROGRESS_KEY);
  if(raw===null)return true;
  parseComicShelf(raw);
  const owner=storage.getItem(COMIC_LEGACY_OWNER_KEY);
  if(owner)return owner===scope.clinicId;
  storage.setItem(COMIC_LEGACY_OWNER_KEY,scope.clinicId);
  return storage.getItem(COMIC_LEGACY_OWNER_KEY)===scope.clinicId;
 }catch{return false;}
}
export function loadComicProgress(id:string,storage:Pick<Storage,'getItem'>,scope?:ComicStorageScope):{progress:ComicProgress;error:boolean;legacy?:boolean}{
 try{const source=readShelf(storage,scope);return {progress:source.shelf.stories[id]??emptyProgress(),error:false,...(source.legacy?{legacy:true}:{})};}
 catch{return {progress:emptyProgress(),error:true};}
}
export function saveComicProgress(id:string,p:ComicProgress,storage:Pick<Storage,'getItem'|'setItem'>,scope?:ComicStorageScope):boolean{
 try{
  if(scope?.fromLegacy){const owner=storage.getItem(COMIC_LEGACY_OWNER_KEY);if(owner&&owner!==scope.clinicId)return false;}
  const {shelf,legacy}=readShelf(storage,scope);
  if(legacy&&scope){
   const owner=storage.getItem(COMIC_LEGACY_OWNER_KEY);
   if(owner&&owner!==scope.clinicId)return false;
   storage.setItem(COMIC_LEGACY_OWNER_KEY,scope.clinicId);
   if(storage.getItem(COMIC_LEGACY_OWNER_KEY)!==scope.clinicId)return false;
  }
  const old=shelf.stories[id];
  shelf.stories[id]=old?{...p,visited:[...new Set([...old.visited,...p.visited])],collected:old.collected||p.collected,seconds:Math.max(old.seconds,p.seconds),choices:Object.fromEntries([...new Set([...Object.keys(old.choices),...Object.keys(p.choices)])].map(key=>[key,[...new Set([...(old.choices[key]??[]),...(p.choices[key]??[])])]]))}:p;
  const raw=JSON.stringify(shelf);parseComicShelf(raw);
  const key=comicProgressKey(scope);storage.setItem(key,raw);
  return storage.getItem(key)===raw;
 }catch{return false;}
}
