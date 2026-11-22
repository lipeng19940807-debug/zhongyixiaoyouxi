import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {ArrowClockwise,CircleNotch,ImageBroken} from '@phosphor-icons/react';
import '../game-image.css';
type GameImageProps={src:string;alt:string;className?:string;fallback?:string;style?:CSSProperties;backdrop?:boolean;compact?:boolean;retryable?:boolean};

/** Each source starts with its own fallback and loading state. */
export default function GameImage(props:GameImageProps){
 return <ImageForSource key={props.src} {...props}/>;
}

function ImageForSource({src,alt,className='',fallback,style,backdrop=false,compact=false,retryable=true}:GameImageProps){
 const [state,setState]=useState<'loading'|'ready'|'error'>('loading');
 const [attempt,setAttempt]=useState(0),[usingFallback,setUsingFallback]=useState(false);
 const [host,setHost]=useState<HTMLElement|null>(null),ref=useRef<HTMLImageElement>(null);
 const imageSrc=usingFallback&&fallback?fallback:src+(attempt?(src.includes('?')?'&':'?')+'retry='+attempt:'');
 const handleError=()=>{
  if(fallback&&!usingFallback){
   setUsingFallback(true);
   setState('loading');
  }else setState('error');
 };
 useLayoutEffect(()=>{if(backdrop)setHost(ref.current?.closest('.clinic-app') as HTMLElement|null);},[backdrop]);
 useLayoutEffect(()=>{
  const img=ref.current;
  if(!img?.complete)return;
  if(img.naturalWidth>0)setState('ready');
  else if(img.currentSrc)handleError();
 },[imageSrc]);
 const retry=()=>{setUsingFallback(false);setState('loading');setAttempt(n=>n+1);};
 const status=state==='loading'?<><CircleNotch size={25}/>{!compact&&<span>画面加载中…</span>}</>:<><ImageBroken size={27}/>{!compact&&<span>{backdrop?'场景画面暂未载入，操作与记录可继续':'这张画面还没载入'}</span>}{retryable&&<button onClick={retry}><ArrowClockwise size={17}/>重新加载</button>}</>;
 return <div className={'game-media '+(compact?'media-compact ':'')+className+' media-'+state} aria-busy={state==='loading'} style={style}>
  <img key={imageSrc} ref={ref} src={imageSrc} alt={alt} draggable={false} decoding="async"
   loading={compact?'lazy':'eager'} fetchPriority={backdrop||compact?'low':'auto'}
   onLoad={()=>setState('ready')} onError={handleError}/>
  {backdrop?(state==='error'&&retryable&&host?createPortal(<div className="media-scene-alert" role="status">{status}</div>,host):null)
   :state!=='ready'&&<div className={'media-status '+(state==='error'?'media-error':'')} role="status">{status}</div>}
 </div>;
}
