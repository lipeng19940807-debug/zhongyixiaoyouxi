import MaterialArt from './MaterialArt';
import {FORMULA_ART,materialArt} from './catalog-art';
import type {ReactNode,CSSProperties} from 'react';
import {ArrowLeft,ArrowRight} from '@phosphor-icons/react';
import GameImage from './GameImage';
import '../care-loop.css';
export const careArt=import.meta.env.BASE_URL+'assets/game/light3d/';
export function CareScene({title,subtitle,onBack,mail=false,variant,children}:{title:string;subtitle:string;onBack:()=>void;mail?:boolean;variant?:'settlement';children:ReactNode}){return <section className={'care-scene'+(mail?' care-mail-scene':'')+(variant==='settlement'?' care-settlement-scene':'')} style={{'--care-paper':`url("${new URL(careArt+'care-paper-v1.webp',document.baseURI)}")`,'--care-plaque':`url("${new URL(careArt+'title-plaque-v1.webp',document.baseURI)}")`,'--care-button':`url("${new URL(careArt+'care-button-v1.webp',document.baseURI)}")`} as CSSProperties}>
 <GameImage className="care-backdrop" src={careArt+(mail?'care-mail-counter-v1.webp':'care-counter-v1.webp')} alt={mail?'医师在诊所读患者来信':'医师在暖木药房写下处方'} backdrop/>
 <header className="care-header"><button aria-label="返回" onClick={onBack}><ArrowLeft size={26}/></button><div><h1>{title}</h1><p>{subtitle}</p></div></header>{variant!=='settlement'&&<div className="care-scene-gap" aria-hidden="true"/>}{children}</section>;}
export function CareAction({children,onClick,disabled=false,quiet=false}:{children:ReactNode;onClick:()=>void;disabled?:boolean;quiet?:boolean}){return <button className={quiet?'care-quiet':'care-primary'} onClick={onClick} disabled={disabled}>{children}{!quiet&&<ArrowRight size={23}/>}</button>;}
export function HerbArt({id}:{id:string}){return <MaterialArt id={id} className="care-herb-art" decorative/>;}

export function FormulaArt({id,recipe}:{id:string;recipe:Record<string,number>|Partial<Record<string,number>>}){const herbs=(FORMULA_ART[id]??Object.keys(recipe).filter(h=>materialArt(h)).slice(0,3));return <span className="formula-option-art" data-herb-count={herbs.length} aria-hidden="true">{herbs.map(h=><MaterialArt id={h} className="formula-option-herb" decorative key={h}/>)}</span>;}
