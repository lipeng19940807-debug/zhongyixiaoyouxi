import type {DiagnosisScore} from './treatment-evaluation';
import '../treatment-result.css';

type Props={score:DiagnosisScore;outcome:string};
export default function TreatmentScoreSummary({score,outcome}:Props){
 const isNeedle=score.items.some(item=>item.id==='needle'||item.title.includes('针灸'));
 return <section className="treatment-score-summary" aria-label="本次综合评分" data-testid="treatment-score-summary">
  <div className="treatment-score-heading">
   <div><span>综合评分</span><strong>{score.total??'—'}<small>/100</small></strong></div>
   <div className="treatment-score-outcome"><b>{outcome}</b><small>按本次已提交记录计分</small></div>
  </div>
  <p className="treatment-score-caption">{isNeedle?'评分反映这次诊察、辨证与针灸处置的完整程度；下面的疗效只看选穴与手法的对应，不按分数加减。':'评分反映这次诊察、辨证与方药的完整程度；下面的疗效只看方案与本例处方规则的对应，不按分数加减。'}</p>
  <div className="treatment-score-items">{score.items.map(item=><div className="treatment-score-item" key={item.id} data-score-item={item.id}>
   <b>{item.title}</b><strong>{item.score}<small>/{item.max}</small></strong>
   <progress aria-label={item.title} value={item.score} max={item.max}/>
   <p>{item.reason}</p>
  </div>)}</div>
 </section>;
}
