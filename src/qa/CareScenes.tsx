import {SafePreview,GameSafeFrame} from './SafePreview';
// Development only: real production components/model; no access to player localStorage.
import {useState,type CSSProperties} from 'react';
import {createRoot} from 'react-dom/client';
import TreatmentPlan from '../game/TreatmentPlan';
import SettlementScene,{CareDiary,PatientMail} from '../game/SettlementScene';
import * as m from '../game/model';
import {scheduleFollowup,openPatientMessage} from '../game/care-progress';
import {clinicalCase,AXES} from '../game/clinical';
import '../prototype.css';import '../light3d.css';
function requestedCaseFixture(){
 const query=new URLSearchParams(location.search),id=query.get('case'),c=id?clinicalCase(id):undefined;
 if(!c||c.revisit)return null;
 let g=m.createGame();delete g.contentEdition;delete g.learning;g.period=4;g.day=38;g.cash=1000;
 g=m.startCase(g,'clinic-qinghe');g.draft!.caseId=c.id;g.draft!.id='visit-'+c.id;g.selectedCase=c.id;
 g.draft!.clues=[{id:'chief',kind:'自述',title:c.info.quote,detail:'DEV 指定病例的原始主诉'}];
 for(const fact of c.facts)g=m.addClue(g,fact);
 g.draft!.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};
 if((query.get('scene')??'select')!=='select'){g=m.chooseFormula(g,c.rules[0].formula);g.draft!.treatmentUI!.step='adjust';}
 g.settings.largeText=Number(query.get('font')??100);
 return g;
}
function fixture(){let g=m.createGame();delete g.contentEdition;delete g.learning;g.period=4;g.day=38;g.cash=1000;for(const id of ['clinic-qinghe','clinic-wind','clinic-blood']){g=m.startCase(g,id);const c=clinicalCase(id)!;for(const fact of c.facts)g=m.addClue(g,fact);g.draft!.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};g=m.chooseFormula(g,c.rules[0].formula);g=m.buyPrescriptionShortage(g,'qa-'+id);if(id==='clinic-blood'&&new URLSearchParams(location.search).get('scene')==='herbArt'){g.draft!.treatmentUI!.step='adjust';g.draft!.treatmentUI!.selectedHerb='chuanxiong';g.settings.largeText=Number(new URLSearchParams(location.search).get('font')??100);return g;}g=m.commitVisit(g);}g.learning=m.createGame().learning;g.xp=100;g.period=5;g.contentEdition=2;g.careTimeline!.courses=[];g=m.startCase(g,'clinic-qizhi');const c=clinicalCase('clinic-qizhi')!;for(const fact of c.facts)g=m.addClue(g,fact);g.draft!.clinical={eight:Object.fromEntries(AXES.map(a=>[a.id,c.eight[a.id][0]])),pattern:c.patterns[0],method:c.methods[0]};g=m.chooseFormula(g,'B');g.draft!.treatmentUI!.step='select';const scene=new URLSearchParams(location.search).get('scene');if(scene!=='select'){g=m.setHerbGrams(g,'chenpi',['low','settlementLow'].includes(scene??'')?2:4);g.draft!.treatmentUI!.step='adjust';g.draft!.treatmentUI!.selectedHerb='chenpi';g.draft!.treatmentUI!.extras=['chenpi'];g=m.buyPrescriptionShortage(g,'qa-care-stock');}if(['settlement','settlementLow','calendar','mail'].includes(scene??'')){g=m.commitVisit(g);if(scene==='mail'){g=scheduleFollowup(g,g.lastVisitId!,14);g=m.closePeriod(m.closePeriod(g));g=openPatientMessage(g);}}g.settings.largeText=Number(new URLSearchParams(location.search).get('font')??(scene==='large'?130:100));return g;}
function CareQA(){const [g,setG]=useState(()=>requestedCaseFixture()??fixture()),[view,setView]=useState(new URLSearchParams(location.search).get('scene')??'select'),[notice,setNotice]=useState('');const update=(fn:(g:m.Game)=>m.Game)=>{try{const next=fn(g);if(!m.validateSave(next))throw Error('QA state did not validate');if(new URLSearchParams(location.search).get('failBooking')==='1'&&(next.careTimeline?.appointments.length??0)>(g.careTimeline?.appointments.length??0))return false;setG(next);if(next.route==='patientMail')setView('mail');return true;}catch(e){setNotice(String(e));return false;}};return <SafePreview><div className="qa-care-phone"><div className="clinic-app full-screen" style={{'--game-font-scale':g.settings.largeText/100,'--game-top':'0px','--game-bottom':'0px'} as CSSProperties}><GameSafeFrame>{view==='mail'?<PatientMail game={g} onHome={()=>setView('diary')} onRecord={()=>setNotice('真实病案入口已触发')}/>:view==='diary'?<CareDiary game={g} update={update} onHome={()=>setView('settlement')} onVisit={()=>setView('settlement')}/>:['settlement','settlementLow','calendar'].includes(view)?<SettlementScene game={g} visit={g.visits.at(-1)!} update={update} nextLabel="回诊所 · 安排下一时段" onHome={()=>setView('diary')} onRecord={()=>setNotice('真实病案入口已触发')} onNext={()=>setView('diary')}/>:<TreatmentPlan game={g} update={update} onBack={()=>setNotice('返回辨证入口已触发')} onCommit={route=>{if(update(g=>m.commitVisit(g,route)))setView('settlement');}}/>}{notice&&<div className="game-toast">{notice}</div>}</GameSafeFrame></div></div></SafePreview>;}
if(import.meta.env.DEV)createRoot(document.getElementById('root')!).render(<CareQA/>);
const css=document.createElement('style');css.textContent='*{box-sizing:border-box}html,body,#root{margin:0;height:100%;width:100%;background:#352619}.qa-care-phone{position:relative;width:100%;height:100dvh;max-width:520px;margin:auto}.qa-care-phone>.clinic-app{position:absolute;inset:0}';document.head.append(css);
