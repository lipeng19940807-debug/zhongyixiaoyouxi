import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import * as content from '../src/game/content.ts';

const root = new URL('../', import.meta.url);
async function verifyJPEG(file) {
  const bytes = await readFile(new URL('public/assets/game/' + file, root));
  assert.ok(bytes.length > 1000, file + ' is empty or truncated');
  assert.equal(bytes.subarray(0, 3).toString('hex'), 'ffd8ff', file + ' is not a JPEG');
}

test('每个病例和常规复诊的人物引用都存在，防止PNG转JPG后的悬空引用', async () => {
  const cases = [...content.CASES, content.routineCase(2), content.routineCase(40)];
  for (const c of cases) await verifyJPEG(c.portrait);
});
test('每位名医的动态图片引用都存在', async () => {
  for (const m of content.MASTERS) await verifyJPEG('master-' + m.id + '.jpg');
});
test('游戏各组件引用的图片文件存在且格式正确', async () => {
  const paths = ['src/Prototype.tsx','src/prototype.css','src/consultation.css','src/game/content.ts','src/game/observation.ts','src/game/dream.ts','src/game/DreamSchool.tsx','src/game/DialogueGame.tsx','src/game/Consultation.tsx','src/game/PulseGame.tsx','src/game/TreatmentPlan.tsx'];
  const references = new Set();
  for (const file of paths) {
    const code = await readFile(new URL(file, root), 'utf8');
    for (const match of code.matchAll(/(?:file=|portrait:|file:|scene:|ART\s*\+\s*|url\(["']?)(?:["'])([\w/-]+\.(?:png|jpg|webp))/g)) references.add(match[1]);
  }
  for (const file of ['clinic-scene.jpg','copper-map.jpg']) assert.ok(references.has(file), file);
  for (const file of references) {
    // PulseGame uses a different ART base; infer its subdirectory for its six assets.
    const pulse = ['paper-background.webp','wrist-banner.webp','note-orb.webp','note-hold.webp','touch-pad.webp','finish-button.webp'];
    const dream = ['brewing-scene.png','brewing-cold.png','brewing-simmer.png','copper-leg.png','teaching-banner.png','pulse-teacher.png'];
    const actual = pulse.includes(file) ? 'pulse/' + file : dream.includes(file) ? 'dream/' + file : file;
    const bytes = await readFile(new URL('public/assets/game/' + actual, root));
    assert.ok(bytes.length > 1000, actual);
    if(actual.endsWith('.jpg')) assert.equal(bytes.subarray(0,3).toString('hex'),'ffd8ff',actual);
    if(actual.endsWith('.png')) assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a',actual);
    if(actual.endsWith('.webp')) assert.equal(bytes.subarray(8,12).toString(),'WEBP',actual);
  }
});
test('资源目录的18张图片均有实际JPEG内容', async () => {
  const files = (await readdir(new URL('public/assets/game/', root))).filter(f => f.endsWith('.jpg'));
  assert.equal(files.length, 18);
  await Promise.all(files.map(verifyJPEG));
});


test('宣纸诊脉的六张独立素材均为真实WebP，避免计时页面缺图', async () => {
  const files = ['paper-background','wrist-banner','note-orb','note-hold','touch-pad','finish-button'];
  for (const file of files) {
    const bytes = await readFile(new URL('public/assets/game/pulse/' + file + '.webp', root));
    assert.equal(bytes.subarray(0, 4).toString(), 'RIFF');
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
    assert.ok(bytes.length > 1000);
  }
});


test('梦境技能的六张独立场景与冷热状态图片完整', async () => {
 for(const name of ['brewing-scene','brewing-cold','brewing-simmer','copper-leg','teaching-banner','pulse-teacher']){
  const bytes=await readFile(new URL('public/assets/game/dream/'+name+'.png',root));
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.ok(bytes.length>10000);
 }
});

test('新增病例对应人物和舌象均为真实图像，不引用他人舌象',async()=>{
 const {CLINICAL_CASES}=await import('../qa/test-build/clinical.js');
 const {clinicalTongue}=await import('../qa/test-build/observation.js');
 for(const c of CLINICAL_CASES){
  for(const file of [c.info.portrait,clinicalTongue(c.id).file]){
   const bytes=await readFile(new URL('public/assets/game/'+file,root));
   assert.ok(bytes.length>10000,file);
   if(file.endsWith('.png')){assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a',file);assert.ok(bytes.readUInt32BE(16)>500);assert.ok(bytes.readUInt32BE(20)>500);}
   else if(file.endsWith('.webp')){assert.equal(bytes.subarray(0,4).toString(),'RIFF',file);assert.equal(bytes.subarray(8,12).toString(),'WEBP',file);}
   else assert.equal(bytes.subarray(0,3).toString('hex'),'ffd8ff',file);
  }
  assert.ok(clinicalTongue(c.id).id.includes(c.id));
 }
 const {clinicalTongue:asset}=await import('../qa/test-build/observation.js');
 assert.notEqual(asset('clinic-food').file,asset('clinic-qinghe').file);
 assert.notEqual(asset('clinic-yin').file,asset('clinic-qinghe').file);
 assert.equal(new Set(CLINICAL_CASES.map(c=>c.info.portrait)).size,CLINICAL_CASES.length);
 assert.equal(asset('follow-clinic-qinghe-1-improved').file,'observation-v2/observe-tongue-pink-thin-moist-v2.webp');
 assert.equal(asset('follow-clinic-food-1-unchanged').file,asset('clinic-food').file);
});

test('六位名医的全身与小传素材均为独立可解码WebP引用',async()=>{for(const m of content.MASTERS){for(const suffix of ['v1','standing-v1']){const file='light3d/master-'+m.id+'-'+suffix+'.webp',b=await readFile(new URL('public/assets/game/'+file,root));assert.equal(b.subarray(0,4).toString(),'RIFF',file);assert.equal(b.subarray(8,12).toString(),'WEBP',file);assert.ok(b.length>10000,file);}}});
