import { readHostWindow } from '../xiaohongshu/storage';
import { gameDeviceStorage, isXiaohongshu } from './channel';
import {createContext,useContext,useLayoutEffect,useRef,useState,type PropsWithChildren} from 'react';
import {DEFAULT_SAFETY,SAFETY_PREF_KEY,safeAreaLayout,safetyPreferences,readSafetyPreferenceRaw,type SafetyMetrics,type SafetyPreferences,type NativeWindow} from './safe-area-policy';
import '../safe-area.css';
type Value={preferences:SafetyPreferences;setPreferences:(p:SafetyPreferences)=>void;remembered:boolean;layout:ReturnType<typeof safeAreaLayout>|null};
const Context=createContext<Value>({preferences:DEFAULT_SAFETY,setPreferences:()=>{},remembered:true,layout:null});
export const useScreenSafety=()=>useContext(Context);
/** Only the isolated DEV fixtures provide metrics; production reads actual CSS/native capabilities. */
export function SafeAreaProvider({children,metrics}:{children:React.ReactNode;metrics?:SafetyMetrics}){
 const [preferences,setPreferencesState]=useState(()=>{if(metrics)return DEFAULT_SAFETY;try{return safetyPreferences(JSON.parse(readSafetyPreferenceRaw(gameDeviceStorage())??'null'));}catch{return DEFAULT_SAFETY;}}),[remembered,setRemembered]=useState(true),[layout,setLayout]=useState<ReturnType<typeof safeAreaLayout>|null>(null),prefs=useRef(preferences);prefs.current=preferences;
 const preferenceRequest=useRef(0);
 const setPreferences=(p:SafetyPreferences)=>{
  const next=safetyPreferences(p);
  setPreferencesState(next);
  if(metrics)return;
  const request=++preferenceRequest.current;
  try{
   const storage=gameDeviceStorage(),value=JSON.stringify(next);
   storage.setItem(SAFETY_PREF_KEY,value);
   const flush=storage.flush?.();
   if(flush){
    void flush.then(()=>{if(request===preferenceRequest.current)setRemembered(true);},()=>{if(request===preferenceRequest.current)setRemembered(false);});
   }else setRemembered(storage.getItem(SAFETY_PREF_KEY)===value);
  }catch{setRemembered(false);}
 };
 useLayoutEffect(()=>{
  const probe=document.createElement('div');probe.setAttribute('aria-hidden','true');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;width:0;height:0;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';document.body.append(probe);
  const vv=window.visualViewport;let frame=0,timer=0,hostTop:number|null=null,alive=true,hostRead=0,baseline={width:window.innerWidth,height:vv?.height??window.innerHeight};
  const keys=['--ui-safe-top','--ui-safe-right','--ui-safe-bottom','--ui-safe-left','--safe-viewport-height','--safe-viewport-offset','--safe-overlay-bottom'];const previous=keys.map(k=>document.documentElement.style.getPropertyValue(k));
  function measure(){
   const scale=vv?.scale??1,width=window.innerWidth,height=scale===1?(vv?.height??window.innerHeight):window.innerHeight,focused=document.activeElement instanceof HTMLInputElement||document.activeElement instanceof HTMLTextAreaElement;
   if(Math.abs(baseline.width-width)>80||!focused)baseline={width,height};
   const style=getComputedStyle(probe),ua=navigator.userAgent,ios=/iPhone|iPod|iPad/.test(ua)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
   const tap=(window as Window&{tap?:{getWindowInfo?:()=>NativeWindow}}).tap;let native:NativeWindow|undefined;try{if(typeof tap?.getWindowInfo==='function')native=tap.getWindowInfo();}catch{}
   const measured:SafetyMetrics=metrics??{width,height,layoutHeight:window.innerHeight,offsetTop:vv?.offsetTop??0,scale,screenWidth:screen.width,screenHeight:screen.height,ios,embedded:ios&&!/Safari\//.test(ua)||/TapTap|TapSDK|TapWebView/i.test(ua),tapHost:/TapTap|TapSDK|TapWebView/i.test(ua)||typeof tap?.getWindowInfo==='function',keyboard:focused&&scale===1&&(baseline.height-height>140||window.innerHeight-height>140),css:{top:parseFloat(style.paddingTop)||0,right:parseFloat(style.paddingRight)||0,bottom:parseFloat(style.paddingBottom)||0,left:parseFloat(style.paddingLeft)||0},native};
   const next=safeAreaLayout(measured,prefs.current);
   if(isXiaohongshu&&prefs.current.platform!=='off'){
    next.insets.top=Math.max(next.physical.top,hostTop??48);
    next.platform=(hostTop??48)>next.physical.top;
   }
   setLayout(old=>JSON.stringify(old)===JSON.stringify(next)?old:next);
   const values=[next.insets.top,next.insets.right,next.insets.bottom,next.insets.left,next.height,next.offsetTop,next.overlayBottom];keys.forEach((k,i)=>document.documentElement.style.setProperty(k,values[i]+'px'));
  }
  const queue=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);};const focus=()=>{queue();clearTimeout(timer);timer=window.setTimeout(measure,250);};const storage=(e:StorageEvent)=>{if(e.key===SAFETY_PREF_KEY&&!metrics)try{setPreferencesState(safetyPreferences(JSON.parse(e.newValue??'null')));}catch{}};
  function refreshHost(){
   if(!isXiaohongshu)return;
   const generation=++hostRead;
   void readHostWindow().then(info=>{
    if(!alive||generation!==hostRead||!info||Math.abs(info.windowWidth-window.innerWidth)>3)return;
    const buttons=info.menuButtons;
    const capsule=buttons?.capsule;
    const rects=capsule&&capsule.width>0?[capsule]:[buttons?.back,buttons?.me,buttons?.share];
    const maxBottom=Math.max(0,...rects.map(rect=>rect&&rect.width>0&&rect.bottom>0&&rect.bottom<180?rect.bottom:0));
    const safeTop=info.safeArea?.top??0;
    hostTop=Math.max(safeTop>=0&&safeTop<180?safeTop:0,maxBottom?maxBottom+6:0);
    queue();
   });
  }
  measure();refreshHost();window.addEventListener('resize',refreshHost);window.addEventListener('pageshow',refreshHost);window.addEventListener('resize',queue);window.addEventListener('orientationchange',focus);window.addEventListener('pageshow',queue);document.addEventListener('visibilitychange',queue);document.addEventListener('focusin',focus);document.addEventListener('focusout',focus);window.addEventListener('storage',storage);vv?.addEventListener('resize',queue);vv?.addEventListener('scroll',queue);
  return()=>{alive=false;window.removeEventListener('resize',refreshHost);window.removeEventListener('pageshow',refreshHost);cancelAnimationFrame(frame);clearTimeout(timer);probe.remove();keys.forEach((k,i)=>previous[i]?document.documentElement.style.setProperty(k,previous[i]):document.documentElement.style.removeProperty(k));window.removeEventListener('resize',queue);window.removeEventListener('orientationchange',focus);window.removeEventListener('pageshow',queue);document.removeEventListener('visibilitychange',queue);document.removeEventListener('focusin',focus);document.removeEventListener('focusout',focus);window.removeEventListener('storage',storage);vv?.removeEventListener('resize',queue);vv?.removeEventListener('scroll',queue);};
 },[metrics,preferences]);
 return <Context.Provider value={{preferences,setPreferences,remembered,layout}}>{children}</Context.Provider>;
}
export function GameSafeFrame({children}:PropsWithChildren){const {layout}=useScreenSafety();return <div className="game-safe-frame" data-keyboard={layout?.keyboard||undefined}>{children}</div>;}
export function ScreenSafetyControls(){
 const {preferences:p,setPreferences,remembered,layout}=useScreenSafety();
 const platform=layout?.platform??p.platform==='on';
 return <section className="screen-safety-controls"><h4>手机显示适配</h4><p>自动避开刘海和底部手势条。仍有遮挡时，可以手动选择。</p><div role="group" aria-label="手机屏幕安全区">{([['auto','自动'],['notch','刘海屏'],['island','灵动岛'],['plain','普通屏']] as const).map(([mode,name])=><button key={mode} aria-pressed={p.mode===mode} onClick={()=>setPreferences({...p,mode})}>{name}</button>)}</div><button className="screen-platform-switch" role="switch" aria-checked={platform} onClick={()=>setPreferences({...p,platform:platform?'off':'on'})}>避让右上角平台按钮<span>{p.platform==='off'?'已关':p.platform==='on'?'已开':'自动'}</span></button><small>仅保存在本机，换设备可重新选择。</small>{!remembered&&<p role="status">显示已调整，本机偏好暂未保存。</p>}</section>;
}
