import {useLayoutEffect,useRef,useState} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {CalendarBlank,Check,CheckCircle,X} from '@phosphor-icons/react';
import {dismissKeyboard} from '../h5';
import {appointmentChoicesReply,scheduleFollowup,setAppointmentDraft} from './care-progress';
import {getCase,type Game,type Visit} from './model';
import GameImage from './GameImage';
import {CareAction} from './CareScene';
import {bookingDate,bookingSelection} from './followup-booking.js';
import '../followup-booking.css';
type Props={game:Game;visit:Visit;update:(fn:(g:Game)=>Game)=>boolean;onClose:()=>void;onNext:()=>void;onRestoreFocus:()=>void;nextLabel:string};
export default function FollowupBooking({game:g,visit:v,update,onClose,onNext,onRestoreFocus,nextLabel}:Props){
 const previous=g.careTimeline?.appointments.find(a=>a.visitId===v.id),draft=g.careTimeline?.appointmentDraft;
 const initial=draft?.visitId===v.id?draft.days:previous?.days??14;
 const [value,setValue]=useState(String(initial)),[editing,setEditing]=useState(![7,14,21,30].includes(initial)),[error,setError]=useState(''),[receipt,setReceipt]=useState<{days:number;dueDay:number}|null>(null);
 const body=useRef<HTMLDivElement>(null),receiptTitle=useRef<HTMLHeadingElement>(null);
 useLayoutEffect(()=>{body.current?.scrollTo({top:0});if(receipt)receiptTitle.current?.focus({preventScroll:true});},[receipt]);
 const busy=useRef(false),input=useRef<HTMLInputElement>(null),c=getCase(v.caseId),selection=bookingSelection(value,g.day);
 function select(value:string){setValue(value);setError('');const choice=bookingSelection(value,g.day);if(choice.valid)update(s=>setAppointmentDraft(s,v.id,choice.days));}
 function close(){dismissKeyboard();onClose();}
 function confirm(){if(!selection.valid||busy.current)return;busy.current=true;dismissKeyboard();const ok=update(s=>scheduleFollowup(s,v.id,selection.days));busy.current=false;if(ok){setError('');setReceipt({days:selection.days,dueDay:selection.dueDay});}else setError('预约暂未保存，请重试。原有预约与病案保留。');}
 return <Dialog.Root open onOpenChange={open=>{if(!open)close();}}><Dialog.Overlay className="care-overlay booking-overlay"><Dialog.Content className="care-modal followup-booking" aria-describedby="booking-description" onOpenAutoFocus={()=>dismissKeyboard()} onCloseAutoFocus={e=>{e.preventDefault();onRestoreFocus?.();}} onContextMenu={e=>{if(!(e.target instanceof HTMLInputElement))e.preventDefault();}}>
  <header className="booking-header"><div><span>{c.name} · 复诊约定</span><Dialog.Title>{receipt?'复诊已约好':'约个复诊时间'}</Dialog.Title></div><button className="booking-close" aria-label={receipt?'收起预约结果':'关闭复诊预约'} onClick={close}><X size={23}/></button></header>
  {receipt?<>
   <div ref={body} className="care-scroll booking-receipt" role="status"><CheckCircle className="booking-seal" size={66} weight="duotone"/><h3 ref={receiptTitle} tabIndex={-1}>已记入复诊簿</h3><div className="booking-date-large"><CalendarBlank size={30}/><strong>{bookingDate(receipt.dueDay)}</strong><span>{receipt.days}个游戏日后 · {c.name}</span></div><div className="booking-patient"><GameImage src={import.meta.env.BASE_URL+'assets/game/'+c.portrait} alt={c.name} className="booking-avatar" compact retryable={false}/><p>“好，我们就约在{receipt.days}天后。”</p></div><Dialog.Description id="booking-description">预约只登记日期，不推进游戏时间。到期后患者会出现在候诊簿。</Dialog.Description><p className="booking-footnote">提前恢复会来信告知，并取消这次复诊。</p></div>
   <footer className="booking-footer"><CareAction onClick={()=>{dismissKeyboard();onNext();}}>{nextLabel}</CareAction><button className="booking-link" onClick={close}>收好约定，留在复盘</button></footer>
  </>:<>
   <div ref={body} className="care-scroll booking-options"><Dialog.Description id="booking-description">{previous?'原约 '+bookingDate(previous.dueDay)+'，确认后才更新。':'选择7～30个游戏日后的时间。'}</Dialog.Description><div className="booking-patient"><GameImage src={import.meta.env.BASE_URL+'assets/game/'+c.portrait} alt={c.name} className="booking-avatar" compact retryable={false}/><p>“{selection.valid?appointmentChoicesReply(selection.days):'选好时间，我们再约。'}”</p></div>
    <div className="booking-presets" role="group" aria-label="常用复诊间隔">{[7,14,21,30].map(day=><button key={day} aria-pressed={selection.valid&&selection.days===day} onClick={()=>{dismissKeyboard();setEditing(false);select(String(day));}}><span className="booking-check">{selection.valid&&selection.days===day&&<Check size={17} weight="bold"/>}</span><strong>{day}<small>天后</small></strong><span>{bookingDate(g.day+day)}</span></button>)}</div>
    <div className="booking-custom"><button aria-expanded={editing} onClick={()=>{setEditing(!editing);if(!editing)requestAnimationFrame(()=>{input.current?.focus();input.current?.select();});else dismissKeyboard();}}>自选间隔{![7,14,21,30].includes(selection.days)&&selection.valid?' · '+selection.days+'天后':''}<span>{editing?'收起':'7～30天'}</span></button>{editing&&<label><span>游戏日后</span><input ref={input} aria-label="自选复诊天数" aria-invalid={!selection.valid} aria-describedby={!selection.valid?'booking-input-error':undefined} type="text" inputMode="numeric" pattern="[0-9]*" maxLength={3} value={value} onChange={e=>select(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();dismissKeyboard();}}}/><small>请输入7～30的整数</small></label>}</div>
    {!selection.valid&&<p className="booking-error" id="booking-input-error" role="alert">请输入7～30的整数天数。</p>}
   </div>
   <footer className="booking-footer"><div className={'booking-preview '+(!selection.valid?'invalid':'')} aria-live="polite"><span>{selection.valid?'已选 · '+selection.days+'天后':'尚未选好日期'}</span><strong>{selection.valid?bookingDate(selection.dueDay):'等待有效日期'}</strong></div>{error&&<p className="booking-error" role="alert">{error}</p>}<CareAction disabled={!selection.valid} onClick={confirm}>{previous?'确认修改预约':'确认复诊时间'}</CareAction><button className="booking-link" onClick={close}>{previous?'保留原预约，返回复盘':'暂不预约，返回复盘'}</button></footer>
  </>}
 </Dialog.Content></Dialog.Overlay></Dialog.Root>;
}
