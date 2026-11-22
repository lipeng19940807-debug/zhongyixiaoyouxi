import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BOOKS} from '../src/game/content.ts';
import {libraryProgress,libraryShelf,shelfPageForBook} from '../src/game/library-discovery.ts';

test('真实目录为十册三十节，所有研读节均有导读、理解题、有效答案和知识节点',()=>{
 const shelf=libraryShelf(BOOKS,0);
 assert.equal(shelf.totalBooks,10);assert.equal(shelf.totalUnits,30);assert.equal(shelf.pageCount,4);
 assert.equal(new Set(BOOKS.map(book=>book.id)).size,10);
 for(const book of BOOKS)for(const unit of book.units){
  assert.ok(unit.title&&unit.guide&&unit.question&&unit.node,book.id);
  assert.ok(unit.options.length>=2&&unit.options.every(Boolean));
  assert.ok(Number.isInteger(unit.correct)&&unit.correct>=0&&unit.correct<unit.options.length);
 }
});
test('四页逐册可达，第二页可发现温病、金鉴与衷中参西，第三页含千金要方',()=>{
 const pages=[0,1,2,3].map(page=>libraryShelf(BOOKS,page));
 assert.deepEqual(pages.map(page=>[page.first,page.last]),[[1,3],[4,6],[7,9],[10,10]]);
 assert.deepEqual(pages.flatMap(page=>page.books.map(book=>book.id)),BOOKS.map(book=>book.id));
 assert.deepEqual(pages[0].nextBooks.map(book=>book.id),['wenbing','jinjian','zhongcan']);
 assert.deepEqual(pages[1].books.map(book=>book.id),['wenbing','jinjian','zhongcan']);
 assert.equal(pages[2].books[0].id,'qianjin');assert.equal(pages[3].books[0].id,'yian');
 assert.equal(pages[3].nextBooks.length,0);
});
test('从目录选任一册都会定位到对应书架，连续越界翻页被限制在真实范围',()=>{
 for(const book of BOOKS)assert.ok(libraryShelf(BOOKS,shelfPageForBook(BOOKS,book.id)).books.some(row=>row.id===book.id));
 assert.equal(shelfPageForBook(BOOKS,'missing'),0);
 for(const requested of [-9,-1,NaN,Infinity])assert.equal(libraryShelf(BOOKS,requested).page,0);
 assert.equal(libraryShelf(BOOKS,99).page,3);assert.equal(libraryShelf(BOOKS,1.9).page,1);
 const empty=libraryShelf([],4);assert.equal(empty.first,0);assert.equal(empty.last,0);assert.deepEqual(empty.books,[]);
});
test('完成度只计真实章节、忽略重复与其他册，最后一节完成后回顾第一节',()=>{
 const book=BOOKS[0];
 assert.deepEqual(libraryProgress(book,[]),{done:0,total:3,next:0,complete:false});
 assert.deepEqual(libraryProgress(book,['neijing-0','neijing-0','neijing-99','shanghan-1']),{done:1,total:3,next:1,complete:false});
 assert.deepEqual(libraryProgress(book,['neijing-2','neijing-0']),{done:2,total:3,next:1,complete:false});
 assert.deepEqual(libraryProgress(book,['neijing-0','neijing-1','neijing-2']),{done:3,total:3,next:0,complete:true});
});
test('浏览目录不修改内容或研读记录',()=>{
 const before=JSON.stringify(BOOKS),readUnits=['neijing-0'],readBefore=[...readUnits];
 for(let i=0;i<8;i++)for(const book of libraryShelf(BOOKS,i).books)libraryProgress(book,readUnits);
 assert.equal(JSON.stringify(BOOKS),before);assert.deepEqual(readUnits,readBefore);
});
test('来源缺口如实保留，不把通用原创医案册当作未经核实的著作',()=>{
 assert.deepEqual(BOOKS.filter(book=>!book.sources?.length).map(book=>book.id),['shanghan','jiayi','bencao','yian']);
 assert.ok(BOOKS.every(book=>!book.title.includes('思问')));
});
test('目录入口在书架之前且明确范围，弹窗使用焦点与关闭管理',()=>{
 const source=readFileSync(new URL('../src/game/StudyRoom.tsx',import.meta.url),'utf8');
 assert.ok(source.indexOf('library-overview')<source.indexOf('physical-books'));
 assert.match(source,/原创白话研读 · 不是古籍全文/);
 assert.match(source,/当前 \{shelf.first\}–\{shelf.last\} 册/);
 assert.match(source,/<Dialog.Root open=\{catalog\}/);assert.match(source,/<Dialog.Title>/);assert.match(source,/<Dialog.Description/);
 assert.match(source,/onCloseAutoFocus=/);assert.match(source,/catalogOpener.current\?\?directoryButton.current/);
 assert.match(source,/targetShelf.books\[0\].id/);
 assert.match(source,/onRoute\('read',\{selectedBook:book.id,unitIndex:0,practice:'none'\}\)/);
});
test('新样式仅作用书房，翻页和目录具备手机触区、弹窗滚动和短屏约束',()=>{
 const css=readFileSync(new URL('../src/library-discovery.css',import.meta.url),'utf8');
 assert.match(css,/\.study-room\.library-discovery\{min-height:0;height:100%/);
 assert.match(css,/\.library-discovery \.shelf-pagination button\{[^}]*min-height:46px/);
 assert.match(css,/\.library-catalog-list\{[^}]*overflow-y:auto/);
 assert.match(css,/\.library-catalog-sheet\{[^}]*max-height:100%/);
 assert.doesNotMatch(css,/\.followup-review|\.care-|\.treatment-/);
});
