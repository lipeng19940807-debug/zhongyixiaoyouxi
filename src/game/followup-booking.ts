/** UI dates use game days, not the device clock. Keep parsing distinct from draft persistence. */
export const bookingDate=(day:number)=>'第'+(Math.floor((day-1)/30)+1)+'月'+((day-1)%30+1)+'日';
export function bookingSelection(value:string,today:number){
 const days=/^\d+$/.test(value)?Number(value):NaN,valid=Number.isSafeInteger(days)&&days>=7&&days<=30;
 return {days,valid,dueDay:valid?today+days:NaN};
}
