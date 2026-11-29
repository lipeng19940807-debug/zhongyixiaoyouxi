import { isXiaohongshu } from '../h5/channel';
import {scoredInquiryMaxScore,scoredInquiryOf,scoredInquiryScore} from './qinghe-inquiry';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft,ArrowRight,BookOpen,Play,Pause,ArrowCounterClockwise,ClipboardText,ChatCircle,Check,HandHeart,SpeakerSlash,SpeakerHigh,Trash,Waveform,Wind,PencilSimple } from '@phosphor-icons/react';
import { addClue,ask,askConcern,getCase,visitTask,recordCareConversation,type Game,type Visit } from './model';
import { careProfile,type CaseInfo } from './content';
import { listeningAssetId,emptyListen,LISTEN_TAGS,nextQuestions,inquiryProgress,normalizedRange,saveListenMark,type ListenState } from './dialogue';
import {clinicalCase} from './clinical';
import {patientObservationKey} from './observation';
import Consultation from './Consultation';
import {setGameVoicePlaying} from './game-audio';
import {InquiryMeter} from './InquiryChoices';
import audioData from './dialogue-audio.json';
import '../dialogue.css';
const ART=import.meta.env.BASE_URL+'assets/game/';
// CSS custom-property URLs resolve against the stylesheet, so use a document-absolute URL.
const CSS_ART=new URL(ART,document.baseURI).href;
type Props={game:Game;update:(fn:(g:Game)=>Game)=>boolean;onRoute:(r:string,extra?:Partial<Game>)=>void};
type AudioAsset={file:string;text:string;duration:number;peaks:number[]};
const audios:Record<string,AudioAsset>=audioData;
const seconds=(v:number)=>v.toFixed(1)+'秒';
const revealTop=()=>requestAnimationFrame(()=>document.querySelector('.live-container')?.scrollTo({top:0,behavior:'instant'}));
function Frame({title,c,children,onRoute,beforeLeave}:{title:string;c:CaseInfo;children:ReactNode;onRoute:(r:string)=>void;beforeLeave?:()=>void}){
 const go=(r:string)=>{beforeLeave?.();onRoute(r);};return <section className={'dialogue-game '+(title==='闻诊'?'dg-listening':'dg-asking')} style={{'--dialogue-paper':`url("${CSS_ART}pulse/paper-background.webp")`} as CSSProperties}>
 <header className="dg-header"><button aria-label={'暂存'+title+'并返回'} onClick={()=>go('visit')}><ArrowLeft size={25}/></button><h1>{title}</h1><button aria-label="查看本次病案" onClick={()=>go('evidence')}><ClipboardText size={22}/><small>病案</small></button></header>
 <nav className="dg-nav" aria-label="四诊切换">{[['observe','望'],['listen','闻'],['ask','问'],['pulseReady','切']].map(([r,label])=><button key={r} aria-current={(title==='闻诊'?r==='listen':r==='ask')?'page':undefined} onClick={()=>go(r)}>{label}</button>)}</nav>
 {children}<footer className="dg-endnote">{c.name} · 本次来访的记录，留到四诊合参。</footer></section>;
}
function Scene({c,quote,animate=false}:{c:CaseInfo;quote:string;animate?:boolean}){
 const file=c.portrait==='patient-yuning.jpg'?'dialogue/yuning-conversation.png':c.portrait;
 const [shown,setShown]=useState(quote.length),prev=useRef(quote),[failed,setFailed]=useState(false);
 useEffect(()=>{if(prev.current===quote)return;prev.current=quote;if(!animate){setShown(quote.length);return;}setShown(0);const id=setInterval(()=>setShown(n=>{if(n>=quote.length){clearInterval(id);return n;}return n+2;}),30);return()=>clearInterval(id);},[quote,animate]);
 return <div className={'dg-scene '+(c.portrait==='patient-yuning.jpg'?'rain-scene':'')}><img src={ART+(failed?c.portrait:file)} alt={c.name+'在暖木诊室里交谈'} draggable={false} onError={()=>setFailed(true)}/><div className="dg-bubble"><small>{c.name} · 自述</small><p aria-label={quote}>{quote.slice(0,shown)}</p>{shown<quote.length&&<button onClick={()=>setShown(quote.length)}>显示完整回答</button>}</div></div>;
}
function Wave({asset,position,range}:{asset:AudioAsset;position:number;range:[number,number]}){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const el=canvas.current;if(!el)return;const draw=()=>{const width=el.clientWidth,height=el.clientHeight,dpr=window.devicePixelRatio||1;el.width=width*dpr;el.height=height*dpr;const ctx=el.getContext('2d');if(!ctx)return;ctx.scale(dpr,dpr);ctx.clearRect(0,0,width,height);ctx.fillStyle='#d9e7cc';ctx.fillRect(range[0]*width,0,(range[1]-range[0])*width,height);ctx.strokeStyle='#3b8d78';ctx.lineWidth=1.6;asset.peaks.forEach((p,i)=>{const x=(i+.5)*width/asset.peaks.length,h=Math.max(2,p*height*.43);ctx.beginPath();ctx.moveTo(x,height/2-h);ctx.lineTo(x,height/2+h);ctx.stroke();});ctx.strokeStyle='#b88024';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(position*width,0);ctx.lineTo(position*width,height);ctx.stroke();};draw();const observer=new ResizeObserver(draw);observer.observe(el);return()=>observer.disconnect();},[asset,position,range]);
 return <canvas ref={canvas} className="dg-wave" role="img" aria-label="剧情朗读音量包络，选区和播放位置随操作变化"/>;
}
export function ListeningGame(props:Props){
 const c=getCase(props.game.draft!.caseId),saved=props.game.draft!.listeningState??emptyListen();
 return audios[listeningAssetId(saved,c.id)]?<RecordedListeningGame {...props}/>:<TextListeningGame {...props}/>;
}
function TextListeningGame({game,update,onRoute}:Props){
 const c=getCase(game.draft!.caseId),recorded=game.draft!.clues.some(f=>f.id==='listen');
 return <Frame title="闻诊" c={c} onRoute={onRoute}><Scene c={c} quote={c.quote}/><div className="dg-content"><section className="clinical-sheet"><span className="small-label">本例闻诊记录</span><h2>{c.listening.title}</h2><p>{c.listening.detail}</p><p>患者自述：“{c.quote}”</p><button className="dg-primary" disabled={recorded} onClick={()=>update(g=>addClue(g,c.listening))}>{recorded?'本次闻诊线索已收好':'记入本次病案'} <Check size={19}/></button><p className="dg-audio-source">本例尚未配制患者语音，先按病例文字记录；不借用其他患者音频。</p></section><button className="dg-primary" onClick={()=>onRoute(visitTask(game).route)}>下一步：{visitTask(game).label}<ArrowRight size={19}/></button><button className="dg-text" onClick={()=>onRoute('visit')}>回到对话</button></div></Frame>;
}
function RecordedListeningGame({game,update,onRoute}:Props){
 useEffect(()=>{revealTop();},[]);
 const c=getCase(game.draft!.caseId),saved=game.draft!.listeningState??emptyListen(),asset=audios[listeningAssetId(saved,c.id)],audio=useRef<HTMLAudioElement>(null);
 const [playing,setPlaying]=useState(false),[position,setPosition]=useState(saved.position),[duration,setDuration]=useState(asset.duration),[error,setError]=useState(''),[notice,setNotice]=useState(''),[rangeOpen,setRangeOpen]=useState(false),[showMarks,setShowMarks]=useState(false),[retry,setRetry]=useState(0);
 const replayEnd=useRef<number|null>(null),live=useRef({saved,position});live.current={saved,position};
 function change(fn:(s:ListenState)=>ListenState){return update(g=>g.draft?{...g,draft:{...g.draft,listeningState:fn(g.draft.listeningState??emptyListen())}}:g);}
 function stop(){const player=audio.current;if(player){player.pause();setGameVoicePlaying(player,false);}setPlaying(false);replayEnd.current=null;change(s=>({...s,position:live.current.position}));}
 useEffect(()=>{
  const player=audio.current;
  const hide=()=>{if(document.hidden)stop();};
  document.addEventListener('visibilitychange',hide);
  return()=>{if(player){player.pause();setGameVoicePlaying(player,false);}document.removeEventListener('visibilitychange',hide);};
 },[asset.file,retry]);
 useEffect(()=>{setPosition(saved.position);setDuration(asset.duration);setError('');setPlaying(false);replayEnd.current=null;},[asset.file]);
 useEffect(()=>{if(!playing)return;let frame=0;const tick=()=>{const a=audio.current;if(!a||a.paused)return;const p=Math.min(1,a.currentTime/(a.duration||duration));setPosition(p);if(replayEnd.current!==null&&a.currentTime>=replayEnd.current){a.pause();replayEnd.current=null;change(s=>({...s,position:p}));return;}frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);},[playing,duration]);
 const play=async(segment=false)=>{const a=audio.current;if(!a)return;if(playing&&!segment){stop();return;}if(!change(s=>({...s,silent:false})))return;try{if(segment){a.currentTime=saved.range[0]*duration;replayEnd.current=saved.range[1]*duration;}else {replayEnd.current=null;if(a.ended)a.currentTime=0;}await a.play();setError('');}catch{setPlaying(false);setError('朗读暂时不能播放，仍可用文字完成记录。');}};
 const select=(clip:'quote'|'concern')=>{if(saved.pending){setNotice('当前标记尚未收好，请先保存或取消，再切换片段。');return;}stop();change(s=>({...s,clip,assetId:undefined,position:0,range:[0,1],pending:'',editingId:undefined}));setRangeOpen(false);setNotice('');};
 const setRange=(start:number,end:number)=>{stop();change(s=>({...s,range:normalizedRange(start,end)}));};
 const save=()=>{const ok=change(s=>saveListenMark(s,c,asset.text,duration));if(ok){setNotice('片段标记已收好，可在下方回听。');setShowMarks(true);setRangeOpen(false);}};
 const next=visitTask(game),recorded=game.draft!.clues.some(x=>x.id==='listen');
 const leave=()=>{stop();onRoute(next.route);};
 return <Frame title="闻诊" c={c} onRoute={onRoute} beforeLeave={stop}><Scene c={c} quote={asset.text}/>
 <div className="dg-listen-paper">
 {!isXiaohongshu&&<audio ref={audio} key={asset.file+retry} preload="metadata" src={ART+asset.file} onLoadedMetadata={e=>{const a=e.currentTarget;if(Number.isFinite(a.duration)){setDuration(a.duration);a.currentTime=live.current.saved.position*a.duration;}}} onPlay={e=>{setPlaying(true);setGameVoicePlaying(e.currentTarget,true);}} onPause={e=>{setPlaying(false);setGameVoicePlaying(e.currentTarget,false);}} onEnded={e=>{setPosition(1);setPlaying(false);setGameVoicePlaying(e.currentTarget,false);change(s=>({...s,position:1}));}} onError={e=>{setGameVoicePlaying(e.currentTarget,false);setError('朗读音频未加载，文字内容仍可查看。');}} onTimeUpdate={e=>{const a=e.currentTarget;setPosition(Math.min(1,a.currentTime/(a.duration||duration)));if(replayEnd.current!==null&&a.currentTime>=replayEnd.current){a.pause();replayEnd.current=null;change(s=>({...s,position:Math.min(1,a.currentTime/(a.duration||duration))}));}}}/>}
 <div className="dg-timeline"><span>{seconds(position*duration)} / {seconds(duration)}</span><input aria-label="朗读播放位置" type="range" min="0" max="1" step=".005" value={position} onChange={e=>{const p=Number(e.target.value);setPosition(p);if(audio.current)audio.current.currentTime=p*duration;replayEnd.current=null;change(s=>({...s,position:p}));}}/></div>
 <Wave asset={asset} position={position} range={saved.range}/><div className="dg-ticks"><span>0秒</span><span>{listeningAssetId(saved,c.id).includes('-qwen-')?'患者自述波形':'剧情朗读波形'}</span><span>{seconds(duration)}</span></div>
 {!isXiaohongshu&&<div className="dg-play-actions"><button className="dg-play" aria-label={playing?'暂停朗读':position>=1?'重新播放（可选）':'播放朗读'} onClick={()=>void play()}>{playing?<Pause size={29} weight="fill"/>:<Play size={29} weight="fill"/>}</button><button className="dg-secondary" onClick={()=>void play(true)}><ArrowCounterClockwise size={22}/>重听这一段（可选）</button></div>}
 {error&&<p className="dg-status" role="status">{error}<button onClick={()=>{setRetry(n=>n+1);setError('');}}>重新加载音频</button></p>}
 <p className="dg-audio-source">{listeningAssetId(saved,c.id).includes('-qwen-')?'AI剧情配音 · 非真实患者录音':'辅助朗读 · 非病例原声，不用于判断声学体征'}</p>
 <button className="dg-range-toggle" aria-expanded={rangeOpen} onClick={()=>setRangeOpen(x=>!x)}><PencilSimple size={18}/>选择片段 · {seconds(saved.range[0]*duration)}—{seconds(saved.range[1]*duration)}</button>
 {rangeOpen&&<><div className="dg-clip-tabs" role="tablist" aria-label="交谈片段">{[['quote','来访自述'],['concern','生活顾虑']].map(([id,label])=><button role="tab" aria-selected={saved.clip===id} key={id} onClick={()=>select(id as 'quote'|'concern')}>{label}</button>)}</div><div className="dg-range"><label>起点<input aria-label="片段起点" type="range" min="0" max=".98" step=".01" value={saved.range[0]} onChange={e=>setRange(Number(e.target.value),saved.range[1])}/></label><label>终点<input aria-label="片段终点" type="range" min=".02" max="1" step=".01" value={saved.range[1]} onChange={e=>setRange(saved.range[0],Number(e.target.value))}/></label></div>
 <div className="dg-mark-tags">{LISTEN_TAGS.map(tag=><button key={tag} aria-pressed={saved.pending===tag} onClick={()=>change(s=>({...s,pending:tag}))}>{saved.pending===tag&&<Check size={14}/>} {tag}</button>)}</div></>}
 {saved.pending&&<><button className="dg-primary dg-small-save" onClick={save}>保存片段标记 <Check size={18}/></button><small className="dg-pending">选中“{saved.pending}”，尚未收好；暂离会保留编辑。</small><button className="dg-text" onClick={()=>{change(s=>({...s,pending:'',editingId:undefined}));setNotice('已取消本次编辑，原标记保留。');}}>取消本次标记</button></>}
 </div>
 <div className="dg-content"><div className="dg-evidence-pair"><section><Waveform size={22}/><div><small>病例文字描述</small><b>{c.listening.title.split('，')[0]}</b><button disabled={recorded} onClick={()=>{if(update(g=>addClue(g,c.listening)))setNotice('病例交谈线索已记入本次病案。');}}>{game.draft!.clues.some(x=>x.id==='listen')?'已记入本次线索':'记下这条线索'}</button></div></section><section><PencilSimple size={22}/><div><small>患者自述</small><p>“{asset.text}”</p></div></section></div>
 <details className="dg-text-mode"><summary><SpeakerSlash size={22}/>无声模式 · 文字线索相同</summary><p>{asset.text}</p><p>病例描述：{c.listening.title}</p>{!isXiaohongshu&&<button className="dg-secondary" onClick={()=>{stop();change(s=>({...s,silent:true}));setNotice('已停止朗读，可继续用文字记录。');}}>停止朗读，使用文字</button>}</details>
 <div className="dg-smell"><Wind size={25}/><div><b>气味 · 本次未采集</b><small>没有本次气味记录，保留未知。</small></div></div>

 <p className="dg-status" role="status">{notice}</p><section className="completion-note"><b>{recorded?'交谈线索已记录':'交谈线索尚未记录'}</b><p>{recorded?'下一步：'+next.label+'。语音选段与重听按需进行，无需反复标记。':'可先记下上方病例文字线索；声音标记是可选操作。'}</p></section><button className="dg-primary" onClick={leave}>下一步：{next.label} <ArrowRight size={23}/></button> <button className="dg-history-toggle" aria-expanded={showMarks} onClick={()=>setShowMarks(x=>!x)}><ClipboardText size={19}/>已标 {saved.marks.length} 段 · 回听与修改 <ArrowRight size={18}/></button>
 {showMarks&&<div className="dg-mark-list">{saved.marks.length?saved.marks.map(m=><div key={m.id}><button onClick={()=>{stop();if(m.assetId===listeningAssetId(saved,c.id)){setPosition(m.start/duration);if(audio.current)audio.current.currentTime=m.start;}change(s=>({...s,clip:m.clip,assetId:m.assetId,position:m.start/audios[m.assetId].duration,range:normalizedRange(m.start/audios[m.assetId].duration,m.end/audios[m.assetId].duration),pending:m.tag,editingId:m.id}));setRangeOpen(true);revealTop();setNotice('已定位原片段；调整后保存会更新这条标记。');}}><b>{m.tag} · {seconds(m.start)}—{seconds(m.end)}</b><small>{m.clip==='quote'?'来访自述':'生活顾虑'} · 朗读辅助标记</small></button><button aria-label={'删除片段标记 '+m.tag} onClick={()=>change(s=>({...s,marks:s.marks.filter(x=>x.id!==m.id)}))}><Trash size={19}/></button></div>):<p>还没有片段标记；按需要选段即可，不要求标记才能进入下一步。</p>}</div>}</div></Frame>;
}
export function InquiryGame(props:Props){
 const {game,update,onRoute}=props,d=game.draft!,c=getCase(d.caseId);
 if(!clinicalCase(c.id))return <LegacyInquiryGame {...props}/>;
 const next=visitTask(game);
 return <Frame title="问诊" c={c} onRoute={onRoute}>
  <Consultation game={game} update={update} onRoute={onRoute} onObserve={view=>onRoute('observe',{activeObservation:patientObservationKey(d.id,view)})}/>
  <div className="dg-content"><button className="dg-primary" disabled={next.route==='visit'} onClick={()=>onRoute(next.route)}>{next.route==='visit'?'先补齐本次问诊线索':'下一步：'+next.label}<ArrowRight size={23}/></button></div>
 </Frame>;
}
function LegacyInquiryGame({game,update,onRoute}:Props){
 useEffect(()=>{revealTop();},[]);
 const d=game.draft!,c=getCase(d.caseId),profile=careProfile(c.id),current=d.inquiry?.current,turn=d.inquiry?.turns.find(t=>t.id===current),question=c.questions.find(q=>q.id===current),concern=current==='concern',responded=concern&&d.careConversations?.some(t=>t.id==='concern');
 const [history,setHistory]=useState(false),[missing,setMissing]=useState(false),[notice,setNotice]=useState('');const remaining=nextQuestions(c,d.questions),progress=inquiryProgress(c,d.clues);
 const choose=(id:string)=>{update(g=>ask(g,id));setHistory(false);setNotice('');revealTop();};
 return <Frame title="问诊" c={c} onRoute={onRoute}><InquiryMeter progress={progress}/><Scene c={c} quote={responded?profile.reply:turn?.answer??c.quote} animate={!game.settings.reduceMotion}/>
 <div className="dg-content dg-inquiry"><div className="dg-doctor"><ChatCircle size={25}/><p>{responded?profile.response:turn?.question??'先从你的经过说起，我们慢慢聊。'}</p></div>
 {question&&<div className="dg-clue-reveal" role="status"><ClipboardText size={29}/><div><b>{question.clue.title}</b><small>已记入本次病案 · 问询</small></div></div>}
 {concern&&<div className="dg-clue-reveal"><HandHeart size={29}/><div><b>{responded?'这份顾虑，已经听见':'生活顾虑 · 单独记下'}</b><small>不替代病程依据</small></div></div>}
 <h2>{remaining.length?'顺着这句话，再问什么？':'本次问询已完成 · 回答已记录'}</h2>
 <div className="dg-questions">{remaining.slice(0,2).map((q,i)=><button className={'dg-question '+(i===0?'lead':'')} key={q.id} onClick={()=>choose(q.id)}><ChatCircle size={25} weight="duotone"/><span>{q.question}</span><ArrowRight size={22}/></button>)}</div>
 {concern&&!responded?<button className="dg-concern" onClick={()=>{if(update(g=>recordCareConversation(g,'concern')))setNotice('回应已记录，可在沟通页回看。');}}><HandHeart size={26}/>回应这份顾虑 <ArrowRight size={20}/></button>:<button className="dg-concern" onClick={()=>{update(askConcern);setHistory(false);setNotice('');}}><HandHeart size={26}/>{d.inquiry?.turns.some(t=>t.id==='concern')?'回看这份顾虑':'聊聊'+(c.name==='周叔'?'他的':'她的')+'顾虑'}<ArrowRight size={20}/></button>}
 <div className="dg-review-buttons"><button aria-expanded={history} onClick={()=>{setHistory(x=>!x);setMissing(false);}}><ChatCircle size={21}/>已问 {d.questions.length} 项</button><button aria-expanded={missing} onClick={()=>{setMissing(x=>!x);setHistory(false);}}><BookOpen size={21}/>{remaining.length?'待询问 '+remaining.length+' 项':'回看已问内容（可选）'}<ArrowRight size={17}/></button></div>
 {history&&<div className="dg-dialog-history"><h3>已经聊过的内容</h3>{c.questions.filter(q=>d.questions.includes(q.id)).map(q=><button key={q.id} onClick={()=>choose(q.id)}><b>{q.question}</b><p>“{q.answer}”</p><small>来源：本次回答 · {q.clue.title}</small></button>)}{d.inquiry?.turns.filter(t=>t.kind==='concern').map(t=><button key={t.id} onClick={()=>{update(askConcern);setHistory(false);}}><b>{t.question}</b><p>“{t.answer}”</p><small>生活顾虑</small></button>)}{!d.questions.length&&!d.inquiry?.turns.length&&<p>还没追问，可以先从出现时点开始。</p>}</div>}
 {missing&&<div className="dg-dialog-history"><h3>{remaining.length?'还没有问到':'回答中的未知仍需保留'}</h3>{remaining.map(q=><button key={q.id} onClick={()=>{choose(q.id);setMissing(false);}}>{q.question}<ArrowRight size={18}/></button>)}<p>{remaining.length?'没有问到不等于正常，按你需要的顺序继续。':'已经问过，不代表全部查明。把回答中记不清、不确定的部分留到合参与复诊。'}</p></div>}
 <p className="dg-status" role="status">{notice}</p><section className="completion-note"><b>{remaining.length?'已保存 '+d.questions.length+' 条问答':'本次问题已全部记录'}</b><p>下一步：{visitTask(game).label}。{!remaining.length&&'回看与补充观察可按需要进行。'}</p></section><button className="dg-primary" onClick={()=>onRoute(visitTask(game).route)}>下一步：{visitTask(game).label} <ArrowRight size={23}/></button><button className="dg-text" onClick={()=>onRoute('evidence')}>对照本次四诊线索</button>
 </div></Frame>;
}
export function DialogueRecord({record}:{record:Pick<Visit,'caseId'|'listeningState'|'inquiry'|'qingheInquiry'|'scoredInquiry'>}){
 if(!record.listeningState?.marks.length&&!record.inquiry?.turns.length)return null;
 const rounds=scoredInquiryOf(record);
 return <section className="dg-record"><h3>闻问记录 · 原话与来源</h3>{rounds&&<p>问诊得分 {scoredInquiryScore(record.caseId,rounds)} / {scoredInquiryMaxScore}</p>}{record.inquiry?.turns.map(t=><details key={t.id}><summary>{t.kind==='concern'?'生活顾虑':'问询'} · {t.question}</summary><p>“{t.answer}”</p></details>)}{!!record.listeningState?.marks.length&&<><h4>朗读辅助标记</h4><small>用于定位与回听，不作为声学体征。</small>{record.listeningState.marks.map(m=><p key={m.id}>{m.tag} · {seconds(m.start)}—{seconds(m.end)}<br/><small>{m.quote}</small></p>)}</>}</section>;
}
