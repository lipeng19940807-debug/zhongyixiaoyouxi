import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {MATERIALS,HERB_IDS,FORMULAS,EXPANDED_HERBS,BOOKS,MASTERS} from '../qa/test-build/content.js';
import {MATERIAL_ART,FORMULA_ART,BOOK_ART,MASTER_ART,materialArt} from '../qa/test-build/catalog-art.js';
import {catalogArtInventory} from '../scripts/catalog-art-inventory.mjs';
test('药柜保留已核对图，新增待配图的条目可见且不会复用其他药味图片',()=>{
 const expanded=new Set(EXPANDED_HERBS.map(([id])=>id));
 const original=MATERIALS.filter(m=>!expanded.has(m.id));
 assert.equal(original.length,24);
 assert.equal(expanded.size,47);
 assert.equal(new Set(Object.values(MATERIAL_ART)).size,Object.keys(MATERIAL_ART).length);
 for(const m of original)assert.ok(materialArt(m.id),m.id);
 for(const file of Object.values(MATERIAL_ART)){
  const b=readFileSync(new URL('../public/assets/game/'+file,import.meta.url));
  assert.equal(b.subarray(8,12).toString(),'WEBP');
 }
 assert.equal(materialArt('unknown-id'),undefined);
 assert.equal(materialArt('toString'),undefined);
});
test('方剂组合只展示本方药味，方名、药材库存和图片索引一致',()=>{
 for(const f of FORMULAS){
  const pictures=FORMULA_ART[f.id];
  assert.ok(pictures.length>=2&&pictures.length<=3);
  assert.ok(pictures.every(h=>Object.hasOwn(f.recipe,h)));
  for(const h of Object.keys(f.recipe))assert.ok(HERB_IDS.includes(h),h);
 }
 assert.ok(FORMULA_ART.C.includes('chuanxiong'));
 assert.ok(FORMULA_ART.baohe.includes('shanzha'));
});
test('10册经典封面固定按书ID对应，6位名医的两种画面都有可加载资产',()=>{assert.deepEqual(Object.keys(BOOK_ART).sort(),BOOKS.map(b=>b.id).sort());assert.deepEqual(Object.keys(MASTER_ART).sort(),MASTERS.map(m=>m.id).sort());for(const f of [...Object.values(BOOK_ART),...Object.values(MASTER_ART).flatMap(m=>[m.portrait,m.standing])]){const b=readFileSync(new URL('../public/assets/game/'+f,import.meta.url));assert.equal(b.subarray(8,12).toString(),'WEBP');}});
test('各阶段初诊、复诊、旧版观察留档的图可加载，药柜待配图名单可核对',()=>{
 const rows=catalogArtInventory();
 assert.equal(rows.filter(r=>r.group==='clinical-patients').length,56);
 for(const r of rows){
  assert.ok(r.files.length||r.pending?.length,r.id);
  for(const id of r.pending??[])assert.ok(EXPANDED_HERBS.some(([herb])=>herb===id)&&!materialArt(id),id);
  for(const f of r.files){
   assert.equal(typeof f,'string',r.id);
   assert.ok(readFileSync(new URL('../public/assets/game/'+f,import.meta.url)).length>1000,f);
  }
 }
});
