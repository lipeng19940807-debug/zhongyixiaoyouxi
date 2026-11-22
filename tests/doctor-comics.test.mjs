import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync,statSync} from 'node:fs';
const manifest=JSON.parse(readFileSync('art-source/doctors-manifest.json','utf8'));
const data=readFileSync('src/game/doctor-comics.ts','utf8'),reader=readFileSync('src/game/DoctorComicReader.tsx','utf8'),lobby=readFileSync('src/game/DreamLobby.tsx','utf8');
test('six delivered manifests are unique and ordered twelve pages',()=>{assert.equal(manifest.doctors.length,6);const ids=new Set();for(const d of manifest.doctors){assert.equal(d.pages.length,12);d.pages.forEach((p,i)=>{assert.equal(p.page,i+1);assert.ok(!ids.has(p.library_file_id));ids.add(p.library_file_id);});}assert.equal(ids.size,72)});
test('every doctor has metadata and all optimized assets',()=>{let size=0;for(const d of manifest.doctors){assert.ok(data.includes(d.doctor));assert.ok(data.includes(d.title));assert.ok(data.includes(d.documented_basis));assert.ok(data.includes(d.adaptation_boundary));for(let n=1;n<=12;n++){let path='public/assets/game/'+d.doctor_id+'-comic12/page-'+String(n).padStart(2,'0')+'.webp';assert.ok(existsSync(path),path);size+=statSync(path).size;}}assert.ok(size<35*1024*1024);});
test('gallery mounts one portrait, no batch comic pages',()=>{assert.match(lobby,/DOCTOR_COMICS\[index\]/);assert.match(lobby,/activeComic.id/);assert.equal((lobby.match(/<img/g)||[]).length,1);assert.doesNotMatch(lobby,/\.pages\.map/)});
test('reader retains adjacent decoded images only and does not write clinic saves',()=>{
 const loader=readFileSync('src/game/comic-page-loader.ts','utf8');
 assert.match(loader,/new Image\(\)/);assert.match(loader,/Math\.abs\(key-index\)>1/);
 assert.match(loader,/\[index\+1,index-1\]/);assert.match(loader,/await image.decode\(\)/);
 assert.match(loader,/comicPageUrl\(dir,0\),false,'low'/);
 assert.match(reader,/adjacent\.keep\(page/);assert.match(reader,/story.assetDirectory/);
 assert.match(reader,/story.sources\?\.map/);assert.doesNotMatch(reader,/completeLesson|saveGame|>放大</);
});
