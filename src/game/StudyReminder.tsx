import * as Dialog from '@radix-ui/react-dialog';
import {ArrowRight,BookOpen} from '@phosphor-icons/react';
import './study-reminder.css';

type StudyReminderProps = {
 missingExperience?:number;
 onStudy:()=>void;
 onSkip:()=>void;
 onClose:()=>void;
};

export default function StudyReminder({missingExperience,onStudy,onSkip,onClose}:StudyReminderProps){
 return <Dialog.Root open onOpenChange={open=>{if(!open)onSkip();}}>
  <Dialog.Overlay className="study-reminder-overlay">
   <Dialog.Content className="study-reminder" onPointerDownOutside={event=>event.preventDefault()}
    onCloseAutoFocus={event=>{event.preventDefault();onClose();}}>
    <div className="study-reminder-emblem" aria-hidden="true"><BookOpen size={29}/></div>
    <Dialog.Title>{missingExperience===undefined?'半日医，半日书':'打烊前，要去书房吗？'}</Dialog.Title>
    <Dialog.Description>{missingExperience===undefined
     ?<>今日还没研读医书。<br/>读一节医书，记下自己的领悟。</>
     :<>还差 <strong>{missingExperience}</strong> 经验。<br/>研读达标后，今天还能接诊。</>}</Dialog.Description>
    <div className="study-reminder-actions">
     <button type="button" className="game-button primary" onClick={onStudy}>去书房研读 <ArrowRight size={20} aria-hidden="true"/></button>
     <button type="button" className="game-button secondary" onClick={onSkip}>{missingExperience===undefined?'今天先略过':'跳过，继续打烊'}</button>
    </div>
   </Dialog.Content>
  </Dialog.Overlay>
 </Dialog.Root>;
}
