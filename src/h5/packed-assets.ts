import { isXiaohongshu } from './channel';

type AtlasEntry = [sheet: string, x: number, y: number, width: number, height: number];
const sheets = new Map<string, Promise<HTMLImageElement>>();
const crops = new Map<string, Promise<string>>();
const failedImage = 'data:image/png;base64,invalid';

function remember<T>(cache: Map<string, T>, key: string, value: T, limit: number) {
 cache.delete(key);
 cache.set(key, value);
 if (cache.size > limit) {
  const oldest = cache.keys().next().value;
  if (oldest !== undefined) cache.delete(oldest);
 }
}

function openSheet(key: string): Promise<HTMLImageElement> {
 const existing = sheets.get(key);
 if (existing) {
  remember(sheets, key, existing, 2);
  return existing;
 }
 const pending = new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('图集加载失败'));
  image.src = new URL(key, document.baseURI).href;
 });
 remember(sheets, key, pending, 2);
 void pending.catch(() => { if (sheets.get(key) === pending) sheets.delete(key); });
 return pending;
}

function findPackedAsset(source: string): [string, AtlasEntry] | undefined {
 if (!isXiaohongshu) return;
 const atlas = (window as Window & { tcmImageAtlas?: Record<string, AtlasEntry> }).tcmImageAtlas;
 const key = source.split(/[?#]/, 1)[0].match(/(?:^|\/)assets\/game\/(.*)$/)?.[1];
 const entry = key && atlas?.[key];
 if (key && entry) return [key, entry];
}

export const isPackedImage = (source: string) => findPackedAsset(source) !== undefined;

/** Returns a resolved image only for entries that were moved into a channel atlas. */
export function packedAsset(source: string): Promise<string> | undefined {
 const packed = findPackedAsset(source);
 if (!packed) return;
 const [key, entry] = packed;
 const existing = crops.get(key);
 if (existing) {
  remember(crops, key, existing, 32);
  return existing;
 }
 const [sheet, x, y, width, height] = entry;
 const pending = openSheet(sheet).then(image => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const painter = canvas.getContext('2d');
  if (!painter) throw new Error('图像暂不可用');
  painter.drawImage(image, x, y, width, height, 0, 0, width, height);
  // This is a small runtime crop of a local image, not an embedded source asset.
  return canvas.toDataURL('image/webp', 0.86);
 }).catch(() => {
  if (crops.get(key) === pending) crops.delete(key);
  return failedImage;
 });
 remember(crops, key, pending, 32);
 return pending;
}
