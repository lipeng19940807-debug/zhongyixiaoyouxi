export type Insets={top:number;right:number;bottom:number;left:number};
export type SafetyMode='auto'|'notch'|'island'|'plain';
export type SafetyPreferences={mode:SafetyMode;platform:'auto'|'on'|'off'};
/** Permanent device-local preference. Not part of the clinic save or its export. */
export const SAFETY_PREF_KEY='qinghe-clinic-display-v1';
/** Temporary QA namespace (0.2.0-test.71 – test.83): read-only migration source. */
export const LEGACY_SAFETY_PREF_KEY='qa-unified-test71-20261121:'+SAFETY_PREF_KEY;
export const DEFAULT_SAFETY:SafetyPreferences={mode:'auto',platform:'auto'};
export type NativeWindow={screenWidth?:number;screenHeight?:number;windowWidth?:number;windowHeight?:number;screenTop?:number;safeArea?:{top:number;bottom:number;left:number;right:number}};
export type SafetyMetrics={width:number;height:number;layoutHeight:number;offsetTop:number;scale:number;screenWidth:number;screenHeight:number;ios:boolean;embedded:boolean;tapHost:boolean;keyboard:boolean;css:Insets;native?:NativeWindow};
const px=(n:unknown,max=120)=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;
export function safetyPreferences(value:unknown):SafetyPreferences{const p=value as SafetyPreferences;return {mode:p&&['auto','notch','island','plain'].includes(p.mode)?p.mode:'auto',platform:p&&['auto','on','off'].includes(p.platform)?p.platform:'auto'};}
type PreferenceStorage={getItem(key:string):string|null;setItem(key:string,value:string):void};
function looksLikePreference(raw:string):boolean{
 try{const value:unknown=JSON.parse(raw);return !!value&&typeof value==='object'&&!Array.isArray(value);}catch{return false;}
}
/**
 * Copy the temporary display preference into the permanent key when it is
 * empty. The temporary bytes stay untouched and remain a read-only fallback.
 */
export function migrateSafetyPreference(storage:PreferenceStorage):'migrated'|'present'|'missing'|'invalid'|'failed'{
 try{
  if(storage.getItem(SAFETY_PREF_KEY)!==null)return 'present';
  const temporary=storage.getItem(LEGACY_SAFETY_PREF_KEY);
  if(temporary===null)return 'missing';
  if(!looksLikePreference(temporary))return 'invalid';
  storage.setItem(SAFETY_PREF_KEY,temporary);
  if(storage.getItem(SAFETY_PREF_KEY)!==temporary)throw new Error('显示偏好迁移未能读回核实。');
  return 'migrated';
 }catch{return 'failed';}
}
/** Read the display preference with the temporary key as read-only fallback. */
export function readSafetyPreferenceRaw(storage:PreferenceStorage):string|null{
 migrateSafetyPreference(storage);
 try{
  const permanent=storage.getItem(SAFETY_PREF_KEY);
  return permanent!==null?permanent:storage.getItem(LEGACY_SAFETY_PREF_KEY);
 }catch{return null;}
}
/** All coordinates are CSS pixels. Native portrait rectangles are never reused for landscape. */
export function safeAreaLayout(m:SafetyMetrics,p:SafetyPreferences){
 const portrait=m.width<=m.height,css={top:px(m.css.top),right:px(m.css.right),bottom:px(m.css.bottom),left:px(m.css.left)};
 let physical={...css},source='css',nativeUsed=false;
 const n=m.native,a=n?.safeArea;
 if(p.mode==='auto'&&portrait&&n&&a&&Number.isFinite(n.screenTop)&&Number.isFinite(n.windowWidth)&&Math.abs(n.windowWidth!-m.width)<=2&&Number.isFinite(n.windowHeight)&&n.windowHeight!>=m.height-2&&n.windowHeight!<=m.layoutHeight+2&&[a.top,a.bottom,a.left,a.right].every(Number.isFinite)&&a.top>=0&&a.bottom>=a.top&&a.left>=0&&a.right>=a.left&&a.right<=m.width+2&&a.bottom<=Math.max(m.screenHeight,m.layoutHeight)+(n.screenTop??0)+2&&n.screenTop!>=0){
  const origin=n.screenTop!,bottom=origin+n.windowHeight!;physical={top:Math.max(css.top,px(a.top-origin)),bottom:Math.max(css.bottom,px(bottom-a.bottom)),left:Math.max(css.left,px(a.left)),right:Math.max(css.right,px(m.width-a.right))};nativeUsed=true;source='native';
 }
 const phone=m.width<=640||m.height<=640;
 if(p.mode==='plain')physical={top:0,right:0,bottom:0,left:0},source='manual';
 else if(p.mode==='notch'||p.mode==='island')physical=portrait?{top:p.mode==='island'?59:44,bottom:34,left:0,right:0}:{top:0,bottom:21,left:p.mode==='island'?59:44,right:44},source='manual';
 else if(!nativeUsed&&phone&&m.ios&&m.embedded&&Object.values(css).every(n=>n===0)&&Math.max(m.screenWidth,m.screenHeight)>=812){physical=portrait?{top:59,right:0,bottom:34,left:0}:{top:0,left:44,right:44,bottom:21};source='ios-webview-fallback';}
 // A platform button strip is separate from the physical notch. Applied once at the frame edge.
 const platform=phone&&(p.platform==='on'||p.platform==='auto'&&(m.tapHost||m.ios&&m.embedded));
 const bottom=m.keyboard?0:physical.bottom,top=physical.top+(platform?48:0);
 return {physical,insets:{...physical,top,bottom},platform,source,keyboard:m.keyboard,height:m.height,offsetTop:m.scale===1?px(m.offsetTop,Math.max(m.layoutHeight,m.height)):0,overlayBottom:m.scale===1?Math.max(0,m.layoutHeight-m.height-m.offsetTop):0};
}
