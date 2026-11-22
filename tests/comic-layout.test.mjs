import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css=readFileSync('src/li-ke-story.css','utf8');
const reader=readFileSync('src/game/DoctorComicReader.tsx','utf8');

test('comic reader image sizes to natural 2:3 ratio without bottom blank gap',()=>{
 assert.match(css,/\.clinic-app \.comic-direct-reader \.comic-swipe-surface img\{[^}]*height:auto/);
 assert.match(css,/\.comic-direct-reader \.like-comic\{[^}]*background:transparent/);
 assert.doesNotMatch(css,/--comic-page-height|100dvh - 155px/);
 assert.doesNotMatch(reader,/--comic-page-height/);
});
