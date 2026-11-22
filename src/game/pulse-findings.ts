/**
 * Presentation-only projection of the authored case pulse text.
 *
 * It never edits a case's pulse fact, diagnosis, score, or save shape. The
 * mapping is a game readability layer for the result screen: only explicitly
 * authored words are exposed, and sampling quality decides how many of them
 * are legible. Missing dimensions stay unknown.
 */
export type PulseDimensionId='position'|'rate'|'rhythm'|'force'|'length'|'width'|'flow'|'tension';

export type PulseDimension={id:PulseDimensionId;name:string;short:string;order:number};
export const PULSE_DIMENSIONS:PulseDimension[]=[
 {id:'position',name:'脉位',short:'位',order:0},
 {id:'rate',name:'至数',short:'率',order:1},
 {id:'rhythm',name:'节律',short:'律',order:2},
 {id:'force',name:'脉力',short:'力',order:3},
 {id:'length',name:'脉长',short:'长',order:4},
 {id:'width',name:'脉宽',short:'宽',order:5},
 {id:'flow',name:'脉势',short:'流',order:6},
 {id:'tension',name:'张力',short:'紧',order:7},
];

export type PulseFinding={id:PulseDimensionId;name:string;value:string;phrase:string;source:string};
type Rule={id:PulseDimensionId;pattern:RegExp;value:string;phrase:string};
// The order is intentional: specific compounds (有力/细数/浮缓) are represented
// by independent dimension rules, while one dimension never matches twice.
const RULES:Rule[]=[
 {id:'position',pattern:/浮/,value:'浮',phrase:'脉位偏浮'},
 {id:'position',pattern:/沉/,value:'沉',phrase:'脉位偏沉'},
 {id:'rate',pattern:/数/,value:'数',phrase:'至数偏数'},
 {id:'rate',pattern:/迟/,value:'迟',phrase:'至数偏迟'},
 {id:'rate',pattern:/缓/,value:'缓',phrase:'至数偏缓'},
 {id:'rhythm',pattern:/结|代|促|不齐/,value:'不齐',phrase:'节律欠齐'},
 {id:'force',pattern:/有力/,value:'有力',phrase:'脉力偏有力'},
 {id:'force',pattern:/虚|弱/,value:'弱',phrase:'脉力偏弱'},
 {id:'length',pattern:/长/,value:'长',phrase:'脉形偏长'},
 {id:'length',pattern:/短/,value:'短',phrase:'脉形偏短'},
 {id:'width',pattern:/细/,value:'细',phrase:'脉道偏细'},
 {id:'width',pattern:/洪|大/,value:'宽',phrase:'脉道偏宽'},
 {id:'flow',pattern:/滑/,value:'滑',phrase:'脉势偏滑'},
 {id:'flow',pattern:/涩/,value:'涩',phrase:'脉势偏涩'},
 {id:'tension',pattern:/紧/,value:'紧',phrase:'脉势偏紧'},
 {id:'tension',pattern:/弦/,value:'弦',phrase:'脉势偏弦'},
];

/** Uses the authored case text only; no extra clinical inference is added. */
export function authoredPulseFindings(text:string):PulseFinding[]{
 const source=(text??'').replace(/\s+/g,'');
 return RULES.filter(rule=>rule.pattern.test(source))
  .map((rule,index)=>({id:rule.id,name:PULSE_DIMENSIONS.find(d=>d.id===rule.id)!.name,value:rule.value,phrase:rule.phrase,source}))
  .filter((finding,index,all)=>all.findIndex(item=>item.id===finding.id)===index)
  .sort((a,b)=>PULSE_DIMENSIONS.find(d=>d.id===a.id)!.order-PULSE_DIMENSIONS.find(d=>d.id===b.id)!.order);
}

export type PulseClarity='clear'|'partial'|'blurred';
export type PulseResultView={
 clarity:PulseClarity;
 clarityLabel:string;
 score:number;
 usable:boolean;
 all:PulseFinding[];
 visible:PulseFinding[];
 remaining:number;
 summary:string;
};

/** Sampling quality changes legibility only. The case's authored pulse is fixed. */
export function pulseResultView(text:string,hits:number,total=9):PulseResultView{
 const score=total?Math.round(hits/total*100):0;
 const clarity:PulseClarity=score>=80?'clear':score>=60?'partial':'blurred';
 const all=authoredPulseFindings(text);
 const visible=clarity==='clear'?all:clarity==='partial'?all.slice(0,1):[];
 const clarityLabel=clarity==='clear'?'清楚':clarity==='partial'?'略糊':'未看清';
 const summary=visible.length
  ? visible.map(item=>item.phrase).join('；')+'；其余维度尚待辨识。'
  : '本轮未看清明确脉象，保留待核对。';
 return {clarity,clarityLabel,score,usable:score>=80,all,visible,remaining:PULSE_DIMENSIONS.length-visible.length,summary};
}

/** A neutral, non-diagnostic sentence for the locked result state. */
export const PULSE_RESULT_NOTE='以上为本次诊脉所得线索，非病名结论。操作只影响线索清晰度，不改变患者脉象。';
