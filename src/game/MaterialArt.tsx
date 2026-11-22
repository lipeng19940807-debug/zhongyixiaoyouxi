import GameImage from './GameImage';
import {Leaf} from '@phosphor-icons/react';
import {materialArt,MATERIAL_LABELS} from './catalog-art';
/** The same asset follows an ingredient across prescription, additions and purchasing. */
export default function MaterialArt({id,className='',decorative=false}:{id:string;className?:string;decorative?:boolean}){
 const file=materialArt(id);
 if(file)return <GameImage className={className} src={import.meta.env.BASE_URL+'assets/game/'+file} alt={decorative?'':MATERIAL_LABELS[id]} compact retryable={false}/>;
 if(!Object.hasOwn(MATERIAL_LABELS,id))return null;
 return <span className={'game-media material-art-pending '+className} title="待配图" aria-hidden={decorative||undefined} aria-label={decorative?undefined:'待配图'}><Leaf size={20} aria-hidden="true"/></span>;
}
