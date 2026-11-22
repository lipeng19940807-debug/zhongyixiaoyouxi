/** Settings is a utility route, never its own return destination. */
export function settingsExitRoute(previous:string):string{
 return !previous||previous==='settings'?'home':previous;
}
export function settingsEntryReturn(origin:string,previous:string):string{
 // 'saves' is a utility leaf opened from settings; returning to it would ping-pong.
 if(origin==='settings'||origin==='saves')return settingsExitRoute(previous);
 return origin==='pulse'||origin==='needle'?'pause':settingsExitRoute(origin);
}
