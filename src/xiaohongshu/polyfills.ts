// Runtime APIs that the transpiler cannot lower for Chrome 61.
if (!Object.fromEntries) {
 Object.fromEntries = (entries: Iterable<readonly [PropertyKey, unknown]>) => {
  const result = {};
  for (const [key, value] of entries) {
   Object.defineProperty(result, key, { value, enumerable: true, writable: true, configurable: true });
  }
  return result;
 };
}
if (!Object.hasOwn) Object.hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', {
 configurable: true, writable: true, value(this: unknown[], position: number) {
  const index = Math.trunc(position) || 0;
  const fromStart = index >= 0 ? index : this.length + index;
  return fromStart >= 0 && fromStart < this.length ? this[fromStart] : undefined;
 },
});
if (!Array.prototype.flatMap) Object.defineProperty(Array.prototype, 'flatMap', {
 configurable: true, writable: true, value(this: unknown[], callback: (item: unknown, index: number, array: unknown[]) => unknown, receiver?: unknown) {
  const result: unknown[] = [];
  this.forEach((item, index) => {
   const value = callback.call(receiver, item, index, this);
   if (Array.isArray(value)) value.forEach(entry => result.push(entry));
   else result.push(value);
  });
  return result;
 },
});
if (!String.prototype.trimStart) String.prototype.trimStart = function () { return this.replace(/^\s+/, ''); };
if (!String.prototype.trimEnd) String.prototype.trimEnd = function () { return this.replace(/\s+$/, ''); };
if (typeof window.structuredClone !== 'function') {
 const clone = <T,>(data: T, seen = new Map<object, unknown>()): T => {
  if (!data || typeof data !== 'object') return data;
  if (seen.has(data)) return seen.get(data) as T;
  // Game-state callers clone JSON-shaped records and arrays, including optional fields.
  const copy: Record<string, unknown> = Array.isArray(data) ? new Array(data.length) as unknown as Record<string, unknown> : {};
  seen.set(data, copy);
  for (const key of Object.keys(data)) {
   Object.defineProperty(copy, key, { value: clone((data as Record<string, unknown>)[key], seen), enumerable: true, writable: true, configurable: true });
  }
  return copy as T;
 };
 window.structuredClone = data => clone(data);
}
if (typeof window.crypto.randomUUID !== 'function') {
 window.crypto.randomUUID = () => {
  const bytes = window.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}` as ReturnType<Crypto['randomUUID']>;
 };
}
if (typeof window.ResizeObserver !== 'function') {
 window.ResizeObserver = class {
  private sizes = new Map<Element, string>();
  private frame = 0;
  private notify: ResizeObserverCallback;
  constructor(notify: ResizeObserverCallback) { this.notify = notify; }
  private measure = () => {
   const changed = [];
   for (const [target, previous] of this.sizes) {
    const rect = target.getBoundingClientRect();
    const size = `${rect.width}:${rect.height}`;
    if (size === previous) continue;
    this.sizes.set(target, size);
    changed.push({ target, contentRect: rect, borderBoxSize: [], contentBoxSize: [], devicePixelContentBoxSize: [] });
   }
   if (changed.length) this.notify(changed, this);
   this.frame = this.sizes.size ? window.requestAnimationFrame(this.measure) : 0;
  };
  observe(target: Element) {
   this.sizes.set(target, '');
   if (!this.frame) this.frame = window.requestAnimationFrame(this.measure);
  }
  unobserve(target: Element) { this.sizes.delete(target); }
  disconnect() { this.sizes.clear(); window.cancelAnimationFrame(this.frame); this.frame = 0; }
 };
}
