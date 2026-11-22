import type {StudyBook} from './content';

export const SHELF_PAGE_SIZE = 3;
export function shelfPageForBook(books:StudyBook[], id:string) {
  return Math.floor(Math.max(0, books.findIndex(book => book.id === id)) / SHELF_PAGE_SIZE);
}
/** Presentation only: browsing never purchases a book, unlocks a chapter or changes a save. */
export function libraryShelf(books:StudyBook[], requestedPage:number) {
  const pageCount = Math.max(1, Math.ceil(books.length / SHELF_PAGE_SIZE));
  const page = Math.max(0, Math.min(pageCount - 1, Number.isFinite(requestedPage) ? Math.trunc(requestedPage) : 0));
  const start = page * SHELF_PAGE_SIZE;
  return {
    page, pageCount,
    first: books.length ? start + 1 : 0,
    last: Math.min(start + SHELF_PAGE_SIZE, books.length),
    books: books.slice(start, start + SHELF_PAGE_SIZE),
    nextBooks: books.slice(start + SHELF_PAGE_SIZE, start + SHELF_PAGE_SIZE * 2),
    totalBooks: books.length,
    totalUnits: books.reduce((sum, book) => sum + book.units.length, 0),
  };
}
export function libraryProgress(book:StudyBook, readUnits:string[]) {
  const done = book.units.filter((_, index) => readUnits.includes(book.id + '-' + index)).length;
  const firstUnread = book.units.findIndex((_, index) => !readUnits.includes(book.id + '-' + index));
  return {done, total:book.units.length, next:Math.max(0, firstUnread), complete:firstUnread < 0};
}
