import {MATERIALS,FORMULAS,EXPANDED_HERBS,BOOKS,MASTERS,CASES,routineCase} from '../qa/test-build/content.js';
import {MATERIAL_ART,FORMULA_ART,BOOK_ART,MASTER_ART} from '../qa/test-build/catalog-art.js';
import {CLINICAL_CASES,clinicalCase} from '../qa/test-build/clinical.js';
import {clinicalTongue,STUDY_FACE,STUDY_TONGUE,observationAssetById} from '../qa/test-build/observation.js';
/** Every visual entity in current game data, including dynamic follow-up variants. */
export function catalogArtInventory(){
 const rows=[];const add=(group,id,label,files,pending=[])=>rows.push({group,id,label,files,...(pending.length?{pending}:{})});
 const pendingHerbArt=new Set(EXPANDED_HERBS.filter(([id])=>!MATERIAL_ART[id]).map(([id])=>id));
 for(const m of MATERIALS)add('materials',m.id,m.name,pendingHerbArt.has(m.id)?[]:[MATERIAL_ART[m.id]],pendingHerbArt.has(m.id)?[m.id]:[]);
 for(const f of FORMULAS){
  const herbs=FORMULA_ART[f.id]??[];
  add('formulas',f.id,f.name,herbs.filter(id=>!pendingHerbArt.has(id)).map(id=>MATERIAL_ART[id]),herbs.filter(id=>pendingHerbArt.has(id)));
 }
 for(const b of BOOKS)add('books',b.id,b.title,[BOOK_ART[b.id]]);
 for(const m of MASTERS)add('masters',m.id,m.name,[MASTER_ART[m.id]?.portrait,MASTER_ART[m.id]?.standing]);
 for(const c of [...CASES,routineCase(4),routineCase(40)])add('legacy-patients',c.id,c.name,[c.portrait]);
 for(const c of CLINICAL_CASES){const variants=[c,...[1,2,3].flatMap(n=>['improved','unchanged'].map(outcome=>clinicalCase('follow-'+c.id+'-'+n+'-'+outcome)))];for(const v of variants)add('clinical-patients',v.id,v.info.name,[v.info.portrait,clinicalTongue(v.id)?.file]);}
 for(const a of [STUDY_FACE,STUDY_TONGUE])add('observation-study',a.id,a.label,[a.file]);
 // Original assets must remain present for saved marks and audio fragments.
 for(const c of CLINICAL_CASES){const old=observationAssetById(c.id,'clinical-tongue-'+c.id+'-20261101-v1');add('archived-tongues',old.id,c.info.name,[old.file]);}
 return rows;
}
