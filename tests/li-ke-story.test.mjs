import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync,statSync} from 'node:fs';
const story=readFileSync('src/game/li-ke-story.ts','utf8'),view=readFileSync('src/game/DoctorComicReader.tsx','utf8'),lobby=readFileSync('src/game/DreamLobby.tsx','utf8');
test('Li Ke retains twelve approved pages and novel framing',()=>{assert.equal((story.match(/alt:'/g)||[]).length,12);assert.match(story,/中医许阳/);assert.match(story,/第85—86章/);assert.match(story,/非真实医案复现/)});
test('Li Ke has no actionable dose or preparation instructions',()=>{assert.doesNotMatch(story,/\d+\s*(克|毫升)|先煎|久煎|随煎随喂/);assert.match(story,/附子有毒/);assert.match(story,/急诊/)});
test('shared reader opens a saved page directly and completes through the read-end boundary',()=>{
 assert.doesNotMatch(view,/COMIC_INTERACTIONS|COMIC_MEMENTOS|setEnded|collected:true|onStudy|setAuto/);
 assert.match(view,/initial.progress.page/);
 assert.match(view,/comic-reading-end/);
 assert.match(view,/onComplete/);
 assert.match(view,/onFinished/);
});
test('lobby navigation only switches portraits and enters the selected eligible story',()=>{
 assert.match(lobby,/DOCTOR_COMICS\[index\]/);
 assert.match(lobby,/if\(!open\|\|crossing\)return/);
 assert.match(lobby,/setStoryOpen\(id\)/);
 assert.match(lobby,/storyAccess\(game,displayed.id,progress\)/);
 assert.match(lobby,/上.位名医/);
 assert.doesNotMatch(lobby,/TEACHERS|onTrial|onStart|onResume|lessonVirtueCost|monthlyAvailable|COMIC_MEMENTOS/);
});
test('Li Ke 12 individual images and originals are intact, under 6 MB',()=>{let total=0;for(let n=1;n<=12;n++){let name='page-'+String(n).padStart(2,'0');assert.ok(existsSync('art-source/li-ke-comic12/'+name+'.png'));let path='public/assets/game/li-ke-comic12/'+name+'.webp';assert.ok(existsSync(path));total+=statSync(path).size;}assert.ok(total<6*1024*1024)});
