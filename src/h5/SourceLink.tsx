import type { ComponentPropsWithoutRef } from 'react';
import { isXiaohongshu } from './channel';

export default function SourceLink({ href, target, rel, ...props }: ComponentPropsWithoutRef<'a'>) {
 return isXiaohongshu ? <a {...props}/> : <a {...props} href={href} target={target} rel={rel}/>;
}
