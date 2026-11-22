import * as Dialog from '@radix-ui/react-dialog';
import {ArrowRight,BookOpen} from '@phosphor-icons/react';
import './study-reminder.css';

type StudyReminderProps = {
 onStudy:()=>void;
 onSkip:()=>void;
 onClose:()=>void;
};

export default function StudyReminder({onStudy,onSkip,onClose}:StudyReminderProps){
 return <Dialog.Root open onOpenChange={open=>{if(!open)onSkip();}}>
  <Dialog.Overlay className="study-reminder-overlay">
   <Dialog.Content className="study-reminder" onPointerDownOutside={event=>event.preventDefault()}
    onCloseAutoFocus={event=>{event.preventDefault();onClose();}}>
    <div className="study-reminder-emblem" aria-hidden="true"><BookOpen size={29}/></div>
    <Dialog.Title>半日医，半日书</Dialog.Title>
    <Dialog.Description>今日还没研读医书。<br/>读一节医书，记下自己的领悟。</Dialog.Description>
    <div className="study-reminder-actions">
     <button type="button" className="game-button primary" onClick={onStudy}>去书房研读 <ArrowRight size={20} aria-hidden="true"/></button>
     <button type="button" className="game-button secondary" onClick={onSkip}>今天先略过</button>
    </div>
   </Dialog.Content>
  </Dialog.Overlay>
 </Dialog.Root>;
}
