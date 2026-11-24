import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreSave,SAVE_KEY} from '../qa/test-build/model.js';

const oldSave=(settings)=>{const g=createGame();g.settings=settings;return JSON.stringify(g);};

test('a new clinic starts with background music and effects switched on',()=>{
 const s=createGame().settings;
 assert.equal(s.music,true);
 assert.equal(s.sfx,true);
 assert.equal(s.sound,true);
});

test('old single-switch saves open both audio channels and stay playable',()=>{
 const old=oldSave({sound:false,largeText:100,pulseAssist:false,needleAssist:false,reduceMotion:false});
 const restored=restoreSave(old);
 assert.ok(restored,'old save must still restore');
 assert.equal(restored.settings.music,true);
 assert.equal(restored.settings.sfx,true);
 assert.equal(restored.settings.sound,true);
 assert.equal(restored.settings.largeText,100);
 assert.equal(restored.settings.reduceMotion,false);
});

test('audio choices survive a save round trip and the legacy flag follows them',()=>{
 const g=createGame();
 g.settings={...g.settings,music:false,sfx:true,sound:true};
 const restored=restoreSave(JSON.stringify(g));
 assert.ok(restored);
 assert.deepEqual(restored.settings,{...g.settings,sound:true});

 const allOff=createGame();
 allOff.settings={...allOff.settings,music:false,sfx:false,sound:false};
 const muted=restoreSave(JSON.stringify(allOff));
 assert.ok(muted);
 assert.equal(muted.settings.music,false);
 assert.equal(muted.settings.sfx,false);
 assert.equal(muted.settings.sound,false);
});

test('a stale combined flag cannot hide an enabled channel',()=>{
 const g=createGame();
 g.settings={...g.settings,music:true,sfx:false,sound:false};
 const restored=restoreSave(JSON.stringify(g));
 assert.ok(restored);
 assert.equal(restored.settings.sound,true);
 assert.equal(g.settings.largeText,100);
 assert.equal(typeof SAVE_KEY,'string');
});
