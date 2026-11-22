import {useEffect,useRef} from 'react';
import type {PulseClarity,PulseFinding} from './pulse-findings';

type Props={
 caseId:string;
 /** All authored findings for the case. Locked values are never labelled;
  *  the drawing only uses them so the same patient keeps the same waveform. */
 profile:PulseFinding[];
 clarity:PulseClarity;
 reduceMotion:boolean;
};

function hashSeed(value:string){
 let h=2166136261;
 for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619);}
 return h>>>0;
}

function noiseAt(x:number,seed:number){
 const n=Math.sin(x*12.9898+seed*0.001)*43758.5453;
 return n-Math.floor(n);
}

/**
 * A live canvas pulse trace. The trace is seeded from the case and its authored
 * findings, so retrying does not change the patient. Sampling quality only adds
 * visual haze, exactly like the readable/fuzzy clue split on the result page.
 */
export default function PulseWaveform({caseId,profile,clarity,reduceMotion}:Props){
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const profileKey=profile.map(item=>item.id+':'+item.value).join('|');
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas)return;
  const context=canvas.getContext('2d');if(!context)return;
  const map=new Map(profile.map(item=>[item.id,item.value]));
  const seed=hashSeed(caseId+'|'+profileKey);
  const force=map.get('force')==='有力'?1.12:map.get('force')==='弱'?.58:.82;
  const rate=map.get('rate')==='数'?7.2:map.get('rate')==='缓'?4.6:map.get('rate')==='迟'?3.8:5.6;
  const width=map.get('width')==='细'?.58:map.get('width')==='宽'?1.3:.9;
  const tension=map.get('tension')==='紧'?1.35:map.get('tension')==='弦'?1.15:.9;
  const flow=map.get('flow')==='滑'?1:map.get('flow')==='涩'?.45:.75;
  const irregular=map.get('rhythm')==='不齐';
  const position=map.get('position')==='浮'?-1:map.get('position')==='沉'?1:0;
  const clarityRatio=clarity==='clear'?1:clarity==='partial'?.58:.22;
  const still=reduceMotion||(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  let frame=0,disposed=false,widthPx=0,heightPx=0,dpr=1;

  const resize=()=>{
   const rect=canvas.getBoundingClientRect();
   if(!rect.width||!rect.height)return;
   dpr=Math.min(2,window.devicePixelRatio||1);
   widthPx=rect.width;heightPx=rect.height;
   canvas.width=Math.round(widthPx*dpr);canvas.height=Math.round(heightPx*dpr);
   context.setTransform(dpr,0,0,dpr,0,0);
  };

  const draw=(now:number)=>{
   if(disposed||!widthPx||!heightPx)return;
   const w=widthPx,h=heightPx;
   context.clearRect(0,0,w,h);
   const base=h*.56+position*h*.07;
   const amp=h*.31*force;
   const phase=still?0:(now/1000)*.55;
   const interval=6/rate;
   const points:Array<{x:number;y:number}>=[];
   for(let x=0;x<=w;x+=1.5){
    const t=((x/w)*6+phase)%6;
    const local=(t%interval)/interval;
    const jitter=irregular?Math.sin(t*5.3+seed*.001)*.035:0;
    const p=Math.max(0,Math.min(1,local+jitter));
    // A compact pulse: smooth systolic peak, dicrotic shoulder, decay.
    const center=.15+width*.012;
    const sigma=.043*width*(2-tension*.42);
    let value=Math.exp(-Math.pow((p-center)/sigma,2));
    if(flow>.9)value+=.19*Math.exp(-Math.pow((p-.32)/(sigma*1.35),2));
    if(flow<.6)value-=.11*Math.exp(-Math.pow((p-.31)/(sigma*.9),2));
    if(p>.47)value*=Math.max(0,1-(p-.47)/.2);
    value=Math.max(0,value);
    const haze=(1-clarityRatio)*(noiseAt(x,seed)-.5)*amp*.32
      +(1-clarityRatio)*Math.sin(x*.19+now*.004)*amp*.05;
    points.push({x,y:base-value*amp+haze});
   }
   // Paper grid and a faint reference baseline.
   context.save();
   context.strokeStyle='rgba(75,102,82,.16)';context.lineWidth=1;
   for(let y=h*.24;y<h*.88;y+=h*.16){context.beginPath();context.moveTo(0,y);context.lineTo(w,y);context.stroke();}
   context.setLineDash([4,7]);context.strokeStyle='rgba(75,102,82,.24)';
   context.beginPath();context.moveTo(0,base);context.lineTo(w,base);context.stroke();context.restore();

   // Soft fill under the trace.
   context.beginPath();context.moveTo(points[0].x,base);
   for(const point of points)context.lineTo(point.x,point.y);
   context.lineTo(w,base);context.closePath();
   const fill=context.createLinearGradient(0,base-amp,0,base+amp);
   fill.addColorStop(0,'rgba(52,123,92,.20)');fill.addColorStop(1,'rgba(52,123,92,.02)');
   context.fillStyle=fill;context.fill();

   // The pulse itself.
   context.beginPath();context.moveTo(points[0].x,points[0].y);
   for(const point of points)context.lineTo(point.x,point.y);
   const stroke=context.createLinearGradient(0,0,w,0);
   stroke.addColorStop(0,'#2b6b56');stroke.addColorStop(.55,'#397a60');stroke.addColorStop(1,'#6b9273');
   context.strokeStyle=stroke;context.globalAlpha=clarity==='clear'?1:clarity==='partial'?.82:.58;
   context.lineWidth=clarity==='clear'?2.4:clarity==='partial'?2:1.6;
   context.lineJoin='round';context.lineCap='round';context.stroke();
   context.globalAlpha=1;

   // A small moving glint makes the trace visibly alive without a fake beat.
   if(!still){
    const glintX=((phase%6)/6)*w;
    const glintY=points[Math.min(points.length-1,Math.max(0,Math.round(glintX/1.5)))].y;
    context.beginPath();context.arc(glintX,glintY,3.2,0,Math.PI*2);
    context.fillStyle='#d8ecd7';context.fill();
   }
   if(!still&&!disposed)frame=requestAnimationFrame(draw);
  };

  const resizeObserver=new ResizeObserver(()=>{resize();if(still)draw(0);});
  resizeObserver.observe(canvas);
  resize();
  if(still)draw(0);else frame=requestAnimationFrame(draw);
  return()=>{disposed=true;cancelAnimationFrame(frame);resizeObserver.disconnect();};
 },[caseId,profileKey,clarity,reduceMotion]);

 return <canvas ref={canvasRef} className="pulse-wave-canvas" data-clarity={clarity} aria-label="患者脉象动态波形示意，仅作游戏线索，不是医学测量"/>
}
