import { readRecordFromDatabase, writeRecordToDatabase, type SaveDatabaseAdapter } from './save-storage.js';
import { LEGACY_KEY_PREFIX, legacyKey, migrateRecordIfEmpty, readWithLegacyFallback, type KeyMigrationReport, type StringBucket } from './save-keys.js';

/** Reading belongs to this device, never to clinic resources or clinical records. */
export const COMIC_PROGRESS_KEY='tcm-doctor-comic-reading-v1';
/** Temporary QA namespace (0.2.0-test.71 – test.83): read-only migration source. */
export const LEGACY_COMIC_PROGRESS_KEY=LEGACY_KEY_PREFIX+COMIC_PROGRESS_KEY;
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
export const comicLegacyProgressKey=(scope?:ComicStorageScope)=>scope?LEGACY_COMIC_PROGRESS_KEY+':clinic:'+scope.clinicId:LEGACY_COMIC_PROGRESS_KEY;
export const COMIC_LEGACY_OWNER_KEY=COMIC_PROGRESS_KEY+':legacy-owner-v1';
export const LEGACY_COMIC_LEGACY_OWNER_KEY=legacyKey(COMIC_LEGACY_OWNER_KEY);

function looksLikeShelf(raw:string):boolean{
 try{parseComicShelf(raw);return true;}catch{return false;}
}
/**
 * Copy the temporary reading records (unscoped, per-clinic and legacy-owner)
 * into permanent keys when those keys are empty. Copy-only: the temporary
 * bytes are never deleted or overwritten.
 */
export function migrateComicProgressStorage(storage:StringBucket):KeyMigrationReport{
 const report:KeyMigrationReport={migrated:[],failed:[],skipped:[]};
 const keys:string[]=[];
 if(typeof storage.length==='number'&&typeof storage.key==='function'){
  for(let index=0;index<storage.length;index+=1){
   const key=storage.key(index);
   if(key&&key.startsWith(LEGACY_COMIC_PROGRESS_KEY))keys.push(key);
  }
 } else {
  for(const suffix of ['',':legacy-owner-v1'])keys.push(LEGACY_COMIC_PROGRESS_KEY+suffix);
 }
 for(const temporaryKey of keys){
  const suffix=temporaryKey.slice(LEGACY_COMIC_PROGRESS_KEY.length);
  const permanentKey=COMIC_PROGRESS_KEY+suffix;
  try{
   const owner=suffix===':legacy-owner-v1';
   const result=migrateRecordIfEmpty(storage,permanentKey,temporaryKey,raw=>owner?raw.length>0&&raw.length<=200:looksLikeShelf(raw));
   if(result==='migrated')report.migrated.push(permanentKey);
   else if(result==='invalid'||result==='missing')report.skipped.push(permanentKey);
  }catch{report.failed.push(permanentKey);}
 }
 return report;
}
function readProgressRaw(storage:StringBucket,scope?:ComicStorageScope){
 migrateComicProgressStorage(storage);
 return readWithLegacyFallback(storage,comicProgressKey(scope),comicLegacyProgressKey(scope));
}
function readOwnerRaw(storage:StringBucket):string|null{
 return readWithLegacyFallback(storage,COMIC_LEGACY_OWNER_KEY,LEGACY_COMIC_LEGACY_OWNER_KEY);
}
function readShelf(storage:Pick<Storage,'getItem'>,scope?:ComicStorageScope){
 const bucket=storage as StringBucket;
 const raw=readProgressRaw(bucket,scope);
 if(raw!==null||!scope)return {shelf:parseComicShelf(raw),legacy:false};
 const owner=scope.adoptLegacy?readOwnerRaw(bucket):null;
 if(scope.adoptLegacy&&(!owner||owner===scope.clinicId)){
  // Unscoped record from the pre-clinic-identity era (temporary or permanent).
  const old=readWithLegacyFallback(bucket,COMIC_PROGRESS_KEY,LEGACY_COMIC_PROGRESS_KEY);
  return {shelf:parseComicShelf(old),legacy:old!==null};
 }
 return {shelf:parseComicShelf(null),legacy:false};
}
export function bindLegacyComicOwner(scope:ComicStorageScope,storage:StringBucket):boolean{
 if(!scope.adoptLegacy)return true;
 try{
  migrateComicProgressStorage(storage);
  const raw=readWithLegacyFallback(storage,COMIC_PROGRESS_KEY,LEGACY_COMIC_PROGRESS_KEY);
  if(raw===null)return true;
  parseComicShelf(raw);
  const owner=readOwnerRaw(storage);
  if(owner)return owner===scope.clinicId;
  storage.setItem(COMIC_LEGACY_OWNER_KEY,scope.clinicId);
  return storage.getItem(COMIC_LEGACY_OWNER_KEY)===scope.clinicId;
 }catch{return false;}
}
export function loadComicProgress(id:string,storage:StringBucket,scope?:ComicStorageScope):{progress:ComicProgress;error:boolean;legacy?:boolean}{
 try{const source=readShelf(storage,scope);return {progress:source.shelf.stories[id]??emptyProgress(),error:false,...(source.legacy?{legacy:true}:{})};}
 catch{return {progress:emptyProgress(),error:true};}
}
export function saveComicProgress(id:string,p:ComicProgress,storage:StringBucket,scope?:ComicStorageScope):boolean{
 try{
  migrateComicProgressStorage(storage);
  if(scope?.fromLegacy){const owner=readOwnerRaw(storage);if(owner&&owner!==scope.clinicId)return false;}
  const {shelf,legacy}=readShelf(storage,scope);
  if(legacy&&scope){
   const owner=readOwnerRaw(storage);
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
export function mergeComicProgress(a:ComicProgress,b:ComicProgress):ComicProgress{
 return {
  page:Math.max(a.page,b.page),
  visited:[...new Set([...a.visited,...b.visited])].sort((x,y)=>x-y),
  collected:a.collected||b.collected,
  seconds:Math.max(a.seconds,b.seconds),
  choices:Object.fromEntries([...new Set([...Object.keys(a.choices),...Object.keys(b.choices)])].map(k=>[k,[...new Set([...(a.choices[k]??[]),...(b.choices[k]??[])])]])),
 };
}
export async function loadComicShelfFromDatabase(scope?:ComicStorageScope,adapter?:SaveDatabaseAdapter):Promise<ComicShelf|null>{
 try{
  const key=comicProgressKey(scope),temporaryKey=comicLegacyProgressKey(scope);
  let raw=await readRecordFromDatabase(key,adapter);
  if(raw===null){
   // Database fallback for an un-migrated temporary record; copy only when valid.
   const temporaryRaw=await readRecordFromDatabase(temporaryKey,adapter);
   if(temporaryRaw!==null){
    try{
     parseComicShelf(temporaryRaw);
     await writeRecordToDatabase(key,temporaryRaw,adapter);
     raw=await readRecordFromDatabase(key,adapter);
    }catch{/* keep the temporary record as fallback */}
   }
   if(raw===null)raw=temporaryRaw;
  }
  return raw?parseComicShelf(raw):null;
 }catch{return null;}
}
export async function saveComicProgressToDatabase(id:string,p:ComicProgress,scope?:ComicStorageScope,adapter?:SaveDatabaseAdapter):Promise<boolean>{
 try{
  const key=comicProgressKey(scope),temporaryKey=comicLegacyProgressKey(scope);
  let existingRaw=await readRecordFromDatabase(key,adapter);
  if(existingRaw===null)existingRaw=await readRecordFromDatabase(temporaryKey,adapter);
  const shelf=existingRaw?parseComicShelf(existingRaw):{version:1 as const,stories:{}};
  const old=shelf.stories[id];
  shelf.stories[id]=old?mergeComicProgress(old,p):p;
  const raw=JSON.stringify(shelf);
  parseComicShelf(raw);
  return await writeRecordToDatabase(key,raw,adapter);
 }catch{return false;}
}
