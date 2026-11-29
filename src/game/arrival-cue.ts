import { gameDeviceStorage } from '../h5/channel';
import {useEffect} from 'react';
import {playGameSound} from './game-audio';
import {ARRIVAL_CUE_KEY,clearArrivalCueMarker,readArrivalCueRaw,writeArrivalCueRaw} from './local-markers.js';

// This marker is independent of the save file. A failed marker write suppresses
// sound rather than risking a repeated cue after a reload or storage rejection.
/** Permanent arrival marker key; the temporary namespace is migrated by local-markers. */
export const KEY = ARRIVAL_CUE_KEY;
let resetPending = false;
// A successful save switch starts a fresh baseline, even if storage removal fails.
export function resetArrivalCue() {
 resetPending = true;
 try { clearArrivalCueMarker(gameDeviceStorage()); } catch { /* baseline remains pending in memory */ }
}
type Seen = {day:number; ids:string[]};
export function nextArrivalMarker(previous:Seen|null, day:number, ids:string[]):{marker:Seen;isNew:boolean} {
 const unique=[...new Set(ids)].sort();
 // First observation and a restored/rewound save establish a quiet baseline.
 if(!previous || day<previous.day) return {marker:{day,ids:unique},isNew:false};
 const seen=new Set(previous.ids);
 const isNew=unique.some(id=>!seen.has(id));
 return {marker:{day,ids:[...new Set([...previous.ids,...unique])].sort()},isNew};
}
export function useArrivalCue(day:number, ids:string[], enabled:boolean, saveState:object) {
 const group=JSON.stringify([...new Set(ids)].sort());
 useEffect(()=>{
  try {
   const raw=readArrivalCueRaw(gameDeviceStorage());
   let previous:Seen|null=null;
   if(raw && !resetPending){
    const value:unknown=JSON.parse(raw);
    if(value && typeof value==='object' && 'day' in value && typeof value.day==='number' && 'ids' in value && Array.isArray(value.ids) && value.ids.every(id=>typeof id==='string')) previous=value as Seen;
   }
   const result=nextArrivalMarker(previous,day,JSON.parse(group));
   const serialized=JSON.stringify(result.marker);
   if(!writeArrivalCueRaw(gameDeviceStorage(),serialized)) return;
   resetPending = false;
   // Mark arrivals even while muted; enabling sound later must not replay them.
   if(result.isNew && enabled) playGameSound('arrival-cough');
  } catch { /* Storage may be unavailable in a private host. Keep visual cue. */ }
 },[day,group,enabled,saveState]);
}
