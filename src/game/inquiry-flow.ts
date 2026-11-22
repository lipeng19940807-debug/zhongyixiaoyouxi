/** UI sequencing only: never adds evidence and never auto-answers optional questions. */
export function nextRequiredInquiry(questions:readonly {id:string;recorded:boolean;optional:boolean}[],justSaved?:string){
 return questions.find(q=>q.id!==justSaved&&!q.recorded&&!q.optional)?.id;
}

/** Explain this optional evidence without making it a gate or promising recovery. */
export function optionalMealGuidance(questions:readonly {id:string;recorded:boolean;optional:boolean}[]){
 return questions.some(q=>q.id==='digest'&&q.optional&&!q.recorded)
  ? '饭后追问可跳过。缺少这条依据，辨证会保留多个方向，游戏推演也可能仍待核对。之后可在辨证页补问，其他四诊仍需单独采集。'
  : undefined;
}
