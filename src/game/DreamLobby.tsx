import { gameDeviceStorage } from '../h5/channel';
import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {ArrowLeft,ArrowRight,CheckCircle,LockSimple} from '@phosphor-icons/react';
import {type Game} from './model';
import DoctorComicReader,{type ComicFinishResult} from './DoctorComicReader';
import {DOCTOR_COMICS} from './doctor-comics';
import {COMIC_EXPERIENCE,comicRewardId,type ComicCompletion} from './comic-reading';
import {loadComicProgress,loadComicShelfFromDatabase,mergeComicProgress,type ComicShelf} from './comic-progress';
import {storyAccess,storyEntrance} from './doctor-story-access';
import '../dream-lobby.css';

const ART=import.meta.env.BASE_URL+'assets/game/';
const NEEDLE_REWARDS:Record<string,{label:string;detail:string}>={
 'huangfu_mi-comic12-v1':{label:'读毕解锁 · 经络与主穴提示',detail:'铜人配穴显示归经与主穴'},
 'cheng_danan-comic12-v1':{label:'读毕解锁 · 候气判定更从容',detail:'临床施针的亮点窗口会放宽'},
 'cheng_xinnong-comic12-v1':{label:'读毕解锁 · 结案配穴点拨',detail:'针案结案时显示程莘农点拨'},
};
type Props={game:Game;onRoute:(route:string,extra?:Partial<Game>)=>void;onComplete:(proof:ComicCompletion)=>ComicFinishResult|Promise<ComicFinishResult>};
export default function DreamLobby({game,onRoute,onComplete}:Props){
 const [index,setIndex]=useState(0);
 const [storyOpen,setStoryOpen]=useState<string|null>(null);
 const [crossing,setCrossing]=useState<string|null>(null);
 const [receipt,setReceipt]=useState<{name:string;result:ComicFinishResult}|null>(null);
 const [dbShelf,setDbShelf]=useState<ComicShelf|null>(null);
 const catalog=useRef<HTMLElement>(null),portrait=useRef<HTMLButtonElement>(null),skip=useRef<HTMLButtonElement>(null),restoreFocus=useRef(false);
 const activeComic=DOCTOR_COMICS.find(comic=>comic.id===storyOpen);
 const displayed=DOCTOR_COMICS[index],profile=storyEntrance(displayed.id)!;
 const scope={clinicId:game.comicClinicId!,adoptLegacy:game.comicLegacyReading===true};
 useEffect(()=>{
  if(activeComic)return;
  let cancelled=false;
  loadComicShelfFromDatabase(scope).then(shelf=>{if(!cancelled&&shelf)setDbShelf(shelf);}).catch(()=>{/* ignore */});
  return ()=>{cancelled=true;};
 },[activeComic,scope.clinicId]);
 const localLoaded=loadComicProgress(displayed.id,gameDeviceStorage(),scope);
 const dbEntry=dbShelf?.stories[displayed.id];
 const progress=dbEntry?mergeComicProgress(localLoaded.progress,dbEntry):localLoaded.progress;
 const {open,completed,virtue,threshold}=storyAccess(game,displayed.id,progress);
 const status=completed?`已读 · 医术经验 +${COMIC_EXPERIENCE}`:progress.visited.length?`继续第 ${progress.page+1} 页`:open?'已解锁':'医德尚未达标';
 const choose=(next:number)=>{if(crossing)return;setReceipt(null);setIndex((next+DOCTOR_COMICS.length)%DOCTOR_COMICS.length);};
 const enter=(id:string)=>{setCrossing(null);setStoryOpen(id);};
 function start(){
  if(!open||crossing)return;
  setReceipt(null);
  if(game.settings.reduceMotion||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)enter(displayed.id);
  else setCrossing(displayed.id);
 }
 function exit(){
  restoreFocus.current=true;setStoryOpen(null);
 }
 useEffect(()=>{
  if(!crossing)return;
  skip.current?.focus({preventScroll:true});
  const t=window.setTimeout(()=>enter(crossing),650);
  return ()=>window.clearTimeout(t);
 },[crossing]);
 useLayoutEffect(()=>{
  if(activeComic||!catalog.current)return;
  if(receipt)for(let node:HTMLElement|null=catalog.current;node;node=node.parentElement)node.scrollTop=0;
  if(restoreFocus.current){restoreFocus.current=false;portrait.current?.focus({preventScroll:true});}
 },[activeComic?.id,receipt]);
 if(activeComic)return <DoctorComicReader key={activeComic.id+scope.clinicId} story={activeComic} scope={scope} onExit={exit} onComplete={onComplete} onFinished={result=>{setReceipt({name:activeComic.name,result});exit();}}/>;
 return <section className="dream-lobby dream-portrait-gallery" ref={catalog} data-testid="doctor-portrait-gallery" style={{'--comic-courtyard':`url("${ART}light3d/dream-courtyard.webp")`} as CSSProperties} onKeyDown={e=>{if(e.key==='Escape'&&crossing){e.preventDefault();enter(crossing);}if(!crossing&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();choose(index+(e.key==='ArrowLeft'?-1:1));}}}>
  <header className="dream-gallery-header"><button className="jade-back" aria-label="返回医馆" disabled={!!crossing} onClick={()=>onRoute('home')}><ArrowLeft size={23}/></button><h1>名医故事</h1><span/></header>
  <div className="dream-gallery-label"><span>月下访师</span><span>累计医德 <b>{virtue}</b></span></div>
  {receipt&&<div className="comic-completion-receipt" role="status" data-testid="comic-completion-receipt"><CheckCircle size={23} weight="fill"/><div><strong>{receipt.name} · 梦境已完成</strong>{receipt.result.awarded?<span>医术经验 +{COMIC_EXPERIENCE}</span>:<span>已重温完成（本篇医术经验此前已领取）</span>}{receipt.result.levelAfter!>receipt.result.levelBefore!&&<small>医术升到 {receipt.result.levelAfter} 级{receipt.result.levelBefore===1?' · 每日可接 2 位':''}</small>}</div></div>}
  <div className="dream-gallery-stage">
   <span className="dream-gallery-moon" aria-hidden="true"/>
   <button ref={portrait} type="button" className="dream-gallery-portrait" disabled={!open||!!crossing} aria-label={'阅读'+displayed.name+'漫画'} aria-describedby="dream-gallery-status" data-testid={'comic-card-'+displayed.id} onClick={start}>
    <span className={profile.comicPortrait?'dream-profile comic-portrait':'dream-profile'}><img key={displayed.id} src={ART+profile.portrait} alt={displayed.name+'画像'} draggable={false} decoding="async"/></span>
   </button>
   <button type="button" className="dream-gallery-arrow previous" disabled={!!crossing} aria-label="上一位名医" onClick={()=>choose(index-1)}><ArrowLeft size={20}/></button>
   <button type="button" className="dream-gallery-arrow next" disabled={!!crossing} aria-label="下一位名医" onClick={()=>choose(index+1)}><ArrowRight size={20}/></button>
   <span className="dream-gallery-hint">{open?'轻点画像 · 走入故事':<><LockSimple size={14}/>累计医德达标后可进入</>}</span>
  </div>
  <div className="dream-gallery-paper"><div aria-live="polite"><span>{profile.era} · 名医故事</span><h2>{displayed.name}</h2><p>{displayed.title}</p></div><div className="dream-gallery-meta"><span>{displayed.pages.length} 页</span><strong id="dream-gallery-status">{status}</strong><small>{open?'进入不消耗医德':`需累计 ${threshold} 点医德`}</small><b>{index+1} / {DOCTOR_COMICS.length}</b></div>{NEEDLE_REWARDS[displayed.id]&&(()=>{const reward=NEEDLE_REWARDS[displayed.id],active=!!game.learning?.claimed.includes(comicRewardId(displayed.id));return <p className="dream-gallery-bonus" data-active={active}><b>{active?reward.label.replace('读毕解锁','已生效'):reward.label}</b><small>{reward.detail}</small></p>;})()}</div>
  <div className="dream-gallery-dots" aria-hidden="true">{DOCTOR_COMICS.map((item,i)=><i key={item.id} className={i===index?'current':''}/>)}</div>
  {crossing&&<div className="dream-gallery-transition" data-testid="dream-story-transition" role="region" aria-label="正在进入梦境"><span aria-hidden="true"/><button ref={skip} type="button" onClick={()=>enter(crossing)}>跳过动效</button></div>}
 </section>;
}
