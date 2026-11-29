import { packedAsset } from '../h5/packed-assets';
export const comicPageUrl=(directory:string,index:number)=>import.meta.env.BASE_URL+'assets/game/'+directory+'/page-'+String(index+1).padStart(2,'0')+'.webp';
type PendingImage={image:HTMLImageElement;ready:Promise<boolean>;decoded:boolean;cancel:()=>void};
function requestPage(url:string,decode:boolean,priority:'low'|'auto'|'high'):PendingImage{
 const image=new Image();image.decoding='async';image.fetchPriority=priority;
 let done=false, settle:(n:boolean)=>void=()=>{}, timer:number|undefined;
 const clearTimer=()=>{if(timer!==undefined){window.clearTimeout(timer);timer=undefined;}};
 const item:PendingImage={image,decoded:false,ready:new Promise(resolve=>{settle=resolve;}),cancel:()=>{
  finish(false);image.removeAttribute('src');
 }};
 function finish(ok:boolean){
  if(done)return;done=true;clearTimer();image.onload=null;image.onerror=null;item.decoded=ok;settle(ok);
 }
 async function handleLoad(){
  if(done)return;
  if(decode&&typeof image.decode==='function'){
   try{
    await Promise.race([
     image.decode(),
     new Promise<void>(resolve=>{window.setTimeout(resolve,1200);}),
    ]);
   }catch{/* Fall back to naturalWidth check when decode() rejects on WebKit. */}
  }
  finish(image.naturalWidth>0);
 }
 timer=window.setTimeout(()=>finish(image.complete&&image.naturalWidth>0),4000);
 image.onload=()=>{void handleLoad();};
 image.onerror=()=>finish(false);
 function assign(source:string){
  if(done)return;
  image.src=source;
  if(image.complete&&image.naturalWidth>0)void handleLoad();
 }
 const pending=packedAsset(url);
 if(pending)void pending.then(assign);
 else assign(url);
 return item;
}
/** In the reader retain at most the visible page plus the two adjacent decoded images. */
export function createComicNeighbors(directory:string){
 const cache=new Map<number,PendingImage>();
 function discard(index:number){const p=cache.get(index);cache.delete(index);p?.cancel();}
 return {
  keep(index:number,last:number){
   for(const key of cache.keys())if(Math.abs(key-index)>1)discard(key);
   for(const key of [index+1,index-1])if(key>=0&&key<=last&&!cache.has(key))cache.set(key,requestPage(comicPageUrl(directory,key),true,'low'));
  },
  get(index:number,refresh=false){
   if(refresh)discard(index);
   let p=cache.get(index);
   if(!p){for(const key of cache.keys())if(key!==index&&cache.size>=3)discard(key);
    p=requestPage(comicPageUrl(directory,index)+(refresh?'?retry='+Date.now():''),true,'high');
    cache.set(index,p);
   }else if(!p.decoded)p.image.fetchPriority='high';
   return p;
  },
  clear(){for(const key of cache.keys())discard(key);}
 };
}
const completedCovers=new Set<string>();
/** First pages only, low priority and one at a time; foreground play always wins. */
export function scheduleComicCovers(directories:readonly string[]){
 let active=true,current:PendingImage|undefined,idle:number|undefined,timer:number|undefined;
 const safe=window as Window&{requestIdleCallback?:(fn:()=>void)=>number;cancelIdleCallback?:(id:number)=>void};
 const cancel=()=>{if(idle!==undefined)safe.cancelIdleCallback?.(idle);if(timer!==undefined)window.clearTimeout(timer);idle=undefined;timer=undefined;current?.cancel();current=undefined;};
 const requested=new Set<string>();
 function later(delay:number){
  if(!active||document.hidden)return;
  timer=window.setTimeout(()=>{timer=undefined;if(!active||document.hidden)return;
   if(safe.requestIdleCallback)idle=safe.requestIdleCallback(run);else run();
  },delay);
 }
 function run(){
  idle=undefined;
  if(!active||document.hidden)return;
  const dir=directories.find(d=>!requested.has(d)&&!completedCovers.has(d));
  if(!dir)return;
  requested.add(dir); const req=requestPage(comicPageUrl(dir,0),false,'low');current=req;
  void req.ready.then(ok=>{if(!active||req!==current)return;current=undefined;
   if(ok)completedCovers.add(dir);later(120);
  });
 }
 function changed(){
  if(document.hidden){if(current){const dir=Array.from(requested).at(-1);if(dir)requested.delete(dir);}cancel();}
  else later(1400);
 }
 const conn=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection;
 if(conn?.saveData)return ()=>{};
 document.addEventListener('visibilitychange',changed);
 later(1500);
 return ()=>{active=false;cancel();document.removeEventListener('visibilitychange',changed);};
}
export function comicSwipeDirection(dx:number,dy:number){
 return Math.abs(dx)>=45&&Math.abs(dx)>=Math.abs(dy)*1.4?(dx<0?1:-1):0;
}
