import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {settingsEntryReturn,settingsExitRoute} from '../src/game/settings-navigation.ts';
test('repeated settings entry cannot replace prior destination with itself',()=>{for(const origin of ['home','master','visit','queue','title','pause']){let target=settingsEntryReturn(origin,'home');for(let i=0;i<20;i++)target=settingsEntryReturn('settings',target);assert.equal(settingsExitRoute(target),origin);}});
test('live operations return through pause and corrupted destination has safe exit',()=>{for(const origin of ['pulse','needle'])assert.equal(settingsEntryReturn(origin,'home'),'pause');for(const invalid of ['','settings'])assert.equal(settingsExitRoute(invalid),'home');});
test('header and footer use same safe exit and entry guard is centralized',()=>{const src=readFileSync('src/Prototype.tsx','utf8');assert.match(src,/function settings\(\)\{go\('settings'\);\}/);assert.match(src,/if\(from.route==='settings'\)return/);assert.equal((src.match(/go\(settingsExitRoute\(settingsReturn.current\)\)/g)||[]).length,2);});
test('settings opened from the saves utility screen does not loop back to saves',()=>{const target=settingsEntryReturn('saves','home');assert.equal(settingsExitRoute(target),'home');assert.equal(settingsExitRoute(settingsEntryReturn('settings',target)),'home');});
