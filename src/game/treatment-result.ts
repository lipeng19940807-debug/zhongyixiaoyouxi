import type {Visit} from './model.js';

export type TreatmentTone='positive'|'mixed'|'neutral'|'pending';
export type TreatmentOutcome={title:string;kicker:string;detail:string;tone:TreatmentTone};
export type PatientReaction={text:string;source:string;quote:boolean};

/** Outcome labels come from the sealed course state, never from a fixed success mock. */
export function treatmentOutcome(state:string):TreatmentOutcome{
 switch(state){
  case 'recovered':return {title:'有所好转',kicker:'本次记录支持目标改善',detail:'按病例脚本进入好转分支；这是一段游戏推演，结案即显示，不代表现实疗效。',tone:'positive'};
  case 'partial':return {title:'有改善方向',kicker:'尚不能判定恢复',detail:'方剂或证候有部分对应，但依据、治法或克数仍有待核对；不承诺恢复。',tone:'mixed'};
  case 'observation':return {title:'本次变化已核对',kicker:'继续观察',detail:'本次观察已归档；尚未到核对时点的目标仍保留不确定。',tone:'neutral'};
  case 'observe':return {title:'暂缓用药',kicker:'继续观察',detail:'本次没有开具方药，不能把后续变化归因于药物。',tone:'neutral'};
  case 'needle':return {title:'针灸记录已收好',kicker:'本次已结案',detail:'选穴依据与点击时机分别保存；本例没有症状疗效模型，不要求再次复诊。',tone:'pending'};
  case 'missing':return {title:'记录已保存',kicker:'资料不足',detail:'旧案或本例没有保存完整病程模型，不补写未记录的评分或疗效。',tone:'pending'};
  default:return {title:'尚未确认好转',kicker:'仍有待核对',detail:'本次记录未形成完整对应，本次已结案，可查看复盘了解不足；不把未确认的变化写成好转。',tone:'pending'};
 }
}

export function patientReaction(visit:Visit,outcome:TreatmentOutcome):PatientReaction{
 const quote=visit.care?.conversations?.at(-1)?.patient;
 if(quote)return {text:quote,source:'接诊时记录的患者原话',quote:true};
 const text=outcome.tone==='positive'
  ? '患者收好安排，说愿意按约定记录每天的变化。'
  : outcome.tone==='mixed'
   ? '患者说这次还有些不确定，愿意按约定再核对。'
   : outcome.tone==='neutral'
    ? '患者同意先观察，把有变化和没变化的日子都记下来。'
    : '患者收好本次病历，本次接诊结束。';
 return {text,source:'结案时的游戏对白（非真实患者）',quote:false};
}

export function treatmentAmounts(visit:Visit){
 const income=Number.isSafeInteger(visit.income)?visit.income:0;
 const virtue=Number.isSafeInteger(visit.rewards?.virtue)?visit.rewards!.virtue:0;
 const insight=Number.isSafeInteger(visit.rewards?.insight)?visit.rewards!.insight:0;
 return {
  income,
  virtue,
  insight,
  incomeLabel:income>0?`+${income} 文`:`${income} 文`,
  virtueLabel:virtue>0?`+${virtue}`:virtue<0?`${virtue}`:'+0',
  virtueNote:virtue>0?'已入账':virtue<0?'已扣除':'本次未新增',
  insightLabel:insight>0?`+${insight}`:'未入账',
  settlementNote:visit.ineffectiveSettlement?(visit.route==='needle'?'收效有限 · 本次诊金与感悟减半':'治疗无效 · 本次诊金与感悟减半'):undefined,
  incomeBefore:visit.ineffectiveSettlement?.feeBefore,
  insightBefore:visit.ineffectiveSettlement?.insightBefore,
  feeNote:visit.ineffectiveSettlement?(visit.route==='needle'?'收效有限，诊金减半':'治疗无效，诊金减半'):visit.care?.fee?.choice==='waived'?'本次免诊金':visit.care?.fee?.choice==='half'?'本次诊金减半':'照常诊金',
 };
}

const directClueLabels:Record<string,string>={
 course:'起病经过',digest:'饮食与二便',general:'寒热与体力',associated:'其他不适',observe:'人物观察',tongue:'舌象',pulse:'可靠脉象',
};
/** Authored game symptom scale: 100 is the initial burden, 0 is the goal state.
 * These case-specific times are fictional branch data, not the course review date. */
export const GAME_COURSE_SCALE:Record<string,{onset:number;recovery:number;partialOnset:number;partialImprovement:number}>={
 'clinic-qinghe':{onset:3,recovery:8,partialOnset:4,partialImprovement:35},
 'clinic-wind':{onset:2,recovery:5,partialOnset:3,partialImprovement:40},
 'clinic-blood':{onset:5,recovery:10,partialOnset:6,partialImprovement:25},
 'clinic-food':{onset:1,recovery:4,partialOnset:2,partialImprovement:45},
 'clinic-qizhi':{onset:3,recovery:9,partialOnset:5,partialImprovement:30},
 'clinic-qiblood':{onset:5,recovery:10,partialOnset:6,partialImprovement:25},
 'clinic-yin':{onset:4,recovery:10,partialOnset:5,partialImprovement:30},
 'clinic-stiff':{onset:2,recovery:6,partialOnset:3,partialImprovement:35},
};

/** Shared outcome gate for new payouts and the visible ineffective-treatment result. */
export function isIneffectiveTreatment(visit:Visit,courseState:string|undefined,root=visit.caseId):boolean{
 if(visit.followupRecord?.observationClosed||visit.route==='observe')return false;
 if(visit.route==='needle')return visit.simulation?.kind==='needle'&&visit.simulation.needleTier==='limited';
 if(visit.simulation)return visit.simulation.kind==='formula'&&visit.simulation.grade===0;
 return !visit.followupRecord?.observationClosed&&visit.route!=='observe'&&visit.route!=='needle'&&
  courseState==='uncertain'&&!!GAME_COURSE_SCALE[root];
}
/** New prescription effects can be complete while the recorded rationale is still missing. */
export function prescriptionEvidenceMissing(visit:Visit):boolean{
 const report=visit.clinicalReport;
 return visit.simulation?.version===2&&visit.simulation.kind==='formula'&&visit.simulation.grade===100&&report?.dose===false&&
  report.doseIssues.length>0&&report.doseIssues.every(issue=>issue.includes('加味线索尚未问得'));
}
/** Read-only feedback from this visit's sealed report, never a new assessment. */
export function directTreatmentFeedback(visit:Visit):string[]{
 const report=visit.clinicalReport;
 if(!report)return ['本案没有完整诊断报告，保留原记录，不补写评分或疗效。'];
 const missing=(report?.missing??[]).map(id=>report?.casePlan?id:directClueLabels[id]??'相关诊察资料');
 const problems:string[]=[];
 if(missing.length)problems.push('缺少线索：'+missing.join('、'));
 if(report?.eight.some(axis=>!axis.correct))problems.push('八纲判断需调整：'+report.eight.filter(axis=>!axis.correct).map(axis=>({location:'表里',temperature:'寒热',strength:'虚实',yinYang:'阴阳'}[axis.axis])+'（本次选'+axis.choice+'）').join('、'));
 if((!report.casePlan||visit.route==='formula')&&!report.pattern)problems.push('证候判断有偏差');
 if((!report.casePlan||visit.route==='formula')&&!report.method)problems.push('治法不对应');
 if(report?.formula===false)problems.push('方剂不对应');
 if(prescriptionEvidenceMissing(visit))problems.push('加味依据尚未记录：'+report.doseIssues.map(issue=>issue.replace(/^chenpi/,'陈皮').replace(/^gegen/,'葛根')).join('、'));
 else if(report?.dose===false)problems.push('配伍或克数有偏差'+(report.doseIssues.length?'：'+report.doseIssues.join('、'):''));
 if(report&&!report.evidence&&!missing.length)problems.push('诊察依据不足');
 return problems;
}

export const DIRECT_RESULT_NOTICE='本次已结案，无需等待游戏日或再次复诊。改善比例和时间仅为病例脚本推演，不代表现实疗效，也不是用药建议。';

const AXIS_LABEL:Record<string,string>={location:'表里',temperature:'寒热',strength:'虚实',yinYang:'阴阳'};
/** Three separate facts the result sheet keeps apart: why the script graded the plan,
 * how complete this visit's own evidence was, and what stayed unresolved. */
export type SettlementReasoning={
 verdict:{title:string;text:string;rule:string};
 evidence:{collected:number;total:number;tone:'solid'|'thin'|'lucky';label:string;detail:string};
 uncertainty:string[];
};
export function settlementReasoning(visit:Visit,requiredTotal:number):SettlementReasoning|undefined{
 const report=visit.clinicalReport,simulation=visit.simulation;
 if(!report||simulation?.kind!=='formula')return;
 const grade=simulation.grade??0,effective=grade>0;
 const total=Math.max(0,requiredTotal);
 const missing=report.missing??[];
 const collected=Math.max(0,total-missing.length);
 const wrong=report.eight.filter(axis=>!axis.correct);
 const knowledgeGap=wrong.length>0||!report.pattern||!report.method;
 const label=(id:string)=>directClueLabels[id]??'相关诊察资料';
 const verdict={
  title:!effective?'方案未与本例规则对应':grade===100?'方案与本例处方规则相符':'方案部分相符 · 改善有限',
  text:(effective?'按本例已审阅的处方规则：':'按本例已审阅的处方规则：')+(simulation.reason||'本方案未形成有效对应')+'。',
  rule:'疗效只看方案与本例处方规则的对应（可接受方剂、必要药味、克数范围与加味依据）；四诊和辨证得分另计，不改变这段判定。',
 };
 const evidence=!effective
  ?{collected,total,tone:'thin' as const,label:'方案没能对上本例规则',detail:'先看下面缺的是哪一环：方剂、必要药味还是克数范围。得分高低不会把它变成有效。'}
  :knowledgeGap
   ?{collected,total,tone:'lucky' as const,label:'结论对上了本例，依据还有偏差',
     detail:`${wrong.length?'八纲有 '+wrong.length+' 组需要修正；':''}${!report.pattern||!report.method?'证候或治法不对应；':''}这次更像按经验把方开对了，复盘时值得把依据补齐。`}
   :missing.length
    ?{collected,total,tone:'thin' as const,label:`处方对，但有 ${missing.length} 项资料没采到`,
      detail:'缺项不改变本次方案判定，但说明你对病情的把握还不完整，下一诊要先补这几项。'}
    :{collected,total,tone:'solid' as const,label:'依据齐全，判断与处方都有本次记录支撑',
      detail:'这次不是碰巧：该采的四诊都采了，八纲、证候治法与方药也都与本例对应。'};
 const uncertainty:string[]=[];
 if(missing.length)uncertainty.push('未采集：'+missing.map(label).join('、'));
 if(wrong.length)uncertainty.push('需要修正的判断：'+wrong.map(axis=>(AXIS_LABEL[axis.axis]??axis.axis)+'（这次选「'+axis.choice+'」）').join('、'));
 if(report.dose===false&&report.doseIssues.length)uncertainty.push('剂量或配伍待核对：'+report.doseIssues.join('、'));
 if(visit.care?.unresolved?.length)uncertainty.push(...visit.care.unresolved);
 return {verdict,evidence,uncertainty:uncertainty.slice(0,4)};
}

export function directTreatmentSummary(visit:Visit,courseState:string,goals:readonly {label:string}[],root=visit.caseId){
 const report=visit.clinicalReport;
 const source=visit.care?.conversations?.at(-1)?.patient;
 const support=visit.care?.basis?.[0]??visit.clues.find(clue=>clue.id!=='chief')?.title;
 const reaction=source??'患者收好本次病案。';
 if(visit.followupRecord?.observationClosed)return {
  title:visit.casePlan?.partial?'部分症状已改善 · 无需用药':'已恢复 · 无需用药',tone:'positive',label:'本次观察',
  result:visit.casePlan?.partial?'已核对部分变化，经量尚无新记录；本次无需用药。':'已记录的变化与原病案对照，本次无需用药。',
  evidence:visit.followupRecord.comparisons?.map(item=>item.label+'：'+item.after).join('；')||support,reaction,
 };
 const simulation=visit.simulation;
 if(simulation){
  if(simulation.kind==='observe')return {title:visit.followupRecord?.observationClosed?'观察病案已归档':'未用药 · 记录已归档',tone:'neutral',label:'本次处置',result:simulation.reason,evidence:support,reaction};
  if(simulation.kind==='needle'){
   const tier=simulation.needleTier;
   const title=tier==='clear'?'经络通畅':tier==='relaxed'?'局部松缓':tier==='limited'?'收效有限':'针灸记录已保存';
   return {title,tone:tier==='clear'?'positive':tier==='relaxed'?'mixed':tier==='limited'?'pending':'neutral',label:tier?'针灸定性反馈 · 游戏推演':'本次处置',result:simulation.reason,evidence:report?.needle?.basis??support,reaction};
  }
  if(simulation.qualitative){
   const grade=simulation.grade??0;
   const title=grade===100?'治疗有效':grade>0?'治疗有效 · 部分改善':'治疗无效';
   const result=grade===100?'方剂、配伍和剂量符合本例，按病例脚本推演，症状可好转。':grade>0?'本方案与病例部分对应，按病例脚本推演，症状可有部分缓解。':'按本例病例脚本推演，当前方案无法改善症状。';
   return {title,tone:grade===100?'positive':grade>0?'mixed':'pending',label:'病例脚本 · 游戏推演',result,evidence:simulation.reason,reaction};
  }
  const symptoms=simulation.symptoms.join('、')||goals.map(goal=>goal.label).join('、')||'主要症状';
  const effective=(simulation.improvement??0)>0;
  return {title:simulation.improvement===100?'治疗有效':effective?'治疗有效 · 部分改善':'治疗无效',tone:simulation.improvement===100?'positive':effective?'mixed':'pending',label:'病例脚本 · 游戏推演',
   result:`${symptoms}改善 ${simulation.improvement}%；`+(effective?`第 ${simulation.onsetDays} 个游戏日见效，`+(simulation.recoveryDays?`${simulation.recoveryDays} 个游戏日完全恢复。`:'本方案无法完全恢复。'):'本方案无法恢复。'),
   evidence:simulation.reason,reaction};
 }
 if(visit.route==='observe')return {title:'未用药 · 记录已归档',tone:'neutral',label:'本次处置',result:'本次未进行药物治疗，不计算药物疗效。',evidence:support,reaction};
 if(visit.route==='needle')return {title:'针灸记录已保存',tone:'neutral',label:'本次处置',result:'选穴依据和模拟操作已保存，本次已结案；本例未建立症状数值推演，不补写疗效。',evidence:report?.needle?.basis??support,reaction};
 const problems=directTreatmentFeedback(visit);
 const scale=GAME_COURSE_SCALE[root],symptoms=goals.map(g=>g.label).join('、')||'主要症状';
 if(courseState==='recovered'&&scale)return {
  title:'治疗有效',tone:'positive',label:'即时结果 · 游戏推演',
  result:`${symptoms}改善 100%；第 ${scale.onset} 个游戏日见效，${scale.recovery} 个游戏日完全恢复。`,
  evidence:support,reaction,
 };
 if(courseState==='partial'&&scale)return {
  title:'治疗有效 · 部分改善',tone:'mixed',label:'即时结果 · 游戏推演',
  result:`${symptoms}改善 ${scale.partialImprovement}%；第 ${scale.partialOnset} 个游戏日见效，本方案无法完全恢复。`,
  evidence:problems.join('；')||'本病例当前推演分支仅支持部分改善。',reaction,
 };
 if(isIneffectiveTreatment(visit,courseState,root))return {
  title:'治疗无效',tone:'pending',label:'即时结果 · 游戏推演',
  result:`${symptoms}改善 0%；本方案无法恢复。`,evidence:problems.join('；')||'本方案未形成有效的病例对应。',reaction,
 };
 return {title:'结果资料不足',tone:'pending',label:'原病案',result:'本病案没有可追溯的症状推演，无法确定改善幅度或恢复时间。',evidence:problems.join('；')||support,reaction};
}
