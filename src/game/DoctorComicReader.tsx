import SourceLink from '../h5/SourceLink';
import { gameDeviceStorage, isXiaohongshu } from '../h5/channel';
import {createPortal} from 'react-dom';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,BookOpen} from '@phosphor-icons/react';
import type {DoctorComic} from './doctor-comics';
import type {ComicCompletion} from './comic-reading';
import {emptyProgress,loadComicProgress,loadComicShelfFromDatabase,mergeComicProgress,saveComicProgress,saveComicProgressToDatabase,type ComicProgress,type ComicStorageScope} from './comic-progress';
import {comicPageUrl,comicSwipeDirection,createComicNeighbors} from './comic-page-loader';
import '../li-ke-story.css';

export type ComicFinishResult={saved:boolean;awarded?:boolean;error?:string;levelBefore?:number;levelAfter?:number};
export type DoctorComicReaderProps={story:DoctorComic;scope:ComicStorageScope;onExit:()=>void;onComplete:(proof:ComicCompletion)=>ComicFinishResult|Promise<ComicFinishResult>;onFinished:(result:ComicFinishResult)=>void};
export default function DoctorComicReader({story,scope,onExit,onComplete,onFinished}:DoctorComicReaderProps){
 const [initial]=useState(()=>{try{return loadComicProgress(story.id,gameDeviceStorage(),scope);}catch{return {progress:emptyProgress(),error:true,legacy:false};}});
 const storageScope={...scope,fromLegacy:initial.legacy===true};
 const progress=useRef<ComicProgress>(initial.progress);
 const [saved,setSaved]=useState(initial.progress),[saveError,setSaveError]=useState(initial.error);
 const [page,setPage]=useState(Math.min(initial.progress.page,story.pages.length-1));
 const pageRef=useRef(page),loadedAt=useRef(0),completing=useRef(false),completionQualified=useRef(false);
 const [failed,setFailed]=useState(false),[loaded,setLoaded]=useState(false),[retry,setRetry]=useState(0);
 const [pending,setPending]=useState<number|null>(null),[pageError,setPageError]=useState<number|null>(null);
 const request=useRef(0),turning=useRef(false),touch=useRef<{id:number;x:number;y:number}|null>(null);
 const adjacent=useMemo(()=>createComicNeighbors(story.assetDirectory),[story.assetDirectory]);
 const [endIntent,setEndIntent]=useState(false),[atEnd,setAtEnd]=useState(false),[completionError,setCompletionError]=useState(''),[saving,setSaving]=useState(false);
 const heading=useRef<HTMLHeadingElement>(null),storyRef=useRef<HTMLElement>(null),endRef=useRef<HTMLParagraphElement>(null);
 const dbQueue=useRef<Promise<void>>(Promise.resolve()),dbMode=useRef(isXiaohongshu);
 const imageUrl=(index:number)=>comicPageUrl(story.assetDirectory,index);
 const persist=(patch:Partial<ComicProgress>={})=>{
  progress.current={...progress.current,...patch};
  const snapshot:ComicProgress={...progress.current,visited:[...progress.current.visited]};
  setSaved(snapshot);
  if(!dbMode.current){
   let ok=false;
   try{ok=saveComicProgress(story.id,snapshot,gameDeviceStorage(),storageScope);}catch{/* Access can be denied by the host. */}
   if(ok){setSaveError(false);return true;}
  }
  const run=async()=>{
   const ok=await saveComicProgressToDatabase(story.id,snapshot,storageScope);
   if(ok){dbMode.current=true;setSaveError(false);}
   else setSaveError(true);
  };
  dbQueue.current=dbQueue.current.then(run,run);
  return true;
 };
 useEffect(()=>{
  let cancelled=false;
  loadComicShelfFromDatabase(storageScope).then(shelf=>{
   if(cancelled||!shelf)return;
   const fromDb=shelf.stories[story.id];
   if(!fromDb)return;
   dbMode.current=true;
   const merged=mergeComicProgress(fromDb,progress.current);
   progress.current=merged;
   setSaved({...merged});
   setSaveError(false);
   if(pageRef.current===0&&merged.page>0){
    const targetPage=Math.min(merged.page,story.pages.length-1);
    pageRef.current=targetPage;
    setPage(targetPage);
   }
  }).catch(()=>{/* ignore */});
  return ()=>{cancelled=true;};
 },[story.id,scope.clinicId]);
 const jump=(index:number,refresh=false)=>{
  if(turning.current||saving||index===pageRef.current||index<0||index>=story.pages.length)return;
  turning.current=true;const token=++request.current;setPageError(null);
  const target=adjacent.get(index,refresh);
  const commit=()=>{
   completionQualified.current=false;pageRef.current=index;setPage(index);setRetry(0);setEndIntent(false);setAtEnd(false);setCompletionError('');
   setPending(null);turning.current=false;
  };
  if(target.decoded){commit();return;}
  setPending(index);
  const fallbackTimer=window.setTimeout(()=>{
   if(token!==request.current)return;
   // Never leave navigation locked if offscreen preload/decode stalls on mobile WebView.
   commit();
  },1800);
  void target.ready.then(ok=>{
   window.clearTimeout(fallbackTimer);
   if(token!==request.current)return;
   if(ok)commit();else commit();
  });
 };
 useLayoutEffect(()=>{completionQualified.current=false;setFailed(false);setLoaded(false);loadedAt.current=0;storyRef.current?.scrollTo({top:0});heading.current?.focus({preventScroll:true});},[page,story.id]);
 useEffect(()=>{if(loaded&&!document.hidden)adjacent.keep(page,story.pages.length-1);},[adjacent,page,loaded,story.pages.length]);
 useEffect(()=>{
  const cancel=()=>{request.current++;turning.current=false;touch.current=null;adjacent.clear();};
  const visibility=()=>{if(document.hidden){cancel();setPending(null);}else if(loadedAt.current>0)adjacent.keep(pageRef.current,story.pages.length-1);};
  document.addEventListener('visibilitychange',visibility);
  return()=>{document.removeEventListener('visibilitychange',visibility);cancel();};
 },[adjacent,story.pages.length]);
 const last=page===story.pages.length-1,panel=story.pages[page];
 const allLoaded=Array.from({length:story.pages.length},(_,index)=>index).every(index=>saved.visited.includes(index));
 const checkEnd=()=>{
  const root=storyRef.current,end=endRef.current;
  if(!root||!end||!last||!loaded||document.hidden||!endIntent){setAtEnd(false);return;}
  const area=root.getBoundingClientRect(),target=end.getBoundingClientRect();
  setAtEnd(target.top>=area.top&&target.bottom<=area.bottom-100);
 };
 const complete=async(explicit=false)=>{
  if(completing.current||!last||!loaded||!allLoaded||document.hidden||!(explicit||atEnd||completionQualified.current))return;
  completionQualified.current=true;
  // Best-effort local page-progress save; do not block main clinic save (which has IndexedDB fallback).
  persist();
  completing.current=true;setSaving(true);
  const outcome=await onComplete({version:1,clinicId:scope.clinicId,storyId:story.id,assetDirectory:story.assetDirectory,loadedPages:[...progress.current.visited],lastPage:page,endReached:true});
  if(outcome.saved){onFinished(outcome);return;}
  completing.current=false;setSaving(false);setCompletionError(outcome.error??'阅读奖励尚未保存');
 };
 useEffect(()=>{checkEnd();},[page,loaded,endIntent]);
 useEffect(()=>{
  if(!last||!loaded||!atEnd||!allLoaded||completionError)return;
  const timer=window.setTimeout(()=>complete(),Math.max(0,1500-(performance.now()-loadedAt.current)));
  return()=>clearTimeout(timer);
 },[last,loaded,atEnd,allLoaded,completionError]);
 useEffect(()=>{const changed=()=>{if(document.hidden){setEndIntent(false);setAtEnd(false);}};document.addEventListener('visibilitychange',changed);return()=>document.removeEventListener('visibilitychange',changed);},[]);
 const exit=()=>{request.current++;turning.current=false;adjacent.clear();persist();onExit();};
 const sources=<><p>{story.evidence}</p><p>{story.boundary}</p>{story.sources?.map(source=><p key={source.url}><SourceLink href={source.url} target="_blank" rel="noreferrer">{source.title}</SourceLink></p>)}</>;
 const navigation=<nav className="like-actions comic-fixed-navigation" aria-label="故事翻页">
  <button className="wood-action secondary" disabled={page===0||saving||pending!==null} onClick={()=>jump(Math.max(0,page-1))}><ArrowLeft size={18}/>上一页</button>
  <span className="comic-nav-position" data-testid="comic-page-position" aria-live="polite">{page+1} / {story.pages.length}</span>
  <button className="wood-action" disabled={pending!==null||saving||(last&&allLoaded&&!loaded)} onClick={()=>{if(last){if(allLoaded)complete(true);else jump(Array.from({length:story.pages.length},(_,index)=>index).find(index=>!saved.visited.includes(index))??0);}else jump(page+1);}}>{last?(allLoaded?'完成梦境':'继续未读页'):'下一页'}{!(last&&allLoaded)&&<ArrowRight size={18}/>}</button>
 </nav>;
 return <section className="like-story comic-direct-reader" ref={storyRef} onScroll={()=>{if(last&&loaded&&(storyRef.current?.scrollTop??0)>0)setEndIntent(true);checkEnd();}} onWheel={event=>{if(event.deltaY>0&&loaded)setEndIntent(true);}} onKeyDown={event=>{if(loaded&&['ArrowDown','PageDown','End',' '].includes(event.key))setEndIntent(true);}}>
  <header className="like-header"><button className="jade-back" aria-label="返回名医故事目录" onClick={exit}><ArrowLeft size={22}/></button><span>{story.name} · {story.title}</span></header>
  <article className="like-paper">
   <h1 className="comic-reader-page-heading" tabIndex={-1} ref={heading}>{panel.title}</h1>
   {saveError&&!completionError&&<p className="comic-save-error" role="alert">阅读进度尚未保存。<button onClick={()=>persist()}>重试保存</button></p>}
   <div className="like-comic comic-swipe-surface" onTouchStart={event=>{
    if(event.touches.length!==1){touch.current=null;return;}
    const q=event.touches[0];touch.current={id:q.identifier,x:q.clientX,y:q.clientY};
   }} onTouchMove={event=>{if(event.touches.length!==1)touch.current=null;}} onTouchCancel={()=>{touch.current=null;}} onTouchEnd={event=>{
    const start=touch.current;touch.current=null;
    if(!start||event.touches.length||event.changedTouches.length!==1)return;
    const q=event.changedTouches[0];if(q.identifier!==start.id)return;
    const direction=comicSwipeDirection(q.clientX-start.x,q.clientY-start.y);
    if(direction)jump(pageRef.current+direction);
   }}>
    <img key={page+'-'+retry} src={imageUrl(page)+(retry?'?retry='+retry:'')} alt={panel.alt} width={1024} height={1536} decoding="async" draggable={false} data-testid="comic-page-image" data-comic-page={page} onError={()=>{completionQualified.current=false;setFailed(true);setLoaded(false);}} onLoad={event=>{
     if(pageRef.current!==page||event.currentTarget.naturalWidth===0)return;
     loadedAt.current=performance.now();setFailed(false);setLoaded(true);
     persist({page,visited:[...new Set([...progress.current.visited,page])]});
    }}/>
   </div>
   {pending!==null&&<span className="comic-turn-status" role="status">正在翻开第 {pending+1} 页…</span>}
   {pageError!==null&&<p className="comic-save-error" role="alert">第 {pageError+1} 页暂未载入。<button onClick={()=>jump(pageError,true)}>重新翻页</button></p>}
   {!loaded&&<p role="status">{failed?'这一页暂时没有加载成功。':'正在翻开这一页…'}{failed&&<button onClick={()=>{setFailed(false);setRetry(value=>value+1);}}>重试图片</button>}</p>}
   <p className="like-eyebrow">{story.framing}</p>
   <aside className="like-safety">{story.safety}</aside>
   {last?<section className="like-sources comic-final-sources"><h2><BookOpen size={17}/>资料出处与改编说明</h2>{sources}</section>:<details className="like-sources"><summary><BookOpen size={17}/>资料出处与改编说明</summary>{sources}</details>}
   {last&&<p className="comic-reading-end" data-testid="comic-reading-end" ref={endRef}>本篇完</p>}
   {saving&&<p role="status">正在保存阅读记录…</p>}
   {completionError&&<p className="comic-save-error" role="alert">{completionError}<button data-testid="comic-reward-retry" onClick={()=>complete(true)}>重试保存</button></p>}
   {createPortal(navigation,document.body)}
  </article>
 </section>;
}
