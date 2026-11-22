import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as old from '../../../trial-day20-candidate-20261120/qa/test-build/model.js';
const r='qa/queue-count';
const base=fs.readFileSync('qa/story-expansion/old-day5.json','utf8');
let g=old.restoreSave(base);
while(g.day<20){const n=old.closePeriod(g);assert.equal(n.day,g.day+1);g=n;}
const original=['story-zhou-lan','story-lin-xiaokui','story-chen-ahe'];
for(const id of original.slice(0,2)){
 g=old.startPlayableCase(g,id);g=old.advanceStoryClinic(g,{type:'answer',index:0,choice:0});g=old.parkVisit(g);
}
g=old.startPlayableCase(g,'story-xu-zhao');
for(let i=0;i<4;i++){
 g=old.advanceStoryClinic(g,{type:'answer',index:i,choice:i%3});g=old.advanceStoryClinic(g,{type:'next'});
}
g=old.advanceStoryClinic(g,{type:'next'});
g=old.advanceStoryClinic(g,{type:'decision',index:0});g=old.advanceStoryClinic(g,{type:'submit'});
assert.equal(g.visits.at(-1).caseId,'story-xu-zhao');
g=old.startPlayableCase(g,original[2]);g=old.advanceStoryClinic(g,{type:'answer',index:0,choice:0});
const s=old.navigate(g,'home');
assert.ok(old.validateSave(s));assert.equal(s.draft.caseId,original[2]);
fs.writeFileSync(r+'/old-d20-draft-and-parked.json',JSON.stringify(s));
