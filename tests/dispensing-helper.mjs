import * as m from '../qa/test-build/model.js';
import {currentWeighHerb} from '../qa/test-build/dispensing.js';
// Model integration helper: performs the same public actions as the screen.
export function dispense(g){
 g=m.openDispensing(g);
 for(let guard=0;guard<1500&&g.draft.dispensing.stage!=='done';guard++){
  const s=g.draft.dispensing;
  if(s.stage==='weigh'){const id=currentWeighHerb(s);g=m.changeDispensing(g,{type:'measure',grams:s.recipe[id]});g=m.changeDispensing(g,{type:'weigh'});}
  else if(s.stage==='soak'){g=m.changeDispensing(g,s.soak>=6?{type:'heat'}:s.paused?{type:'resume'}:{type:'tick',dt:.5});}
  else if(s.stage==='heat'){
   if(!s.assist)g=m.changeDispensing(g,{type:'assist'});
   else if(s.paused)g=m.changeDispensing(g,{type:'resume'});
   else if(s.brew.boiled&&s.brew.stable>=6)g=m.changeDispensing(g,{type:'filter'});
   else g=m.changeDispensing(g,{type:'tick',dt:.5});
  }else if(s.stage==='filter'){g=m.changeDispensing(g,s.brew.poured<100?{type:'pour',value:100}:{type:'collect'});}
  else if(s.stage==='pack'){g=m.changeDispensing(g,!s.nameChecked?{type:'name'}:!s.labelChecked?{type:'label'}:{type:'pack'});}
 }
 if(g.draft.dispensing.stage!=='done')throw Error('Dispensing helper did not finish');
 return g;
}
