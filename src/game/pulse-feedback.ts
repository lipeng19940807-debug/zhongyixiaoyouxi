// Presentation only. The rhythm engine remains the authority for successful input.
export type PulseFeedbackKind = 'success' | 'early' | 'short' | 'miss' | 'cancel';
export function holdProgress(heldMs:number,requiredMs:number) {
  // Never display 100% before the actual acceptance boundary.
  return Math.min(100,Math.max(0,Math.floor(heldMs/requiredMs*100)));
}
// Only placement changes: a held note stays on the timing line until release.
export function pulseNoteDisplayPosition(position:number,held:boolean) {
  return held ? Math.min(position,100) : position;
}
export function pulseReleaseFeedback(type:'tap'|'hold'|'slide'):{kind:PulseFeedbackKind;text:string} {
  return type==='hold'?{kind:'early',text:'提前松手 · 未计入'}:{kind:'short',text:'滑动不足 · 未计入'};
}
export function shouldReportPulseMiss(id:number,time:number,elapsed:number,window:number,completed:ReadonlySet<number>,reported:ReadonlySet<number>,active:readonly number[]) {
  return time+window<elapsed&&!completed.has(id)&&!reported.has(id)&&!active.includes(id);
}
