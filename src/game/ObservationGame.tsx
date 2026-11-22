import {storyExamFor,STORY_OBSERVE_LABEL} from './story-exam-pilot';
import {storyNoPulseRequired} from './story-clinic';
import {clinicalCase} from './clinical';
import {playGameSound} from './game-audio';
import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type PointerEvent as RPointer} from 'react';
import {ArrowLeft,ArrowRight,ArrowCounterClockwise,Check,Checks,ClipboardText,MagnifyingGlass,Minus,Plus,PencilSimple,Trash,HandPalm,BookOpen,SealCheck,WarningCircle,X,Hand,Eye,Circle} from '@phosphor-icons/react';
import {BottomSheet} from '../h5';
import {getCase,visitTask,guidedExamTask,isUnifiedConsultationCase,addClue,closeUnavailableObservation,recordDiagnosticObservation,type Game,type Visit} from './model';
import {STUDY_FACE,STUDY_TONGUE,XIAOMAN_TONGUE,clinicalTongue,storySceneFeature,storyActiveObserveAsset,isStoryHandIllustration,isStoryNoseIllustration,isStoryEyeIllustration,observationAssetById,upgradeObservationArtwork,observationArtArchives,PARTS,FEATURES,patientAsset,patientObservationKey,normalizedBox,markAtPoint,newObservation,removeObservation,undoObservation,statusText,clamp,type ObservationMark,type ObservationSession,type ObservePart,type ObserveView,type Box} from './observation';
import {observationTargets,observationProgress,confirmedObservation,automaticConfirmedPending,draftObservation,repairConfirmedPending,targetAtBox,evaluateObservation,confirmObservation,observationChoices,observationResultTitle,observationPositionIssue,compatibleObservationVersion,lockedObservationDescriptions,preserveLockedDescriptions} from './observation-targets';
import '../observation.css';
import '../observation-play.css';
import '../observation-redesign.css';
import yuningFallback from './observation-assets/yuning.jpg?url';
import xiaomanFallback from './observation-assets/xiaoman.jpg?url';
import zhouFallback from './observation-assets/zhou.jpg?url';
import faceFallback from './observation-assets/face.jpg?url';
import tongueFallback from './observation-assets/tongue.jpg?url';
import xiaomanTongueFallback from './observation-assets/xiaoman-tongue.jpg?url';
const FALLBACKS:Record<string,string>={'patient-yuning.jpg':yuningFallback,'patient-xiaoman.jpg':xiaomanFallback,'patient-zhou.jpg':zhouFallback,'observe/face-study.png':faceFallback,'observe/tongue-study.png':tongueFallback,'observe/patient-xiaoman-tongue.png':xiaomanTongueFallback};
const ART=import.meta.env.BASE_URL+'assets/game/';
const CSS_ART=new URL(ART,document.baseURI).href;
type Props={onStoryObservation?:()=>void;game:Game;update:(fn:(g:Game)=>Game)=>boolean;onExit:()=>void;onRoute:(route:string)=>void;onRecordOverall:()=>void};
export function ObservationNotes({marks}:{marks:ObservationMark[]}){return <div className="ob-note-list"><h3>望诊观察记录</h3><p>位置与描述的核对结果单独保存，不自动等于辨证结论。</p>{marks.map((m,i)=><div key={m.id}><b>{String(i+1).padStart(2,'0')} · {PARTS[m.part]} · {m.feature||'暂不确定'}</b><small>{statusText(m)} · 原图位置已保存</small></div>)}</div>}
export function VisitObservation({visit,allowStudy=false}:{visit:Pick<Visit,'caseId'|'observationMarks'>;allowStudy?:boolean}){
 const marks=visit.observationMarks??[];if(!marks.length)return null;
 return <>{[...new Set(marks.map(m=>m.assetId))].map(id=>{
  const group=marks.filter(m=>m.assetId===id),asset=observationAssetById(visit.caseId,id);
  if(!asset||(!allowStudy&&asset.source!=='patient'))return <p key={id} className="ob-hint">原图版本暂不可用，已保留文字与圈选坐标。</p>;
  return <div key={id} className="ob-archive"><img src={ART+asset.file} style={asset.mirrorX?{transform:'scaleX(-1)'}:undefined} alt={asset.view==='tongue'?'病案舌象示意原图':'病案人物插画原图'}/>{group.map(m=><span key={m.id} className="ob-mark saved" style={{left:m.box.x*100+'%',top:m.box.y*100+'%',width:m.box.w*100+'%',height:m.box.h*100+'%'}}><span>{marks.indexOf(m)+1}</span></span>)}</div>;
 })}<ObservationNotes marks={marks}/></>;
}
const PART_LOCATIONS:Record<ObservePart,string>={
 complexion:'看脸颊与整体肤色',
 spirit:'看眉眼与精神神态',
 lips:'看口唇色泽',
 eyes:'看眼下与眼周',
 hair:'看发丝光泽',
 coat:'看舌面中后部覆苔',
 body:'看舌体与舌尖颜色',
 fluid:'看舌面润燥津液',
 edge:'看舌体两侧边缘',
 crack:'看舌面纹理',
 other:'看画面中的关键局部',
};
type Layout={w:number;h:number;frameH:number};
type Gesture={kind:'mark'|'pan'|'pinch'|'ignore'|'move-pending';x:number;y:number;pan:{x:number;y:number};scale:number;distance:number;anchor:{x:number;y:number};originBox?:Box};
export default function ObservationGame({game,update,onExit,onRoute,onStoryObservation}:Props){
 const d=game.draft!,c=getCase(d.caseId),medical=d.storyProgress?undefined:clinicalCase(c.id);
 const unified=!d.storyProgress&&isUnifiedConsultationCase(c.id);
 const patientKey=patientObservationKey(d.id,'face'),tongueKey=patientObservationKey(d.id,'tongue');
 const [key,setKey]=useState(()=>{
  const active=game.activeObservation;
  return active===tongueKey||active==='study:face'||active==='study:tongue'?active:patientKey;
 });
 const view:ObserveView=key===tongueKey||key==='study:tongue'?'tongue':'face';
 const [tool,setTool]=useState<'mark'|'pan'>('mark'),[scale,setScale]=useState(1),[pan,setPan]=useState({x:0,y:0}),[drawing,setDrawing]=useState<Box|null>(null);
 const [redraw,setRedraw]=useState<{id:string;part?:ObservePart;number:number}|null>(null);
 const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0),[fallback,setFallback]=useState(false),[sheet,setSheet]=useState<'records'|'parts'|'help'|'artHistory'|'review'|null>(null);
 const [confirmedNotice,setConfirmedNotice]=useState<string|null>(null);
 const requestAdvance=()=>setSheet('review');
 const hotspotPress=useRef<{id:number;x:number;y:number}|null>(null);
 const [layout,setLayout]=useState<Layout>({w:1,h:1,frameH:1});
 const study=key.startsWith('study:'),tongue=d.storyProgress?undefined:clinicalTongue(c.id),pilot=d.storyProgress?storyExamFor(c.id):undefined;
 const current=study?(view==='tongue'?STUDY_TONGUE:STUDY_FACE):view==='tongue'?(tongue??XIAOMAN_TONGUE):(pilot?storyActiveObserveAsset(c.id):undefined)??patientAsset(c.portrait);
 const stored=game.observationSessions?.[key],original=stored?observationAssetById(c.id,stored.assetId):undefined;
 const missingOriginal=!!stored&&!original,asset=original??current,empty=missingOriginal||(!study&&view==='tongue'&&!tongue&&c.id!=='xiaoman');
 const hand=isStoryHandIllustration(asset.id),nose=isStoryNoseIllustration(asset.id),eye=isStoryEyeIllustration(asset.id),focused=hand||nose||eye,skipPulse=!!pilot&&storyNoPulseRequired(c.id);
 const sceneText=focused?asset.sceneFeature!:pilot?.visible;
 const sceneLimit=hand?'这是本案虚构局部示意，只说明图上的皮表形态；不靠图判断原因。':nose?'这是本案虚构动作示意；画面看不见鼻痒，也不能分辨原因。':eye?'虚构插画只显示她暂停近看；眼涩是她自己说的，不能从图上判断。':pilot?.limit;
 const list=empty?undefined:observationTargets(c.id,asset),sourceSession=stored??newObservation(asset),session=repairConfirmedPending(sourceSession,list),pending=session.pending,blockedPending=automaticConfirmedPending(session,list),progress=observationProgress(session,list);
 const outdated=!!stored&&!!current.verifiedArt&&stored.assetId!==current.id,archives=observationArtArchives(game.observationSessions,key);
 useEffect(()=>{if(outdated)update(g=>{const sessions=upgradeObservationArtwork(g.observationSessions,key,current);return sessions===g.observationSessions?g:{...g,observationSessions:sessions};});},[outdated,key,current.id]);
 const unavailable=unified&&!study&&(!list||failed);
 const last=!pending?session.marks.find(m=>m.id===session.lastCheckedId):undefined,evaluation=last?evaluateObservation(last,list):undefined;
 const result=last?evaluation!.result:undefined,complete=progress.complete&&!pending;
 const locked=lockedObservationDescriptions(session,list);
 const isLocked=(mark:ObservationMark)=>locked.some(item=>item.id===mark.id);
 const resolved=!!list&&list.targets.length>0&&list.targets.every(target=>progress.confirmedTargets.has(target.id)||locked.some(mark=>mark.targetId===target.id));
 const imageRef=useRef<HTMLImageElement>(null),stage=useRef<HTMLDivElement>(null),canvas=useRef<HTMLDivElement>(null),pointers=useRef(new Map<number,{x:number;y:number}>()),gesture=useRef<Gesture|null>(null);
 const state=useRef({scale,pan,layout});state.current={scale,pan,layout};
 const change=(fn:(s:ObservationSession)=>ObservationSession)=>{const saved=update(g=>{const before=g.observationSessions?.[key]??newObservation(asset),after=preserveLockedDescriptions(before,fn(before),list);if(after===before)return g;const next={...g,activeObservation:key,observationSessions:{...g.observationSessions,[key]:after}};return !study&&medical&&list?recordDiagnosticObservation(next,asset,list,after):next;});if(saved)setConfirmedNotice(null);return saved;};
 useEffect(()=>{if(session!==sourceSession)change(()=>session);},[key,sourceSession.pending?.id]);
 useEffect(()=>{
  if(pending&&locked.some(mark=>mark.id===pending.id||mark.part===pending.part))change(before=>({...before,pending:undefined}));
 },[key,pending?.id,pending?.part]);
 const clearGesture=()=>{for(const id of pointers.current.keys())try{if(stage.current?.hasPointerCapture(id))stage.current.releasePointerCapture(id);}catch{}pointers.current.clear();gesture.current=null;setDrawing(null);};
 useEffect(()=>{const visibility=()=>{if(document.hidden)clearGesture();};window.addEventListener('blur',clearGesture);document.addEventListener('visibilitychange',visibility);return()=>{window.removeEventListener('blur',clearGesture);document.removeEventListener('visibilitychange',visibility);};},[]);
 useLayoutEffect(()=>{setLoaded(!!imageRef.current?.complete&&imageRef.current.naturalWidth>0);setFailed(false);setFallback(false);setTool('mark');setRedraw(null);setConfirmedNotice(null);clearGesture();},[asset.id,empty]);
 useLayoutEffect(()=>{
  const host=canvas.current;if(!host)return;
  const resize=()=>{const rect=host.getBoundingClientRect(),crop=view==='face'&&asset.ratio<1&&!pilot;
   const w=crop?rect.width:Math.min(rect.width,rect.height*asset.ratio),h=w/asset.ratio,frameH=crop?rect.height:h;
   setLayout({w,h,frameH});setScale(1);setPan({x:0,y:crop?clamp(frameH/2-h*.33,frameH-h,0):0});clearGesture();
  };
  const observer=new ResizeObserver(resize);observer.observe(host);resize();return()=>observer.disconnect();
 },[asset.id,view,asset.ratio]);
 function switchTo(nextView:ObserveView,nextStudy=study){
  const nextKey=nextStudy?'study:'+nextView:patientObservationKey(d.id,nextView);
  if(!update(g=>({...g,activeObservation:nextKey})))return;setKey(nextKey);setSheet(null);setRedraw(null);clearGesture();
 }
 function point(x:number,y:number){const b=stage.current!.getBoundingClientRect(),s=state.current;return {x:clamp((x-b.left-s.pan.x)/(s.layout.w*s.scale),0,1),y:clamp((y-b.top-s.pan.y)/(s.layout.h*s.scale),0,1)};}
 function movePan(x:number,y:number,z=state.current.scale){const l=state.current.layout;setPan({x:clamp(x,l.w*(1-z),0),y:clamp(y,l.frameH-l.h*z,0)});}
 function zoom(z:number){const s=state.current,next=clamp(z,1,3),ax=(s.layout.w/2-s.pan.x)/s.scale,ay=(s.layout.frameH/2-s.pan.y)/s.scale;setScale(next);movePan(s.layout.w/2-ax*next,s.layout.frameH/2-ay*next,next);}
 function draftBox(box:Box,part?:ObservePart){
  let confirmed:ObservationMark|undefined;
  const ok=change(before=>{const result=draftObservation(before,asset,list,box,pilot?'other':part??redraw?.part,redraw?.id);confirmed=result.confirmed;return result.session;});
  if(ok){setRedraw(null);if(confirmed)setConfirmedNotice(PARTS[confirmed.part]);}
 }
 function choosePart(part:ObservePart,box:Box){
  if(locked.some(mark=>mark.part===part))return;
  let confirmed:ObservationMark|undefined;
  const ok=change(before=>{
   confirmed=confirmedObservation(before,list,part);if(confirmed)return before;
   return draftObservation(before,asset,list,box,part,before.pending?.id).session;
  });
  if(ok){if(confirmed)setConfirmedNotice(PARTS[confirmed.part]);setSheet(null);setRedraw(null);setTool('mark');}
 }
 function useCurrentCaseArt(){
  if(current.id===asset.id)return;
  if(update(g=>{const all=g.observationSessions;if(!all?.[key])return g;
    return {...g,observationSessions:upgradeObservationArtwork(all,key,current)};
  })){setSheet(null);setRedraw(null);}
 }
 function locateStoryDetail(){
  const box=asset.regions.find(r=>r.part==='other')?.box;
  if(!pilot||!box||!loaded||empty)return;
  // Use the verified source coordinates; never synthesize a spot from current scroll or zoom.
  const ok=change(before=>{
   const provisional=draftObservation(before,asset,undefined,box,'other',before.pending?.id).session;
   const selected=provisional.pending;
   return selected?{...provisional,pending:{...selected,part:'other',box,feature:sceneText!}}:before;
  });
  if(ok){setSheet(null);setRedraw(null);setTool('mark');}
 }
 const verifiedId=new Set([...progress.confirmedTargets.values()].map(m=>m.id));
 const marks=session.marks.filter(m=>blockedPending||m.id!==pending?.id),activeBox=drawing??(blockedPending?undefined:pending?.box);
 const positionMark=pending??(result==='position'?last:undefined),positionIssue=positionMark?observationPositionIssue(positionMark,list):undefined;
 const positionTitle=positionIssue==='narrow'?'圈选过窄':positionIssue==='large'?'圈选范围偏大':'未落到观察部位';
 const positionMessage=positionIssue==='narrow'?'这个圈过窄，请在图上重新圈出一小片范围。':positionIssue==='large'?'圈选范围偏大，请在图上直接缩小重圈，或用部位列表定位。':'未落到观察部位，可直接在图上重圈，或用部位列表定位。';
 const pendingMovable=tool==='mark'&&!complete&&!redraw&&!!pending&&!blockedPending&&!positionIssue;
 function down(e:RPointer<HTMLDivElement>){
  if(!loaded||failed||empty)return;e.currentTarget.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const pts=[...pointers.current.values()];
  if(pts.length>2){gesture.current={...gesture.current!,kind:'ignore'};setDrawing(null);return;}
  if(pts.length===2){const x=(pts[0].x+pts[1].x)/2,y=(pts[0].y+pts[1].y)/2;gesture.current={kind:'pinch',x,y,pan:state.current.pan,scale:state.current.scale,distance:Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y),anchor:point(x,y)};setDrawing(null);return;}
  const anchor=point(e.clientX,e.clientY);
  const hitPending=pendingMovable&&!!pending&&anchor.x>=pending.box.x&&anchor.x<=pending.box.x+pending.box.w&&anchor.y>=pending.box.y&&anchor.y<=pending.box.y+pending.box.h;
  gesture.current={kind:hitPending?'move-pending':complete?'pan':tool,x:e.clientX,y:e.clientY,pan:state.current.pan,scale:state.current.scale,distance:0,anchor,...(hitPending?{originBox:pending!.box}:{})};
 }
 function move(e:RPointer<HTMLDivElement>){
  if(!pointers.current.has(e.pointerId))return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const g=gesture.current;if(!g)return;const pts=[...pointers.current.values()];
  if(g.kind==='pinch'&&pts.length===2){const b=stage.current!.getBoundingClientRect(),l=state.current.layout,z=clamp(g.scale*Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y)/Math.max(1,g.distance),1,3);setScale(z);movePan((pts[0].x+pts[1].x)/2-b.left-g.anchor.x*l.w*z,(pts[0].y+pts[1].y)/2-b.top-g.anchor.y*l.h*z,z);}
  else if(g.kind==='pan')movePan(g.pan.x+e.clientX-g.x,g.pan.y+e.clientY-g.y);
  else if(g.kind==='move-pending'&&g.originBox){const dx=(e.clientX-g.x)/(state.current.layout.w*state.current.scale),dy=(e.clientY-g.y)/(state.current.layout.h*state.current.scale);setDrawing(normalizedBox({...g.originBox,x:g.originBox.x+dx,y:g.originBox.y+dy}));}
  else if(g.kind==='mark'){const p=point(e.clientX,e.clientY);setDrawing(normalizedBox({x:Math.min(p.x,g.anchor.x),y:Math.min(p.y,g.anchor.y),w:Math.abs(p.x-g.anchor.x),h:Math.abs(p.y-g.anchor.y)}));}
 }
 function up(e:RPointer<HTMLDivElement>){
  if(!pointers.current.has(e.pointerId))return;const g=gesture.current;pointers.current.delete(e.pointerId);
  if(g?.kind==='move-pending'&&g.originBox){
   if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>=5){
    const dx=(e.clientX-g.x)/(state.current.layout.w*state.current.scale),dy=(e.clientY-g.y)/(state.current.layout.h*state.current.scale);
    const movedBox=normalizedBox({...g.originBox,x:g.originBox.x+dx,y:g.originBox.y+dy});
    change(before=>{
     if(!before.pending)return before;
     const next=draftObservation(before,asset,list,movedBox,pilot?'other':undefined,before.pending.id);
     if(!next.session.pending)return before;
     const np=next.session.pending;
     return {...next.session,pending:np.part===before.pending.part?{...np,feature:before.pending.feature}:np};
    });
   }
   setDrawing(null);gesture.current=pointers.current.size?{...g,kind:'ignore'}:null;return;
  }
  if(g?.kind==='mark'){const p=point(e.clientX,e.clientY),tap=Math.hypot(e.clientX-g.x,e.clientY-g.y)<7;
   // Taps edit unresolved marks under the finger; confirmed circles pass through to inner parts.
   const hit=tap?markAtPoint(marks.filter(m=>!verifiedId.has(m.id)&&!isLocked(m)),p):undefined;
   if(hit){setDrawing(null);gesture.current=pointers.current.size?{...g!,kind:'ignore'}:null;edit(hit);return;}
   draftBox(tap?{x:p.x-.055,y:p.y-.045,w:.11,h:.09}:{x:Math.min(p.x,g.anchor.x),y:Math.min(p.y,g.anchor.y),w:Math.abs(p.x-g.anchor.x),h:Math.abs(p.y-g.anchor.y)});}
  setDrawing(null);gesture.current=pointers.current.size?{...g!,kind:'ignore'}:null;
 }
 function edit(mark:ObservationMark){if(confirmedObservation(session,list,mark.part)?.id===mark.id){setConfirmedNotice(PARTS[mark.part]);return;}if(isLocked(mark))return;if(change(s=>({...s,lastCheckedId:undefined,pending:{...structuredClone(mark),targetVersion:undefined,targetId:undefined}}))){setRedraw(null);setTool('mark');setSheet(null);}}
 function confirm(){
  if(!loaded||failed||empty)return;
  let outcome:string|undefined;
  const ok=update(g=>{const before=g.observationSessions?.[key]??newObservation(asset),after=confirmObservation(before,asset,list,true);outcome=evaluateObservation(after.marks.find(m=>m.id===after.lastCheckedId)!,list).result;
   let next:Game={...g,activeObservation:key,observationSessions:{...g.observationSessions,[key]:after}};
   if(!study&&medical&&list)next=recordDiagnosticObservation(next,asset,list,after);
   return next;
  });
  if(ok&&outcome)playGameSound(outcome==='matched'?'observe-match':'observe-review');
 }
 const fact=pilot?undefined:view==='tongue'?medical?.facts.find(f=>f.id==='tongue'):c.observation;
 const carriedRecord=!study&&archives.length>0&&!!fact&&d.clues.some(f=>f.id===fact.id&&f.title===fact.title);
 const archivedOnly=carriedRecord&&!pending&&!last&&!session.marks.length;
 const preview=()=>unavailable?closeUnavailableObservation(game,view):!study&&medical&&list?recordDiagnosticObservation(game,asset,list,session,true,false):!study&&fact?addClue(game,fact):game;
 const returnToDiagnosis=game.returnTo==='diagnose';
 const nextGame=preview(),nextTask=visitTask(nextGame),nextRoute=returnToDiagnosis?'diagnose':nextTask.route;
 const nextView=(next:Game)=>guidedExamTask(next)?.view??(!next.draft!.clues.some(f=>f.id==='observe')&&!next.draft!.diagnosticRun?.observations.face?.closed?'face':'tongue');
 const nextLabel=study?'返回本次观察':nextRoute==='observe'?(nextView(nextGame)==='face'?'人物观察':'舌象'):({pulseReady:'切脉',diagnose:'辨证',visit:'问诊',adjust:'拟定方案'}[nextRoute]??nextTask.label);
 function advance(next:Game,route:string){
  if(route==='observe')switchTo(nextView(next),false);
  else onRoute(route);
 }
 function continueVisit(){
  if(study){switchTo(view,false);return;}
  if(pilot&&onStoryObservation){onStoryObservation();return;}
  if(!unavailable&&(!loaded||failed||empty))return;
  const next=preview();
  if(!update(g=>unavailable?closeUnavailableObservation(g,view):medical&&list?recordDiagnosticObservation(g,asset,list,session,true,false):fact?addClue(g,fact):g))return;
  advance(next,returnToDiagnosis?'diagnose':visitTask(next).route);
 }
 function startNext(){if(change(s=>({...s,lastCheckedId:undefined,pending:undefined}))){setTool('mark');clearGesture();}}
 const part=pending?.part??'other',sceneFeature=pending?storySceneFeature(asset,pending.box,part):undefined,choices=pilot?(sceneFeature?[sceneFeature,'暂不确定']:['暂不确定']):observationChoices(part,list,FEATURES[part]);
 const source=empty?'':fallback?FALLBACKS[asset.file]:ART+asset.file+(retry?'?retry='+retry:'');
 const numberFor=(m:ObservationMark)=>{const index=list?.targets.findIndex(t=>t.part===m.part)??-1,recorded=session.marks.findIndex(x=>x.id===m.id);return index>=0?index+1:recorded>=0?recorded+1:session.marks.length+1;};
 function beginRedraw(mark:ObservationMark){
  if(change(s=>({...s,pending:undefined,lastCheckedId:undefined}))){clearGesture();setTool('mark');setRedraw({id:mark.id,part:mark.part==='other'?undefined:mark.part,number:numberFor(mark)});}
 }
 const markStyle=(b:Box)=>({left:b.x*100+'%',top:b.y*100+'%',width:b.w*100+'%',height:b.h*100+'%','--mark-scale':1/scale} as CSSProperties);
 const pendingTopSpace=activeBox?pan.y+activeBox.y*layout.h*scale:999;
 const pendingBottomSpace=activeBox?layout.frameH-(pan.y+(activeBox.y+activeBox.h)*layout.h*scale):999;
 const pendingLabelPos=!activeBox||pendingTopSpace>=36?'':pendingBottomSpace>=68?' is-below':' is-inside';
 const remainingCount=progress.total!==null?Math.max(0,progress.total-progress.confirmed):0;
 const remainingLabels=list?.targets.filter(t=>!progress.confirmedTargets.has(t.id)).map(t=>t.label).join('、')??'';
 const confirmedLabel=confirmedNotice??(last?PARTS[last.part]:'');
 const confirmedDetail=!confirmedNotice&&last?.feature?` · ${last.feature}`:'';
 const storyTarget=pilot&&!pending&&!last?asset.regions.find(r=>r.part==='other')?.box:undefined;
 const storyLabel=hand?'右手食指关节':nose?'鼻前纸巾':eye?'轻合的双眼':STORY_OBSERVE_LABEL[c.id];
 const partItems=list
  ?list.targets.map(t=>({id:t.id,part:t.part,label:PARTS[t.part],box:t.regions[0]}))
  :asset.regions.filter((r,i,all)=>all.findIndex(x=>x.part===r.part)===i).map(r=>({id:r.part,part:r.part,label:pilot?storyLabel:PARTS[r.part],box:r.box}));
 const showPartBar=!unavailable&&!empty&&!archivedOnly&&!complete&&!resolved&&loaded&&partItems.length>0;
 const canKeep=!unavailable&&!study&&!!medical&&!complete&&!archivedOnly&&!blockedPending;
 let primaryLabel='',primary:()=>void=()=>{},disabled=false;
 if(unavailable){primaryLabel='记为待核对 · 前往'+nextLabel;primary=()=>continueVisit();}
 else if(archivedOnly){primaryLabel='核对记录 · 准备'+nextLabel;primary=()=>requestAdvance();}
 else if(pilot&&!pending&&session.marks.length){primaryLabel=skipPulse?'记录所见 · 核对依据':'记录所见 · 准备切脉';primary=()=>continueVisit();}
 else if(empty||failed||!loaded){primaryLabel=failed?'重新加载观察图':'等待观察图加载';disabled=!failed;primary=()=>{setFailed(false);setFallback(false);setRetry(n=>n+1);};}
 else if(redraw){primaryLabel='在图上重新圈出标记'+redraw.number;disabled=true;}
 else if(blockedPending){primaryLabel='取消本次编辑';primary=()=>change(s=>({...s,pending:undefined}));}
 else if(pending&&positionIssue){primaryLabel='直接在图上重圈或点上方部位';disabled=true;}
 else if(pending){primaryLabel='确认这处观察';primary=confirm;disabled=!pending.feature;}
 else if(complete){primaryLabel='核对记录 · 准备'+nextLabel;primary=()=>requestAdvance();}
 else if(resolved){primaryLabel='核对记录 · 准备'+nextLabel;primary=()=>requestAdvance();}
 else if((confirmedNotice||result==='matched')&&progress.total!==null&&progress.confirmed<progress.total){primaryLabel=tool==='pan'?'切换圈选观察':'在图上圈选剩余 '+remainingCount+' 处';primary=()=>setTool('mark');disabled=tool==='mark';}
 else if(result==='description'){primaryLabel='继续观察其他部位';primary=startNext;}
 else if(result==='position'){primaryLabel='重新圈标记'+numberFor(last!);primary=()=>beginRedraw(last!);}
 else if(result==='uncertain'||result==='ungraded'){primaryLabel=list?'继续观察其他部位':'记录所见 · 下一步'+nextLabel;primary=list?startNext:()=>requestAdvance();}
 else{primaryLabel=tool==='pan'?'切换圈选观察':'在图上圈出一处';primary=()=>setTool('mark');disabled=tool==='mark';}
 return <section className="observe-play" data-ob-state={pending?'describe':complete?'complete':result??'explore'} data-text-size={game.settings.largeText} style={{'--observe-art':`url("${CSS_ART}light3d/diagnostic-desk.webp")`} as CSSProperties} onContextMenu={e=>e.preventDefault()}>
  <header className="observe-heading"><button aria-label="暂存望诊并返回" onClick={returnToDiagnosis?()=>onRoute('diagnose'):onExit}><ArrowLeft size={25}/></button><div><h1>望诊 · {view==='tongue'?'舌象':hand?'右手局部':nose?'鼻前局部':eye?'眼部局部':'人物'}</h1><small>{study?'形态研习':c.name}</small></div><span className="observe-host-space" aria-hidden="true"/></header>
  {pilot?<nav className="observe-route" aria-label="观察进度"><span className={focused?'story-observe-patient-reference':undefined}>{focused&&<img src={ART+c.portrait} alt={c.name+'的原画像'} draggable={false}/>}<span>{hand?'手部资料':nose?'鼻前资料':eye?'眼部资料':'人物观察'}</span></span><ArrowRight size={15}/><span>{skipPulse?'舌、脉无本案资料':'舌象未采集'}</span><ArrowRight size={15}/><span>{skipPulse?'核对依据':'切脉练习'}</span></nav>:<nav className="observe-route" aria-label="观察进度"><button aria-current={view==='face'?'step':undefined} onClick={()=>switchTo('face')}>人物{d.clues.some(f=>f.id==='observe')&&<Check size={15}/>}</button><ArrowRight size={15}/><button aria-current={view==='tongue'?'step':undefined} disabled={!study&&view==='face'&&guidedExamTask(game)?.view==='face'} onClick={()=>switchTo('tongue')}>舌象{d.clues.some(f=>f.id==='tongue')&&<Check size={15}/>}</button><ArrowRight size={15}/><span>切脉</span></nav>}

  <section className="observe-count paper-surface" aria-label="观察目标计数" aria-live="polite"><h2>{progress.total===null?(pilot?'场景观察':'自由观察'):<>共 <b>{progress.total}</b> 处</>}</h2><div>{list?<><span className="selected-count"><img src={ART+'pulse/note-orb.webp'} alt=""/>已圈选 <b key={progress.selected}>{progress.selected}</b> 处</span><span className="confirmed-count">{progress.confirmed?<Check size={18}/>:<Circle size={18}/>}已确认 <b key={progress.confirmed}>{progress.confirmed}</b> 处</span></>:<span>已记 {session.marks.length} 处 · 尚无核对清单</span>}</div></section>
  <div className="observe-canvas" ref={canvas}><div className="observe-stage" data-redraw={!!redraw} data-tool={tool} data-pending-movable={pendingMovable} ref={stage} style={{width:layout.w,height:layout.frameH}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={clearGesture} aria-label="观察图：轻触或拖动圈选，双指可放大">
   {!empty&&<div className="observe-plane" style={{width:layout.w,height:layout.h,transform:`translate(${pan.x}px,${pan.y}px) scale(${scale})`}}><img ref={imageRef} key={asset.id+retry+(fallback?'backup':'')} src={source} style={asset.mirrorX?{transform:'scaleX(-1)'}:undefined} alt={study||focused?asset.label:c.name+(view==='tongue'?'病例舌象示意':'人物观察插画')} draggable={false} decoding="async" fetchPriority="high" onLoad={()=>{setLoaded(true);setFailed(false);}} onError={()=>{setLoaded(false);if(!fallback&&FALLBACKS[asset.file]){setFallback(true);setFailed(false);}else setFailed(true);}}/>
    {marks.map((m,i)=><button key={m.id} className={'observe-circle '+(verifiedId.has(m.id)?'matched':'waiting')} style={markStyle(m.box)} aria-label={(verifiedId.has(m.id)?'已确认标记':isLocked(m)?'已记录标记':'编辑标记')+numberFor(m)+' '+m.feature} onClick={()=>edit(m)} aria-disabled={isLocked(m)}><span>{numberFor(m)}{verifiedId.has(m.id)&&<Check size={10}/>}</span></button>)}
    {activeBox&&<div className="observe-circle pending" style={markStyle(activeBox)}><span>{pending?numberFor(pending):session.marks.length+1}</span>{pending&&<small className={'observe-mark-label pending-label'+pendingLabelPos}>{PARTS[pending.part]} · {positionIssue?positionTitle:'待确认'}</small>}</div>}
   </div>}
   <small className="observe-source">{pilot?'虚构病例示意 · 只记录画面':study?'教学示例':asset.verifiedArt?(view==='tongue'?'本例舌象示意 · 体征对应图':'本例望诊示意 · 中性光无妆'):'旧版原图 · 仅作留档'}</small>
   {result==='description'&&evaluation?.position&&<div className="observe-position-hit"><Check size={17}/>位置找到了</div>}
   {(!loaded||empty)&&<div className="observe-loading" role="status">{empty?<><BookOpen size={32}/><b>{missingOriginal?'原图版本暂不可用':'暂无本次舌象'}</b><p>原记录保留，可返回继续接诊。</p></>:failed?<><WarningCircle size={32}/><b>观察图未能加载</b><button onClick={()=>{setFailed(false);setRetry(n=>n+1);}}>重新加载</button></>:<><span className="comic-spinner"/><b>正在铺开观察图…</b></>}</div>}
  </div>
    {storyTarget&&loaded&&!failed&&scale===1&&tool==='mark'&&<button type="button" className={'observe-story-hotspot'+(eye?' observe-story-hotspot-eye':'')} data-testid="story-observe-hotspot" aria-label={'观察'+storyLabel} style={{left:'calc(50% + '+((storyTarget.x+storyTarget.w/2-.5)*layout.w)+'px)',top:'calc(50% + '+((storyTarget.y+storyTarget.h/2-.5)*layout.frameH+(eye?36:0))+'px)'}} onPointerDown={e=>{
     if(e.button!==0)return;
     e.preventDefault();
     hotspotPress.current={id:e.pointerId,x:e.clientX,y:e.clientY};
     try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
    }} onPointerCancel={()=>{hotspotPress.current=null;}} onPointerUp={e=>{
     const started=hotspotPress.current;hotspotPress.current=null;
     if(started?.id===e.pointerId&&Math.hypot(e.clientX-started.x,e.clientY-started.y)<=12)locateStoryDetail();
    }} onClick={e=>{if(e.detail===0)locateStoryDetail();}}><Eye size={19} weight="fill"/></button>}
   <div className="observe-picture-tools" onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()}><button aria-label="缩小观察图" disabled={scale<=1} onClick={()=>zoom(scale-.5)}><Minus size={17}/></button><span>{scale.toFixed(1)}×</span><button aria-label="放大观察图" disabled={scale>=3||!loaded} onClick={()=>zoom(scale+.5)}><Plus size={17}/></button><button aria-label={tool==='pan'?'切换圈选':'移动观察图'} aria-pressed={tool==='pan'} onClick={()=>setTool(tool==='pan'?'mark':'pan')}>{tool==='pan'?<><PencilSimple size={16}/><span>圈选</span></>:<><Hand size={16}/><span>移图</span></>}</button></div>
   <button className="observe-record-button" onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()} onClick={()=>setSheet('records')}><ClipboardText size={17}/>{complete?'查看标记':'记录'}</button>
  </div>
  {pilot&&<section className="observe-story-boundary paper-surface" data-testid="story-observation-sources"><b>观察这张画面</b>{skipPulse&&current.id!==asset.id&&<button type="button" className="observe-story-fallback" onClick={useCurrentCaseArt}>打开新局部资料 · 保留旧标记</button>}<p>{last?.feature===sceneText?'已记所见：'+sceneText:'点图上的标记，或用下方按钮找同一处。只记录插画所见。'}</p>{!pending&&!last&&loaded&&!failed&&<button type="button" className="observe-story-fallback" onClick={locateStoryDetail}>查看{storyLabel}</button>}<small>{sceneLimit}</small></section>}
  <section className={'observe-workbench paper-surface '+((pending?!!positionIssue:result==='description'||result==='position')?'needs-review':'')} aria-live="polite" aria-label="当前观察与反馈">
  {unavailable&&<p>{view==='tongue'?'本例舌象图待补。':'本例人物体征图待核对。'}先把本阶段记为待核对，再继续接诊。</p>}
  {archives.length>0&&<aside className="observe-art-upgrade"><span>观察图已更新，原图与圈选已留档。</span><button onClick={()=>setSheet('artHistory')}>查看旧标记</button></aside>}
   {confirmedNotice&&pending&&<p className="observe-success">{confirmedNotice}已确认，请继续观察其他部位。</p>}
   {showPartBar&&<div className="observe-part-bar" data-testid="observe-part-bar" role="group" aria-label="本图观察部位"><span className="observe-part-bar-label">部位</span>{partItems.map(item=>{const confirmedMark=list?confirmedObservation(session,list,item.part):undefined;const isConfirmed=progress.confirmedTargets.has(item.id)||!!confirmedMark;const isItemLocked=locked.some(mark=>mark.part===item.part);const isActive=!isConfirmed&&!isItemLocked&&!blockedPending&&pending?.part===item.part;const partState=isConfirmed?'confirmed':isItemLocked?'locked':isActive?'active':'todo';return <button key={item.id} type="button" className={'observe-part-chip is-'+partState} data-observe-part={item.part} data-part-state={partState} aria-pressed={isActive} disabled={isConfirmed||isItemLocked} onClick={()=>choosePart(item.part,item.box)}>{isConfirmed?<><Check size={14} aria-hidden="true"/>{item.label}</>:isItemLocked?item.label+' · 已记':<><Eye size={14} aria-hidden="true"/>{item.label}</>}</button>;})}</div>}
   {archivedOnly?<><h2>此前所见已记录</h2><p>原图、圈选和未确认编辑均已留档，接诊进度不变。</p><p>轻触新图即可复核（可选）。</p></>:redraw?<><h2>重新圈标记{redraw.number}</h2><p>直接在图上轻触或拖圈，原记录及其他标记会保留。</p></>:blockedPending?<><h2 className="observe-success"><SealCheck size={27} weight="fill"/>{PARTS[blockedPending.part]}已有确认记录</h2><p>本次待编辑描述：{pending!.feature}。原确认记录保留，取消本次编辑后可继续观察其他部位。</p></>:pending&&positionIssue?<><h2><WarningCircle size={27}/>标记{numberFor(pending)} · {positionTitle}</h2><p>{positionMessage}</p></>:pending?<><h2>{pilot?'这个圈里，你看到了什么？':(part==='other'?'这一处':'这处'+PARTS[part])+'，你看到了什么？'}</h2><div className="observe-choices">{choices.map(f=><button key={f} data-observe-choice={f} aria-pressed={pending.feature===f} onClick={()=>change(s=>s.pending?{...s,pending:{...s.pending,feature:f}}:s)}>{f}</button>)}</div><p className="observe-gesture-hint">拖动框内可微调，框外重划可重新圈选</p><button className="observe-mini" onClick={()=>setSheet('parts')}>微调圈的位置与大小</button></>:complete?<><h2 className="observe-success"><SealCheck size={33} weight="fill"/>观察完成</h2><p className="observe-complete-caption">{progress.total}处特征都已核对</p><div className="observe-results">{list!.targets.map((t,i)=><div key={t.id}><b>{i+1}</b><span>{t.label} · {t.accepted[0]}</span><Check size={17}/></div>)}</div><p>{study?'本次教学记录已保存':progress.total+' 条所见已记入本次病案'}</p></>:(confirmedNotice||result==='matched')?<><div className="observe-inline-confirmed"><SealCheck size={18} weight="fill"/><span>{confirmedLabel}{confirmedDetail} 已确认{progress.total!==null?` · 还剩 ${remainingCount} 处${remainingLabels?`（${remainingLabels}）`:''}`:''}</span></div><p>可点击上方「部位」按钮直接定位下一处，或在图上轻触/拖圈继续。</p></>:last?<><h2 className={result==='matched'?'observe-success':''}>{result==='matched'?<SealCheck size={27} weight="fill"/>:result==='description'||result==='position'?<WarningCircle size={27}/>:<BookOpen size={24}/>} {result==='description'?'描述待核对 · 位置已对上':result==='position'?'标记'+numberFor(last)+' · '+positionTitle:observationResultTitle(result!)}</h2>{result==='description'?<div className="observe-contrast"><div><X size={19}/><span>你的描述</span><b>{last.feature}</b></div><div><WarningCircle size={19}/><span>即时提醒</span><b>描述有出入</b></div></div>:<p>{result==='matched'?PARTS[last.part]+' · '+last.feature:result==='position'?positionMessage:result==='uncertain'?'保留你的所见，不把未知当成正常或正确。':PARTS[last.part]+' · '+last.feature}</p>}<p>{result==='description'?'位置已经对上，只是描述这一项还要再对照；本次描述已记录、不再改动，可点上方「部位」按钮或继续在图上圈选。':result==='matched'?'已确认 '+progress.confirmed+' / '+progress.total+' 处，还剩 '+(progress.total!-progress.confirmed)+' 处。':'记录已保留，可点上方「部位」按钮或继续在图上圈选。'}</p></>:<><h2>{loaded?'仔细看看，你发现了什么？':'先等观察图加载'}</h2><p>{list?'可点上方「部位」按钮一键定位，也可在图上轻触或拖圈。':pilot?'点亮的标记有可见对象，也可以徒手圈选。看不清时不用猜。':'可自由圈选，未编写目标的内容保持待核对。'}</p></>}
  </section>
  <footer className="observe-actions" data-can-keep={canKeep}><button className="observe-primary" onClick={primary} disabled={disabled}>{complete&&<Checks size={22}/>}<span>{primaryLabel}</span>{!disabled&&<ArrowRight size={22}/>}</button>{pilot&&<button className="observe-exit-review" onClick={()=>continueVisit()}>{skipPulse?'未能确认 · 核对依据':'不确认体征 · 继续切脉'}</button>}{canKeep&&<button className="observe-exit-review" disabled={!loaded||failed||empty} onClick={()=>requestAdvance()}>提前收起 · {progress.total===null?'记录待核对':progress.total-progress.confirmed+'处尚待核对'}</button>}<div className="observe-supporting">{archivedOnly?<button disabled={!loaded||failed||empty} onClick={()=>setSheet('parts')}>复核新版（可选）</button>:pending?<button onClick={()=>change(s=>({...s,pending:undefined}))}><ArrowCounterClockwise size={16}/>取消本次编辑</button>:complete?<button onClick={()=>setSheet('records')}>回看{progress.total}处记录</button>:<><button disabled={!loaded||empty} onClick={()=>setSheet('help')}><BookOpen size={16}/>观察帮助</button><button disabled={!pending&&!session.history.length} onClick={()=>{if(change(undoObservation))setRedraw(null);}}><ArrowCounterClockwise size={16}/>撤销</button></>}</div></footer>
  <BottomSheet open={!!sheet} onOpenChange={open=>!open&&setSheet(null)} title={sheet==='review'?'收好这次观察':sheet==='artHistory'?'旧图与原标记':sheet==='records'?'本次观察记录':sheet==='parts'?(pending?'微调位置与部位':'选择观察部位'):'观察位置提示'}><div className="observe-sheet">
   {sheet==='review'&&<><p className="observe-review-summary">{c.name} · {view==='tongue'?'舌象':'人物'}观察</p><h3>{complete?'本图全部观察已核对':archivedOnly?'沿用已保存的旧图记录':`已确认 ${progress.confirmed} / ${progress.total??'—'} 处`}</h3>{list&&<div className="observe-review-list">{list.targets.map(t=><p key={t.id}><span>{progress.confirmedTargets.has(t.id)?'✓':'○'} {PARTS[t.part]}</span><b>{progress.confirmedTargets.get(t.id)?.feature??'尚待核对'}</b></p>)}</div>}{pending&&<p>当前编辑尚未确认，将按未确认记录保留。</p>}{!complete&&!archivedOnly&&<p>可以继续检查，也可带着这些缺口进入下一步。未确认内容不会自动算正确。</p>}<div className="observe-transition"><small>接下来 · {nextLabel}</small><p>{nextRoute==='pulseReady'?`${c.name}将手臂放上脉枕。下一页先选择层次，再开始9秒采样。`:nextRoute==='observe'?'保持本次病案，接着观察另一张图。':'观察记录会随本次接诊保留。'}</p></div><button className="observe-primary" data-guide-action="observe-review-confirm" onClick={()=>{setSheet(null);archivedOnly?advance(nextGame,nextRoute):continueVisit();}}>确认收好 · 前往{nextLabel}<ArrowRight size={19}/></button><button className="observe-secondary" onClick={()=>setSheet(null)}>返回继续观察</button><p className="observe-simulation-note">病例与图片均为游戏教学模拟，不作为现实诊疗依据。</p></>}
   {sheet==='artHistory'&&<><p>这些是升级前的原图和记录，仅供回看；没有把旧坐标移到新图，也不按新版答案重新评判。</p>{archives.map((s,i)=><section key={s.assetId+':'+i}><h3>旧图 {i+1}</h3><VisitObservation allowStudy visit={{caseId:c.id,observationMarks:[...s.marks,...(s.pending?[{...s.pending,status:'uncertain'} as ObservationMark]:[])]}}/>{!s.marks.length&&!s.pending&&<p>旧图没有标记。</p>}</section>)}</>}
   {sheet==='records'&&<>{session.marks.map((m,i)=><div className="observe-record-row" key={m.id}><button disabled={isLocked(m)} onClick={()=>edit(m)}><b>{numberFor(m)} · {PARTS[m.part]} · {m.feature||'未选描述'}</b><small>{verifiedId.has(m.id)?'位置与描述已核对':statusText(m)} · {verifiedId.has(m.id)?'已确认，请继续观察其他部位':isLocked(m)?'本次描述已记录':'点击修改'}</small></button><button disabled={isLocked(m)} aria-label={'删除标记'+(i+1)} onClick={()=>change(s=>removeObservation(s,m.id))}><Trash size={21}/></button></div>)}{!session.marks.length&&<p>先在观察图上圈出一处，再选择描述。</p>}<button className="observe-secondary" disabled={!session.history.length} onClick={()=>{if(change(undoObservation))setRedraw(null);}}>撤销上次修改</button></>}
   {sheet==='parts'&&<><p>{pending?'点部位按钮可直接切换定位（也可返回后在图上拖动重圈）。':'辅助定位会在图上明确画出你选择的部位，仍需自行描述。'}</p><div className="observe-part-list">{(list?list.targets.map(t=>({part:t.part,box:t.regions[0]})):asset.regions).filter((r,i,all)=>all.findIndex(x=>x.part===r.part)===i).map(r=><button key={r.part} onClick={()=>choosePart(r.part,r.box)}>{pilot?storyLabel:PARTS[r.part]}</button>)}</div>{pending&&<details className="observe-slider-fold"><summary>精细微调位置与大小（辅助滑块）</summary>{(['x','y','w','h'] as const).map((field,i)=><label key={field}>{['水平位置','垂直位置','圈选宽度','圈选高度'][i]}<input type="range" min={field==='w'||field==='h'?.025:0} max={1} step={.005} value={pending.box[field]} onChange={e=>change(s=>({...s,pending:{...s.pending!,box:normalizedBox({...s.pending!.box,[field]:Number(e.target.value)})}}))}/></label>)}</details>}</>}
   {sheet==='help'&&<><p>先看位置，再看形态。下方只提醒需要观察的部位方向，不提供结论，具体特征请结合画面自行判断。</p>{!study&&list&&<><h3>本图待观察部位（共 {list.targets.length} 处）</h3><div className="observe-help-list">{list.targets.map(t=>{const done=progress.confirmedTargets.has(t.id),isItemLocked=locked.some(mark=>mark.part===t.part);return <div className="observe-help-row" key={t.id}><div><b>{PARTS[t.part]}</b><small>{PART_LOCATIONS[t.part]}</small></div>{done?<span className="observe-help-done"><Check size={14} aria-hidden="true"/>已确认</span>:isItemLocked?<span className="observe-help-locked">已记录</span>:<button type="button" className="observe-help-locate" onClick={()=>choosePart(t.part,t.regions[0])}>去定位</button>}</div>;})}</div></>}{!study&&pilot&&<p>可点击画面标记或使用上方「{storyLabel}」按钮定位局部，按画面所见自行选择描述。</p>}{!pilot&&<button className="observe-secondary" onClick={()=>{setSheet(null);switchTo(view,!study);}}>{study?'回到本次观察':'进入形态研习（可选）'}</button>}</>}
  </div></BottomSheet>
 </section>;
}
