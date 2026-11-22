import test from 'node:test';
import assert from 'node:assert/strict';
import {markAtPoint} from '../qa/test-build/observation.js';

// Previously every saved circle was a button that swallowed pointerdown, so a drag
// starting on its edge never drew a new circle. Drawing now owns the stage, and taps
// are hit-tested against saved boxes instead.
const mark=(id,box)=>({id,assetId:'a',source:'patient',part:'complexion',feature:'面色少华',status:'matched',createdAt:1,box});

test('轻触落在旧圈里仍能点中它，拖动起点则由画布接管',()=>{
 const saved=[mark('m1',{x:.2,y:.2,w:.2,h:.2})];
 const inside=markAtPoint(saved,{x:.3,y:.3});
 assert.equal(inside?.id,'m1');
 // The same start point is still usable for a brand-new drag: nothing blocks it.
 assert.equal(markAtPoint([],{x:.3,y:.3}),undefined);
});

test('圈边与圈角也算命中，避免差一像素就落空',()=>{
 const saved=[mark('m1',{x:.2,y:.2,w:.2,h:.2})];
 for(const p of [{x:.2,y:.3},{x:.4,y:.3},{x:.3,y:.2},{x:.4,y:.4}])assert.equal(markAtPoint(saved,p)?.id,'m1',JSON.stringify(p));
});

test('圈外不误命中，重叠时取最上面一处',()=>{
 const saved=[mark('m1',{x:.1,y:.1,w:.3,h:.3}),mark('m2',{x:.15,y:.15,w:.1,h:.1})];
 assert.equal(markAtPoint(saved,{x:.17,y:.17})?.id,'m2');
 assert.equal(markAtPoint(saved,{x:.05,y:.05}),undefined);
 assert.equal(markAtPoint([],{x:.5,y:.5}),undefined);
});

test('待确认的新圈不算旧标记，可继续叠加观察',()=>{
 const saved=[mark('m1',{x:.1,y:.1,w:.2,h:.2})];
 // The pending circle is not in session.marks, so it must not hijack the next drag.
 assert.equal(markAtPoint(saved,{x:.5,y:.5}),undefined);
});
