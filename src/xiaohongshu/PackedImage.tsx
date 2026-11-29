import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { isPackedImage, packedAsset } from '../h5/packed-assets';

export default forwardRef<HTMLImageElement, ComponentPropsWithoutRef<'img'>>(function PackedImage({ src, loading, ...props }, forwardedRef) {
 const node = useRef<HTMLImageElement>(null);
 useImperativeHandle(forwardedRef, () => node.current!, []);
 const useAtlas = typeof src === 'string' && isPackedImage(src);
 const [resolved, setResolved] = useState<{ original: string; src: string }>();
 useEffect(() => {
  if (!useAtlas || !src) return;
  let active = true;
  const load = () => void packedAsset(src)?.then(path => { if (active) setResolved({ original: src, src: path }); });
  let observer: IntersectionObserver | undefined;
  if (loading === 'lazy' && node.current && typeof IntersectionObserver === 'function') {
   observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer?.disconnect();
    load();
   }, { rootMargin: '160px' });
   observer.observe(node.current);
  } else load();
  return () => { active = false; observer?.disconnect(); };
 }, [src, loading, useAtlas]);
 return <img {...props} loading={loading} ref={node} src={useAtlas ? resolved?.original === src ? resolved?.src : undefined : src}/>;
});
